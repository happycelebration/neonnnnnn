import { create } from 'zustand'
import { io, Socket } from 'socket.io-client'
import {
  Player,
  RoomState,
  GameType,
  AppView,
  RoomEvent,
  GameMode,
  HintLevel,
  PowerType,
} from '@/lib/game-types'

interface GameState {
  // View
  view: AppView
  setView: (view: AppView) => void

  // Player
  localPlayer: Player | null
  setLocalPlayer: (player: Player | null) => void
  playerName: string
  setPlayerName: (name: string) => void

  // Room
  room: RoomState | null
  setRoom: (room: RoomState | null) => void

  // Socket
  socket: Socket | null
  isConnected: boolean
  connectSocket: () => void
  disconnectSocket: () => void

  // Events
  events: RoomEvent[]
  addEvent: (event: RoomEvent) => void
  clearEvents: () => void

  // Game
  currentGame: GameType | null
  setCurrentGame: (game: GameType | null) => void
  gameResults: any[]
  setGameResults: (results: any[]) => void

  // Tournament
  selectedMode: GameMode
  setSelectedMode: (mode: GameMode) => void

  // Round
  currentRoundResults: any | null
  setCurrentRoundResults: (results: any | null) => void

  // Hint state
  activeHints: Map<string, string[]>
  addHint: (gameId: string, hint: string) => void

  // Notification
  notification: { message: string; type: 'info' | 'success' | 'warning' | 'error' } | null
  showNotification: (message: string, type: 'info' | 'success' | 'warning' | 'error') => void
  clearNotification: () => void
}

export const useGameStore = create<GameState>((set, get) => ({
  // View
  view: 'home',
  setView: (view) => set({ view }),

  // Player
  localPlayer: null,
  setLocalPlayer: (localPlayer) => set({ localPlayer }),
  playerName: '',
  setPlayerName: (playerName) => set({ playerName }),

  // Room
  room: null,
  setRoom: (room) => set({ room }),

  // Socket
  socket: null,
  isConnected: false,

  connectSocket: () => {
    const existing = get().socket
    if (existing?.connected) return

    const socketInstance = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 10000,
    })

    socketInstance.on('connect', () => {
      set({ isConnected: true })
      console.log('[Socket] Connected')
    })

    socketInstance.on('disconnect', () => {
      set({ isConnected: false })
      console.log('[Socket] Disconnected')
    })

    socketInstance.on('room:state', (state: RoomState) => {
      set({ room: state })
      // Update local player reference
      const local = get().localPlayer
      if (local) {
        const updated = state.players.find(p => p.id === local.id)
        if (updated) {
          set({ localPlayer: updated })
        }
      }
    })

    socketInstance.on('room:created', (data: { roomId: string; code: string; player: Player }) => {
      set({ localPlayer: data.player })
      get().showNotification(`Room ${data.code} created!`, 'success')
    })

    socketInstance.on('room:joined', (data: { roomId: string; player: Player }) => {
      set({ localPlayer: data.player })
      get().showNotification('Joined room!', 'success')
    })

    socketInstance.on('room:error', (data: { message: string }) => {
      get().showNotification(data.message, 'error')
    })

    socketInstance.on('room:event', (event: RoomEvent) => {
      get().addEvent(event)
      
      // Handle specific events
      switch (event.type) {
        case 'player:joined':
          get().showNotification(`${event.data.player.name} joined`, 'info')
          break
        case 'player:left':
          get().showNotification(`${event.data.player.name} left`, 'info')
          break
        case 'game:start':
          set({ currentGame: event.data.game })
          set({ view: 'playing' })
          get().showNotification(`Game starting: ${event.data.game}`, 'success')
          break
        case 'game:next':
          set({ currentGame: event.data.game })
          set({ view: 'playing' })
          get().showNotification(`Round ${event.data.round}: ${event.data.game}`, 'info')
          break
        case 'game:round-results':
          set({ currentRoundResults: event.data })
          set({ view: 'round-results' })
          break
        case 'token:hint-used':
          get().showNotification(`${event.data.playerName} used a ${event.data.level} hint (-${event.data.cost} tokens)`, 'warning')
          break
        case 'token:power-used':
          get().showNotification(`${event.data.playerName} used ${event.data.power} (-${event.data.cost} tokens)`, 'warning')
          break
        case 'token:trade':
          get().showNotification(`${event.data.from.name} traded ${event.data.amount} tokens to ${event.data.to.name}`, 'info')
          break
        case 'tournament:danger-zone':
          get().showNotification('⚠️ DANGER ZONE - Bottom players at risk!', 'error')
          break
        case 'tournament:elimination':
          get().showNotification(`💀 ${event.data.eliminated.name} has been ELIMINATED`, 'error')
          break
        case 'tournament:winner':
          if (event.data.winner) {
            get().showNotification(`🏆 ${event.data.winner.name} WINS THE TOURNAMENT!`, 'success')
          }
          break
        case 'game:player-submitted':
          if (event.data.playerId !== get().localPlayer?.id) {
            get().showNotification(`${event.data.playerName} submitted (${event.data.submitted}/${event.data.total})`, 'info')
          }
          break
      }
    })

    socketInstance.on('game:action', (action: any) => {
      // Handle real-time game actions from other players
      // Individual game components will listen for these
    })

    socketInstance.on('game:round-results', (results: any) => {
      set({ currentRoundResults: results, view: 'round-results' })
    })

    socketInstance.on('tournament:winner', (data: { winner: Player | null }) => {
      if (data.winner) {
        get().showNotification(`🏆 ${data.winner.name} WINS!`, 'success')
      }
    })

    set({ socket: socketInstance })
  },

  disconnectSocket: () => {
    const socket = get().socket
    if (socket) {
      socket.disconnect()
      set({ socket: null, isConnected: false })
    }
  },

  // Events
  events: [],
  addEvent: (event) => set((state) => ({ events: [...state.events.slice(-49), event] })),
  clearEvents: () => set({ events: [] }),

  // Game
  currentGame: null,
  setCurrentGame: (currentGame) => set({ currentGame }),
  gameResults: [],
  setGameResults: (gameResults) => set({ gameResults }),

  // Tournament
  selectedMode: 'tournament',
  setSelectedMode: (selectedMode) => set({ selectedMode }),

  // Round
  currentRoundResults: null,
  setCurrentRoundResults: (currentRoundResults) => set({ currentRoundResults }),

  // Hint state
  activeHints: new Map(),
  addHint: (gameId, hint) => set((state) => {
    const newMap = new Map(state.activeHints)
    const hints = newMap.get(gameId) || []
    newMap.set(gameId, [...hints, hint])
    return { activeHints: newMap }
  }),

  // Notification
  notification: null,
  showNotification: (message, type) => {
    set({ notification: { message, type } })
    setTimeout(() => {
      const current = get().notification
      if (current?.message === message) {
        set({ notification: null })
      }
    }, 3000)
  },
  clearNotification: () => set({ notification: null }),
}))
