'use client'

import { useGameStore } from '@/stores/game-store'
import { GAME_DEFINITIONS, GAMES_BY_CATEGORY, GameCategory } from '@/lib/game-types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { motion } from 'framer-motion'
import {
  Trophy, Coins, ArrowRight, Crown, Timer, Target, Users,
  TrendingUp, TrendingDown, Skull, Shield, Home, RotateCcw,
  Brain, Swords, Zap, AlertTriangle, ChevronUp, BarChart3,
  ArrowLeft, Gamepad2
} from 'lucide-react'

const CATEGORY_COLORS: Record<GameCategory, string> = {
  memory: '#00f0ff',
  logic: '#b44aff',
  pattern: '#39ff14',
  word: '#ffe600',
}

export function ScoreboardScreen() {
  const { room, localPlayer, socket, setView, events } = useGameStore()

  if (!room) {
    setView('home')
    return null
  }

  const sortedPlayers = [...room.players].sort((a, b) => {
    if (b.tokens !== a.tokens) return b.tokens - a.tokens
    if (b.score !== a.score) return b.score - a.score
    return b.accuracy - a.accuracy
  })

  const activePlayers = sortedPlayers.filter(p => p.status !== 'eliminated')
  const eliminatedPlayers = sortedPlayers.filter(p => p.status === 'eliminated')
  const isFinished = room.status === 'finished'

  const handleNextRound = () => {
    if (!socket) return
    socket.emit('game:next')
  }

  const handleBackToHome = () => {
    if (socket) socket.emit('room:leave')
    setView('home')
  }

  return (
    <div className="min-h-screen flex flex-col p-4 grid-bg">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={() => setView('lobby')} className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Lobby
        </Button>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30">
            Room {room.code}
          </Badge>
          <Badge variant="outline" className={isFinished ? 'text-neon-yellow border-neon-yellow/30' : 'text-neon-green border-neon-green/30'}>
            {isFinished ? 'Finished' : room.status === 'in_progress' ? 'In Progress' : 'Waiting'}
          </Badge>
        </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full space-y-6">
        {/* Winner Banner */}
        {isFinished && activePlayers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 rounded-2xl border border-neon-yellow/30 bg-neon-yellow/5 text-center neon-glow-cyan"
          >
            <Crown className="w-12 h-12 text-neon-yellow mx-auto mb-3" />
            <h2 className="text-3xl font-bold mb-2">
              <span className="text-neon-yellow neon-text-yellow">{activePlayers[0].name}</span>
            </h2>
            <p className="text-muted-foreground">WINS THE {room.mode === 'tournament' ? 'TOURNAMENT' : 'MATCH'}!</p>
            <div className="flex items-center justify-center gap-4 mt-3 text-sm">
              <span className="flex items-center gap-1"><Coins className="w-4 h-4 text-neon-yellow" />{activePlayers[0].tokens} tokens</span>
              <span className="flex items-center gap-1"><Target className="w-4 h-4 text-neon-cyan" />{activePlayers[0].score} pts</span>
              <span className="flex items-center gap-1"><Brain className="w-4 h-4 text-neon-purple" />{activePlayers[0].accuracy.toFixed(0)}% accuracy</span>
            </div>
          </motion.div>
        )}

        {/* Stats Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="border-neon-cyan/20 bg-card/80">
            <CardContent className="p-3 text-center">
              <Users className="w-5 h-5 text-neon-cyan mx-auto mb-1" />
              <div className="text-2xl font-bold font-mono">{activePlayers.length}</div>
              <div className="text-xs text-muted-foreground">Active Players</div>
            </CardContent>
          </Card>
          <Card className="border-neon-purple/20 bg-card/80">
            <CardContent className="p-3 text-center">
              <Gamepad2 className="w-5 h-5 text-neon-purple mx-auto mb-1" />
              <div className="text-2xl font-bold font-mono">{room.round}</div>
              <div className="text-xs text-muted-foreground">Rounds Played</div>
            </CardContent>
          </Card>
          <Card className="border-neon-yellow/20 bg-card/80">
            <CardContent className="p-3 text-center">
              <Coins className="w-5 h-5 text-neon-yellow mx-auto mb-1" />
              <div className="text-2xl font-bold font-mono">
                {activePlayers.reduce((sum, p) => sum + p.tokens, 0)}
              </div>
              <div className="text-xs text-muted-foreground">Total Tokens</div>
            </CardContent>
          </Card>
          <Card className="border-neon-pink/20 bg-card/80">
            <CardContent className="p-3 text-center">
              <Skull className="w-5 h-5 text-neon-pink mx-auto mb-1" />
              <div className="text-2xl font-bold font-mono">{eliminatedPlayers.length}</div>
              <div className="text-xs text-muted-foreground">Eliminated</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Scoreboard */}
        <Card className="border-border bg-card/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-neon-yellow" />
              Scoreboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground mb-3 px-2">
              <div className="col-span-1">Rank</div>
              <div className="col-span-3">Player</div>
              <div className="col-span-2 text-center">Tokens</div>
              <div className="col-span-2 text-center">Score</div>
              <div className="col-span-2 text-center">Accuracy</div>
              <div className="col-span-2 text-center">Status</div>
            </div>

            {/* Players */}
            <div className="space-y-2">
              {sortedPlayers.map((player, idx) => (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className={`grid grid-cols-12 gap-2 items-center p-3 rounded-xl ${
                    player.id === localPlayer?.id
                      ? 'border border-neon-cyan/20 bg-neon-cyan/5'
                      : player.status === 'eliminated'
                      ? 'border border-border bg-secondary/5 opacity-60'
                      : 'border border-transparent bg-secondary/20'
                  } ${player.status === 'danger' ? 'danger-pulse border-neon-pink/30' : ''}`}
                >
                  {/* Rank */}
                  <div className="col-span-1">
                    <span className={`font-bold text-sm ${
                      idx === 0 ? 'text-neon-yellow' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-amber-600' : 'text-muted-foreground'
                    }`}>
                      {idx === 0 ? <Crown className="w-4 h-4" /> : `#${idx + 1}`}
                    </span>
                  </div>

                  {/* Name */}
                  <div className="col-span-3 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs font-bold">
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-sm truncate">
                      {player.name}
                      {player.isHost && <Crown className="w-3 h-3 inline-block ml-1 text-neon-yellow" />}
                    </span>
                  </div>

                  {/* Tokens */}
                  <div className="col-span-2 text-center">
                    <span className="font-bold font-mono text-neon-yellow token-glow">{player.tokens}</span>
                  </div>

                  {/* Score */}
                  <div className="col-span-2 text-center">
                    <span className="font-mono text-sm">{player.score}</span>
                  </div>

                  {/* Accuracy */}
                  <div className="col-span-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Progress value={player.accuracy} className="h-1.5 w-12" />
                      <span className="text-xs text-muted-foreground">{player.accuracy.toFixed(0)}%</span>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="col-span-2 text-center">
                    {player.status === 'safe' && (
                      <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30 text-xs">
                        <Shield className="w-3 h-3 mr-1" /> Safe
                      </Badge>
                    )}
                    {player.status === 'danger' && (
                      <Badge variant="outline" className="text-neon-pink border-neon-pink/30 text-xs">
                        <AlertTriangle className="w-3 h-3 mr-1" /> Danger
                      </Badge>
                    )}
                    {player.status === 'eliminated' && (
                      <Badge variant="outline" className="text-red-500 border-red-500/30 text-xs">
                        <Skull className="w-3 h-3 mr-1" /> Out
                      </Badge>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Event Log */}
        <Card className="border-border bg-card/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="w-4 h-4 text-neon-purple" />
              Event Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-40 custom-scrollbar">
              <div className="space-y-1">
                {events.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No events yet</p>
                ) : (
                  [...events].reverse().map((event, idx) => (
                    <div key={idx} className="text-xs text-muted-foreground py-1 border-b border-border/50">
                      <span className="font-mono text-neon-cyan/60 mr-2">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </span>
                      <span className="text-foreground/80">
                        {event.type === 'player:joined' && `${event.data.player.name} joined`}
                        {event.type === 'player:left' && `${event.data.player.name} left`}
                        {event.type === 'game:start' && `Game started: ${event.data.game}`}
                        {event.type === 'game:next' && `Round ${event.data.round}: ${event.data.game}`}
                        {event.type === 'token:hint-used' && `${event.data.playerName} used ${event.data.level} hint (-${event.data.cost})`}
                        {event.type === 'token:power-used' && `${event.data.playerName} used ${event.data.power} (-${event.data.cost})`}
                        {event.type === 'token:trade' && `${event.data.from.name} traded ${event.data.amount} tokens to ${event.data.to.name}`}
                        {event.type === 'tournament:danger-zone' && '⚠️ Danger Zone activated!'}
                        {event.type === 'tournament:elimination' && `💀 ${event.data.eliminated.name} eliminated`}
                        {event.type === 'chat:message' && `${event.data.playerName}: ${event.data.content}`}
                        {event.type === 'game:player-submitted' && `${event.data.playerName} submitted (${event.data.submitted}/${event.data.total})`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-3">
          {!isFinished && localPlayer?.isHost && room.status === 'in_progress' && (
            <Button
              onClick={handleNextRound}
              className="flex-1 h-12 font-bold bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/50 hover:border-neon-cyan neon-glow-cyan"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              NEXT ROUND
            </Button>
          )}
          <Button
            variant="outline"
            onClick={handleBackToHome}
            className="h-12 border-border"
          >
            <Home className="w-4 h-4 mr-2" />
            Leave Room
          </Button>
        </div>

        {/* Footer spacer */}
        <div className="h-4" />
      </div>
    </div>
  )
}
