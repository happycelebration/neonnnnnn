'use client'

import { useGameStore } from '@/stores/game-store'
import { GAME_DEFINITIONS, GAMES_BY_CATEGORY, GameType, GameCategory, GameMode } from '@/lib/game-types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import {
  Brain, Swords, Trophy, Users, Zap, Timer, Shield,
  ArrowRight, Copy, Crown, AlertTriangle, ChevronRight,
  Gamepad2, Sparkles, Eye, EyeOff, Coins
} from 'lucide-react'

const CATEGORY_ICONS: Record<GameCategory, string> = {
  memory: '🧠',
  logic: '🔮',
  pattern: '🎯',
  word: '📝',
}

const CATEGORY_COLORS: Record<GameCategory, string> = {
  memory: '#00f0ff',
  logic: '#b44aff',
  pattern: '#39ff14',
  word: '#ffe600',
}

export function HomeScreen() {
  const { setView, playerName, setPlayerName, selectedMode, setSelectedMode, connectSocket, isConnected } = useGameStore()

  const handleQuickPlay = () => {
    if (!playerName.trim()) return
    if (!isConnected) connectSocket()
    setView('lobby')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 grid-bg relative overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{ backgroundImage: 'url(/bg-pattern.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-[#00f0ff] opacity-[0.04] blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-[#b44aff] opacity-[0.04] blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-[#ff2d95] opacity-[0.03] blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 max-w-2xl w-full text-center space-y-8"
      >
        {/* Logo / Title */}
        <div className="space-y-3">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col items-center gap-4"
          >
            <img 
              src="/devilbrain-logo.png" 
              alt="DevilBrain Logo" 
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl neon-glow-cyan"
            />
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
              <span className="text-neon-cyan neon-text-cyan">DEVIL</span>
              <span className="text-neon-purple neon-text-purple">BRAIN</span>
            </h1>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-muted-foreground text-lg"
          >
            Every decision matters. Every token counts. Only the sharpest survive.
          </motion.p>
        </div>

        {/* Name Input + Mode Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <div className="flex gap-3 max-w-md mx-auto">
            <Input
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter your name..."
              className="bg-secondary/50 border-neon-cyan/30 focus:border-neon-cyan text-center text-lg h-12 placeholder:text-muted-foreground/50"
              onKeyDown={(e) => e.key === 'Enter' && handleQuickPlay()}
              maxLength={20}
            />
          </div>

          {/* Mode Selection */}
          <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
            <button
              onClick={() => setSelectedMode('tournament')}
              className={`relative p-4 rounded-xl border transition-all duration-300 ${
                selectedMode === 'tournament'
                  ? 'border-neon-cyan/50 bg-neon-cyan/5 neon-glow-cyan'
                  : 'border-border bg-secondary/30 hover:border-neon-cyan/30'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                <Trophy className="w-6 h-6 text-neon-cyan" />
                <span className="font-semibold text-sm">Tournament</span>
                <span className="text-xs text-muted-foreground">Elimination mode</span>
              </div>
            </button>
            <button
              onClick={() => setSelectedMode('pvp')}
              className={`relative p-4 rounded-xl border transition-all duration-300 ${
                selectedMode === 'pvp'
                  ? 'border-neon-purple/50 bg-neon-purple/5 neon-glow-purple'
                  : 'border-border bg-secondary/30 hover:border-neon-purple/30'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                <Swords className="w-6 h-6 text-neon-purple" />
                <span className="font-semibold text-sm">PvP</span>
                <span className="text-xs text-muted-foreground">Quick match</span>
              </div>
            </button>
          </div>

          <Button
            onClick={handleQuickPlay}
            disabled={!playerName.trim()}
            className="w-full max-w-md mx-auto h-12 text-lg font-bold bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/50 hover:border-neon-cyan neon-glow-cyan transition-all duration-300"
            size="lg"
          >
            <Zap className="w-5 h-5 mr-2" />
            ENTER THE ARENA
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>

        {/* Game Categories Preview */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          {Object.entries(GAMES_BY_CATEGORY).map(([category, games]) => (
            <div
              key={category}
              className="p-3 rounded-xl border border-border bg-secondary/20 hover:border-opacity-50 transition-all duration-300 cursor-default"
              style={{ borderColor: `${CATEGORY_COLORS[category as GameCategory]}30` }}
            >
              <div className="text-2xl mb-1">{CATEGORY_ICONS[category as GameCategory]}</div>
              <div className="font-semibold text-sm capitalize">{category}</div>
              <div className="text-xs text-muted-foreground">{games.length} games</div>
            </div>
          ))}
        </motion.div>

        {/* Token Economy Info */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex items-center justify-center gap-6 text-sm text-muted-foreground"
        >
          <div className="flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-neon-yellow" />
            <span>10 Tokens to start</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-neon-cyan" />
            <span>Use tokens wisely</span>
          </div>
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-neon-pink" />
            <span>0 Tokens = Eliminated</span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}
