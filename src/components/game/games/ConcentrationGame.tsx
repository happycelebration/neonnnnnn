'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface ConcentrationGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

type GamePhase = 'countdown' | 'playing' | 'roundComplete' | 'complete'

interface CardData {
  id: number
  symbol: string
  isFlipped: boolean
  isMatched: boolean
}

const SYMBOL_SETS: string[][] = [
  // Round 1: 4x3 grid = 12 cards = 6 pairs
  ['🌟', '🔥', '💎', '🎯', '⚡', '🌊'],
  // Round 2: 4x4 grid = 16 cards = 8 pairs
  ['🌟', '🔥', '💎', '🎯', '⚡', '🌊', '🎪', '🔮'],
  // Round 3: 5x4 grid = 20 cards = 10 pairs
  ['🌟', '🔥', '💎', '🎯', '⚡', '🌊', '🎪', '🔮', '🦋', '🌙'],
  // Round 4: 6x4 grid = 24 cards = 12 pairs
  ['🌟', '🔥', '💎', '🎯', '⚡', '🌊', '🎪', '🔮', '🦋', '🌙', '❄️', '🍀'],
  // Round 5: 6x4 grid = 24 cards = 12 pairs (harder symbols)
  ['🧠', '💀', '🤖', '👽', '🎭', '🗝️', '🧩', '🏅', '🌈', '🎵', '🌸', '🍕'],
]

interface RoundConfig {
  cols: number
  rows: number
  symbolIndex: number
}

const ROUND_CONFIGS: RoundConfig[] = [
  { cols: 4, rows: 3, symbolIndex: 0 },
  { cols: 4, rows: 4, symbolIndex: 1 },
  { cols: 5, rows: 4, symbolIndex: 2 },
  { cols: 6, rows: 4, symbolIndex: 3 },
  { cols: 6, rows: 4, symbolIndex: 4 },
]

const MAX_ROUNDS = ROUND_CONFIGS.length

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function createCards(symbolSet: string[]): CardData[] {
  const pairs = [...symbolSet, ...symbolSet]
  const shuffled = shuffleArray(pairs)
  return shuffled.map((symbol, i) => ({
    id: i,
    symbol,
    isFlipped: false,
    isMatched: false,
  }))
}

export default function ConcentrationGame({ onGameComplete }: ConcentrationGameProps) {
  const socket = useGameStore((s) => s.socket)
  const localPlayer = useGameStore((s) => s.localPlayer)

  const [phase, setPhase] = useState<GamePhase>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [round, setRound] = useState(0)
  const [cards, setCards] = useState<CardData[]>([])
  const [flippedIds, setFlippedIds] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [matchCount, setMatchCount] = useState(0)
  const [totalPairs, setTotalPairs] = useState(0)
  const [score, setScore] = useState(0)
  const [totalAccuracy, setTotalAccuracy] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [isChecking, setIsChecking] = useState(false)
  const [comboCount, setComboCount] = useState(0)
  const [lastMatchTime, setLastMatchTime] = useState(0)

  const gameStartRef = useRef<number>(0)
  const roundStartRef = useRef<number>(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Broadcast game action
  const broadcastAction = useCallback(
    (action: string, data?: Record<string, unknown>) => {
      if (socket?.connected) {
        socket.emit('game:action', {
          game: 'concentration' as GameType,
          playerId: localPlayer?.id,
          action,
          data,
        })
      }
    },
    [socket, localPlayer]
  )

  // Handle round completion - declared before handleCardClick
  const handleRoundComplete = useCallback(
    (matches: number, totalMoves: number) => {
      // Accuracy: ideal moves vs actual moves
      const idealMoves = totalPairs
      const roundAccuracy = Math.min(1, idealMoves / totalMoves)

      // Score: matches * 20 + accuracy bonus + combo bonus + speed bonus
      const roundTime = Date.now() - roundStartRef.current
      const speedBonus = Math.max(0, 1 - roundTime / 60000) // 60s max for full bonus
      const roundScore = Math.round(
        matches * 20 + roundAccuracy * 50 + speedBonus * 30
      )

      const newScore = score + roundScore
      const newTotalAccuracy = totalAccuracy + roundAccuracy

      setScore(newScore)
      setTotalAccuracy(newTotalAccuracy)
      setPhase('roundComplete')

      broadcastAction('round-complete', {
        round,
        matches,
        moves: totalMoves,
        accuracy: Math.round(roundAccuracy * 100),
        roundScore,
      })

      setTimeout(() => {
        if (round + 1 >= MAX_ROUNDS) {
          const totalTime = Date.now() - gameStartRef.current
          setElapsedMs(totalTime)
          setPhase('complete')
          onGameComplete(
            newScore,
            Math.round((newTotalAccuracy / (round + 1)) * 100),
            totalTime
          )
        } else {
          setRound((r) => r + 1)
          setPhase('countdown')
          setCountdown(2)
        }
      }, 2500)
    },
    [totalPairs, score, totalAccuracy, round, broadcastAction, onGameComplete]
  )

  // Initialize round
  const initRound = useCallback(() => {
    const config = ROUND_CONFIGS[Math.min(round, ROUND_CONFIGS.length - 1)]
    const symbols = SYMBOL_SETS[config.symbolIndex]
    const newCards = createCards(symbols)
    setCards(newCards)
    setFlippedIds([])
    setMoves(0)
    setMatchCount(0)
    setTotalPairs(symbols.length)
    setIsChecking(false)
    setComboCount(0)
    setLastMatchTime(0)
    roundStartRef.current = Date.now()
    if (round === 0) {
      gameStartRef.current = Date.now()
    }
  }, [round])

  // Countdown logic
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      // Schedule state updates asynchronously to avoid cascading renders
      const t = setTimeout(() => {
        initRound()
        setPhase('playing')
      }, 0)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, countdown, initRound])

  // Timer
  useEffect(() => {
    if (phase !== 'playing') return
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - gameStartRef.current)
    }, 100)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase])

  // Handle card click
  const handleCardClick = useCallback(
    (cardId: number) => {
      if (phase !== 'playing') return
      if (isChecking) return
      if (flippedIds.length >= 2) return

      const card = cards.find((c) => c.id === cardId)
      if (!card || card.isFlipped || card.isMatched) return
      if (flippedIds.includes(cardId)) return

      const newFlipped = [...flippedIds, cardId]
      setFlippedIds(newFlipped)

      // Update card flip state
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, isFlipped: true } : c))
      )

      broadcastAction('card-flip', { cardId })

      // Check for match when two cards are flipped
      if (newFlipped.length === 2) {
        setMoves((m) => m + 1)
        setIsChecking(true)

        const [firstId, secondId] = newFlipped
        const firstCard = cards.find((c) => c.id === firstId)!
        const secondCard = cards.find((c) => c.id === secondId)!

        if (firstCard.symbol === secondCard.symbol) {
          // Match!
          const now = Date.now()
          const isCombo = lastMatchTime > 0 && now - lastMatchTime < 5000
          const newCombo = isCombo ? comboCount + 1 : 1
          setComboCount(newCombo)
          setLastMatchTime(now)
          const newMatchCount = matchCount + 1
          setMatchCount(newMatchCount)

          setTimeout(() => {
            setCards((prev) =>
              prev.map((c) =>
                c.id === firstId || c.id === secondId
                  ? { ...c, isMatched: true }
                  : c
              )
            )
            setFlippedIds([])
            setIsChecking(false)

            broadcastAction('card-match', {
              symbol: firstCard.symbol,
              combo: newCombo,
            })

            // Check if round is complete
            if (newMatchCount >= totalPairs) {
              handleRoundComplete(newMatchCount, moves + 1)
            }
          }, 500)
        } else {
          // No match
          setComboCount(0)
          setTimeout(() => {
            setCards((prev) =>
              prev.map((c) =>
                c.id === firstId || c.id === secondId
                  ? { ...c, isFlipped: false }
                  : c
              )
            )
            setFlippedIds([])
            setIsChecking(false)
          }, 800)
        }
      }
    },
    [phase, isChecking, flippedIds, cards, moves, matchCount, totalPairs, comboCount, lastMatchTime, broadcastAction, handleRoundComplete]
  )

  const config = ROUND_CONFIGS[Math.min(round, ROUND_CONFIGS.length - 1)]
  const matchProgress = totalPairs > 0 ? (matchCount / totalPairs) * 100 : 0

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
              className="text-8xl font-mono font-bold neon-text-pink text-neon-pink"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
            <p className="text-muted-foreground text-lg">
              {round === 0
                ? 'Find all matching pairs!'
                : `Round ${round + 1} - ${ROUND_CONFIGS[Math.min(round + 1, ROUND_CONFIGS.length - 1)].cols}x${ROUND_CONFIGS[Math.min(round + 1, ROUND_CONFIGS.length - 1)].rows} grid`}
            </p>
          </div>
        )

      case 'playing':
      case 'roundComplete':
        return (
          <div className="flex flex-col items-center gap-3">
            {/* Status bar */}
            <div className="flex items-center gap-2 w-full flex-wrap">
              <Badge variant="outline" className="neon-border-pink text-neon-pink font-mono text-xs">
                Round {round + 1}/{MAX_ROUNDS}
              </Badge>
              <Badge variant="secondary" className="font-mono text-xs">
                Moves: {moves}
              </Badge>
              <Badge variant="secondary" className="font-mono text-xs">
                Matches: {matchCount}/{totalPairs}
              </Badge>
              {comboCount > 1 && (
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="inline-flex"
                >
                  <Badge className="bg-neon-yellow/20 text-neon-yellow border-neon-yellow/40 font-mono text-xs">
                    🔥 x{comboCount} Combo!
                  </Badge>
                </motion.div>
              )}
            </div>

            {/* Progress */}
            <div className="w-full">
              <Progress value={matchProgress} className="h-1.5 bg-muted" />
            </div>

            {/* Card grid */}
            <div
              className="grid gap-1.5 sm:gap-2 w-full"
              style={{
                gridTemplateColumns: `repeat(${config.cols}, 1fr)`,
              }}
            >
              {cards.map((card) => {
                const isFlippedOrMatched = card.isFlipped || card.isMatched
                return (
                  <motion.button
                    key={card.id}
                    className="game-cell aspect-square rounded-lg border-2 flex items-center justify-center select-none"
                    onClick={() => handleCardClick(card.id)}
                    disabled={isChecking || card.isMatched || card.isFlipped}
                    whileHover={!isFlippedOrMatched ? { scale: 1.05 } : {}}
                    whileTap={!isFlippedOrMatched ? { scale: 0.95 } : {}}
                    aria-label={isFlippedOrMatched ? `Card: ${card.symbol}` : 'Hidden card'}
                  >
                    <AnimatePresence mode="wait">
                      {isFlippedOrMatched ? (
                        <motion.div
                          key="front"
                          initial={{ rotateY: 90, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={{ rotateY: -90, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className={`
                            w-full h-full flex items-center justify-center rounded-md
                            ${card.isMatched
                              ? 'bg-neon-green/20 border-neon-green/50 neon-glow-green'
                              : 'bg-neon-pink/15 border-neon-pink/40'
                            }
                            border-2
                          `}
                        >
                          <span className="text-xl sm:text-2xl md:text-3xl">
                            {card.symbol}
                          </span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="back"
                          initial={{ rotateY: -90, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={{ rotateY: 90, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="w-full h-full flex items-center justify-center rounded-md bg-muted/20 border-border/40 border-2 hover:bg-muted/30 hover:border-border/60"
                        >
                          <span className="text-neon-pink/30 text-lg font-mono">?</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.button>
                )
              })}
            </div>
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
              🃏
            </motion.div>
            <h2 className="text-2xl font-bold neon-text-pink text-neon-pink">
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
                  {Math.round((totalAccuracy / MAX_ROUNDS) * 100)}%
                </span>
                <span className="text-xs text-muted-foreground">Accuracy</span>
              </div>
              <div className="flex flex-col">
                <span className="text-3xl font-mono font-bold text-neon-purple">
                  {(elapsedMs / 1000).toFixed(1)}s
                </span>
                <span className="text-xs text-muted-foreground">Time</span>
              </div>
            </div>
            <Badge variant="outline" className="neon-border-pink text-neon-pink text-sm">
              {MAX_ROUNDS} rounds completed
            </Badge>
          </motion.div>
        )
    }
  }

  return (
    <Card className="bg-card border-border/50 w-full max-w-lg mx-auto">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-mono neon-text-pink text-neon-pink flex items-center gap-2">
            🃏 Concentration
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              Score: {score}
            </Badge>
            {phase === 'playing' && (
              <Badge variant="secondary" className="font-mono text-xs">
                {Math.round(elapsedMs / 1000)}s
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
