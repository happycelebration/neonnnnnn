'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface DualNBackGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

const NEON_PINK = '#ff2d95'
const GRID_SIZE = 3
const TOTAL_STEPS = 20
const STIMULUS_DURATION = 2000
const COLORS = ['#00f0ff', '#ff2d95', '#39ff14', '#ffe600', '#b44aff', '#ff6b2b']
const COLOR_NAMES = ['Cyan', 'Pink', 'Green', 'Yellow', 'Purple', 'Orange']

interface Stimulus {
  position: number
  colorIndex: number
}

function createStimuli(n: number): Stimulus[] {
  const result: Stimulus[] = []
  for (let i = 0; i < TOTAL_STEPS; i++) {
    if (i >= n && Math.random() < 0.3) {
      result.push({
        position: result[i - n].position,
        colorIndex: Math.floor(Math.random() * COLORS.length),
      })
    } else if (i >= n && Math.random() < 0.3) {
      result.push({
        position: Math.floor(Math.random() * GRID_SIZE * GRID_SIZE),
        colorIndex: result[i - n].colorIndex,
      })
    } else if (i >= n && Math.random() < 0.15) {
      result.push({
        position: result[i - n].position,
        colorIndex: result[i - n].colorIndex,
      })
    } else {
      result.push({
        position: Math.floor(Math.random() * GRID_SIZE * GRID_SIZE),
        colorIndex: Math.floor(Math.random() * COLORS.length),
      })
    }
  }
  return result
}

export default function DualNBackGame({ onGameComplete }: DualNBackGameProps) {
  const { socket, localPlayer } = useGameStore()

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'complete'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [nBack] = useState(2)
  const [currentStep, setCurrentStep] = useState(0)
  const [currentStimulus, setCurrentStimulus] = useState<Stimulus | null>(null)
  const [showingStimulus, setShowingStimulus] = useState(false)
  const [score, setScore] = useState(0)
  const [finalAccuracy, setFinalAccuracy] = useState(0)
  const [positionMatch, setPositionMatch] = useState(false)
  const [colorMatch, setColorMatch] = useState(false)
  const [positionClicked, setPositionClicked] = useState(false)
  const [colorClicked, setColorClicked] = useState(false)
  const [feedback, setFeedback] = useState<{ position: boolean; color: boolean } | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const stimulusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startTimeRef = useRef(0)
  const stimuliRef = useRef<Stimulus[]>([])
  const currentStepRef = useRef(0)
  const scoreRef = useRef(0)
  const totalTrialsRef = useRef(0)
  const correctResponsesRef = useRef(0)

  // Countdown
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      const now = Date.now()
      startTimeRef.current = now
      const newStimuli = createStimuli(nBack)
      stimuliRef.current = newStimuli
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        setPhase('playing')
        setCurrentStimulus(newStimuli[0])
        setShowingStimulus(true)
      }, 500)
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, countdown, nBack])

  // Timer
  useEffect(() => {
    if (phase !== 'playing') return
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current)
    }, 100)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase])

  // Advance to next stimulus
  const advanceStep = useCallback(() => {
    const nextStep = currentStepRef.current + 1
    const stimuli = stimuliRef.current

    if (nextStep >= TOTAL_STEPS) {
      if (timerRef.current) clearInterval(timerRef.current)
      const totalTime = Date.now() - startTimeRef.current
      const accuracy = totalTrialsRef.current > 0
        ? correctResponsesRef.current / totalTrialsRef.current
        : 0
      setFinalAccuracy(accuracy)
      setPhase('complete')
      onGameComplete(scoreRef.current, accuracy, totalTime)
      return
    }

    currentStepRef.current = nextStep
    setCurrentStep(nextStep)
    const stim = stimuli[nextStep]

    if (nextStep >= nBack) {
      const prevStim = stimuli[nextStep - nBack]
      setPositionMatch(stim.position === prevStim.position)
      setColorMatch(stim.colorIndex === prevStim.colorIndex)
    } else {
      setPositionMatch(false)
      setColorMatch(false)
    }

    setCurrentStimulus(stim)
    setShowingStimulus(true)
    setPositionClicked(false)
    setColorClicked(false)
    setFeedback(null)
  }, [nBack, onGameComplete])

  // Show stimuli sequentially
  useEffect(() => {
    if (phase !== 'playing' || !showingStimulus) return

    stimulusTimerRef.current = setTimeout(() => {
      setShowingStimulus(false)
      setCurrentStimulus(null)

      // Gap before next stimulus
      setTimeout(() => {
        advanceStep()
      }, 500)
    }, STIMULUS_DURATION)

    return () => {
      if (stimulusTimerRef.current) clearTimeout(stimulusTimerRef.current)
    }
  }, [phase, showingStimulus, advanceStep])

  const handlePositionClick = useCallback(() => {
    if (!showingStimulus || positionClicked || currentStep < nBack) return
    setPositionClicked(true)

    const isCorrectPos = positionMatch
    totalTrialsRef.current += 1
    if (isCorrectPos) {
      correctResponsesRef.current += 1
      setScore((s) => {
        scoreRef.current = s + 50
        return s + 50
      })
    } else {
      setScore((s) => {
        const newScore = Math.max(0, s - 25)
        scoreRef.current = newScore
        return newScore
      })
    }

    setFeedback((prev) => ({ position: isCorrectPos, color: prev?.color ?? true }))

    if (socket) {
      socket.emit('game:action', {
        type: 'position-match',
        gameId: 'dual-n-back',
        playerId: localPlayer?.id,
        step: currentStep,
        correct: isCorrectPos,
        nBack,
      })
    }
  }, [showingStimulus, positionClicked, currentStep, nBack, positionMatch, socket, localPlayer])

  const handleColorClick = useCallback(() => {
    if (!showingStimulus || colorClicked || currentStep < nBack) return
    setColorClicked(true)

    const isCorrectCol = colorMatch
    totalTrialsRef.current += 1
    if (isCorrectCol) {
      correctResponsesRef.current += 1
      setScore((s) => {
        scoreRef.current = s + 50
        return s + 50
      })
    } else {
      setScore((s) => {
        const newScore = Math.max(0, s - 25)
        scoreRef.current = newScore
        return newScore
      })
    }

    setFeedback((prev) => ({ position: prev?.position ?? true, color: isCorrectCol }))

    if (socket) {
      socket.emit('game:action', {
        type: 'color-match',
        gameId: 'dual-n-back',
        playerId: localPlayer?.id,
        step: currentStep,
        correct: isCorrectCol,
        nBack,
      })
    }
  }, [showingStimulus, colorClicked, currentStep, nBack, colorMatch, socket, localPlayer])

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    return `${m}:${(s % 60).toString().padStart(2, '0')}`
  }

  // Countdown
  if (phase === 'countdown') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <motion.div
          key={countdown}
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          className="text-center"
        >
          <div className="text-8xl font-mono font-bold neon-text-pink" style={{ color: NEON_PINK }}>
            {countdown > 0 ? countdown : 'GO!'}
          </div>
          <p className="text-muted-foreground mt-4 text-lg">Dual N-Back</p>
          <p className="text-muted-foreground/60 text-sm mt-1">Track position & color — N = {nBack}</p>
        </motion.div>
      </div>
    )
  }

  // Complete
  if (phase === 'complete') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6"
        >
          <h2 className="text-3xl font-bold neon-text-pink" style={{ color: NEON_PINK }}>
            Game Complete!
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-card border-[#ff2d9530]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Score</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_PINK }}>{score}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#ff2d9530]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_PINK }}>
                  {Math.round(finalAccuracy * 100)}%
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#ff2d9530]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">N-Level</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_PINK }}>{nBack}</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    )
  }

  // Playing
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-[#ff2d9560] text-[#ff2d95] font-mono text-sm">
            Step {currentStep + 1}/{TOTAL_STEPS}
          </Badge>
          <Badge variant="outline" className="border-[#ff2d9540] text-[#ff2d95]/70 font-mono text-xs">
            N = {nBack}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-muted-foreground font-mono text-sm">
            Score: <span style={{ color: NEON_PINK }} className="font-bold">{score}</span>
          </div>
          <div className="text-muted-foreground font-mono text-sm">
            {formatTime(elapsedMs)}
          </div>
        </div>
      </div>

      <Progress
        value={((currentStep + 1) / TOTAL_STEPS) * 100}
        className="h-2 bg-secondary [&>[data-slot=indicator]]:bg-[#ff2d95]"
      />

      {/* 3x3 Grid */}
      <div className="flex justify-center">
        <Card className="bg-card neon-border-pink border overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
                const isActive = currentStimulus?.position === idx && showingStimulus
                const stimColor = isActive ? COLORS[currentStimulus!.colorIndex] : 'transparent'

                return (
                  <motion.div
                    key={idx}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border-2 flex items-center justify-center transition-all duration-200"
                    style={{
                      borderColor: isActive ? stimColor : '#ff2d9520',
                      backgroundColor: isActive ? `${stimColor}20` : '#ff2d9508',
                      boxShadow: isActive ? `0 0 15px ${stimColor}40, 0 0 30px ${stimColor}20` : 'none',
                    }}
                    animate={isActive ? { scale: [1, 1.05, 1] } : {}}
                    transition={{ duration: 0.3 }}
                  >
                    {isActive && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-full"
                        style={{
                          backgroundColor: stimColor,
                          boxShadow: `0 0 10px ${stimColor}80, 0 0 20px ${stimColor}40`,
                        }}
                      />
                    )}
                  </motion.div>
                )
              })}
            </div>

            {/* Color indicator */}
            {showingStimulus && currentStimulus && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 text-center"
              >
                <span
                  className="text-lg font-bold font-mono px-3 py-1 rounded-md"
                  style={{
                    color: COLORS[currentStimulus.colorIndex],
                    backgroundColor: `${COLORS[currentStimulus.colorIndex]}15`,
                  }}
                >
                  {COLOR_NAMES[currentStimulus.colorIndex]}
                </span>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            variant="outline"
            onClick={handlePositionClick}
            disabled={!showingStimulus || positionClicked || currentStep < nBack}
            className="h-14 px-8 text-base font-mono font-bold transition-all duration-200"
            style={{
              borderColor: positionClicked
                ? feedback?.position ? '#39ff1460' : '#ff2d5560'
                : '#ff2d9540',
              backgroundColor: positionClicked
                ? feedback?.position ? '#39ff1420' : '#ff2d5520'
                : '#ff2d9508',
              color: positionClicked
                ? feedback?.position ? '#39ff14' : '#ff2d55'
                : NEON_PINK,
            }}
          >
            <span className="mr-2">📍</span> Position Match
          </Button>
        </motion.div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            variant="outline"
            onClick={handleColorClick}
            disabled={!showingStimulus || colorClicked || currentStep < nBack}
            className="h-14 px-8 text-base font-mono font-bold transition-all duration-200"
            style={{
              borderColor: colorClicked
                ? feedback?.color ? '#39ff1460' : '#ff2d5560'
                : '#ff2d9540',
              backgroundColor: colorClicked
                ? feedback?.color ? '#39ff1420' : '#ff2d5520'
                : '#ff2d9508',
              color: colorClicked
                ? feedback?.color ? '#39ff14' : '#ff2d55'
                : NEON_PINK,
            }}
          >
            <span className="mr-2">🎨</span> Color Match
          </Button>
        </motion.div>
      </div>

      {/* Instructions hint */}
      {currentStep < nBack && (
        <p className="text-center text-muted-foreground text-sm">
          Memorize position & color — you&apos;ll compare with {nBack} steps back soon
        </p>
      )}

      {/* Feedback */}
      <AnimatePresence>
        {feedback && (positionClicked || colorClicked) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex justify-center gap-4"
          >
            {positionClicked && (
              <span className="text-sm font-mono" style={{ color: feedback.position ? '#39ff14' : '#ff2d55' }}>
                Position: {feedback.position ? '✓' : '✗'}
              </span>
            )}
            {colorClicked && (
              <span className="text-sm font-mono" style={{ color: feedback.color ? '#39ff14' : '#ff2d55' }}>
                Color: {feedback.color ? '✓' : '✗'}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
