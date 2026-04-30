'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface PatternRecognitionGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

type PatternType = 'arithmetic' | 'geometric' | 'fibonacci' | 'square' | 'alternating' | 'polynomial'

interface PatternRound {
  sequence: (number | string)[]
  answer: number | string
  options: (number | string)[]
  patternType: PatternType
}

const NEON_PURPLE = '#b44aff'
const TOTAL_ROUNDS = 10

function generatePattern(difficulty: number): PatternRound {
  const patternTypes: PatternType[] = difficulty <= 3
    ? ['arithmetic', 'geometric']
    : difficulty <= 6
    ? ['arithmetic', 'geometric', 'fibonacci', 'square']
    : ['arithmetic', 'geometric', 'fibonacci', 'square', 'alternating', 'polynomial']

  const type = patternTypes[Math.floor(Math.random() * patternTypes.length)]

  let sequence: number[] = []
  let answer: number = 0

  switch (type) {
    case 'arithmetic': {
      const start = Math.floor(Math.random() * 10) + 1
      const step = Math.floor(Math.random() * (5 + difficulty)) + 1
      const len = Math.max(4, 6 - Math.floor(difficulty / 3))
      for (let i = 0; i < len; i++) {
        sequence.push(start + step * i)
      }
      answer = start + step * len
      break
    }
    case 'geometric': {
      const start = Math.floor(Math.random() * 3) + 1
      const ratio = Math.floor(Math.random() * 2) + 2
      const len = Math.max(4, 5 - Math.floor(difficulty / 4))
      for (let i = 0; i < len; i++) {
        sequence.push(start * Math.pow(ratio, i))
      }
      answer = start * Math.pow(ratio, len)
      break
    }
    case 'fibonacci': {
      const a = Math.floor(Math.random() * 3) + 1
      const b = Math.floor(Math.random() * 5) + a
      sequence = [a, b]
      const len = Math.max(4, 5 - Math.floor(difficulty / 4))
      for (let i = 2; i < len; i++) {
        sequence.push(sequence[i - 1] + sequence[i - 2])
      }
      answer = sequence[sequence.length - 1] + sequence[sequence.length - 2]
      break
    }
    case 'square': {
      const offset = Math.floor(Math.random() * 3)
      const len = Math.max(4, 5 - Math.floor(difficulty / 4))
      for (let i = 1; i <= len; i++) {
        sequence.push((i + offset) * (i + offset))
      }
      answer = (len + 1 + offset) * (len + 1 + offset)
      break
    }
    case 'alternating': {
      const start1 = Math.floor(Math.random() * 5) + 1
      const start2 = Math.floor(Math.random() * 5) + 10
      const step1 = Math.floor(Math.random() * 3) + 1
      const step2 = Math.floor(Math.random() * 3) + 1
      const len = 6
      for (let i = 0; i < len; i++) {
        if (i % 2 === 0) {
          sequence.push(start1 + step1 * (i / 2))
        } else {
          sequence.push(start2 + step2 * Math.floor(i / 2))
        }
      }
      const nextIdx = len
      if (nextIdx % 2 === 0) {
        answer = start1 + step1 * (nextIdx / 2)
      } else {
        answer = start2 + step2 * Math.floor(nextIdx / 2)
      }
      break
    }
    case 'polynomial': {
      const len = 5
      const a2 = Math.floor(Math.random() * 2) + 1
      const a1 = Math.floor(Math.random() * 5)
      const a0 = Math.floor(Math.random() * 3)
      for (let i = 1; i <= len; i++) {
        sequence.push(a2 * i * i + a1 * i + a0)
      }
      answer = a2 * (len + 1) * (len + 1) + a1 * (len + 1) + a0
      break
    }
  }

  // Generate distractors
  const optionsSet = new Set<number>()
  optionsSet.add(answer)
  while (optionsSet.size < 4) {
    const offset = Math.max(1, Math.floor(answer * 0.2))
    const distractor = answer + (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * offset) + 1)
    if (distractor !== answer && !sequence.includes(distractor)) {
      optionsSet.add(distractor)
    }
  }

  const options = Array.from(optionsSet).sort(() => Math.random() - 0.5)

  return {
    sequence,
    answer,
    options,
    patternType: type,
  }
}

export default function PatternRecognitionGame({ onGameComplete }: PatternRecognitionGameProps) {
  const { socket, localPlayer } = useGameStore()
  const [phase, setPhase] = useState<'countdown' | 'playing' | 'feedback' | 'complete'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [currentRound, setCurrentRound] = useState(0)
  const [round, setRound] = useState<PatternRound | null>(null)
  const [score, setScore] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | string | null>(null)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef(0)
  const roundTimeMsRef = useRef(0)
  const currentRoundRef = useRef(0)
  const scoreRef = useRef(0)
  const correctCountRef = useRef(0)

  const nextRound = useCallback((roundNum: number) => {
    const newRound = generatePattern(roundNum)
    setRound(newRound)
    setCurrentRound(roundNum)
    currentRoundRef.current = roundNum
    setSelectedOption(null)
    setIsCorrect(null)
    const now = Date.now()
    setRoundTimeMs(now)
    roundTimeMsRef.current = now
  }, [])

  // Countdown logic
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      const now = Date.now()
      startTimeRef.current = now
      // Use setTimeout to avoid calling setState synchronously in effect
      setTimeout(() => {
        setPhase('playing')
        nextRound(1)
      }, 0)
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, countdown, nextRound])

  // Timer during gameplay
  useEffect(() => {
    if (phase !== 'playing') return
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current)
    }, 100)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase])

  const handleSelect = useCallback((option: number | string) => {
    if (selectedOption !== null || !round) return
    setSelectedOption(option)
    const correct = option === round.answer
    setIsCorrect(correct)

    const timeTaken = Date.now() - roundTimeMsRef.current
    if (correct) {
      const timeBonus = Math.max(0, 100 - Math.floor(timeTaken / 100))
      const roundScore = 100 + timeBonus
      setScore((s) => {
        const newScore = s + roundScore
        scoreRef.current = newScore
        return newScore
      })
      setCorrectCount((c) => {
        const newCount = c + 1
        correctCountRef.current = newCount
        return newCount
      })
    }

    // Broadcast action
    if (socket) {
      socket.emit('game:action', {
        type: 'answer',
        gameId: 'pattern-recognition',
        playerId: localPlayer?.id,
        round: currentRoundRef.current,
        correct,
        answer: option,
        correctAnswer: round.answer,
      })
    }

    // Show feedback then proceed
    setTimeout(() => {
      if (currentRoundRef.current >= TOTAL_ROUNDS) {
        const totalTime = Date.now() - startTimeRef.current
        if (timerRef.current) clearInterval(timerRef.current)
        setPhase('complete')
        const accuracy = correctCountRef.current / TOTAL_ROUNDS
        onGameComplete(scoreRef.current, accuracy, totalTime)
      } else {
        nextRound(currentRoundRef.current + 1)
      }
    }, 1000)
  }, [round, selectedOption, socket, localPlayer, nextRound, onGameComplete])

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    return `${m}:${(s % 60).toString().padStart(2, '0')}`
  }

  const getPatternLabel = (type: PatternType) => {
    const labels: Record<PatternType, string> = {
      arithmetic: 'Arithmetic',
      geometric: 'Geometric',
      fibonacci: 'Fibonacci-like',
      square: 'Square Numbers',
      alternating: 'Alternating',
      polynomial: 'Polynomial',
    }
    return labels[type]
  }

  // Countdown screen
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
          <div className="text-8xl font-mono font-bold neon-text-purple" style={{ color: NEON_PURPLE }}>
            {countdown > 0 ? countdown : 'GO!'}
          </div>
          <p className="text-muted-foreground mt-4 text-lg">Pattern Recognition</p>
        </motion.div>
      </div>
    )
  }

  // Complete screen
  if (phase === 'complete') {
    const accuracy = correctCount / TOTAL_ROUNDS
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6"
        >
          <h2 className="text-3xl font-bold neon-text-purple" style={{ color: NEON_PURPLE }}>
            Game Complete!
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-card border-[#b44aff30]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Score</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_PURPLE }}>{score}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#b44aff30]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_PURPLE }}>
                  {Math.round(accuracy * 100)}%
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#b44aff30]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Time</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_PURPLE }}>
                  {formatTime(elapsedMs)}
                </p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    )
  }

  // Playing screen
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className="border-[#b44aff60] text-[#b44aff] font-mono text-sm"
          >
            Round {currentRound}/{TOTAL_ROUNDS}
          </Badge>
          <Badge
            variant="outline"
            className="border-[#b44aff40] text-[#b44aff]/70 font-mono text-xs"
          >
            {round ? getPatternLabel(round.patternType) : ''}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-muted-foreground font-mono text-sm">
            Score: <span style={{ color: NEON_PURPLE }} className="font-bold">{score}</span>
          </div>
          <div className="text-muted-foreground font-mono text-sm">
            {formatTime(elapsedMs)}
          </div>
        </div>
      </div>

      <Progress
        value={(currentRound / TOTAL_ROUNDS) * 100}
        className="h-2 bg-secondary [&>[data-slot=indicator]]:bg-[#b44aff]"
      />

      {/* Sequence Display */}
      {round && (
        <Card className="bg-card neon-border-purple border overflow-hidden">
          <CardContent className="p-6">
            <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">
              What comes next in the sequence?
            </p>
            <div className="flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
              {round.sequence.map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1, duration: 0.3 }}
                  className="flex items-center gap-2 sm:gap-4"
                >
                  <div
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg border-2 border-[#b44aff40] bg-[#b44aff10] flex items-center justify-center font-mono text-xl sm:text-2xl font-bold"
                    style={{ color: NEON_PURPLE }}
                  >
                    {item}
                  </div>
                  {idx < round.sequence.length && (
                    <span className="text-muted-foreground/40 text-lg hidden sm:inline">→</span>
                  )}
                </motion.div>
              ))}
              {/* Missing element */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: round.sequence.length * 0.1 + 0.2 }}
                className="flex items-center gap-2 sm:gap-4"
              >
                <span className="text-muted-foreground/40 text-lg hidden sm:inline">→</span>
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg border-2 border-dashed border-[#b44aff60] bg-[#b44aff08] flex items-center justify-center font-mono text-xl sm:text-2xl font-bold animate-pulse"
                  style={{ color: NEON_PURPLE }}
                >
                  ?
                </div>
              </motion.div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Options */}
      {round && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {round.options.map((option, idx) => {
            const isSelected = selectedOption === option
            const isCorrectOption = option === round.answer
            let borderColor = '#b44aff30'
            let bgColor = '#b44aff08'
            if (selectedOption !== null) {
              if (isSelected && isCorrectOption) {
                borderColor = '#39ff1460'
                bgColor = '#39ff1420'
              } else if (isSelected && !isCorrectOption) {
                borderColor = '#ff2d5560'
                bgColor = '#ff2d5520'
              } else if (isCorrectOption) {
                borderColor = '#39ff1460'
                bgColor = '#39ff1420'
              }
            }

            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
              >
                <Button
                  variant="outline"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelect(option)}
                  className="w-full h-16 sm:h-20 text-xl sm:text-2xl font-mono font-bold transition-all duration-200"
                  style={{
                    borderColor,
                    backgroundColor: bgColor,
                    color: selectedOption !== null && isCorrectOption && option === round.answer
                      ? '#39ff14'
                      : selectedOption !== null && isSelected && !isCorrectOption
                      ? '#ff2d55'
                      : NEON_PURPLE,
                  }}
                >
                  {option}
                  {selectedOption !== null && isCorrectOption && option === round.answer && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-2">✓</motion.span>
                  )}
                  {selectedOption !== null && isSelected && !isCorrectOption && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-2">✗</motion.span>
                  )}
                </Button>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Feedback */}
      <AnimatePresence>
        {isCorrect !== null && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="text-center"
          >
            <p
              className="text-lg font-bold"
              style={{ color: isCorrect ? '#39ff14' : '#ff2d55' }}
            >
              {isCorrect ? 'Correct!' : `Wrong! The answer was ${round?.answer}`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
