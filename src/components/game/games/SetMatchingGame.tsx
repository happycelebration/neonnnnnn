'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface SetMatchingGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

const NEON_YELLOW = '#ffe600'

const SHAPES = ['diamond', 'squiggle', 'oval'] as const
const FILLS = ['solid', 'striped', 'outline'] as const
const SHAPE_COLORS = ['#00f0ff', '#ff2d95', '#b44aff'] as const
const COLOR_LABELS = ['Cyan', 'Pink', 'Purple'] as const

type Shape = typeof SHAPES[number]
type Fill = typeof FILLS[number]
type ShapeColor = 0 | 1 | 2

interface SetCard {
  id: number
  shape: Shape
  fill: Fill
  colorIdx: ShapeColor
}

function isValidSetMatch(a: SetCard, b: SetCard, c: SetCard): boolean {
  const shapeSet = new Set([a.shape, b.shape, c.shape])
  const fillSet = new Set([a.fill, b.fill, c.fill])
  const colorSet = new Set([a.colorIdx, b.colorIdx, c.colorIdx])
  const validFeature = (s: Set<unknown>) => s.size === 1 || s.size === 3
  return validFeature(shapeSet) && validFeature(fillSet) && validFeature(colorSet)
}

function generateAllSetCards(): SetCard[] {
  const cards: SetCard[] = []
  let id = 0
  for (const shape of SHAPES) {
    for (const fill of FILLS) {
      for (let colorIdx = 0; colorIdx < SHAPE_COLORS.length; colorIdx++) {
        cards.push({ id: id++, shape, fill, colorIdx: colorIdx as ShapeColor })
      }
    }
  }
  return cards
}

function findAllSetsInBoard(board: SetCard[]): [number, number, number][] {
  const sets: [number, number, number][] = []
  for (let i = 0; i < board.length; i++) {
    for (let j = i + 1; j < board.length; j++) {
      for (let k = j + 1; k < board.length; k++) {
        if (isValidSetMatch(board[i], board[j], board[k])) {
          sets.push([i, j, k])
        }
      }
    }
  }
  return sets
}

function generateSetBoard(round: number): { board: SetCard[]; totalSets: number } {
  const allCards = generateAllSetCards()
  let attempts = 0

  while (attempts < 200) {
    const shuffled = [...allCards].sort(() => Math.random() - 0.5)
    const boardSize = round <= 2 ? 9 : 12
    const board = shuffled.slice(0, boardSize)
    const sets = findAllSetsInBoard(board)
    if (sets.length > 0) {
      return { board, totalSets: sets.length }
    }
    attempts++
  }

  const fallback: SetCard[] = []
  for (let i = 0; i < 9; i++) {
    fallback.push({
      id: i,
      shape: SHAPES[i % 3],
      fill: FILLS[Math.floor(i / 3) % 3],
      colorIdx: (i % 3) as ShapeColor,
    })
  }
  return { board: fallback, totalSets: findAllSetsInBoard(fallback).length }
}

function SetShapeRenderer({ shape, fill, color }: { shape: Shape; fill: Fill; color: string }) {
  const getFillAttr = () => {
    switch (fill) {
      case 'solid':
        return color
      case 'outline':
        return 'none'
      case 'striped':
        return `url(#stripes-${color.replace('#', '')})`
    }
  }

  const renderShape = () => {
    const fillAttr = getFillAttr()
    const strokeColor = color
    const sw = 2.5

    switch (shape) {
      case 'diamond':
        return <polygon points="25,2 48,25 25,48 2,25" fill={fillAttr} stroke={strokeColor} strokeWidth={sw} />
      case 'squiggle':
        return (
          <path
            d="M10,8 Q18,2 25,10 Q32,18 40,10 Q42,8 40,15 Q38,22 40,40 Q32,48 25,40 Q18,32 10,40 Q8,42 10,35 Q12,28 10,8 Z"
            fill={fillAttr}
            stroke={strokeColor}
            strokeWidth={sw}
          />
        )
      case 'oval':
        return <ellipse cx="25" cy="25" rx="20" ry="12" fill={fillAttr} stroke={strokeColor} strokeWidth={sw} />
    }
  }

  return (
    <svg viewBox="0 0 50 50" className="w-10 h-10 sm:w-12 sm:h-12">
      {fill === 'striped' && (
        <defs>
          <pattern id={`stripes-${color.replace('#', '')}`} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="2" />
          </pattern>
        </defs>
      )}
      {renderShape()}
    </svg>
  )
}

const TIME_LIMIT_S = 60
const TOTAL_ROUNDS = 3

export default function SetMatchingGame({ onGameComplete }: SetMatchingGameProps) {
  const { socket, localPlayer } = useGameStore()

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'complete'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [round, setRound] = useState(1)
  const [board, setBoard] = useState<SetCard[]>([])
  const [totalSets, setTotalSets] = useState(0)
  const [selectedCards, setSelectedCards] = useState<Set<number>>(new Set())
  const [foundSets, setFoundSets] = useState<[number, number, number][]>([])
  const [score, setScore] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [correctAttempts, setCorrectAttempts] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [roundTimeLeft, setRoundTimeLeft] = useState(TIME_LIMIT_S)
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong' | 'duplicate' | 'time'; message: string } | null>(null)
  const [finalAccuracy, setFinalAccuracy] = useState(0)

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const roundTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef(0)
  const scoreRef = useRef(0)
  const attemptsRef = useRef(0)
  const correctAttemptsRef = useRef(0)

  const initBoard = useCallback((roundNum: number) => {
    const { board: newBoard, totalSets: sets } = generateSetBoard(roundNum)
    setBoard(newBoard)
    setTotalSets(sets)
  }, [])

  const finishGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    const totalTime = Date.now() - startTimeRef.current
    const accuracy = attemptsRef.current > 0 ? correctAttemptsRef.current / attemptsRef.current : 0
    setFinalAccuracy(accuracy)
    setPhase('complete')
    onGameComplete(scoreRef.current, accuracy, totalTime)
  }, [onGameComplete])

  const nextRound = useCallback((currentRound: number, currentFoundSets: number, currentTotalSets: number) => {
    const nextRoundNum = currentRound + 1
    if (nextRoundNum > TOTAL_ROUNDS) {
      finishGame()
      return
    }
    setRound(nextRoundNum)
    setSelectedCards(new Set())
    setFoundSets([])
    setFeedback(null)
    setRoundTimeLeft(TIME_LIMIT_S)
    initBoard(nextRoundNum)
  }, [finishGame, initBoard])

  // Countdown
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      startTimeRef.current = Date.now()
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

  // Main timer
  useEffect(() => {
    if (phase !== 'playing') return
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current)
    }, 100)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase])

  // Round countdown timer
  useEffect(() => {
    if (phase !== 'playing') return
    roundTimerRef.current = setInterval(() => {
      setRoundTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(roundTimerRef.current!)
          setTimeout(() => {
            nextRound(round, foundSets.length, totalSets)
          }, 0)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (roundTimerRef.current) clearInterval(roundTimerRef.current)
    }
  }, [phase, round])

  const handleCardClick = useCallback((cardIdx: number) => {
    if (phase !== 'playing') return
    setSelectedCards((prev) => {
      const next = new Set(prev)
      if (next.has(cardIdx)) {
        next.delete(cardIdx)
      } else if (next.size < 3) {
        next.add(cardIdx)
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
    const isValid = isValidSetMatch(cards[0], cards[1], cards[2])

    if (isValid) {
      const timeBonus = Math.max(0, roundTimeLeft * 5)
      const roundScore = 200 + timeBonus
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
          gameId: 'set-matching',
          playerId: localPlayer?.id,
          cards: indices,
          round,
          score: roundScore,
        })
      }

      // Auto-advance if all sets found
      if (foundSets.length + 1 >= totalSets) {
        if (roundTimerRef.current) clearInterval(roundTimerRef.current)
        setTimeout(() => nextRound(round, foundSets.length + 1, totalSets), 1500)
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
  }, [selectedCards, board, foundSets, roundTimeLeft, totalSets, socket, localPlayer, round, nextRound])

  const handleNoMoreSets = useCallback(() => {
    if (foundSets.length >= totalSets) {
      setFeedback({ type: 'correct', message: 'Correct! No more sets remain.' })
      if (roundTimerRef.current) clearInterval(roundTimerRef.current)
      setTimeout(() => nextRound(round, foundSets.length, totalSets), 1500)
    } else {
      setFeedback({ type: 'wrong', message: `There are still ${totalSets - foundSets.length} set(s) to find! -100 points` })
      setScore((s) => {
        const newScore = Math.max(0, s - 100)
        scoreRef.current = newScore
        return newScore
      })
      setTimeout(() => setFeedback(null), 1500)
    }
  }, [foundSets, totalSets, nextRound, round])

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    return `${m}:${(s % 60).toString().padStart(2, '0')}`
  }

  const isCardInFoundSet = (cardIdx: number) => {
    return foundSets.some((s) => s.includes(cardIdx))
  }

  const gridCols = board.length <= 9 ? 'grid-cols-3' : 'grid-cols-4'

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
          <div className="text-8xl font-mono font-bold neon-text-yellow" style={{ color: NEON_YELLOW }}>
            {countdown > 0 ? countdown : 'GO!'}
          </div>
          <p className="text-muted-foreground mt-4 text-lg">Set Matching</p>
          <p className="text-muted-foreground/60 text-sm mt-1">Find sets where shape, fill & color are all-same or all-different</p>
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
          <h2 className="text-3xl font-bold neon-text-yellow" style={{ color: NEON_YELLOW }}>
            Game Complete!
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-card border-[#ffe60030]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Score</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_YELLOW }}>{score}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#ffe60030]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_YELLOW }}>
                  {Math.round(finalAccuracy * 100)}%
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card border-[#ffe60030]">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">Time</p>
                <p className="text-2xl font-mono font-bold" style={{ color: NEON_YELLOW }}>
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
  const timePercent = (roundTimeLeft / TIME_LIMIT_S) * 100
  const isTimeLow = roundTimeLeft <= 10

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-[#ffe60060] text-[#ffe600] font-mono text-sm">
            Round {round}/{TOTAL_ROUNDS}
          </Badge>
          <Badge variant="outline" className="border-[#ffe60040] text-[#ffe600]/70 font-mono text-xs">
            Sets: {foundSets.length}/{totalSets}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-muted-foreground font-mono text-sm">
            Score: <span style={{ color: NEON_YELLOW }} className="font-bold">{score}</span>
          </div>
          <div
            className={`font-mono text-sm font-bold ${isTimeLow ? 'timer-pulse' : ''}`}
            style={{ color: isTimeLow ? '#ff2d55' : NEON_YELLOW }}
          >
            {roundTimeLeft}s
          </div>
        </div>
      </div>

      {/* Timer bar */}
      <Progress
        value={timePercent}
        className="h-2 bg-secondary [&>[data-slot=indicator]]:bg-[#ffe600]"
      />

      {/* Card Grid */}
      <Card className="bg-card neon-border-yellow border overflow-hidden">
        <CardContent className="p-4 sm:p-6">
          <div className={`grid ${gridCols} gap-2 sm:gap-3`}>
            {board.map((card, idx) => {
              const isSelected = selectedCards.has(idx)
              const isFound = isCardInFoundSet(idx)
              const cardColor = SHAPE_COLORS[card.colorIdx]
              const borderColor = isSelected
                ? NEON_YELLOW
                : isFound
                ? '#ffe60060'
                : '#ffe60020'
              const bgColor = isSelected
                ? '#ffe60020'
                : isFound
                ? '#ffe60010'
                : '#ffe60008'

              return (
                <motion.button
                  key={card.id}
                  onClick={() => handleCardClick(idx)}
                  className="aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-2 transition-all duration-200 game-cell"
                  style={{
                    borderColor,
                    backgroundColor: bgColor,
                    boxShadow: isSelected ? '0 0 15px #ffe60040, 0 0 30px #ffe60020' : 'none',
                  }}
                  whileTap={{ scale: 0.95 }}
                  animate={isSelected ? { scale: [1, 1.03, 1] } : {}}
                  transition={{ duration: 0.3 }}
                >
                  <SetShapeRenderer shape={card.shape} fill={card.fill} color={cardColor} />
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[9px] font-mono opacity-50" style={{ color: cardColor }}>
                      {card.shape.slice(0, 3)}
                    </span>
                    <span className="text-[9px] font-mono opacity-50" style={{ color: cardColor }}>
                      {card.fill.slice(0, 3)}
                    </span>
                  </div>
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
              borderColor: selectedCards.size === 3 ? '#ffe60060' : '#ffe60020',
              backgroundColor: selectedCards.size === 3 ? '#ffe60020' : '#ffe60008',
              color: NEON_YELLOW,
            }}
          >
            Submit Set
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
              color: '#ff2d55',
            }}
          >
            No More Sets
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
                color: feedback.type === 'correct' ? '#39ff14' : feedback.type === 'wrong' ? '#ff2d55' : feedback.type === 'time' ? '#ff2d55' : '#ffe600',
              }}
            >
              {feedback.message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rules hint */}
      <div className="text-center text-muted-foreground/50 text-xs">
        A valid set: for each feature (shape, fill, color), all 3 are the same OR all 3 are different
      </div>
    </div>
  )
}
