'use client'

import { useGameStore } from '@/stores/game-store'
import { GAME_DEFINITIONS } from '@/lib/game-types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { motion } from 'framer-motion'
import {
  Trophy, Coins, ArrowRight, Crown, Timer, Target,
  TrendingUp, TrendingDown, Minus, Skull, Shield, ChevronUp,
  Home, RotateCcw, Users
} from 'lucide-react'

export function RoundResultsScreen() {
  const { room, localPlayer, currentRoundResults, socket, setView, currentGame } = useGameStore()

  if (!currentRoundResults || !room) return null

  const gameDef = currentGame ? GAME_DEFINITIONS[currentGame] : null
  const results = currentRoundResults.results || []
  const tokenChanges = currentRoundResults.tokenChanges || {}

  // Sort by score
  const sortedResults = [...results].sort((a: any, b: any) => b.score - a.score)
  const isHost = localPlayer?.isHost

  const handleNextRound = () => {
    if (!socket) return
    socket.emit('game:next')
  }

  const handleBackToLobby = () => {
    setView('scoreboard')
  }

  const getTokenChangeColor = (change: number) => {
    if (change > 0) return 'text-neon-green'
    if (change < 0) return 'text-neon-pink'
    return 'text-muted-foreground'
  }

  const getTokenChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="w-3 h-3" />
    if (change < 0) return <TrendingDown className="w-3 h-3" />
    return <Minus className="w-3 h-3" />
  }

  const getRankBadge = (rank: number) => {
    if (rank === 0) return { icon: <Crown className="w-4 h-4" />, color: 'text-neon-yellow', label: '1st' }
    if (rank === 1) return { icon: <Trophy className="w-4 h-4" />, color: 'text-gray-400', label: '2nd' }
    if (rank === 2) return { icon: <Trophy className="w-4 h-4" />, color: 'text-amber-600', label: '3rd' }
    return { icon: null, color: 'text-muted-foreground', label: `${rank + 1}th` }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 grid-bg">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="max-w-2xl w-full space-y-6"
      >
        {/* Round Header */}
        <div className="text-center space-y-2">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30 mb-3">
              Round {currentRoundResults.round} Complete
            </Badge>
          </motion.div>
          <motion.h2
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold"
          >
            {gameDef?.icon} {gameDef?.name} Results
          </motion.h2>
        </div>

        {/* Results List */}
        <div className="space-y-3">
          {sortedResults.map((result: any, index: number) => {
            const change = tokenChanges[result.playerId] || 0
            const rank = getRankBadge(index)
            const isLocal = result.playerId === localPlayer?.id

            return (
              <motion.div
                key={result.playerId}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + index * 0.15 }}
              >
                <Card className={`${
                  isLocal
                    ? 'border-neon-cyan/30 bg-neon-cyan/5'
                    : 'border-border bg-card/80'
                } ${index === sortedResults.length - 1 ? 'border-neon-pink/20' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {/* Rank */}
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                          index === 0 ? 'bg-neon-yellow/10 text-neon-yellow' :
                          index === 1 ? 'bg-gray-500/10 text-gray-400' :
                          index === 2 ? 'bg-amber-600/10 text-amber-600' :
                          'bg-secondary/20 text-muted-foreground'
                        }`}>
                          {rank.icon || <span className="text-sm">{rank.label}</span>}
                        </div>

                        {/* Player Info */}
                        <div>
                          <div className="font-semibold">
                            {result.playerName}
                            {isLocal && <span className="text-neon-cyan text-xs ml-2">(You)</span>}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Target className="w-3 h-3" />
                              {result.score} pts
                            </span>
                            <span className="flex items-center gap-1">
                              <Timer className="w-3 h-3" />
                              {(result.timeMs / 1000).toFixed(1)}s
                            </span>
                            <span>
                              {result.accuracy.toFixed(0)}% accuracy
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Token Change */}
                      <div className="text-right">
                        <div className={`flex items-center gap-1 font-bold font-mono ${getTokenChangeColor(change)}`}>
                          {getTokenChangeIcon(change)}
                          {change > 0 ? '+' : ''}{change}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Coins className="w-3 h-3 text-neon-yellow" />
                          {room.players.find(p => p.id === result.playerId)?.tokens ?? '?'} tokens
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>

        {/* Danger Zone Alert */}
        {room.players.some(p => p.status === 'danger') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="p-4 rounded-xl border border-neon-pink/30 bg-neon-pink/5 danger-pulse"
          >
            <div className="flex items-center gap-2 mb-2">
              <Skull className="w-5 h-5 text-neon-pink" />
              <span className="font-bold text-neon-pink">DANGER ZONE</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {room.players.filter(p => p.status === 'danger').map(p => p.name).join(', ')} 
              {' '}are in the Danger Zone. Death Match incoming!
            </p>
          </motion.div>
        )}

        {/* Eliminated Players */}
        {room.players.some(p => p.status === 'eliminated') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="p-3 rounded-xl border border-border bg-secondary/10"
          >
            <div className="text-sm text-muted-foreground">
              <Skull className="w-4 h-4 inline-block mr-1 text-neon-pink" />
              Eliminated: {room.players.filter(p => p.status === 'eliminated').map(p => p.name).join(', ')}
            </div>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5 }}
          className="flex gap-3"
        >
          {isHost && room.status !== 'finished' ? (
            <Button
              onClick={handleNextRound}
              className="flex-1 h-12 text-lg font-bold bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/50 hover:border-neon-cyan neon-glow-cyan"
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              NEXT ROUND
            </Button>
          ) : room.status === 'finished' ? (
            <Button
              onClick={handleBackToLobby}
              className="flex-1 h-12 text-lg font-bold bg-gradient-to-r from-neon-yellow/20 to-neon-cyan/20 border border-neon-yellow/50"
            >
              <Trophy className="w-5 h-5 mr-2" />
              VIEW FINAL RESULTS
            </Button>
          ) : (
            <div className="flex-1 text-center p-4 rounded-xl border border-border bg-secondary/10">
              <p className="text-muted-foreground text-sm">Waiting for host to start next round...</p>
            </div>
          )}
          <Button
            variant="outline"
            onClick={handleBackToLobby}
            className="h-12 border-border"
          >
            <Users className="w-5 h-5 mr-2" />
            Scoreboard
          </Button>
        </motion.div>
      </motion.div>
    </div>
  )
}
