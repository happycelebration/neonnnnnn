'use client'

import { useGameStore } from '@/stores/game-store'
import { GAME_DEFINITIONS, GameType } from '@/lib/game-types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useCallback } from 'react'
import dynamic from 'next/dynamic'
import {
  Brain, Coins, Shield, Eye, AlertTriangle, ChevronRight,
  Trophy, Timer, Zap, Crown, ArrowRight, Sparkles,
  Lightbulb, Ghost, Search
} from 'lucide-react'

// Pre-create all dynamic game components at module level
const DynamicGames: Record<GameType, React.ComponentType<{ onGameComplete: (score: number, accuracy: number, timeMs: number) => void }>> = {
  'memory-matrix': dynamic(() => import('./games/MemoryMatrixGame').then(m => ({ default: m.MemoryMatrixGame || m.default })), { ssr: false }),
  'simon': dynamic(() => import('./games/SimonGame').then(m => ({ default: m.SimonGame || m.default })), { ssr: false }),
  'concentration': dynamic(() => import('./games/ConcentrationGame').then(m => ({ default: m.ConcentrationGame || m.default })), { ssr: false }),
  'montage': dynamic(() => import('./games/MemoryMatrixGame').then(m => ({ default: m.MemoryMatrixGame || m.default })), { ssr: false }),
  'fragments-of-memory': dynamic(() => import('./games/MemoryMatrixGame').then(m => ({ default: m.MemoryMatrixGame || m.default })), { ssr: false }),
  'hexagon': dynamic(() => import('./games/PatternRecognitionGame').then(m => ({ default: m.PatternRecognitionGame || m.default })), { ssr: false }),
  'dual-n-back': dynamic(() => import('./games/DualNBackGame').then(m => ({ default: m.DualNBackGame || m.default })), { ssr: false }),
  'pattern-recognition': dynamic(() => import('./games/PatternRecognitionGame').then(m => ({ default: m.PatternRecognitionGame || m.default })), { ssr: false }),
  'gyul-hap': dynamic(() => import('./games/GyulHapGame').then(m => ({ default: m.GyulHapGame || m.default })), { ssr: false }),
  'set-matching': dynamic(() => import('./games/SetMatchingGame').then(m => ({ default: m.SetMatchingGame || m.default })), { ssr: false }),
  'wordle-mp': dynamic(() => import('./games/WordleMPGame').then(m => ({ default: m.WordleMPGame || m.default })), { ssr: false }),
  'boggle': dynamic(() => import('./games/BoggleGame').then(m => ({ default: m.BoggleGame || m.default })), { ssr: false }),
  'word-tower': dynamic(() => import('./games/WordTowerGame').then(m => ({ default: m.WordTowerGame || m.default })), { ssr: false }),
  'spelling-bee': dynamic(() => import('./games/SpellingBeeGame').then(m => ({ default: m.SpellingBeeGame || m.default })), { ssr: false }),
  'crossword': dynamic(() => import('./games/WordleMPGame').then(m => ({ default: m.WordleMPGame || m.default })), { ssr: false }),
}

export function PlayingScreen() {
  const { room, localPlayer, currentGame, socket, setView, setCurrentRoundResults, selectedMode } = useGameStore()
  const [showHintMenu, setShowHintMenu] = useState(false)
  const [showPowerMenu, setShowPowerMenu] = useState(false)
  const [showScoreboard, setShowScoreboard] = useState(false)

  const gameDef = currentGame ? GAME_DEFINITIONS[currentGame] : null
  const GameComponent = currentGame ? DynamicGames[currentGame] : null

  const handleGameComplete = useCallback((score: number, accuracy: number, timeMs: number) => {
    if (!socket) return
    socket.emit('game:submit-result', { score, accuracy, timeMs })
  }, [socket])

  const handleUseHint = (level: 'small' | 'medium' | 'major') => {
    if (!socket) return
    socket.emit('token:use-hint', { level })
    setShowHintMenu(false)
  }

  const handleUsePower = (power: 'immunity' | 'reveal-stats' | 'hide-action') => {
    if (!socket) return
    socket.emit('token:use-power', { power })
    setShowPowerMenu(false)
  }

  if (!room || !currentGame || !gameDef) {
    return (
      <div className="min-h-screen flex items-center justify-center grid-bg">
        <div className="text-center space-y-3">
          <Brain className="w-12 h-12 text-neon-cyan animate-pulse mx-auto" />
          <p className="text-muted-foreground">Preparing game...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col grid-bg">
      {/* Game Header Bar */}
      <div className="sticky top-0 z-50 bg-background/90 backdrop-blur border-b border-border px-4 py-2">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          {/* Left: Game Info */}
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-lg"
              style={{ backgroundColor: `${gameDef.color}15`, border: `1px solid ${gameDef.color}30` }}
            >
              {gameDef.icon}
            </div>
            <div>
              <h3 className="font-semibold text-sm">{gameDef.name}</h3>
              <p className="text-xs text-muted-foreground">Round {room.round}</p>
            </div>
          </div>

          {/* Center: Tokens */}
          <div className="flex items-center gap-4">
            <motion.div
              key={localPlayer?.tokens}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neon-yellow/10 border border-neon-yellow/30"
            >
              <Coins className="w-4 h-4 text-neon-yellow" />
              <span className="font-bold text-neon-yellow token-glow font-mono">
                {localPlayer?.tokens ?? 0}
              </span>
              <span className="text-xs text-neon-yellow/60">tokens</span>
            </motion.div>

            {localPlayer?.status === 'danger' && (
              <Badge variant="outline" className="text-neon-pink border-neon-pink/50 danger-pulse">
                <AlertTriangle className="w-3 h-3 mr-1" /> DANGER
              </Badge>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {/* Hint Button */}
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setShowHintMenu(!showHintMenu); setShowPowerMenu(false) }}
                className="text-neon-cyan hover:text-neon-cyan/80 hover:bg-neon-cyan/10"
                disabled={(localPlayer?.tokens ?? 0) < 1}
              >
                <Lightbulb className="w-4 h-4" />
              </Button>
              <AnimatePresence>
                {showHintMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                    className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-border bg-card shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-2 space-y-1">
                      <button
                        onClick={() => handleUseHint('small')}
                        disabled={(localPlayer?.tokens ?? 0) < 1}
                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <span>Small Hint</span>
                        <span className="text-neon-yellow font-mono">-1</span>
                      </button>
                      <button
                        onClick={() => handleUseHint('medium')}
                        disabled={(localPlayer?.tokens ?? 0) < 2}
                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <span>Medium Hint</span>
                        <span className="text-neon-yellow font-mono">-2</span>
                      </button>
                      <button
                        onClick={() => handleUseHint('major')}
                        disabled={(localPlayer?.tokens ?? 0) < 3}
                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <span>Major Hint</span>
                        <span className="text-neon-yellow font-mono">-3</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Power Button */}
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setShowPowerMenu(!showPowerMenu); setShowHintMenu(false) }}
                className="text-neon-purple hover:text-neon-purple/80 hover:bg-neon-purple/10"
                disabled={(localPlayer?.tokens ?? 0) < 3}
              >
                <Sparkles className="w-4 h-4" />
              </Button>
              <AnimatePresence>
                {showPowerMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                    className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-border bg-card shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-2 space-y-1">
                      <button
                        onClick={() => handleUsePower('immunity')}
                        disabled={(localPlayer?.tokens ?? 0) < 5}
                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <span className="flex items-center gap-2"><Shield className="w-3 h-3 text-neon-cyan" /> Immunity</span>
                        <span className="text-neon-yellow font-mono">-5</span>
                      </button>
                      <button
                        onClick={() => handleUsePower('reveal-stats')}
                        disabled={(localPlayer?.tokens ?? 0) < 3}
                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <span className="flex items-center gap-2"><Search className="w-3 h-3 text-neon-purple" /> Reveal Stats</span>
                        <span className="text-neon-yellow font-mono">-3</span>
                      </button>
                      <button
                        onClick={() => handleUsePower('hide-action')}
                        disabled={(localPlayer?.tokens ?? 0) < 3}
                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <span className="flex items-center gap-2"><Ghost className="w-3 h-3 text-neon-pink" /> Hide Action</span>
                        <span className="text-neon-yellow font-mono">-3</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Scoreboard Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowScoreboard(!showScoreboard)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Trophy className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex-1 flex">
        <div className="flex-1 overflow-auto custom-scrollbar">
          {GameComponent && (
            <GameComponent onGameComplete={handleGameComplete} />
          )}
        </div>

        {/* Side Scoreboard */}
        <AnimatePresence>
          {showScoreboard && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-l border-border bg-card/50 backdrop-blur overflow-hidden"
            >
              <div className="p-3 space-y-2">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-neon-yellow" />
                  Live Standings
                </h3>
                <div className="space-y-1.5">
                  {room.players
                    .filter(p => p.status !== 'eliminated')
                    .sort((a, b) => b.tokens - a.tokens || b.score - a.score)
                    .map((player, idx) => (
                      <div
                        key={player.id}
                        className={`flex items-center justify-between p-2 rounded-lg text-sm ${
                          player.id === localPlayer?.id
                            ? 'bg-neon-cyan/5 border border-neon-cyan/20'
                            : 'bg-secondary/20'
                        } ${player.status === 'danger' ? 'border border-neon-pink/30' : ''}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-xs w-5 ${
                            idx === 0 ? 'text-neon-yellow' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-amber-600' : 'text-muted-foreground'
                          }`}>
                            #{idx + 1}
                          </span>
                          <span className="font-medium truncate max-w-[100px]">{player.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Coins className="w-3 h-3 text-neon-yellow" />
                          <span className="font-mono text-xs font-bold">{player.tokens}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
