'use client'

import { useGameStore } from '@/stores/game-store'
import { HomeScreen } from '@/components/game/HomeScreen'
import { LobbyScreen } from '@/components/game/LobbyScreen'
import { PlayingScreen } from '@/components/game/PlayingScreen'
import { RoundResultsScreen } from '@/components/game/RoundResultsScreen'
import { ScoreboardScreen } from '@/components/game/ScoreboardScreen'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { X, AlertTriangle, CheckCircle, Info, Zap } from 'lucide-react'

function NotificationToast() {
  const { notification, clearNotification } = useGameStore()

  if (!notification) return null

  const icons = {
    info: <Info className="w-4 h-4 text-neon-cyan" />,
    success: <CheckCircle className="w-4 h-4 text-neon-green" />,
    warning: <AlertTriangle className="w-4 h-4 text-neon-yellow" />,
    error: <AlertTriangle className="w-4 h-4 text-neon-pink" />,
  }

  const borders = {
    info: 'border-neon-cyan/30',
    success: 'border-neon-green/30',
    warning: 'border-neon-yellow/30',
    error: 'border-neon-pink/30',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -50, scale: 0.9 }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[100]"
    >
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border bg-card/95 backdrop-blur shadow-2xl ${borders[notification.type]}`}>
        {icons[notification.type]}
        <span className="text-sm font-medium">{notification.message}</span>
        <button
          onClick={clearNotification}
          className="ml-2 text-muted-foreground hover:text-foreground"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    </motion.div>
  )
}

export default function BrainGamePage() {
  const { view, connectSocket, isConnected } = useGameStore()

  // Connect socket on mount
  useEffect(() => {
    if (!isConnected) connectSocket()
  }, [])

  const renderView = () => {
    switch (view) {
      case 'home':
        return <HomeScreen />
      case 'lobby':
        return <LobbyScreen />
      case 'playing':
        return <PlayingScreen />
      case 'round-results':
        return <RoundResultsScreen />
      case 'scoreboard':
        return <ScoreboardScreen />
      default:
        return <HomeScreen />
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {renderView()}
        </motion.div>
      </AnimatePresence>
      <NotificationToast />
    </main>
  )
}
