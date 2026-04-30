'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'

// ====== WORD LIST (150+ common 5-letter words) ======
const WORD_LIST = [
  'about','above','abuse','actor','acute','admit','adopt','adult','after','again',
  'agent','agree','ahead','alarm','album','alert','alien','align','alike','alive',
  'allow','alone','along','alter','anger','angle','apart','apple','apply','arena',
  'argue','arise','armor','array','aside','asset','avoid','award','aware','badge',
  'basic','beach','begin','being','below','bench','birth','black','blade','blame',
  'bland','blank','blast','blaze','bleed','blend','bless','blind','block','blood',
  'bloom','blown','board','bonus','boost','bound','brain','brand','brave','bread',
  'break','breed','brick','brief','bring','broad','broke','brown','brush','build',
  'bunch','burst','buyer','cabin','cable','carry','catch','cause','chain','chair',
  'chaos','charm','chart','chase','cheap','check','cheek','chest','chief','child',
  'china','chunk','claim','class','clean','clear','climb','cling','clock','clone',
  'close','cloud','coach','coast','color','comet','coral','count','court','cover',
  'craft','crash','crazy','cream','crime','crisp','cross','crowd','crown','crude',
  'crush','curve','cycle','daily','dance','death','debug','delay','delta','demon',
  'depth','derby','devil','diary','dirty','doubt','draft','drain','drama','drawn',
  'dream','dress','drift','drink','drive','drone','eager','early','earth','eight',
  'elect','elite','ember','empty','enemy','enjoy','enter','equal','error','event',
  'every','exact','exist','extra','faint','faith','false','fancy','fatal','fault',
  'feast','fiber','field','fifth','fifty','fight','final','flame','flash','fleet',
  'flesh','float','flood','floor','fluid','focus','force','forge','forth','forum',
  'found','frame','frank','fraud','fresh','front','frost','fruit','fully','ghost',
  'giant','given','glass','globe','gloom','glory','glove','grace','grade','grain',
  'grand','grant','grape','grasp','grass','grave','great','green','grind','gross',
  'group','grove','grown','guard','guess','guide','guild','habit','happy','harsh',
  'heart','heavy','hence','honor','horse','hotel','house','human','humor','ideal',
  'image','imply','index','inner','input','issue','ivory','jewel','joint','judge',
  'juice','knock','known','label','labor','lance','large','laser','later','laugh',
  'layer','learn','least','leave','legal','level','light','limit','linen','liver',
  'lodge','logic','loose','lover','lower','loyal','lucky','lunar','lunch','magic',
  'major','maker','manor','march','match','mayor','media','mercy','merit','metal',
  'might','minor','model','money','month','moral','motor','mount','mouse','mouth',
  'movie','music','naive','nerve','never','night','noble','noise','north','novel',
  'nurse','ocean','offer','often','olive','onset','opera','orbit','order','other',
  'outer','owner','oxide','ozone','panel','panic','party','paste','patch','pause',
  'peace','pearl','penny','phase','phone','photo','piano','piece','pilot','pitch',
  'pixel','place','plain','plane','plant','plate','plaza','plead','pluck','plumb',
  'point','polar','pound','power','press','price','pride','prime','print','prior',
  'prize','probe','prone','proof','proud','prove','proxy','pulse','punch','pupil',
  'queen','quest','queue','quick','quiet','quota','quote','radar','radio','raise',
  'rally','range','rapid','ratio','reach','react','ready','realm','reign','relax',
  'reply','rider','ridge','rifle','right','rigid','risen','risky','rival','river',
  'robin','robot','rocky','rouge','rough','round','route','royal','ruler','rural',
  'saint','salad','sauce','scale','scare','scene','scope','score','scout','sense',
  'serve','seven','shade','shake','shall','shame','shape','share','sharp','shelf',
  'shell','shift','shine','shirt','shock','shore','short','shout','sight','since',
  'sixth','sixty','skill','skull','slash','slate','sleep','slice','slide','slope',
  'smart','smell','smile','smith','smoke','snake','solar','solid','solve','sorry',
  'sound','south','space','spare','speak','speed','spend','spice','spine','spite',
  'split','spoke','sport','spray','squad','stack','staff','stage','stain','stake',
  'stale','stall','stamp','stand','stark','start','state','steal','steam','steel',
  'steep','steer','stern','stick','stiff','still','stock','stone','stood','store',
  'storm','story','stove','strip','stuck','study','stuff','style','sugar','suite',
  'super','surge','swamp','swear','sweep','sweet','swift','swing','sword','table',
  'taste','teach','tempo','thank','theme','thick','thing','think','third','thorn',
  'those','three','throw','thumb','tiger','tight','timer','tired','title','toast',
  'token','tooth','torch','total','touch','tough','tower','toxic','trace','track',
  'trade','trail','train','trait','trash','treat','trend','trial','tribe','trick',
  'troop','truck','truly','trunk','trust','truth','tumor','twice','twist','ultra',
  'uncle','under','union','unite','unity','until','upper','upset','urban','usage',
  'usual','valid','value','vault','venue','verse','video','vigor','viral','virus',
  'visit','vital','vivid','vocal','voice','voter','wages','waste','watch','water',
  'weave','weird','whale','wheat','wheel','where','which','while','white','whole',
  'whose','wider','witch','woman','world','worry','worse','worst','worth','would',
  'wound','write','wrong','wrote','yacht','yield','young','youth','zebra',
]

const VALID_WORDS = new Set(WORD_LIST)

const TOTAL_ROUNDS = 3
const MAX_GUESSES = 6
const WORD_LENGTH = 5

type LetterStatus = 'correct' | 'present' | 'absent' | 'empty'

interface GuessRow {
  letters: string[]
  statuses: LetterStatus[]
  revealed: boolean
}

interface WordleMPGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

export default function WordleMPGame({ onGameComplete }: WordleMPGameProps) {
  const { socket, localPlayer } = useGameStore()

  // Game state
  const [phase, setPhase] = useState<'countdown' | 'playing' | 'roundEnd' | 'gameOver'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [currentRound, setCurrentRound] = useState(1)
  const [targetWord, setTargetWord] = useState('')
  const [guesses, setGuesses] = useState<GuessRow[]>([])
  const [currentInput, setCurrentInput] = useState('')
  const [roundResults, setRoundResults] = useState<{ won: boolean; guesses: number; word: string }[]>([])
  const [totalScore, setTotalScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(60)
  const [roundStartTime, setRoundStartTime] = useState(0)
  const [shakeRow, setShakeRow] = useState(-1)
  const [revealingRow, setRevealingRow] = useState(-1)
  const [usedLetters, setUsedLetters] = useState<Record<string, LetterStatus>>({})
  const [message, setMessage] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval>>()
  const usedWordsRef = useRef<Set<string>>(new Set())

  // ====== All useCallback declarations (before useEffect) ======

  const getRandomWord = useCallback(() => {
    const available = WORD_LIST.filter(w => !usedWordsRef.current.has(w))
    const pool = available.length > 0 ? available : WORD_LIST
    const word = pool[Math.floor(Math.random() * pool.length)]
    usedWordsRef.current.add(word)
    return word
  }, [])

  const startCountdown = useCallback(() => {
    setPhase('countdown')
    setCountdown(3)
  }, [])

  const startRound = useCallback(() => {
    const word = getRandomWord()
    setTargetWord(word)
    setGuesses([])
    setCurrentInput('')
    setUsedLetters({})
    setRevealingRow(-1)
    setShakeRow(-1)
    setMessage('')
    setPhase('playing')
    setTimeLeft(60)
    setRoundStartTime(Date.now())
    inputRef.current?.focus()
  }, [getRandomWord])

  const handleRoundEnd = useCallback((won: boolean) => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('roundEnd')
    // Score calculation will be done in nextRound callback
  }, [])

  const evaluateGuess = useCallback((guess: string, target: string): LetterStatus[] => {
    const result: LetterStatus[] = Array(WORD_LENGTH).fill('absent')
    const targetArr = target.split('')
    const guessArr = guess.split('')
    const used = Array(WORD_LENGTH).fill(false)

    // First pass: correct positions
    for (let i = 0; i < WORD_LENGTH; i++) {
      if (guessArr[i] === targetArr[i]) {
        result[i] = 'correct'
        used[i] = true
      }
    }

    // Second pass: wrong positions
    for (let i = 0; i < WORD_LENGTH; i++) {
      if (result[i] === 'correct') continue
      for (let j = 0; j < WORD_LENGTH; j++) {
        if (!used[j] && guessArr[i] === targetArr[j]) {
          result[i] = 'present'
          used[j] = true
          break
        }
      }
    }

    return result
  }, [])

  const submitGuess = useCallback(() => {
    // We read currentInput and guesses from state setters to avoid stale closures
    setCurrentInput(prev => {
      if (prev.length !== WORD_LENGTH) {
        setShakeRow(-2) // signal to shake
        setTimeout(() => setShakeRow(-1), 500)
        return prev
      }

      const guess = prev.toLowerCase()
      if (!VALID_WORDS.has(guess)) {
        setMessage('Not in word list')
        setShakeRow(-2)
        setTimeout(() => setShakeRow(-1), 500)
        setTimeout(() => setMessage(''), 1500)
        return prev
      }

      return prev // actual processing happens in the effect below
    })
  }, [])

  const doSubmitGuess = useCallback((guess: string) => {
    const statuses = evaluateGuess(guess, targetWord)
    const newGuess: GuessRow = {
      letters: guess.split(''),
      statuses,
      revealed: false,
    }

    setGuesses(prev => [...prev, newGuess])
    setCurrentInput('')
    setRevealingRow(guesses.length)

    // Update used letters keyboard
    const newUsed = { ...usedLetters }
    guess.split('').forEach((letter, i) => {
      const current = newUsed[letter]
      if (statuses[i] === 'correct') {
        newUsed[letter] = 'correct'
      } else if (statuses[i] === 'present' && current !== 'correct') {
        newUsed[letter] = 'present'
      } else if (!current) {
        newUsed[letter] = 'absent'
      }
    })
    setUsedLetters(newUsed)

    const guessIndex = guesses.length

    // Reveal animation delay
    setTimeout(() => {
      setGuesses(prev =>
        prev.map((g, i) => (i === guessIndex ? { ...g, revealed: true } : g))
      )
      setRevealingRow(-1)

      // Check win/lose
      const won = statuses.every(s => s === 'correct')
      if (won) {
        setTimeout(() => handleRoundEnd(true), 500)
      } else if (guessIndex + 1 >= MAX_GUESSES) {
        setTimeout(() => handleRoundEnd(false), 500)
      }
    }, WORD_LENGTH * 300 + 200)

    // Broadcast action
    socket?.emit('game:action', {
      type: 'wordle-guess',
      playerId: localPlayer?.id,
      playerName: localPlayer?.name,
      round: currentRound,
      guess,
      statuses,
    })
  }, [targetWord, guesses.length, usedLetters, evaluateGuess, handleRoundEnd, socket, localPlayer, currentRound])

  const nextRound = useCallback(() => {
    // Calculate round score
    const guessCount = guesses.length
    const timeTaken = (60 - timeLeft) * 1000
    let roundScore = 0
    const won = guesses.some(g => g.revealed && g.statuses.every(s => s === 'correct'))

    if (won) {
      const correctGuessIdx = guesses.findIndex(g => g.revealed && g.statuses.every(s => s === 'correct'))
      const actualGuessCount = correctGuessIdx + 1
      const guessScore = Math.max(0, 600 - (actualGuessCount - 1) * 100)
      const timeScore = Math.max(0, Math.floor(400 * (1 - timeTaken / 60000)))
      roundScore = guessScore + timeScore
    }

    setRoundResults(prev => [...prev, { won, guesses: guessCount, word: targetWord }])
    setTotalScore(prev => prev + roundScore)
    setMessage(won ? 'Correct!' : `The word was ${targetWord.toUpperCase()}`)

    if (currentRound >= TOTAL_ROUNDS) {
      setPhase('gameOver')
      const accuracy = won ? 1 : 0 // simplified
      const avgTime = timeTaken
      onGameComplete(totalScore + roundScore, accuracy, avgTime)
    } else {
      setCurrentRound(prev => prev + 1)
      startCountdown()
    }

    socket?.emit('game:action', {
      type: 'wordle-guess',
      playerId: localPlayer?.id,
      playerName: localPlayer?.name,
      round: currentRound,
      won,
      guesses: guessCount,
      score: roundScore,
    })
  }, [currentRound, guesses, targetWord, timeLeft, totalScore, onGameComplete, startCountdown, socket, localPlayer])

  // ====== All useEffect hooks ======

  // Initialize game
  useEffect(() => {
    const timer = setTimeout(() => startCountdown(), 0)
    return () => {
      clearTimeout(timer)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [startCountdown])

  // Countdown effect
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      const t = setTimeout(() => startRound(), 0)
      return () => clearTimeout(t)
    }
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [phase, countdown, startRound])

  // Timer
  useEffect(() => {
    if (phase !== 'playing') return
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          handleRoundEnd(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase, handleRoundEnd])

  // Auto-focus input
  useEffect(() => {
    if (phase === 'playing') {
      inputRef.current?.focus()
    }
  }, [phase])

  const getStatusColor = (status: LetterStatus): string => {
    switch (status) {
      case 'correct': return 'bg-neon-green/80 border-neon-green text-black'
      case 'present': return 'bg-neon-yellow/80 border-neon-yellow text-black'
      case 'absent': return 'bg-muted/60 border-muted-foreground/30 text-muted-foreground'
      default: return 'bg-transparent border-border'
    }
  }

  const getKeyColor = (status: LetterStatus): string => {
    switch (status) {
      case 'correct': return 'bg-neon-green/60 text-black'
      case 'present': return 'bg-neon-yellow/60 text-black'
      case 'absent': return 'bg-muted/40 text-muted-foreground'
      default: return 'bg-secondary text-foreground'
    }
  }

  const KEYBOARD_ROWS = [
    ['q','w','e','r','t','y','u','i','o','p'],
    ['a','s','d','f','g','h','j','k','l'],
    ['Enter','z','x','c','v','b','n','m','⌫'],
  ]

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (phase !== 'playing') return
    if (revealingRow >= 0) return

    if (e.key === 'Enter') {
      if (currentInput.length !== WORD_LENGTH) {
        setShakeRow(guesses.length)
        setTimeout(() => setShakeRow(-1), 500)
        return
      }
      const guess = currentInput.toLowerCase()
      if (!VALID_WORDS.has(guess)) {
        setMessage('Not in word list')
        setShakeRow(guesses.length)
        setTimeout(() => setShakeRow(-1), 500)
        setTimeout(() => setMessage(''), 1500)
        return
      }
      doSubmitGuess(guess)
    } else if (e.key === 'Backspace') {
      setCurrentInput(prev => prev.slice(0, -1))
    } else if (/^[a-zA-Z]$/.test(e.key) && currentInput.length < WORD_LENGTH) {
      setCurrentInput(prev => prev + e.key.toLowerCase())
    }
  }

  return (
    <div
      className="min-h-screen bg-background grid-bg scanlines relative flex flex-col items-center p-4"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Countdown Overlay */}
      <AnimatePresence>
        {phase === 'countdown' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/90"
          >
            <motion.div
              key={countdown}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="text-8xl font-bold neon-text-cyan text-neon-cyan"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="w-full max-w-lg flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold neon-text-cyan text-neon-cyan">📝 Wordle Duel</h2>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-neon-cyan/50 text-neon-cyan">
            Round {currentRound}/{TOTAL_ROUNDS}
          </Badge>
          <Badge variant="outline" className="border-neon-cyan/50 text-neon-cyan font-mono">
            ⏱ {timeLeft}s
          </Badge>
          <Badge variant="outline" className="border-neon-green/50 text-neon-green font-mono">
            {totalScore} pts
          </Badge>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full max-w-lg mb-4">
        <Progress value={(timeLeft / 60) * 100} className="h-1.5 bg-muted" />
      </div>

      {/* Game Grid */}
      <Card className="w-full max-w-lg bg-card/50 neon-border-cyan border">
        <CardContent className="p-4">
          {/* Message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center mb-3"
              >
                <span className={`text-sm font-semibold ${message === 'Correct!' ? 'text-neon-green neon-text-green' : 'text-neon-cyan'}`}>
                  {message}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Guess Grid */}
          <div className="flex flex-col gap-1.5 mb-4">
            {Array.from({ length: MAX_GUESSES }).map((_, rowIdx) => {
              const guess = guesses[rowIdx]
              const isCurrentRow = rowIdx === guesses.length && phase === 'playing'
              const isShaking = rowIdx === shakeRow

              return (
                <motion.div
                  key={rowIdx}
                  animate={isShaking ? { x: [0, -5, 5, -5, 5, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  className="flex gap-1.5 justify-center"
                >
                  {Array.from({ length: WORD_LENGTH }).map((_, colIdx) => {
                    const letter = guess?.letters[colIdx] || (isCurrentRow ? currentInput[colIdx] : '')
                    const status = guess?.revealed ? guess.statuses[colIdx] : 'empty'
                    const isRevealing = revealingRow === rowIdx
                    const revealDelay = colIdx * 300

                    return (
                      <motion.div
                        key={colIdx}
                        initial={false}
                        animate={
                          isRevealing
                            ? {
                                rotateX: [0, 90, 0],
                                backgroundColor:
                                  status === 'correct'
                                    ? 'rgba(57,255,20,0.8)'
                                    : status === 'present'
                                    ? 'rgba(255,230,0,0.8)'
                                    : 'rgba(255,255,255,0.1)',
                              }
                            : {}
                        }
                        transition={
                          isRevealing
                            ? { duration: 0.5, delay: revealDelay / 1000 }
                            : { duration: 0.15 }
                        }
                        className={`
                          w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center
                          text-xl font-bold uppercase rounded border-2 transition-colors
                          ${guess?.revealed ? getStatusColor(status) : letter ? 'border-neon-cyan/50 text-foreground' : 'border-border/30'}
                        `}
                      >
                        {letter}
                      </motion.div>
                    )
                  })}
                </motion.div>
              )
            })}
          </div>

          {/* Hidden Input */}
          <Input
            ref={inputRef}
            value={currentInput}
            onChange={e => {
              const val = e.target.value.toLowerCase().replace(/[^a-z]/g, '')
              setCurrentInput(val.slice(0, WORD_LENGTH))
            }}
            className="sr-only"
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (currentInput.length !== WORD_LENGTH) {
                  setShakeRow(guesses.length)
                  setTimeout(() => setShakeRow(-1), 500)
                  return
                }
                const guess = currentInput.toLowerCase()
                if (!VALID_WORDS.has(guess)) {
                  setMessage('Not in word list')
                  setShakeRow(guesses.length)
                  setTimeout(() => setShakeRow(-1), 500)
                  setTimeout(() => setMessage(''), 1500)
                  return
                }
                doSubmitGuess(guess)
              }
            }}
          />

          {/* Virtual Keyboard */}
          <div className="flex flex-col gap-1.5 items-center">
            {KEYBOARD_ROWS.map((row, rowIdx) => (
              <div key={rowIdx} className="flex gap-1">
                {row.map(key => {
                  const letter = key.toLowerCase()
                  const isSpecial = key === 'Enter' || key === '⌫'
                  const keyStatus = usedLetters[letter]

                  return (
                    <motion.button
                      key={key}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        if (phase !== 'playing' || revealingRow >= 0) return
                        if (key === 'Enter') {
                          if (currentInput.length !== WORD_LENGTH) {
                            setShakeRow(guesses.length)
                            setTimeout(() => setShakeRow(-1), 500)
                            return
                          }
                          const guess = currentInput.toLowerCase()
                          if (!VALID_WORDS.has(guess)) {
                            setMessage('Not in word list')
                            setShakeRow(guesses.length)
                            setTimeout(() => setShakeRow(-1), 500)
                            setTimeout(() => setMessage(''), 1500)
                            return
                          }
                          doSubmitGuess(guess)
                        } else if (key === '⌫') {
                          setCurrentInput(prev => prev.slice(0, -1))
                        } else if (currentInput.length < WORD_LENGTH) {
                          setCurrentInput(prev => prev + letter)
                        }
                      }}
                      className={`
                        ${isSpecial ? 'px-3' : 'w-8 sm:w-9'}
                        h-10 sm:h-11 rounded text-xs sm:text-sm font-semibold
                        flex items-center justify-center transition-colors
                        ${getKeyColor(keyStatus as LetterStatus)}
                        hover:brightness-125 active:brightness-90
                      `}
                    >
                      {key}
                    </motion.button>
                  )
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Round End / Game Over Overlay */}
      <AnimatePresence>
        {(phase === 'roundEnd' || phase === 'gameOver') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 20 }}
            >
              <Card className="w-full max-w-md bg-card neon-border-cyan border">
                <CardContent className="p-6 text-center space-y-4">
                  {phase === 'gameOver' ? (
                    <>
                      <h3 className="text-2xl font-bold neon-text-cyan text-neon-cyan">
                        Game Over!
                      </h3>
                      <div className="space-y-2">
                        <p className="text-lg text-foreground">
                          Final Score: <span className="font-mono neon-text-cyan text-neon-cyan">{totalScore}</span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Rounds Won: {roundResults.filter(r => r.won).length}/{TOTAL_ROUNDS}
                        </p>
                      </div>
                      <div className="space-y-1">
                        {roundResults.map((r, i) => (
                          <div key={i} className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Round {i + 1}:</span>
                            <span className={r.won ? 'text-neon-green' : 'text-danger'}>
                              {r.won ? `✓ ${r.guesses} guesses` : `✗ (${r.word.toUpperCase()})`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="text-xl font-bold neon-text-cyan text-neon-cyan">
                        {roundResults[roundResults.length - 1]?.won ? '🎉 Correct!' : '❌ Missed!'}
                      </h3>
                      <p className="text-foreground">
                        The word was: <span className="font-mono font-bold text-neon-cyan uppercase">{targetWord}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Score: <span className="text-neon-green font-mono">{totalScore}</span> pts
                      </p>
                    </>
                  )}
                  <Button
                    onClick={nextRound}
                    className="w-full bg-neon-cyan/20 border border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/30"
                  >
                    {phase === 'gameOver' ? 'Finish' : `Round ${currentRound + 1} →`}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
