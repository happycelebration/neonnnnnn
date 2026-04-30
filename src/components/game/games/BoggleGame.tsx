'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { useGameStore } from '@/stores/game-store'
import type { GameType } from '@/lib/game-types'

// ====== DICTIONARY (common 3+ letter words for validation) ======
const DICTIONARY = new Set([
  'ace','act','add','age','ago','aid','aim','air','all','and','ant','any','ape','arc','are','ark','arm','art','ash','ask','ate',
  'bad','bag','ban','bar','bat','bay','bed','bee','bet','bid','big','bin','bit','bog','bow','box','boy','bud','bug','bun','bus','but','buy',
  'cab','can','cap','car','cat','cob','cod','cog','cop','cot','cow','cry','cub','cup','cur','cut',
  'dab','dad','dam','day','den','dew','did','dig','dim','dip','doe','dog','dot','dry','dub','dud','due','dug','dun','duo','dye',
  'ear','eat','eel','egg','ego','elm','emu','end','era','eve','ewe','eye',
  'fad','fan','far','fat','fax','fed','fee','few','fig','fin','fir','fit','fix','fly','foe','fog','for','fox','fry','fun','fur',
  'gab','gag','gal','gap','gas','gel','gem','get','gig','gin','gnu','god','got','gum','gun','gut','guy','gym',
  'had','ham','has','hat','hay','hem','hen','her','hew','hex','hid','him','hip','his','hit','hog','hop','hot','how','hub','hue','hug','hum','hut',
  'ice','icy','ill','imp','ink','inn','ion','ire','irk','its','ivy',
  'jab','jag','jam','jar','jaw','jay','jet','jig','job','jog','jot','joy','jug','jut',
  'keg','ken','key','kid','kin','kit',
  'lab','lad','lag','lap','law','lay','lea','led','leg','let','lid','lie','lip','lit','log','lot','low','lug',
  'mad','man','map','mar','mat','maw','max','may','men','met','mid','mix','mob','mod','mom','mop','mow','mud','mug','mum',
  'nab','nag','nap','net','new','nil','nip','nit','nod','nor','not','now','nun','nut',
  'oak','oar','oat','odd','ode','off','oft','oil','old','one','opt','orb','ore','our','out','owe','owl','own',
  'pad','pal','pan','pap','par','pat','paw','pay','pea','peg','pen','pep','per','pet','pew','pie','pig','pin','pit','ply','pod','pop','pot','pow','pro','pry','pub','pug','pun','pup','pus','put',
  'rad','rag','ram','ran','rap','rat','raw','ray','red','ref','rib','rid','rig','rim','rip','rob','rod','roe','rot','row','rub','rug','rum','run','rut','rye',
  'sac','sad','sag','sap','sat','saw','say','sea','set','sew','she','shy','sin','sip','sir','sis','sit','six','ski','sky','sly','sob','sod','son','sop','sot','sow','soy','spa','spy','sty','sub','sue','sum','sun','sup',
  'tab','tad','tag','tan','tap','tar','tat','tax','tea','ten','the','tie','tin','tip','toe','ton','too','top','tot','tow','toy','try','tub','tug','tun','two',
  'urn','use',
  'van','vat','vet','vex','via','vie','vim','vow',
  'wad','wag','war','was','wax','way','web','wed','wet','who','why','wig','win','wit','woe','wok','won','woo','wow',
  'yak','yam','yap','yaw','yea','yes','yet','yew','you','yow',
  'zap','zed','zen','zig','zip','zoo',
  // 4-letter words
  'able','also','area','army','away','back','ball','band','bank','base','bath','bean','bear','beat','been','bell','belt','bend','best','bird','bite','blow','blue','boat','body','bold','bomb','bond','bone','book','boot','born','boss','both','bowl','bulk','burn','busy',
  'cafe','cage','cake','call','calm','came','camp','card','care','cart','case','cash','cast','cave','chat','chip','city','clam','clap','clay','clip','club','clue','coal','coat','code','coil','coin','cold','come','cook','cool','cope','copy','cord','core','corn','cost','cozy','crew','crop','cult','cure','curl',
  'dare','dark','data','date','dawn','dead','deaf','deal','dear','debt','deck','deep','deer','deny','desk','dial','dice','diet','dirt','disc','dish','dock','does','dome','done','doom','door','dose','down','drag','draw','drew','drip','drop','drug','drum','dual','duck','dull','dumb','dump','dune','dust','duty',
  'each','earn','ease','east','easy','edge','edit','else','emit','epic','even','ever','evil','exam','exit','eyes',
  'face','fact','fade','fail','fair','fake','fall','fame','fang','farm','fast','fate','fear','feat','feed','feel','feet','fell','felt','file','fill','film','find','fine','fire','firm','fish','fist','flag','flat','fled','flew','flip','flow','foam','fold','folk','fond','font','food','fool','foot','ford','fore','fork','form','fort','foul','four','free','frog','from','fuel','full','fund','fury','fuse',
  'gain','gale','game','gang','gate','gave','gaze','gear','gene','gift','girl','give','glad','glow','glue','goat','goes','gold','golf','gone','good','grab','gray','grew','grid','grim','grin','grip','grow','gulf',
  'hack','hail','hair','half','hall','halt','hand','hang','hard','harm','hate','haul','have','haze','head','heal','heap','hear','heat','heed','heel','held','hell','help','herb','herd','here','hero','hide','high','hike','hill','hint','hire','hold','hole','holy','home','hood','hook','hope','horn','host','hour','huge','hull','hung','hunt','hurt','hymn',
  'icon','idea','inch','into','iron','isle','item',
  'jack','jail','jazz','jean','jerk','jest','jobs','join','joke','jump','jury','just',
  'keen','keep','kept','kick','kill','kind','king','kiss','knee','knew','knit','knob','knot','know',
  'lace','lack','laid','lake','lamp','land','lane','last','late','lawn','lead','leaf','leak','lean','leap','left','lend','lens','less','lick','life','lift','like','limb','lime','limp','line','link','lion','list','live','load','loaf','loan','lock','loft','logo','lone','long','look','loop','lord','lore','lose','loss','lost','lots','loud','love','luck','lump','lung','lure','lurk','lush','lust',
  'mace','made','maid','mail','main','make','male','mall','malt','mane','many','mark','mask','mass','mast','mate','maze','meal','mean','meat','meet','melt','memo','mend','menu','mere','mesh','mess','mild','mile','milk','mill','mind','mine','mint','miss','mist','moan','moat','mock','mode','mold','mole','molt','monk','mood','moon','more','moss','most','moth','move','much','mule','murk','muse','mush','must','mute','myth',
  'nail','name','navy','near','neat','neck','need','nest','news','next','nice','nine','node','none','noon','norm','nose','note','noun','nude',
  'oath','obey','odds','okay','omen','once','only','onto','ooze','open','oral','oven','over','owns',
  'pace','pack','page','paid','pail','pain','pair','pale','palm','pane','pare','park','part','pass','past','path','pave','peak','peal','pear','peat','peel','peer','pelt','perk','pest','pick','pier','pike','pile','pine','pink','pipe','plan','play','plea','plod','plot','plow','ploy','plug','plum','plus','poem','poet','poke','pole','poll','polo','pond','pool','poor','pope','pore','pork','port','pose','post','pour','pray','prey','prop','pull','pulp','pump','pure','push',
  'quit','quiz',
  'race','rack','raft','rage','raid','rail','rain','rake','ramp','rang','rank','rare','rash','rate','rave','rays','read','real','reap','rear','reef','rein','rely','rent','rest','rice','rich','ride','rift','ring','riot','rise','risk','road','roam','roar','robe','rock','rode','role','roll','roof','room','root','rope','rose','rosy','rout','rove','rude','ruin','rule','rung','ruse','rush','rust',
  'sack','safe','sage','said','sail','sake','sale','salt','same','sand','sane','sang','sank','save','scan','scar','seal','seam','seat','sect','seed','seek','seem','seen','self','sell','send','sent','sept','shed','shin','ship','shop','shot','show','shut','sick','side','sift','sigh','sign','silk','sing','sink','site','size','skim','skin','skip','slab','slam','slap','slat','slay','sled','slew','slid','slim','slip','slit','slot','slow','slug','slum','snap','snip','snow','soak','soap','soar','sock','soda','soft','soil','sold','sole','some','song','soon','sore','sort','soul','sour','span','spar','spec','sped','spin','spit','spot','spur','stab','stag','star','stay','stem','step','stew','stir','stop','stub','stud','such','suit','sulk','sung','sunk','sure','surf','swan','swap','swim',
  'tack','tact','tail','take','tale','talk','tall','tame','tank','tape','tart','task','taxi','team','tear','tell','temp','tend','tent','term','test','text','than','that','them','then','they','thin','this','tick','tide','tidy','tied','tier','tile','till','tilt','time','tint','tiny','tire','toad','toil','told','toll','tomb','tone','took','tool','tops','tore','torn','tort','toss','tour','town','trap','tray','tree','trek','trim','trio','trip','trod','trot','true','tube','tuck','tuft','tuna','tune','turn','tusk','tutu','twig','twin','type',
  'ugly','undo','unit','unto','upon','urge','used','user',
  'vain','vale','vane','vary','vase','vast','veil','vein','vent','verb','very','vest','veto','vice','view','vine','void','volt','vote',
  'wade','wage','wait','wake','walk','wall','wand','want','ward','warm','warn','warp','wart','wary','wash','wasp','wave','wavy','waxy','weak','wean','wear','weed','week','weep','weld','well','went','were','west','what','when','whim','whip','whom','wick','wide','wife','wild','will','wilt','wily','wimp','wind','wine','wing','wink','wipe','wire','wise','wish','wisp','with','wits','woke','wolf','womb','wood','wool','word','wore','work','worm','worn','wove','wrap','wren',
  'yard','yarn','year','yell','yoga','yoke','your',
  'zeal','zero','zinc','zone','zoom',
  // 5-letter words
  'about','above','abuse','actor','adapt','admit','adopt','adult','after','again','agent','agree','ahead','alarm','album','alien','align','alive','allow','alone','along','alter','among','angel','anger','angle','angry','apart','apple','apply','arena','argue','arise','armor','array','aside','asset','avoid','award','aware',
  'badge','basic','beach','began','begin','being','below','bench','berry','birth','black','blade','blame','bland','blank','blast','blaze','bleed','blend','bless','blind','block','blood','bloom','blown','board','boast','bonus','boost','bound','brain','brand','brave','bread','break','breed','brick','bride','brief','bring','broad','broke','brook','brown','brush','buddy','build','built','bunch','burst','buyer',
  'cabin','cable','candy','cargo','carry','catch','cause','cedar','chain','chair','chalk','chaos','charm','chart','chase','cheap','check','cheek','cheer','chess','chest','chief','child','china','choir','chord','chunk','civic','civil','claim','clash','class','clean','clear','clerk','click','cliff','climb','cling','clock','clone','close','cloth','cloud','coach','coast','color','comet','coral','could','count','court','cover','crack','craft','crane','crash','crawl','crazy','cream','creek','crest','crime','crisp','cross','crowd','crown','crude','cruel','crush','curve','cycle',
  'daily','dance','dated','depth','derby','devil','diary','dirty','dodge','doing','doubt','dough','draft','drain','drake','drama','drank','drape','drawn','dream','dress','dried','drift','drill','drink','drive','drove','drunk','dying',
  'eager','eagle','early','earth','eight','elder','elect','elite','ember','empty','enemy','enjoy','enter','equal','error','essay','event','every','exact','exist','extra',
  'fable','facet','faint','fairy','faith','false','fancy','fatal','fault','feast','fence','ferry','fetch','fever','fiber','field','fifth','fifty','fight','final','first','fixed','flame','flash','fleet','flesh','flick','fling','float','flock','flood','floor','flora','flour','fluid','flush','flute','focus','foggy','force','forge','forth','forum','found','foxes','frame','frank','fraud','fresh','front','frost','froze','fruit','fully','funny','fuzzy',
  'giant','given','gland','glass','gleam','glide','globe','gloom','glory','gloss','glove','going','grace','grade','grain','grand','grant','grape','grasp','grass','grave','gravel','great','greed','green','greet','grief','grill','grind','groan','groom','gross','group','grove','growl','grown','guard','guess','guest','guide','guild','guilt',
  'habit','happy','harsh','haste','haunt','haven','heart','heavy','hedge','hence','hobby','honey','honor','horse','hotel','house','human','humor','hurry',
  'ideal','image','imply','index','indie','inner','input','irony','issue','ivory',
  'jewel','joint','joker','judge','juice','juicy',
  'knack','kneel','knife','knock','known',
  'label','labor','lance','large','laser','latch','later','laugh','layer','leach','learn','lease','least','leave','ledge','legal','lemon','level','lever','light','limit','linen','liner','liver','lobby','local','lodge','logic','loose','lover','lower','loyal','lucky','lunar','lunch','lunge','lyric',
  'magic','major','maker','manor','maple','march','match','maybe','mayor','media','melon','mercy','merit','merry','metal','meter','midst','might','minor','minus','mirth','model','money','month','moose','moral','motor','mound','mount','mourn','mouse','mouth','movie','muddy','music','myths',
  'naive','nasty','naval','nerve','never','newly','night','noble','noise','north','noted','novel','nurse',
  'ocean','offer','often','olive','onset','opera','orbit','order','other','ought','outer','owner','oxide','ozone',
  'paint','panel','panic','paper','party','paste','patch','pause','peace','peach','pearl','pedal','penny','perch','phase','phone','photo','piano','piece','pilot','pinch','pixel','place','plaid','plain','plane','plant','plate','plaza','plead','pluck','plumb','plume','plump','plunge','plunk','point','polar','poser','pound','power','press','price','pride','prime','print','prior','prize','probe','prone','proof','proud','prove','proxy','prune','psalm','pulse','punch','pupil','purge','purse','pushy',
  'quack','qualm','queen','query','quest','queue','quick','quiet','quilt','quirk','quota','quote',
  'radar','radio','raise','rally','ranch','range','rapid','ratio','reach','react','ready','realm','rebel','refer','reign','relax','relay','renew','repay','reply','rider','ridge','rifle','right','rigid','risen','risky','rival','river','robin','robot','rocky','rogue','rouge','rough','round','route','rover','royal','ruler','rural',
  'sadly','saint','salad','salty','sauce','scale','scare','scarf','scene','scent','scope','score','scout','scrap','sense','serve','seven','shade','shady','shaft','shake','shall','shame','shape','share','sharp','shave','shawl','shear','sheep','sheer','sheet','shelf','shell','shift','shine','shiny','shirt','shock','shore','short','shout','shove','shown','shrub','sight','since','sixth','sixty','sized','skill','skull','slash','slate','slave','sleep','sleet','slice','slide','slope','small','smart','smell','smile','smith','smoke','snack','snail','snake','snare','sneak','solar','solid','solve','sorry','sound','south','space','spare','spark','speak','spear','speed','spell','spend','spice','spicy','spike','spill','spine','spite','split','spoke','spoon','sport','spray','squad','squaw','stack','staff','stage','stain','stair','stake','stale','stall','stamp','stand','stare','stark','start','state','stave','stays','steak','steal','steam','steel','steep','steer','stern','stick','stiff','still','stock','stoic','stoke','stone','stood','stool','stoop','store','stork','storm','story','stout','stove','strap','straw','strip','stuck','study','stuff','stump','stung','stunk','style','sugar','suite','super','surge','swamp','swarm','swear','sweat','sweep','sweet','swell','swept','swift','swing','swirl','sword',
  'table','taken','taste','teach','tempo','thank','theft','their','theme','there','thick','thief','thigh','thing','think','third','thorn','those','three','threw','throw','thumb','tiger','tight','timer','tired','title','toast','today','token','topic','total','touch','tough','tower','toxic','trace','track','trade','trail','train','trait','trash','treat','trend','trial','tribe','trick','tried','troop','trout','truck','truly','trump','trunk','trust','truth','tulip','tumor','tunic','twice','twine','twist',
  'ultra','uncle','under','union','unite','unity','until','upper','upset','urban','usage','usual','utter',
  'vague','valid','value','valve','vapor','vault','venue','verse','video','vigor','vinyl','viral','virus','visit','visor','vista','vital','vivid','vocal','vodka','voice','voter','vouch',
  'wages','wagon','waist','waste','watch','water','weary','weave','wedge','weigh','weird','whale','wheat','wheel','where','which','while','whine','white','whole','whose','wider','witch','woman','world','worry','worse','worst','worth','would','wound','wrath','wreck','wrist','write','wrong','wrote',
  'yacht','yield','young','youth',
  'zebra','zesty',
])

// Letter frequency weights for Boggle-like distribution
const LETTER_WEIGHTS: Record<string, number> = {
  'a': 8, 'b': 2, 'c': 3, 'd': 4, 'e': 12, 'f': 2, 'g': 3, 'h': 2,
  'i': 8, 'j': 1, 'k': 1, 'l': 4, 'm': 3, 'n': 6, 'o': 7, 'p': 3,
  'q': 1, 'r': 6, 's': 6, 't': 9, 'u': 3, 'v': 1, 'w': 2, 'x': 1,
  'y': 2, 'z': 1,
}

const WEIGHTED_LETTERS = Object.entries(LETTER_WEIGHTS).flatMap(([letter, weight]) =>
  Array(weight).fill(letter)
)

const GRID_SIZE = 4
const GAME_TIME = 90
const MIN_WORD_LENGTH = 3
const TOTAL_ROUNDS = 3

interface Cell {
  letter: string
  row: number
  col: number
}

interface BoggleGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

export default function BoggleGame({ onGameComplete }: BoggleGameProps) {
  const { socket, localPlayer } = useGameStore()

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'roundEnd' | 'gameOver'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [currentRound, setCurrentRound] = useState(1)
  const [grid, setGrid] = useState<Cell[][]>([])
  const [inputWord, setInputWord] = useState('')
  const [foundWords, setFoundWords] = useState<string[]>([])
  const [invalidWord, setInvalidWord] = useState('')
  const [totalScore, setTotalScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(GAME_TIME)
  const [roundStartTime, setRoundStartTime] = useState(0)
  const [selectedCells, setSelectedCells] = useState<{ row: number; col: number }[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval>>()
  const inputRef = useRef<HTMLInputElement>(null)

  // Generate random grid
  const generateGrid = useCallback((): Cell[][] => {
    const newGrid: Cell[][] = []
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: Cell[] = []
      for (let c = 0; c < GRID_SIZE; c++) {
        const letter = WEIGHTED_LETTERS[Math.floor(Math.random() * WEIGHTED_LETTERS.length)]
        row.push({ letter: letter.toUpperCase(), row: r, col: c })
      }
      newGrid.push(row)
    }
    return newGrid
  }, [])

  // Check if a word can be formed on the grid (DFS)
  const findWordOnGrid = useCallback((word: string, gridData: Cell[][]): boolean => {
    const upperWord = word.toUpperCase()
    const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]

    const dfs = (row: number, col: number, idx: number, visited: Set<string>): boolean => {
      if (idx === upperWord.length) return true
      const key = `${row},${col}`
      if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return false
      if (visited.has(key)) return false
      if (gridData[row][col].letter !== upperWord[idx]) return false

      visited.add(key)
      for (const [dr, dc] of dirs) {
        if (dfs(row + dr, col + dc, idx + 1, visited)) return true
      }
      visited.delete(key)
      return false
    }

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (gridData[r][c].letter === upperWord[0]) {
          if (dfs(r, c, 0, new Set())) return true
        }
      }
    }
    return false
  }, [])

  // ====== All useCallback declarations (before useEffect) ======

  const startCountdown = useCallback(() => {
    setPhase('countdown')
    setCountdown(3)
  }, [])

  const startRound = useCallback(() => {
    const g = generateGrid()
    setGrid(g)
    setFoundWords([])
    setInputWord('')
    setSelectedCells([])
    setInvalidWord('')
    setPhase('playing')
    setTimeLeft(GAME_TIME)
    setRoundStartTime(Date.now())
    inputRef.current?.focus()
  }, [generateGrid])

  const getWordScore = useCallback((word: string): number => {
    const len = word.length
    if (len === 3) return 1
    if (len === 4) return 2
    if (len === 5) return 4
    if (len === 6) return 6
    if (len === 7) return 10
    return len * 2
  }, [])

  const endRound = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('roundEnd')
  }, [])

  const submitWord = useCallback(() => {
    const word = inputWord.toLowerCase().trim()

    if (word.length < MIN_WORD_LENGTH) {
      setInvalidWord('Too short (min 3 letters)')
      setTimeout(() => setInvalidWord(''), 1500)
      setInputWord('')
      return
    }

    if (!DICTIONARY.has(word)) {
      setInvalidWord('Not a valid word')
      setTimeout(() => setInvalidWord(''), 1500)
      setInputWord('')
      return
    }

    if (!findWordOnGrid(word, grid)) {
      setInvalidWord('Not on the grid')
      setTimeout(() => setInvalidWord(''), 1500)
      setInputWord('')
      return
    }

    if (foundWords.includes(word)) {
      setInvalidWord('Already found')
      setTimeout(() => setInvalidWord(''), 1500)
      setInputWord('')
      return
    }

    setFoundWords(prev => [...prev, word])
    setInputWord('')
    setSelectedCells([])

    socket?.emit('game:action', {
      type: 'boggle-word-found',
      playerId: localPlayer?.id,
      playerName: localPlayer?.name,
      word,
      score: getWordScore(word),
    })
  }, [inputWord, foundWords, grid, findWordOnGrid, socket, localPlayer, getWordScore])

  const nextRound = useCallback(() => {
    // Calculate and add round score before transitioning
    const roundScore = foundWords.reduce((sum, w) => sum + getWordScore(w), 0)

    if (currentRound >= TOTAL_ROUNDS) {
      setTotalScore(prev => prev + roundScore)
      setPhase('gameOver')
      const totalTime = (TOTAL_ROUNDS * GAME_TIME - timeLeft) * 1000
      const accuracy = foundWords.length > 0 ? Math.min(1, foundWords.length / 20) : 0
      onGameComplete(totalScore + roundScore, accuracy, totalTime)
    } else {
      setTotalScore(prev => prev + roundScore)
      setCurrentRound(prev => prev + 1)
      startCountdown()
    }

    socket?.emit('game:action', {
      type: 'boggle-round-end',
      playerId: localPlayer?.id,
      playerName: localPlayer?.name,
      round: currentRound,
      words: foundWords.length,
      score: roundScore,
    })
  }, [currentRound, timeLeft, foundWords, totalScore, onGameComplete, startCountdown, getWordScore, socket, localPlayer])

  // ====== All useEffect hooks ======

  // Initialize game
  useEffect(() => {
    const timer = setTimeout(() => {
      const g = generateGrid()
      setGrid(g)
      startCountdown()
    }, 0)
    return () => {
      clearTimeout(timer)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [generateGrid, startCountdown])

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
          endRound()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase, endRound])

  // Auto-focus
  useEffect(() => {
    if (phase === 'playing') inputRef.current?.focus()
  }, [phase])

  return (
    <div className="min-h-screen bg-background grid-bg scanlines relative flex flex-col items-center p-4">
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
              className="text-8xl font-bold neon-text-purple text-neon-purple"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="w-full max-w-xl flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold neon-text-purple text-neon-purple">🔤 Boggle</h2>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-neon-purple/50 text-neon-purple">
            Round {currentRound}/{TOTAL_ROUNDS}
          </Badge>
          <Badge variant="outline" className={`border-neon-purple/50 font-mono ${timeLeft <= 10 ? 'text-danger timer-pulse' : 'text-neon-purple'}`}>
            ⏱ {timeLeft}s
          </Badge>
          <Badge variant="outline" className="border-neon-green/50 text-neon-green font-mono">
            {totalScore + foundWords.reduce((s, w) => s + getWordScore(w), 0)} pts
          </Badge>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full max-w-xl mb-4">
        <Progress value={(timeLeft / GAME_TIME) * 100} className="h-1.5 bg-muted" />
      </div>

      <div className="w-full max-w-xl flex flex-col lg:flex-row gap-4">
        {/* Grid */}
        <Card className="flex-1 bg-card/50 neon-border-purple border">
          <CardContent className="p-4">
            <div className="grid grid-cols-4 gap-2">
              {grid.flat().map((cell, idx) => (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    if (phase === 'playing') {
                      setInputWord(prev => prev + cell.letter.toLowerCase())
                      inputRef.current?.focus()
                    }
                  }}
                  className={`
                    w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center
                    text-2xl font-bold rounded-lg border-2 transition-all
                    bg-secondary/50 border-neon-purple/30 text-foreground
                    hover:border-neon-purple/70 hover:bg-neon-purple/10
                    game-cell
                  `}
                >
                  {cell.letter}
                </motion.button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Input & Found Words */}
        <Card className="flex-1 bg-card/50 neon-border-purple border">
          <CardContent className="p-4 space-y-4">
            {/* Word Input */}
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={inputWord}
                onChange={e => setInputWord(e.target.value.toLowerCase().replace(/[^a-z]/g, ''))}
                onKeyDown={e => { if (e.key === 'Enter') submitWord() }}
                placeholder="Type a word..."
                className="flex-1 bg-secondary/30 border-neon-purple/30 focus-visible:border-neon-purple text-foreground font-mono"
                disabled={phase !== 'playing'}
              />
              <Button
                onClick={submitWord}
                disabled={phase !== 'playing' || inputWord.length < MIN_WORD_LENGTH}
                className="bg-neon-purple/20 border border-neon-purple/50 text-neon-purple hover:bg-neon-purple/30"
              >
                Add
              </Button>
            </div>

            {/* Invalid word message */}
            <AnimatePresence>
              {invalidWord && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-danger text-sm text-center"
                >
                  {invalidWord}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Found words */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-muted-foreground">
                  Found: <span className="text-neon-purple font-mono">{foundWords.length}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  Score: <span className="text-neon-green font-mono">{foundWords.reduce((s, w) => s + getWordScore(w), 0)}</span>
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-1">
                <AnimatePresence>
                  {foundWords.map((word, i) => (
                    <motion.div
                      key={word}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex justify-between items-center px-3 py-1.5 rounded bg-secondary/30"
                    >
                      <span className="font-mono text-foreground uppercase">{word}</span>
                      <Badge variant="outline" className="border-neon-purple/30 text-neon-purple text-xs">
                        +{getWordScore(word)}
                      </Badge>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {foundWords.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Find words in adjacent letters!
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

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
              <Card className="w-full max-w-md bg-card neon-border-purple border">
                <CardContent className="p-6 text-center space-y-4">
                  {phase === 'gameOver' ? (
                    <>
                      <h3 className="text-2xl font-bold neon-text-purple text-neon-purple">Game Over!</h3>
                      <p className="text-lg text-foreground">
                        Final Score: <span className="font-mono neon-text-purple text-neon-purple">{totalScore}</span>
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-xl font-bold neon-text-purple text-neon-purple">
                        Round {currentRound} Complete!
                      </h3>
                      <p className="text-foreground">
                        Words Found: <span className="font-mono text-neon-purple">{foundWords.length}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Round Score: <span className="text-neon-green font-mono">{foundWords.reduce((s, w) => s + getWordScore(w), 0)}</span> pts
                      </p>
                    </>
                  )}
                  <Button
                    onClick={nextRound}
                    className="w-full bg-neon-purple/20 border border-neon-purple/50 text-neon-purple hover:bg-neon-purple/30"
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
