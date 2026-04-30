'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface GyulHapGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

const NEON_GREEN = '#39ff14'

const SHAPES = ['circle', 'triangle', 'square'] as const
const COLORS = ['#00f0ff', '#ff2d95', '#ffe600'] as const
const COLOR_NAMES = ['Cyan', 'Pink', 'Yellow'] as const
const COUNTS = [1, 2, 3] as const

type Shape = typeof SHAPES[number]
type ColorIdx = 0 | 1 | 2
type Count = typeof COUNTS[number]

interface CardData {
  id: number
  shape: Shape
  colorIdx: ColorIdx
  count: Count
}

function isValidSet(a: CardData, b: CardData, c: CardData): boolean {
  const shapeSet = new Set([a.shape, b.shape, c.shape])
  const colorSet = new Set([a.colorIdx, b.colorIdx, c.colorIdx])
  const countSet = new Set([a.count, b.count, c.count])
  const validFeature = (s: Set<unknown>) => s.size === 1 || s.size === 3
  return validFeature(shapeSet) && validFeature(colorSet) && validFeature(countSet)
}

function generateAllCards(): CardData[] {
  const cards: CardData[] = []
  let id = 0
  for (const shape of SHAPES) {
    for (let colorIdx = 0; colorIdx < COLORS.length; colorIdx++) {
      for (const count of COUNTS) {
        cards.push({ id: id++, shape, colorIdx: colorIdx as ColorIdx, count })
      }
    }
  }
  return cards
}

function findAllSets(board: CardData[]): [number, number, number][] {
  const sets: [number, number, number][] = []
  for (let i = 0; i < board.length; i++) {
    for (let j = i + 1; j < board.length; j++) {
      for (let k = j + 1; k < board.length; k++) {
        if (isValidSet(board[i], board[j], board[k])) {
          sets.push([i, j, k])
        }
      }
    }
  }
  return sets
}

function generateBoard(round: number): { board: CardData[]; totalSets: number } {
  const allCards = generateAllCards()
  let attempts = 0

  while (attempts < 100) {
    const shuffled = [...allCards].sort(() => Math.random() - 0.5)
    const board = shuffled.slice(0, 9)
    const sets = findAllSets(board)
    if (sets.length > 0) {
      if (round <= 2 || sets.length <= Math.max(2, 5 - Math.floor(round / 2))) {
        return { board, totalSets: sets.length }
      }
      if (round <= 4) {
        return { board, totalSets: sets.length }
      }
    }
    attempts++
  }

  const fallback: CardData[] = []
  for (let i = 0; i < 9; i++) {
    fallback.push({
      id: i,
      shape: SHAPES[i % 3],
      colorIdx: (Math.floor(i / 3) % 3) as ColorIdx,
      count: COUNTS[i % 3],
    })
  }
  return { board: fallback, totalSets: findAllSets(fallback).length }
}

function ShapeRenderer({ shape, color, count }: { shape: Shape; color: string; count: Count }) {
  const renderShape = (shapeType: Shape) => {
    switch (shapeType) {
      case 'circle':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8 sm:w-10 sm:h-10">
            <circle cx="20" cy="20" r="16" fill="none" stroke={color} strokeWidth="2.5" />
          </svg>
        )
      case 'triangle':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8 sm:w-10 sm:h-10">
            <polygon points="20,4 36,36 4,36" fill="none" stroke={color} strokeWidth="2.5" />
          </svg>
        )
      case 'square':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8 sm:w-10 sm:h-10">
            <rect x="6" y="6" width="28" height="28" fill="none" stroke={color} strokeWidth="2.5" />
          </svg>
        )
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex gap-0.5 flex-wrap justify-center">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i}>{renderShape(shape)}</div>
        ))}
      </div>
    </div>
  )
}

const TOTAL_ROUNDS = 3

export default function GyulHapGame({ onGameComplete }: GyulHapGameProps) {
  const { socket, localPlayer } = useGameStore()

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'complete'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [round, setRound] = useState(1)
  const [board, setBoard] = useState<CardData[]>([])
  const [totalSets, setTotalSets] = useState(0)
  const [selectedCards, setSelectedCards] = useState<Set<number>>(new Set())
  const [foundSets, setFoundSets] = useState<[number, number, number][]>([])
  const [score, setScore] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [correctAttempts, setCorrectAttempts] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong' | 'duplicate'; message: string } | null>(null)
  const [finalAccuracy, setFinalAccuracy] = useState(0)

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef(0)
  const roundStartTimeRef = useRef(0)
  const scoreRef = useRef(0)
  const attemptsRef = useRef(0)
  const correctAttemptsRef = useRef(0)

  const initBoard = useCallback((roundNum: number) => {
    const { board: newBoard, totalSets: sets } = generateBoard(roundNum)
    setBoard(newBoard)
    setTotalSets(sets)
  }, [])

  // Countdown
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      const now = Date.now()
      startTimeRef.current = now
      roundStartTimeRef.current = now
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        initBoard(1)
        setPhase('playing')
      }, 0)
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, countdown, initBoard])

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

  const finishGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    const totalTime = Date.now() - startTimeRef.current
    const accuracy = attemptsRef.current > 0 ? correctAttemptsRef.current / attemptsRef.current : 0
    setFinalAccuracy(accuracy)
    setPhase('complete')
    onGameComplete(scoreRef.current, accuracy, totalTime)
  }, [onGameComplete])

  const nextRound = useCallback(() => {
    const nextRoundNum = round + 1
    if (nextRoundNum > TOTAL_ROUNDS) {
      finishGame()
      return
    }
    setRound(nextRoundNum)
    setSelectedCards(new Set())
    setFoundSets([])
    setFeedback(null)
    roundStartTimeRef.current = Date.now()
    initBoard(nextRoundNum)
  }, [round, finishGame, initBoard])

  const handleCardClick = useCallback((cardId: number) => {
    if (phase !== 'playing') return
    setSelectedCards((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) {
        next.delete(cardId)
      } else if (next.size < 3) {
        next.add(cardId)
      }
      return next
    })
  }, [phase])

  const handleSubmitSet = useCallback(() => {
    if (selectedCards.size !== 3) return

    const indices = Array.from(selectedCards).sort((a, b) => a - b) as [number, number, number]
    setAttempts((a) => {
      attemptsRef.current = a + 1
      return a + 1
    })

    const isDuplicate = foundSets.some(
      (s) => s[0] === indices[0] && s[1] === indices[1] && s[2] === indices[2]
    )

    if (isDuplicate) {
      setFeedback({ type: 'duplicate', message: 'Already found this set!' })
      setSelectedCards(new Set())
      return
    }

    const cards = indices.map((i) => board[i])
    const isValid = isValidSet(cards[0], cards[1], cards[2])

    if (isValid) {
      const timeTaken = Date.now() - roundStartTimeRef.current
      const timeBonus = Math.max(0, 200 - Math.floor(timeTaken / 50))
      const roundScore = 300 + timeBonus
      setScore((s) => {
        scoreRef.current = s + roundScore
        return s + roundScore
      })
      setCorrectAttempts((c) => {
        correctAttemptsRef.current = c + 1
        return c + 1
      })
      setFoundSets((prev) => [...prev, indices])
      setFeedback({ type: 'correct', message: `Valid set! +${roundScore} points` })

      if (socket) {
        socket.emit('game:action', {
          type: 'set-found',
          gameId: 'gyul-hap',
          playerId: localPlayer?.id,
          cards: indices,
          round,
          score: roundScore,
        })
      }

      // Check if all sets found
      const newFoundCount = foundSets.length + 1
      if (newFoundCount >= totalSets) {
        setTimeout(() => nextRound(), 1500)
      }
    } else {
      setScore((s) => {
        const newScore = Math.max(0, s - 50)
        scoreRef.current = newScore
        return newScore
      })
      setFeedback({ type: 'wrong', message: 'Not a valid set! -50 points' })
    }

    setSelectedCards(new Set())
    setTimeout(() => setFeedback(null), 1500)
  }, [selectedCards, board, foundSets, totalSets, socket, localPlayer, round, nextRound])

  const handleNoMoreSets = useCallback(() => {
    if (foundSets.length >= totalSets) {
      setFeedback({ type: 'correct', message: 'Correct! No more sets remain.' })
      setTimeout(() => nextRound(), 1500)
    } else {
      setFeedback({ type: 'wrong', message: `There are still ${totalSets - foundSets.length} set(s) to find!` })
      setScore((s) => {
        const newScore = Math.max(0, s - 100)
        scoreRef.current = newScore
        return newScore
      })
      setTimeout(() => setFeedback(null), 1500)
    }
  }, [foundSets, totalSets, nextRound])

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    return `${m}:${(s % 60).toString().padStart(2, '0')}`
  }

  const isCardInFoundSet = (cardIdx: number) => {
    return foundSets.some((s) => s.includes(cardIdx))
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
          <div className="text-8xl font-mono font-bold neon-text-green" style={{ color: NEON_GREEN }}>
            {countdown > 0 ? countdown : 'GO!'}
          </div>
          <p className="text-muted-foreground mt-4 text-lg">Gyul! Hap!</p>
          <p className="text-muted-foreground/60 text-sm mt-1">Find sets where each feature is all-same or all-different</p>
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
          <h2 className="text-3xl font-bold neon-text-green" style={{ color: NEON_GREEN }}>
            Game Complete!
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-card border-[#39ff1430]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Score</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_GREEN }}>{score}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#39ff1430]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_GREEN }}>
                  {Math.round(finalAccuracy * 100)}%
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#39ff1430]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Time</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_GREEN }}>
                  {formatTime(elapsedMs)}
                </p>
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
          <Badge variant="outline" className="border-[#39ff1460] text-[#39ff14] font-mono text-sm">
            Round {round}/{TOTAL_ROUNDS}
          </Badge>
          <Badge variant="outline" className="border-[#39ff1440] text-[#39ff14]/70 font-mono text-xs">
            Sets: {foundSets.length}/{totalSets}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-muted-foreground font-mono text-sm">
            Score: <span style={{ color: NEON_GREEN }} className="font-bold">{score}</span>
          </div>
          <div className="text-muted-foreground font-mono text-sm">
            {formatTime(elapsedMs)}
          </div>
        </div>
      </div>

      {/* 3x3 Card Grid */}
      <Card className="bg-card neon-border-green border overflow-hidden">
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {board.map((card, idx) => {
              const isSelected = selectedCards.has(idx)
              const isFound = isCardInFoundSet(idx)
              const borderColor = isSelected
                ? NEON_GREEN
                : isFound
                ? '#39ff1460'
                : '#39ff1420'
              const bgColor = isSelected
                ? '#39ff1420'
                : isFound
                ? '#39ff1410'
                : '#39ff1408'

              return (
                <motion.button
                  key={card.id}
                  onClick={() => handleCardClick(idx)}
                  className="aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-2 transition-all duration-200 game-cell"
                  style={{
                    borderColor,
                    backgroundColor: bgColor,
                    boxShadow: isSelected ? '0 0 15px #39ff1440, 0 0 30px #39ff1420' : 'none',
                  }}
                  whileTap={{ scale: 0.95 }}
                  animate={isSelected ? { scale: [1, 1.03, 1] } : {}}
                  transition={{ duration: 0.3 }}
                >
                  <ShapeRenderer
                    shape={card.shape}
                    color={COLORS[card.colorIdx]}
                    count={card.count}
                  />
                  <span
                    className="text-[10px] mt-1 font-mono opacity-60"
                    style={{ color: COLORS[card.colorIdx] }}
                  >
                    {COLOR_NAMES[card.colorIdx]}
                  </span>
                </motion.button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-center gap-3">
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            variant="outline"
            onClick={handleSubmitSet}
            disabled={selectedCards.size !== 3}
            className="h-12 px-6 font-mono font-bold transition-all duration-200"
            style={{
              borderColor: selectedCards.size === 3 ? '#39ff1460' : '#39ff1420',
              backgroundColor: selectedCards.size === 3 ? '#39ff1420' : '#39ff1408',
              color: NEON_GREEN,
            }}
          >
            Hap! (Submit Set)
          </Button>
        </motion.div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            variant="outline"
            onClick={handleNoMoreSets}
            className="h-12 px-6 font-mono font-bold transition-all duration-200"
            style={{
              borderColor: '#ff2d9540',
              backgroundColor: '#ff2d9508',
              color: '#ff2d95',
            }}
          >
            Gyul! (No More Sets)
          </Button>
        </motion.div>
      </div>

      {/* Selected indicator */}
      <div className="text-center text-muted-foreground text-sm font-mono">
        Selected: {selectedCards.size}/3 cards
      </div>

      {/* Feedback */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="text-center"
          >
            <p
              className="text-lg font-bold"
              style={{
                color: feedback.type === 'correct' ? '#39ff14' : feedback.type === 'wrong' ? '#ff2d55' : '#ffe600',
              }}
            >
              {feedback.message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rules hint */}
      <div className="text-center text-muted-foreground/50 text-xs">
        A valid set: for each feature (shape, color, count), all 3 are the same OR all 3 are different
      </div>
    </div>
  )
}
