'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

interface MemoryMatrixGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

type GamePhase = 'countdown' | 'showing' | 'recall' | 'feedback' | 'complete'

interface RoundConfig {
  gridSize: number
  highlightCount: number
  showDuration: number
}

const ROUND_CONFIGS: RoundConfig[] = [
  { gridSize: 4, highlightCount: 4, showDuration: 3000 },
  { gridSize: 4, highlightCount: 5, showDuration: 3000 },
  { gridSize: 4, highlightCount: 6, showDuration: 2500 },
  { gridSize: 5, highlightCount: 7, showDuration: 2500 },
  { gridSize: 5, highlightCount: 8, showDuration: 2500 },
  { gridSize: 5, highlightCount: 9, showDuration: 2000 },
  { gridSize: 6, highlightCount: 10, showDuration: 2000 },
  { gridSize: 6, highlightCount: 12, showDuration: 2000 },
  { gridSize: 6, highlightCount: 14, showDuration: 2000 },
  { gridSize: 6, highlightCount: 16, showDuration: 2000 },
]

const MAX_ROUNDS = ROUND_CONFIGS.length

function generatePattern(gridSize: number, count: number): Set<number> {
  const total = gridSize * gridSize
  const cells = new Set<number>()
  while (cells.size < Math.min(count, total)) {
    cells.add(Math.floor(Math.random() * total))
  }
  return cells
}

export default function MemoryMatrixGame({ onGameComplete }: MemoryMatrixGameProps) {
  const socket = useGameStore((s) => s.socket)
  const localPlayer = useGameStore((s) => s.localPlayer)

  const [phase, setPhase] = useState<GamePhase>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [round, setRound] = useState(0)
  const [pattern, setPattern] = useState<Set<number>>(new Set())
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [score, setScore] = useState(0)
  const [totalAccuracy, setTotalAccuracy] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [roundStartTime, setRoundStartTime] = useState(0)
  const [showProgress, setShowProgress] = useState(100)
  const [feedbackCorrect, setFeedbackCorrect] = useState<Set<number>>(new Set())
  const [feedbackMissed, setFeedbackMissed] = useState<Set<number>>(new Set())
  const [feedbackWrong, setFeedbackWrong] = useState<Set<number>>(new Set())

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const showTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const gameStartRef = useRef<number>(0)

  // Broadcast game action
  const broadcastAction = useCallback(
    (action: string, data?: Record<string, unknown>) => {
      if (socket?.connected) {
        socket.emit('game:action', {
          game: 'memory-matrix' as GameType,
          playerId: localPlayer?.id,
          action,
          data,
        })
      }
    },
    [socket, localPlayer]
  )

  // Start round - declared before the effect that uses it
  const startRound = useCallback(() => {
    const config = ROUND_CONFIGS[round]
    const newPattern = generatePattern(config.gridSize, config.highlightCount)
    setPattern(newPattern)
    setSelected(new Set())
    setFeedbackCorrect(new Set())
    setFeedbackMissed(new Set())
    setFeedbackWrong(new Set())
    setShowProgress(100)
    if (round === 0) {
      gameStartRef.current = Date.now()
    }
    setPhase('showing')
    broadcastAction('round-start', { round, gridSize: config.gridSize })
  }, [round, broadcastAction])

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

  // Show pattern timer
  useEffect(() => {
    if (phase !== 'showing') return
    const config = ROUND_CONFIGS[round]
    const startTime = Date.now()
    const duration = config.showDuration

    showTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100)
      setShowProgress(remaining)
      if (elapsed >= duration) {
        if (showTimerRef.current) clearInterval(showTimerRef.current)
        setPhase('recall')
        setRoundStartTime(Date.now())
      }
    }, 50)

    return () => {
      if (showTimerRef.current) clearInterval(showTimerRef.current)
    }
  }, [phase, round])

  // Recall timer
  useEffect(() => {
    if (phase !== 'recall') return
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - gameStartRef.current)
    }, 100)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase])

  const handleCellClick = useCallback(
    (index: number) => {
      if (phase !== 'recall') return
      if (selected.has(index)) {
        const next = new Set(selected)
        next.delete(index)
        setSelected(next)
      } else {
        const next = new Set(selected)
        next.add(index)
        setSelected(next)
        broadcastAction('cell-select', { cell: index })
      }
    },
    [phase, selected, broadcastAction]
  )

  const submitRecall = useCallback(() => {
    if (phase !== 'recall') return

    // Calculate accuracy
    const correctSelections = new Set(
      [...selected].filter((i) => pattern.has(i))
    )
    const missedCells = new Set([...pattern].filter((i) => !selected.has(i)))
    const wrongSelections = new Set(
      [...selected].filter((i) => !pattern.has(i))
    )

    setFeedbackCorrect(correctSelections)
    setFeedbackMissed(missedCells)
    setFeedbackWrong(wrongSelections)

    const totalCells = pattern.size
    const correctCount = correctSelections.size
    const wrongCount = wrongSelections.size
    const accuracy = totalCells > 0 ? Math.max(0, (correctCount - wrongCount * 0.5) / totalCells) : 0

    // Speed bonus: faster recall = more points
    const recallTime = Date.now() - roundStartTime
    const speedBonus = Math.max(0, 1 - recallTime / 15000) // 15s max for full bonus

    const roundScore = Math.round(accuracy * 100 + speedBonus * 50)
    const newScore = score + roundScore
    const newTotalAccuracy = totalAccuracy + accuracy

    setScore(newScore)
    setTotalAccuracy(newTotalAccuracy)
    setPhase('feedback')

    broadcastAction('round-submit', {
      round,
      accuracy: Math.round(accuracy * 100),
      roundScore,
      recallTime,
    })

    // After feedback, go to next round or complete
    setTimeout(() => {
      if (round + 1 >= MAX_ROUNDS) {
        const totalTime = Date.now() - gameStartRef.current
        const avgAccuracy = newTotalAccuracy / (round + 1)
        setElapsedMs(totalTime)
        setPhase('complete')
        onGameComplete(newScore, Math.round(avgAccuracy * 100), totalTime)
      } else {
        setRound((r) => r + 1)
        setPhase('countdown')
        setCountdown(2)
      }
    }, 2000)
  }, [phase, selected, pattern, score, totalAccuracy, round, roundStartTime, broadcastAction, onGameComplete])

  const config = ROUND_CONFIGS[Math.min(round, ROUND_CONFIGS.length - 1)]
  const gridSize = config.gridSize
  const totalCells = gridSize * gridSize

  // Determine cell state for rendering
  const getCellState = (index: number) => {
    if (phase === 'showing') {
      return pattern.has(index) ? 'highlighted' : 'dim'
    }
    if (phase === 'recall') {
      return selected.has(index) ? 'selected' : 'idle'
    }
    if (phase === 'feedback') {
      if (feedbackCorrect.has(index)) return 'correct'
      if (feedbackMissed.has(index)) return 'missed'
      if (feedbackWrong.has(index)) return 'wrong'
      return 'idle'
    }
    return 'idle'
  }

  const getCellClassName = (state: string) => {
    const base = 'game-cell aspect-square rounded-md border-2 transition-all duration-150 flex items-center justify-center select-none cursor-pointer'
    switch (state) {
      case 'highlighted':
        return `${base} bg-neon-cyan/30 border-neon-cyan neon-glow-cyan`
      case 'dim':
        return `${base} bg-muted/30 border-border/30`
      case 'selected':
        return `${base} bg-neon-cyan/20 border-neon-cyan/60 hover:bg-neon-cyan/30`
      case 'correct':
        return `${base} bg-neon-green/30 border-neon-green neon-glow-green`
      case 'missed':
        return `${base} bg-neon-yellow/20 border-neon-yellow/60 animate-pulse`
      case 'wrong':
        return `${base} bg-destructive/30 border-destructive`
      case 'idle':
      default:
        return `${base} bg-muted/20 border-border/40 hover:bg-muted/40 hover:border-border/60`
    }
  }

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
              className="text-8xl font-mono font-bold neon-text-cyan text-neon-cyan"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
            <p className="text-muted-foreground text-lg">
              {round === 0 ? 'Get ready to memorize the pattern!' : `Round ${round + 1} starting...`}
            </p>
          </div>
        )

      case 'showing':
      case 'recall':
      case 'feedback':
        return (
          <div className="flex flex-col items-center gap-4">
            {/* Status bar */}
            <div className="flex items-center gap-4 w-full max-w-md">
              <Badge variant="outline" className="neon-border-cyan text-neon-cyan font-mono">
                Round {round + 1}/{MAX_ROUNDS}
              </Badge>
              <div className="flex-1">
                {phase === 'showing' ? (
                  <Progress value={showProgress} className="h-2 bg-muted" />
                ) : (
                  <div className="text-sm font-mono text-muted-foreground">
                    {phase === 'recall'
                      ? `Selected: ${selected.size}/${pattern.size}`
                      : 'Reviewing results...'}
                  </div>
                )}
              </div>
              {phase === 'recall' && (
                <Badge variant="secondary" className="font-mono">
                  {Math.round((Date.now() - roundStartTime) / 1000)}s
                </Badge>
              )}
            </div>

            {/* Phase indicator */}
            <AnimatePresence mode="wait">
              <motion.div
                key={phase}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="text-center"
              >
                {phase === 'showing' && (
                  <p className="text-neon-cyan font-semibold mb-2">
                    Memorize the highlighted cells!
                  </p>
                )}
                {phase === 'recall' && (
                  <p className="text-neon-cyan font-semibold mb-2">
                    Click the cells that were highlighted
                  </p>
                )}
                {phase === 'feedback' && (
                  <p className="text-muted-foreground mb-2">
                    <span className="text-neon-green">Green</span> = correct ·{' '}
                    <span className="text-neon-yellow">Yellow</span> = missed ·{' '}
                    <span className="text-destructive">Red</span> = wrong
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Grid */}
            <motion.div
              className="grid gap-1.5 sm:gap-2 w-full max-w-sm sm:max-w-md"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
              }}
              layout
            >
              {Array.from({ length: totalCells }, (_, i) => {
                const state = getCellState(i)
                return (
                  <motion.button
                    key={i}
                    className={getCellClassName(state)}
                    onClick={() => handleCellClick(i)}
                    disabled={phase !== 'recall'}
                    whileHover={phase === 'recall' ? { scale: 1.05 } : {}}
                    whileTap={phase === 'recall' ? { scale: 0.95 } : {}}
                    layout
                    aria-label={`Cell ${i + 1}`}
                  >
                    {state === 'selected' && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-3 h-3 rounded-full bg-neon-cyan"
                      />
                    )}
                    {state === 'correct' && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-neon-green text-sm"
                      >
                        ✓
                      </motion.span>
                    )}
                    {state === 'wrong' && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-destructive text-sm"
                      >
                        ✗
                      </motion.span>
                    )}
                    {state === 'missed' && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-neon-yellow text-sm"
                      >
                        ○
                      </motion.span>
                    )}
                  </motion.button>
                )
              })}
            </motion.div>

            {/* Submit button */}
            {phase === 'recall' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Button
                  onClick={submitRecall}
                  size="lg"
                  className="neon-glow-cyan bg-neon-cyan/20 border border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/30 font-mono"
                  disabled={selected.size === 0}
                >
                  Submit ({selected.size} selected)
                </Button>
              </motion.div>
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
              🧠
            </motion.div>
            <h2 className="text-2xl font-bold neon-text-cyan text-neon-cyan">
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
                  {Math.round(totalAccuracy / MAX_ROUNDS * 100)}%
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
            <Badge variant="outline" className="neon-border-cyan text-neon-cyan text-sm">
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
          <CardTitle className="text-lg font-mono neon-text-cyan text-neon-cyan flex items-center gap-2">
            🔲 Memory Matrix
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              Score: {score}
            </Badge>
            {phase !== 'complete' && phase !== 'countdown' && (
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
