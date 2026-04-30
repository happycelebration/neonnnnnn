// ====== PLAYER TYPES ======
export interface Player {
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

// ====== ROOM TYPES ======
export type GameMode = 'tournament' | 'pvp'
export type RoomStatus = 'waiting' | 'in_progress' | 'finished'

export interface RoomState {
  id: string
  code: string
  mode: GameMode
  status: RoomStatus
  players: Player[]
  currentGame: GameType | null
  round: number
  maxPlayers: number
  gameHistory: string[]
}

// ====== GAME TYPES ======
export type GameType =
  | 'memory-matrix'
  | 'simon'
  | 'concentration'
  | 'montage'
  | 'fragments-of-memory'
  | 'hexagon'
  | 'dual-n-back'
  | 'pattern-recognition'
  | 'gyul-hap'
  | 'set-matching'
  | 'wordle-mp'
  | 'boggle'
  | 'word-tower'
  | 'spelling-bee'
  | 'crossword'

export type GameCategory = 'memory' | 'logic' | 'pattern' | 'word'

export interface GameDefinition {
  id: GameType
  name: string
  category: GameCategory
  description: string
  icon: string
  color: string
  difficulty: 'easy' | 'medium' | 'hard'
  minPlayers: number
  maxPlayers: number
  estimatedTime: number // seconds
}

export const GAME_DEFINITIONS: Record<GameType, GameDefinition> = {
  'memory-matrix': {
    id: 'memory-matrix',
    name: 'Memory Matrix',
    category: 'memory',
    description: 'Remember the pattern of highlighted cells on a grid',
    icon: '🔲',
    color: '#00f0ff',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 30,
  },
  'simon': {
    id: 'simon',
    name: 'Simon',
    category: 'memory',
    description: 'Repeat the growing sequence of colors and sounds',
    icon: '🎵',
    color: '#b44aff',
    difficulty: 'easy',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 45,
  },
  'concentration': {
    id: 'concentration',
    name: 'Concentration',
    category: 'memory',
    description: 'Find matching pairs in a grid of hidden cards',
    icon: '🃏',
    color: '#ff2d95',
    difficulty: 'easy',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 60,
  },
  'montage': {
    id: 'montage',
    name: 'Montage',
    category: 'memory',
    description: 'Recall a sequence of images shown briefly',
    icon: '🖼️',
    color: '#39ff14',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 30,
  },
  'fragments-of-memory': {
    id: 'fragments-of-memory',
    name: 'Fragments of Memory',
    category: 'memory',
    description: 'Piece together fragments from scattered memory clues',
    icon: '🧩',
    color: '#ffe600',
    difficulty: 'hard',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 45,
  },
  'hexagon': {
    id: 'hexagon',
    name: 'Hexagon',
    category: 'logic',
    description: 'Solve hexagonal grid logic puzzles',
    icon: '⬡',
    color: '#00f0ff',
    difficulty: 'hard',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 60,
  },
  'dual-n-back': {
    id: 'dual-n-back',
    name: 'Dual N-Back',
    category: 'logic',
    description: 'Track both visual and audio stimuli simultaneously',
    icon: '🧠',
    color: '#b44aff',
    difficulty: 'hard',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 45,
  },
  'pattern-recognition': {
    id: 'pattern-recognition',
    name: 'Pattern Recognition',
    category: 'logic',
    description: 'Identify the next element in a sequence',
    icon: '🔮',
    color: '#ff2d95',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 30,
  },
  'gyul-hap': {
    id: 'gyul-hap',
    name: 'Gyul! Hap!',
    category: 'pattern',
    description: 'Find sets of three cards that match or differ in all features',
    icon: '🎯',
    color: '#39ff14',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 45,
  },
  'set-matching': {
    id: 'set-matching',
    name: 'Set Matching',
    category: 'pattern',
    description: 'Find matching sets based on shape, color, and pattern',
    icon: '♠️',
    color: '#ffe600',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 45,
  },
  'wordle-mp': {
    id: 'wordle-mp',
    name: 'Wordle Duel',
    category: 'word',
    description: 'Race to guess the hidden word in fewer attempts',
    icon: '📝',
    color: '#00f0ff',
    difficulty: 'easy',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 60,
  },
  'boggle': {
    id: 'boggle',
    name: 'Boggle',
    category: 'word',
    description: 'Find as many words as possible in a letter grid',
    icon: '🔤',
    color: '#b44aff',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 90,
  },
  'word-tower': {
    id: 'word-tower',
    name: 'Word Tower',
    category: 'word',
    description: 'Build words layer by layer to construct a tower',
    icon: '🗼',
    color: '#ff2d95',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 60,
  },
  'spelling-bee': {
    id: 'spelling-bee',
    name: 'Spelling Bee',
    category: 'word',
    description: 'Create words using a set of letters with one required letter',
    icon: '🐝',
    color: '#ffe600',
    difficulty: 'medium',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 90,
  },
  'crossword': {
    id: 'crossword',
    name: 'Crossword Sprint',
    category: 'word',
    description: 'Race to complete a mini crossword puzzle',
    icon: '✏️',
    color: '#39ff14',
    difficulty: 'hard',
    minPlayers: 2,
    maxPlayers: 10,
    estimatedTime: 120,
  },
}

export const GAMES_BY_CATEGORY: Record<GameCategory, GameType[]> = {
  memory: ['memory-matrix', 'simon', 'concentration', 'montage', 'fragments-of-memory'],
  logic: ['hexagon', 'dual-n-back', 'pattern-recognition'],
  pattern: ['gyul-hap', 'set-matching'],
  word: ['wordle-mp', 'boggle', 'word-tower', 'spelling-bee', 'crossword'],
}

// ====== EVENT TYPES ======
export type RoomEventType =
  | 'player:joined'
  | 'player:left'
  | 'player:disconnected'
  | 'game:start'
  | 'game:next'
  | 'game:action'
  | 'game:player-submitted'
  | 'game:round-results'
  | 'token:hint-used'
  | 'token:power-used'
  | 'token:trade'
  | 'tournament:danger-zone'
  | 'tournament:elimination'
  | 'tournament:winner'
  | 'chat:message'

export interface RoomEvent {
  type: RoomEventType
  data: any
  timestamp: number
}

// ====== TOKEN TYPES ======
export type HintLevel = 'small' | 'medium' | 'major'
export type PowerType = 'immunity' | 'reveal-stats' | 'hide-action'

export const HINT_COSTS: Record<HintLevel, number> = {
  small: 1,
  medium: 2,
  major: 3,
}

export const POWER_COSTS: Record<PowerType, number> = {
  immunity: 5,
  'reveal-stats': 3,
  'hide-action': 3,
}

// ====== TOURNAMENT FLOW ======
export type TournamentPhase = 'main-match' | 'danger-zone' | 'death-match' | 'final-match'

// ====== VIEW TYPES ======
export type AppView = 'home' | 'lobby' | 'game-select' | 'waiting' | 'playing' | 'round-results' | 'scoreboard' | 'tournament-progress'
