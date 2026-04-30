import { createServer } from 'http'
import { Server } from 'socket.io'

const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
  pingInterval: 25000,
})

// ====== TYPES ======
interface Player {
  id: string
  socketId: string
  name: string
  tokens: number
  score: number
  accuracy: number
  avgTime: number
  status: 'safe' | 'danger' | 'eliminated'
  isHost: boolean
  joinOrder: number
}

interface GameRoom {
  id: string
  code: string
  mode: 'tournament' | 'pvp'
  status: 'waiting' | 'in_progress' | 'finished'
  players: Map<string, Player>
  currentGame: string | null
  round: number
  maxPlayers: number
  gameHistory: string[]
  hostId: string
  createdAt: Date
}

interface GameAction {
  type: string
  playerId: string
  data: any
  timestamp: number
}

// ====== STATE ======
const rooms = new Map<string, GameRoom>()
const playerRooms = new Map<string, string>() // socketId -> roomId
const gameStates = new Map<string, any>() // roomId -> current game state

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

function createPlayer(socketId: string, name: string, joinOrder: number, isHost: boolean): Player {
  return {
    id: `p_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    socketId,
    name,
    tokens: 10,
    score: 0,
    accuracy: 0,
    avgTime: 0,
    status: 'safe',
    isHost,
    joinOrder,
  }
}

function getPlayersArray(room: GameRoom): Player[] {
  return Array.from(room.players.values())
}

function broadcastRoomState(roomId: string) {
  const room = rooms.get(roomId)
  if (!room) return

  const playersArr = getPlayersArray(room)
  const state = {
    id: room.id,
    code: room.code,
    mode: room.mode,
    status: room.status,
    players: playersArr,
    currentGame: room.currentGame,
    round: room.round,
    maxPlayers: room.maxPlayers,
    gameHistory: room.gameHistory,
  }

  io.to(roomId).emit('room:state', state)
}

function broadcastEvent(roomId: string, eventType: string, data: any) {
  io.to(roomId).emit('room:event', { type: eventType, data, timestamp: Date.now() })
}

// ====== GAME ENGINE ======
const GAME_LIST = [
  'memory-matrix', 'simon', 'concentration', 'montage', 'fragments-of-memory',
  'hexagon', 'dual-n-back', 'pattern-recognition',
  'gyul-hap', 'set-matching',
  'wordle-mp', 'boggle', 'word-tower', 'spelling-bee', 'crossword',
]

function getRandomGames(count: number): string[] {
  const shuffled = [...GAME_LIST].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

// ====== TOKEN ECONOMY ======
function calculateTokenChanges(players: Player[], results: { playerId: string; score: number; accuracy: number; timeMs: number }[]): Map<string, number> {
  const changes = new Map<string, number>()
  
  // Sort by score descending
  const sorted = [...results].sort((a, b) => b.score - a.score)
  
  sorted.forEach((result, index) => {
    let change = 0
    
    // Placement rewards
    if (index === 0) change += 3
    else if (index === 1) change += 2
    else if (index === 2) change += 1
    else if (index === sorted.length - 1) change -= 2
    else change -= 1

    // Bonuses
    if (result.accuracy === 100) change += 1 // Perfect accuracy
    if (index === 0 && result.timeMs > 0) change += 1 // Fastest player
    
    changes.set(result.playerId, change)
  })
  
  return changes
}

// ====== CONNECTION HANDLING ======
io.on('connection', (socket) => {
  console.log(`[Connected] ${socket.id}`)

  // ====== ROOM MANAGEMENT ======
  socket.on('room:create', (data: { playerName: string; mode: 'tournament' | 'pvp'; maxPlayers?: number }) => {
    const { playerName, mode, maxPlayers = 10 } = data
    const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`
    const code = generateRoomCode()

    const room: GameRoom = {
      id: roomId,
      code,
      mode,
      status: 'waiting',
      players: new Map(),
      currentGame: null,
      round: 0,
      maxPlayers,
      gameHistory: [],
      hostId: socket.id,
      createdAt: new Date(),
    }

    const player = createPlayer(socket.id, playerName, 0, true)
    room.players.set(socket.id, player)

    rooms.set(roomId, room)
    playerRooms.set(socket.id, roomId)
    socket.join(roomId)

    socket.emit('room:created', { roomId, code, player })
    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'player:joined', { player: { id: player.id, name: player.name } })
    console.log(`[Room Created] ${code} by ${playerName}`)
  })

  socket.on('room:join', (data: { code: string; playerName: string }) => {
    const { code, playerName } = data
    
    // Find room by code
    let targetRoom: GameRoom | null = null
    for (const room of rooms.values()) {
      if (room.code === code) {
        targetRoom = room
        break
      }
    }

    if (!targetRoom) {
      socket.emit('room:error', { message: 'Room not found' })
      return
    }

    if (targetRoom.status !== 'waiting') {
      socket.emit('room:error', { message: 'Game already in progress' })
      return
    }

    if (targetRoom.players.size >= targetRoom.maxPlayers) {
      socket.emit('room:error', { message: 'Room is full' })
      return
    }

    const player = createPlayer(socket.id, playerName, targetRoom.players.size, false)
    targetRoom.players.set(socket.id, player)
    playerRooms.set(socket.id, targetRoom.id)
    socket.join(targetRoom.id)

    socket.emit('room:joined', { roomId: targetRoom.id, player })
    broadcastRoomState(targetRoom.id)
    broadcastEvent(targetRoom.id, 'player:joined', { player: { id: player.id, name: player.name } })
    console.log(`[Player Joined] ${playerName} -> ${code}`)
  })

  socket.on('room:leave', () => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player) return

    room.players.delete(socket.id)
    playerRooms.delete(socket.id)
    socket.leave(roomId)

    if (room.players.size === 0) {
      rooms.delete(roomId)
      gameStates.delete(roomId)
    } else {
      // Transfer host if needed
      if (player.isHost) {
        const newHost = room.players.values().next().value
        if (newHost) {
          newHost.isHost = true
          room.hostId = newHost.socketId
        }
      }
      broadcastRoomState(roomId)
      broadcastEvent(roomId, 'player:left', { player: { id: player.id, name: player.name } })
    }
  })

  // ====== GAME FLOW ======
  socket.on('game:start', () => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player?.isHost) {
      socket.emit('room:error', { message: 'Only the host can start the game' })
      return
    }

    if (room.players.size < 2) {
      socket.emit('room:error', { message: 'Need at least 2 players' })
      return
    }

    room.status = 'in_progress'
    room.round = 1

    // Select first game
    const games = getRandomGames(1)
    room.currentGame = games[0]

    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'game:start', { game: room.currentGame, round: room.round })
    console.log(`[Game Start] Room ${room.code} - ${room.currentGame}`)
  })

  socket.on('game:next', () => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player?.isHost) return

    room.round++
    
    // Check for elimination phase (every 3-4 games)
    if (room.mode === 'tournament' && room.round % 4 === 0 && room.players.size > 2) {
      broadcastEvent(roomId, 'tournament:danger-zone', { round: room.round })
      
      // Mark bottom 2 as danger
      const sorted = getPlayersArray(room).sort((a, b) => b.tokens - a.tokens)
      const bottom2 = sorted.slice(-2)
      bottom2.forEach(p => {
        const rp = room.players.get(p.socketId)
        if (rp) rp.status = 'danger'
      })
    }

    const games = getRandomGames(1)
    room.currentGame = games[0]
    room.gameHistory.push(room.currentGame)

    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'game:next', { game: room.currentGame, round: room.round })
  })

  // ====== GAME ACTIONS ======
  socket.on('game:action', (data: { type: string; payload: any }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room || room.status !== 'in_progress') return

    const player = room.players.get(socket.id)
    if (!player || player.status === 'eliminated') return

    const action: GameAction = {
      type: data.type,
      playerId: player.id,
      data: data.payload,
      timestamp: Date.now(),
    }

    // Broadcast action to all players in room
    io.to(roomId).emit('game:action', action)
  })

  // ====== GAME RESULTS ======
  socket.on('game:submit-result', (data: { score: number; accuracy: number; timeMs: number; gameData?: any }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player) return

    // Store result in game state
    if (!gameStates.has(roomId)) {
      gameStates.set(roomId, { results: new Map() })
    }
    const gameState = gameStates.get(roomId)
    gameState.results.set(player.id, {
      playerId: player.id,
      playerName: player.name,
      score: data.score,
      accuracy: data.accuracy,
      timeMs: data.timeMs,
      gameData: data.gameData,
    })

    // Check if all active players have submitted
    const activePlayers = getPlayersArray(room).filter(p => p.status !== 'eliminated')
    const submittedCount = gameState.results.size

    if (submittedCount >= activePlayers.length) {
      // Calculate and apply token changes
      const results = Array.from(gameState.results.values())
      const tokenChanges = calculateTokenChanges(activePlayers, results)

      tokenChanges.forEach((change, playerId) => {
        const p = getPlayersArray(room).find(pl => pl.id === playerId)
        if (p) {
          p.tokens = Math.max(0, p.tokens + change)
          // Update score and accuracy
          const result = results.find(r => r.playerId === playerId)
          if (result) {
            p.score += result.score
            p.accuracy = activePlayers.length > 1 
              ? (p.accuracy * (room.round - 1) + result.accuracy) / room.round 
              : result.accuracy
            p.avgTime = activePlayers.length > 1
              ? (p.avgTime * (room.round - 1) + result.timeMs) / room.round
              : result.timeMs
          }

          // Check elimination
          if (p.tokens <= 0) {
            p.status = 'eliminated'
          }
        }
      })

      // Send round results
      io.to(roomId).emit('game:round-results', {
        results: results,
        tokenChanges: Object.fromEntries(tokenChanges),
        round: room.round,
        game: room.currentGame,
      })

      // Check if game over (tournament mode)
      if (room.mode === 'tournament') {
        const alive = getPlayersArray(room).filter(p => p.status !== 'eliminated')
        if (alive.length <= 1) {
          room.status = 'finished'
          room.currentGame = null
          io.to(roomId).emit('tournament:winner', { winner: alive[0] || null })
        }
      }

      // Clear game state for next round
      gameStates.delete(roomId)
      broadcastRoomState(roomId)
    } else {
      // Notify others of submission
      broadcastEvent(roomId, 'game:player-submitted', { 
        playerId: player.id, 
        playerName: player.name,
        submitted: submittedCount,
        total: activePlayers.length,
      })
    }
  })

  // ====== TOKEN ACTIONS ======
  socket.on('token:use-hint', (data: { level: 'small' | 'medium' | 'major' }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player) return

    const costs = { small: 1, medium: 2, major: 3 }
    const cost = costs[data.level]

    if (player.tokens < cost) {
      socket.emit('room:error', { message: `Not enough tokens. Need ${cost}, have ${player.tokens}` })
      return
    }

    player.tokens -= cost
    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'token:hint-used', { 
      playerId: player.id, 
      playerName: player.name, 
      level: data.level, 
      cost,
      remaining: player.tokens,
    })
  })

  socket.on('token:use-power', (data: { power: 'immunity' | 'reveal-stats' | 'hide-action' }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player) return

    const costs = { immunity: 5, 'reveal-stats': 3, 'hide-action': 3 }
    const cost = costs[data.power]

    if (player.tokens < cost) {
      socket.emit('room:error', { message: `Not enough tokens. Need ${cost}, have ${player.tokens}` })
      return
    }

    player.tokens -= cost

    if (data.power === 'immunity') {
      player.status = 'safe' // Can't be put in danger zone this round
    }

    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'token:power-used', { 
      playerId: player.id, 
      playerName: player.name, 
      power: data.power, 
      cost,
      remaining: player.tokens,
    })
  })

  socket.on('token:trade', (data: { targetPlayerId: string; amount: number }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const sender = room.players.get(socket.id)
    if (!sender) return

    if (sender.tokens < data.amount || data.amount <= 0) {
      socket.emit('room:error', { message: 'Invalid trade amount' })
      return
    }

    const target = getPlayersArray(room).find(p => p.id === data.targetPlayerId)
    if (!target) {
      socket.emit('room:error', { message: 'Target player not found' })
      return
    }

    sender.tokens -= data.amount
    target.tokens += data.amount

    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'token:trade', { 
      from: { id: sender.id, name: sender.name }, 
      to: { id: target.id, name: target.name }, 
      amount: data.amount,
    })
  })

  // ====== DEATH MATCH ======
  socket.on('tournament:death-match', (data: { loserId: string }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player?.isHost) return

    const loser = getPlayersArray(room).find(p => p.id === data.loserId)
    if (!loser) return

    loser.status = 'eliminated'

    // Reset danger status for remaining players
    getPlayersArray(room).forEach(p => {
      if (p.status === 'danger') p.status = 'safe'
    })

    broadcastRoomState(roomId)
    broadcastEvent(roomId, 'tournament:elimination', { 
      eliminated: { id: loser.id, name: loser.name },
    })

    // Check if game over
    const alive = getPlayersArray(room).filter(p => p.status !== 'eliminated')
    if (alive.length <= 1) {
      room.status = 'finished'
      room.currentGame = null
      io.to(roomId).emit('tournament:winner', { winner: alive[0] || null })
    }
  })

  // ====== CHAT ======
  socket.on('chat:message', (data: { content: string }) => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) return

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player) return

    broadcastEvent(roomId, 'chat:message', { 
      playerId: player.id, 
      playerName: player.name, 
      content: data.content,
    })
  })

  // ====== DISCONNECT ======
  socket.on('disconnect', () => {
    const roomId = playerRooms.get(socket.id)
    if (!roomId) {
      console.log(`[Disconnected] ${socket.id}`)
      return
    }

    const room = rooms.get(roomId)
    if (!room) return

    const player = room.players.get(socket.id)
    if (!player) return

    // Mark as disconnected but don't remove (allow reconnect)
    broadcastEvent(roomId, 'player:disconnected', { player: { id: player.id, name: player.name } })
    console.log(`[Disconnected] ${player.name} from room ${room.code}`)

    // Remove after 30 seconds if not reconnected
    setTimeout(() => {
      if (!room.players.has(socket.id)) return
      
      const currentSocket = io.sockets.sockets.get(socket.id)
      if (!currentSocket || !currentSocket.connected) {
        room.players.delete(socket.id)
        playerRooms.delete(socket.id)

        if (room.players.size === 0) {
          rooms.delete(roomId)
          gameStates.delete(roomId)
        } else {
          if (player.isHost) {
            const newHost = room.players.values().next().value
            if (newHost) {
              newHost.isHost = true
              room.hostId = newHost.socketId
            }
          }
          broadcastRoomState(roomId)
          broadcastEvent(roomId, 'player:left', { player: { id: player.id, name: player.name } })
        }
      }
    }, 30000)
  })

  socket.on('error', (error) => {
    console.error(`[Socket Error] ${socket.id}:`, error)
  })
})

const PORT = 3003
httpServer.listen(PORT, () => {
  console.log(`🎮 Brain Game Service running on port ${PORT}`)
})

process.on('SIGTERM', () => {
  console.log('Shutting down game service...')
  httpServer.close(() => process.exit(0))
})

process.on('SIGINT', () => {
  console.log('Shutting down game service...')
  httpServer.close(() => process.exit(0))
})
