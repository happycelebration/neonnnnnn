'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface SimonGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

type Quadrant = 0 | 1 | 2 | 3
type GamePhase = 'countdown' | 'showing' | 'input' | 'feedback' | 'complete'

const QUADRANT_CONFIG = [
  { id: 0 as Quadrant, name: 'Cyan', color: 'neon-cyan', bgActive: 'bg-neon-cyan/50', bgInactive: 'bg-neon-cyan/10', borderActive: 'border-neon-cyan', borderInactive: 'border-neon-cyan/30', glowClass: 'neon-glow-cyan', textClass: 'text-neon-cyan' },
  { id: 1 as Quadrant, name: 'Purple', color: 'neon-purple', bgActive: 'bg-neon-purple/50', bgInactive: 'bg-neon-purple/10', borderActive: 'border-neon-purple', borderInactive: 'border-neon-purple/30', glowClass: 'neon-glow-purple', textClass: 'text-neon-purple' },
  { id: 2 as Quadrant, name: 'Pink', color: 'neon-pink', bgActive: 'bg-neon-pink/50', bgInactive: 'bg-neon-pink/10', borderActive: 'border-neon-pink', borderInactive: 'border-neon-pink/30', glowClass: 'neon-glow-pink', textClass: 'text-neon-pink' },
  { id: 3 as Quadrant, name: 'Green', color: 'neon-green', bgActive: 'bg-neon-green/50', bgInactive: 'bg-neon-green/10', borderActive: 'border-neon-green', borderInactive: 'border-neon-green/30', glowClass: 'neon-glow-green', textClass: 'text-neon-green' },
]

const MAX_ROUNDS = 10
const INITIAL_SEQUENCE_LENGTH = 3
const SHOW_INTERVAL = 600
const SHOW_DURATION = 400

export default function SimonGame({ onGameComplete }: SimonGameProps) {
  const socket = useGameStore((s) => s.socket)
  const localPlayer = useGameStore((s) => s.localPlayer)

  const [phase, setPhase] = useState<GamePhase>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [round, setRound] = useState(0)
  const [sequence, setSequence] = useState<Quadrant[]>([])
  const [playerInput, setPlayerInput] = useState<Quadrant[]>([])
  const [activeQuadrant, setActiveQuadrant] = useState<Quadrant | null>(null)
  const [showingIndex, setShowingIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [totalAccuracy, setTotalAccuracy] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [failed, setFailed] = useState(false)
  const [bestSequence, setBestSequence] = useState(0)

  const gameStartRef = useRef<number>(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputStartRef = useRef<number>(0)

  // Broadcast game action
  const broadcastAction = useCallback(
    (action: string, data?: Record<string, unknown>) => {
      if (socket?.connected) {
        socket.emit('game:action', {
          game: 'simon' as GameType,
          playerId: localPlayer?.id,
          action,
          data,
        })
      }
    },
    [socket, localPlayer]
  )

  // Generate random quadrant
  const randomQuadrant = useCallback((): Quadrant => {
    return Math.floor(Math.random() * 4) as Quadrant
  }, [])

  // Start new round with new sequence
  const startRound = useCallback(() => {
    const seqLength = INITIAL_SEQUENCE_LENGTH + round
    const newSequence: Quadrant[] = []
    // Keep the previous sequence and add to it (like real Simon)
    for (let i = 0; i < seqLength; i++) {
      newSequence.push(randomQuadrant())
    }
    setSequence(newSequence)
    setPlayerInput([])
    setShowingIndex(0)
    setFailed(false)
    if (round === 0) {
      gameStartRef.current = Date.now()
    }
    setPhase('showing')
    broadcastAction('round-start', { round, sequenceLength: seqLength })
  }, [round, randomQuadrant, broadcastAction])

  // Countdown logic
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      startRound()
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, countdown, startRound])

  // Show sequence animation
  useEffect(() => {
    if (phase !== 'showing') return

    const interval = SHOW_INTERVAL
    let currentIndex = -1

    // Start showing after a brief delay
    const startDelay = setTimeout(() => {
      currentIndex = 0
      setActiveQuadrant(sequence[0])
      setShowingIndex(0)

      const showTimer = setInterval(() => {
        currentIndex++
        if (currentIndex >= sequence.length) {
          clearInterval(showTimer)
          setActiveQuadrant(null)
          setPhase('input')
          inputStartRef.current = Date.now()
          return
        }
        setActiveQuadrant(sequence[currentIndex])
        setShowingIndex(currentIndex)
      }, interval)

      timerRef.current = showTimer
    }, 500)

    return () => {
      clearTimeout(startDelay)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase, sequence])

  // Deactivate quadrant after SHOW_DURATION
  useEffect(() => {
    if (activeQuadrant === null || phase !== 'showing') return
    const t = setTimeout(() => setActiveQuadrant(null), SHOW_DURATION)
    return () => clearTimeout(t)
  }, [activeQuadrant, phase])

  // Update elapsed time
  useEffect(() => {
    if (phase !== 'input') return
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - gameStartRef.current)
    }, 100)
    return () => clearInterval(interval)
  }, [phase])

  // Handle player clicking a quadrant
  const handleQuadrantClick = useCallback(
    (quadrant: Quadrant) => {
      if (phase !== 'input') return

      const newInput = [...playerInput, quadrant]
      setPlayerInput(newInput)
      setActiveQuadrant(quadrant)
      setTimeout(() => setActiveQuadrant(null), 200)

      broadcastAction('simon-input', { quadrant, step: newInput.length })

      // Check if the input is correct so far
      const currentStep = newInput.length - 1
      if (newInput[currentStep] !== sequence[currentStep]) {
        // Wrong!
        setFailed(true)
        setPhase('feedback')

        // Calculate accuracy for this round
        const correctSteps = newInput.filter(
          (q, i) => q === sequence[i]
        ).length
        const roundAccuracy = sequence.length > 0 ? correctSteps / sequence.length : 0
        const newTotalAccuracy = totalAccuracy + roundAccuracy
        setTotalAccuracy(newTotalAccuracy)
        setBestSequence(Math.max(bestSequence, playerInput.length))

        broadcastAction('simon-fail', {
          round,
          correctSteps,
          totalSteps: sequence.length,
        })

        setTimeout(() => {
          const totalTime = Date.now() - gameStartRef.current
          setElapsedMs(totalTime)
          setPhase('complete')
          onGameComplete(score, Math.round((newTotalAccuracy / (round + 1)) * 100), totalTime)
        }, 2000)
        return
      }

      // Check if player completed the sequence
      if (newInput.length === sequence.length) {
        // Success!
        const roundAccuracy = 1.0
        const speedBonus = Math.max(0, 1 - (Date.now() - inputStartRef.current) / (sequence.length * 3000))
        const roundScore = Math.round(sequence.length * 20 + speedBonus * 30)
        const newScore = score + roundScore
        const newTotalAccuracy = totalAccuracy + roundAccuracy
        const newBestSequence = Math.max(bestSequence, sequence.length)

        setScore(newScore)
        setTotalAccuracy(newTotalAccuracy)
        setBestSequence(newBestSequence)
        setPhase('feedback')

        broadcastAction('simon-success', {
          round,
          sequenceLength: sequence.length,
          roundScore,
        })

        setTimeout(() => {
          if (round + 1 >= MAX_ROUNDS) {
            const totalTime = Date.now() - gameStartRef.current
            setElapsedMs(totalTime)
            setPhase('complete')
            onGameComplete(newScore, Math.round((newTotalAccuracy / (round + 1)) * 100), totalTime)
          } else {
            setRound((r) => r + 1)
            setPhase('countdown')
            setCountdown(2)
          }
        }, 1500)
      }
    },
    [phase, playerInput, sequence, score, totalAccuracy, round, bestSequence, broadcastAction, onGameComplete]
  )

  const currentStep = playerInput.length
  const progressPercent = sequence.length > 0 ? (currentStep / sequence.length) * 100 : 0

  const renderGameContent = () => {
    switch (phase) {
      case 'countdown':
        return (
          <div className="flex flex-col items-center justify-center gap-6 py-8">
            <motion.div
              key={countdown}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="text-8xl font-mono font-bold neon-text-purple text-neon-purple"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
            <p className="text-muted-foreground text-lg">
              {round === 0 ? 'Watch the sequence, then repeat it!' : `Round ${round + 1} starting...`}
            </p>
          </div>
        )

      case 'showing':
      case 'input':
      case 'feedback':
        return (
          <div className="flex flex-col items-center gap-4">
            {/* Status bar */}
            <div className="flex items-center gap-3 w-full">
              <Badge variant="outline" className="neon-border-purple text-neon-purple font-mono">
                Round {round + 1}/{MAX_ROUNDS}
              </Badge>
              <Badge variant="secondary" className="font-mono">
                Sequence: {sequence.length}
              </Badge>
              {phase === 'input' && (
                <div className="flex-1">
                  <Progress value={progressPercent} className="h-2 bg-muted" />
                </div>
              )}
            </div>

            {/* Phase indicator */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${phase}-${failed}`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="text-center text-sm"
              >
                {phase === 'showing' && (
                  <p className="text-neon-purple font-semibold">
                    Watch carefully... ({showingIndex + 1}/{sequence.length})
                  </p>
                )}
                {phase === 'input' && (
                  <p className="text-neon-cyan font-semibold">
                    Your turn! Repeat the sequence ({currentStep}/{sequence.length})
                  </p>
                )}
                {phase === 'feedback' && failed && (
                  <p className="text-destructive font-semibold">
                    Wrong! You reached sequence length {playerInput.length}
                  </p>
                )}
                {phase === 'feedback' && !failed && (
                  <p className="text-neon-green font-semibold">
                    Correct! Sequence {sequence.length} completed! ✓
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Simon quadrants */}
            <div className="grid grid-cols-2 gap-3 w-full max-w-xs sm:max-w-sm aspect-square">
              {QUADRANT_CONFIG.map((q) => {
                const isActive = activeQuadrant === q.id
                const isClickable = phase === 'input'

                return (
                  <motion.button
                    key={q.id}
                    className={`
                      rounded-xl border-2 transition-all duration-150 flex items-center justify-center
                      select-none min-h-[100px] sm:min-h-[120px]
                      ${isActive ? `${q.bgActive} ${q.borderActive} ${q.glowClass}` : `${q.bgInactive} ${q.borderInactive}`}
                      ${isClickable ? 'cursor-pointer hover:scale-[1.02] active:scale-95' : 'cursor-default'}
                    `}
                    onClick={() => handleQuadrantClick(q.id)}
                    disabled={!isClickable}
                    whileHover={isClickable ? { scale: 1.03 } : {}}
                    whileTap={isClickable ? { scale: 0.95 } : {}}
                    aria-label={`${q.name} quadrant`}
                  >
                    <motion.div
                      animate={isActive ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className={`${q.textClass} font-mono text-2xl sm:text-3xl font-bold ${isActive ? 'opacity-100' : 'opacity-30'}`}
                    >
                      {q.name[0]}
                    </motion.div>
                  </motion.button>
                )
              })}
            </div>

            {/* Sequence visual for showing phase */}
            {phase === 'showing' && (
              <div className="flex gap-1.5 flex-wrap justify-center">
                {sequence.map((q, i) => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                      QUADRANT_CONFIG[q].borderInactive
                    } ${i <= showingIndex ? QUADRANT_CONFIG[q].bgActive : QUADRANT_CONFIG[q].bgInactive} ${
                      i === showingIndex ? 'scale-125' : ''
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Player input visual */}
            {phase === 'input' && (
              <div className="flex gap-1.5 flex-wrap justify-center">
                {sequence.map((_, i) => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                      i < playerInput.length
                        ? `${QUADRANT_CONFIG[playerInput[i]].bgActive} ${QUADRANT_CONFIG[playerInput[i]].borderActive}`
                        : 'bg-muted/30 border-border/30'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )

      case 'complete':
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-6 py-8"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.2 }}
              className="text-6xl"
            >
              🎵
            </motion.div>
            <h2 className="text-2xl font-bold neon-text-purple text-neon-purple">
              Game Complete!
            </h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="flex flex-col">
                <span className="text-3xl font-mono font-bold text-neon-cyan score-pop">
                  {score}
                </span>
                <span className="text-xs text-muted-foreground">Score</span>
              </div>
              <div className="flex flex-col">
                <span className="text-3xl font-mono font-bold text-neon-green score-pop">
                  {bestSequence}
                </span>
                <span className="text-xs text-muted-foreground">Best Sequence</span>
              </div>
              <div className="flex flex-col">
                <span className="text-3xl font-mono font-bold text-neon-purple">
                  {(elapsedMs / 1000).toFixed(1)}s
                </span>
                <span className="text-xs text-muted-foreground">Time</span>
              </div>
            </div>
            <Badge variant="outline" className="neon-border-purple text-neon-purple text-sm">
              {round + (failed ? 0 : 1)} rounds played
            </Badge>
          </motion.div>
        )
    }
  }

  return (
    <Card className="bg-card border-border/50 w-full max-w-lg mx-auto">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-mono neon-text-purple text-neon-purple flex items-center gap-2">
            🎵 Simon
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              Score: {score}
            </Badge>
            {phase !== 'complete' && phase !== 'countdown' && (
              <Badge variant="secondary" className="font-mono text-xs">
                Best: {bestSequence}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <AnimatePresence mode="wait">
          <motion.div
            key={phase}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {renderGameContent()}
          </motion.div>
        </AnimatePresence>
      </CardContent>
    </Card>
  )
}
