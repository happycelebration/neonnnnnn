'use client'

import { useGameStore } from '@/stores/game-store'
import { GameType, GAME_DEFINITIONS, GAMES_BY_CATEGORY, GameCategory, GameMode } from '@/lib/game-types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import {
  Users, Copy, Crown, Plus, ArrowRight, ArrowLeft, Gamepad2,
  Zap, Shield, Coins, AlertTriangle, Clock, ChevronRight, Check,
  RefreshCw, Eye, Sparkles
} from 'lucide-react'

const CATEGORY_COLORS: Record<GameCategory, string> = {
  memory: '#00f0ff',
  logic: '#b44aff',
  pattern: '#39ff14',
  word: '#ffe600',
}

export function LobbyScreen() {
  const {
    view, setView, playerName, selectedMode, socket, isConnected,
    connectSocket, room, localPlayer
  } = useGameStore()

  const [joinCode, setJoinCode] = useState('')
  const [lobbyAction, setLobbyAction] = useState<'create' | 'join' | null>(null)

  useEffect(() => {
    if (!isConnected) connectSocket()
  }, [])

  const handleCreateRoom = () => {
    if (!socket || !playerName.trim()) return
    socket.emit('room:create', {
      playerName: playerName.trim(),
      mode: selectedMode,
      maxPlayers: 10,
    })
    setLobbyAction('create')
  }

  const handleJoinRoom = () => {
    if (!socket || !playerName.trim() || !joinCode.trim()) return
    socket.emit('room:join', {
      code: joinCode.trim().toUpperCase(),
      playerName: playerName.trim(),
    })
  }

  const handleLeaveRoom = () => {
    if (!socket) return
    socket.emit('room:leave')
    setView('home')
  }

  // If in a room, show the waiting room
  if (room) {
    return <WaitingRoom />
  }

  return (
    <div className="min-h-screen flex flex-col p-4 grid-bg">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-8"
      >
        <Button
          variant="ghost"
          onClick={() => setView('home')}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-neon-green' : 'bg-red-500'}`} />
          <span className="text-sm text-muted-foreground">
            {isConnected ? 'Connected' : 'Connecting...'}
          </span>
        </div>
      </motion.div>

      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-lg w-full space-y-6">
          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-center space-y-2"
          >
            <h2 className="text-3xl font-bold">
              <span className={selectedMode === 'tournament' ? 'text-neon-cyan neon-text-cyan' : 'text-neon-purple neon-text-purple'}>
                {selectedMode === 'tournament' ? 'Tournament' : 'PvP'}
              </span>
              {' '}Lobby
            </h2>
            <p className="text-muted-foreground">
              Create a room or join with a code
            </p>
          </motion.div>

          {/* Create Room */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-neon-cyan/20 bg-card/80 backdrop-blur">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-neon-cyan/10 flex items-center justify-center">
                    <Plus className="w-5 h-5 text-neon-cyan" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Create Room</h3>
                    <p className="text-sm text-muted-foreground">Start a new game room</p>
                  </div>
                </div>
                <Button
                  onClick={handleCreateRoom}
                  disabled={!isConnected || !playerName.trim()}
                  className="w-full h-11 bg-neon-cyan/10 border border-neon-cyan/30 hover:border-neon-cyan/60 text-neon-cyan font-semibold"
                >
                  <Crown className="w-4 h-4 mr-2" />
                  Create Room
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border" />
            <span className="text-sm text-muted-foreground">OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Join Room */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="border-neon-purple/20 bg-card/80 backdrop-blur">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-neon-purple/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-neon-purple" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Join Room</h3>
                    <p className="text-sm text-muted-foreground">Enter a room code to join</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="ROOM CODE"
                    className="bg-secondary/50 border-neon-purple/30 focus:border-neon-purple text-center text-lg tracking-[0.3em] font-mono h-11 uppercase"
                    maxLength={6}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                  />
                  <Button
                    onClick={handleJoinRoom}
                    disabled={!isConnected || !joinCode.trim() || !playerName.trim()}
                    className="h-11 bg-neon-purple/10 border border-neon-purple/30 hover:border-neon-purple/60 text-neon-purple font-semibold px-6"
                  >
                    Join
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Mode Info */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="p-4 rounded-xl border border-border bg-secondary/10"
          >
            {selectedMode === 'tournament' ? (
              <div className="space-y-2 text-sm">
                <h4 className="font-semibold text-neon-cyan flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Tournament Rules
                </h4>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• Each player starts with 10 tokens</li>
                  <li>• Bottom 2 players enter Danger Zone every 4 rounds</li>
                  <li>• Death Match: loser is eliminated</li>
                  <li>• Use tokens for hints and powers</li>
                  <li>• 0 tokens = instant elimination</li>
                </ul>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <h4 className="font-semibold text-neon-purple flex items-center gap-2">
                  <Zap className="w-4 h-4" /> PvP Rules
                </h4>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• No elimination - play for fun</li>
                  <li>• No persistent token economy</li>
                  <li>• Choose any single game</li>
                  <li>• 2-10 players supported</li>
                  <li>• Real-time competition</li>
                </ul>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}

// ====== WAITING ROOM ======
function WaitingRoom() {
  const { room, localPlayer, socket, setView, selectedMode } = useGameStore()
  const [copied, setCopied] = useState(false)

  if (!room) return null

  const isHost = localPlayer?.isHost
  const canStart = room.players.length >= 2

  const handleCopyCode = () => {
    navigator.clipboard.writeText(room.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleStartGame = () => {
    if (!socket || !isHost) return
    socket.emit('game:start')
  }

  const handleLeaveRoom = () => {
    if (!socket) return
    socket.emit('room:leave')
    setView('home')
  }

  return (
    <div className="min-h-screen flex flex-col p-4 grid-bg">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={handleLeaveRoom} className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Leave Room
        </Button>
        <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30">
          {room.mode === 'tournament' ? 'Tournament' : 'PvP'} Mode
        </Badge>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-2xl w-full space-y-6">
          {/* Room Code */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-3"
          >
            <h2 className="text-2xl font-bold">Waiting Room</h2>
            <div className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border border-neon-cyan/30 bg-neon-cyan/5">
              <span className="text-sm text-muted-foreground">Room Code:</span>
              <span className="text-3xl font-mono font-bold tracking-[0.2em] text-neon-cyan neon-text-cyan">
                {room.code}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyCode}
                className="h-8 w-8 p-0 text-neon-cyan hover:text-neon-cyan/80"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Share this code with other players to join
            </p>
          </motion.div>

          {/* Players List */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-border bg-card/80 backdrop-blur">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-neon-cyan" />
                    Players ({room.players.length}/{room.maxPlayers})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
                    <span className="text-xs text-muted-foreground">Waiting for players...</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {room.players.map((player, index) => (
                    <motion.div
                      key={player.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        player.id === localPlayer?.id
                          ? 'border-neon-cyan/30 bg-neon-cyan/5'
                          : 'border-border bg-secondary/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
                          {player.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-medium">{player.name}</span>
                          {player.id === localPlayer?.id && (
                            <span className="text-xs text-neon-cyan ml-2">(You)</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {player.isHost && (
                          <Badge variant="outline" className="text-neon-yellow border-neon-yellow/30 text-xs">
                            <Crown className="w-3 h-3 mr-1" /> Host
                          </Badge>
                        )}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Coins className="w-3 h-3 text-neon-yellow" />
                          {player.tokens}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Token Economy Preview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-neon-yellow/20 bg-card/80 backdrop-blur">
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Coins className="w-4 h-4 text-neon-yellow" />
                  Token Economy
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-secondary/20">
                    <div className="text-neon-green font-bold">1st: +3</div>
                    <div className="text-muted-foreground">Winner bonus</div>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary/20">
                    <div className="text-neon-cyan font-bold">2nd: +2</div>
                    <div className="text-muted-foreground">Runner up</div>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary/20">
                    <div className="text-neon-yellow font-bold">3rd: +1</div>
                    <div className="text-muted-foreground">Third place</div>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary/20">
                    <div className="text-neon-pink font-bold">Last: -2</div>
                    <div className="text-muted-foreground">Penalty</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Start Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-3"
          >
            {isHost ? (
              <Button
                onClick={handleStartGame}
                disabled={!canStart}
                className="w-full h-14 text-lg font-bold bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/50 hover:border-neon-cyan neon-glow-cyan transition-all duration-300"
              >
                <Gamepad2 className="w-5 h-5 mr-2" />
                {canStart ? 'START GAME' : `Need ${2 - room.players.length} more player(s)`}
              </Button>
            ) : (
              <div className="text-center p-4 rounded-xl border border-border bg-secondary/10">
                <p className="text-muted-foreground">
                  <RefreshCw className="w-4 h-4 inline-block mr-2 animate-spin" />
                  Waiting for host to start the game...
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
