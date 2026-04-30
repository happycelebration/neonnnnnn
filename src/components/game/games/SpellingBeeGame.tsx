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

// ====== DICTIONARY ======
const DICTIONARY = new Set([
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
  'race','rack','raft','rage','raid','rail','rain','rake','ramp','rang','rank','rare','rash','rate','rave','read','real','reap','rear','reef','rein','rely','rent','rest','rice','rich','ride','rift','ring','riot','rise','risk','road','roam','roar','robe','rock','rode','role','roll','roof','room','root','rope','rose','rosy','rout','rove','rude','ruin','rule','rung','ruse','rush','rust',
  'sack','safe','sage','said','sail','sake','sale','salt','same','sand','sane','sang','sank','save','scan','scar','seal','seam','seat','sect','seed','seek','seem','seen','self','sell','send','sent','shed','shin','ship','shop','shot','show','shut','sick','side','sift','sigh','sign','silk','sing','sink','site','size','skim','skin','skip','slab','slam','slap','slat','slay','sled','slew','slid','slim','slip','slit','slot','slow','slug','slum','snap','snip','snow','soak','soap','soar','sock','soda','soft','soil','sold','sole','some','song','soon','sore','sort','soul','sour','span','spar','spec','sped','spin','spit','spot','spur','stab','stag','star','stay','stem','step','stew','stir','stop','stub','stud','such','suit','sulk','sung','sunk','sure','surf','swan','swap','swim',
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
  'giant','given','gland','glass','gleam','glide','globe','gloom','glory','gloss','glove','going','grace','grade','grain','grand','grant','grape','grasp','grass','grave','great','greed','green','greet','grief','grill','grind','groan','groom','gross','group','grove','growl','grown','guard','guess','guest','guide','guild','guilt',
  'habit','happy','harsh','haste','haunt','haven','heart','heavy','hedge','hence','hobby','honey','honor','horse','hotel','house','human','humor','hurry',
  'ideal','image','imply','index','indie','inner','input','irony','issue','ivory',
  'jewel','joint','joker','judge','juice','juicy',
  'knack','kneel','knife','knock','known',
  'label','labor','lance','large','laser','latch','later','laugh','layer','leach','learn','lease','least','leave','ledge','legal','lemon','level','lever','light','limit','linen','liner','liver','lobby','local','lodge','logic','loose','lover','lower','loyal','lucky','lunar','lunch','lunge','lyric',
  'magic','major','maker','manor','maple','march','match','maybe','mayor','media','melon','mercy','merit','merry','metal','meter','midst','might','minor','minus','mirth','model','money','month','moose','moral','motor','mound','mount','mourn','mouse','mouth','movie','muddy','music','myths',
  'naive','nasty','naval','nerve','never','newly','night','noble','noise','north','noted','novel','nurse',
  'ocean','offer','often','olive','onset','opera','orbit','order','other','ought','outer','owner','oxide','ozone',
  'paint','panel','panic','paper','party','paste','patch','pause','peace','peach','pearl','pedal','penny','perch','phase','phone','photo','piano','piece','pilot','pinch','pixel','place','plaid','plain','plane','plant','plate','plaza','plead','pluck','plumb','plume','plump','point','polar','poser','pound','power','press','price','pride','prime','print','prior','prize','probe','prone','proof','proud','prove','proxy','prune','psalm','pulse','punch','pupil','purge','purse','pushy',
  'quack','qualm','queen','query','quest','queue','quick','quiet','quilt','quirk','quota','quote',
  'radar','radio','raise','rally','ranch','range','rapid','ratio','reach','react','ready','realm','rebel','refer','reign','relax','relay','renew','repay','reply','rider','ridge','rifle','right','rigid','risen','risky','rival','river','robin','robot','rocky','rogue','rouge','rough','round','route','rover','royal','ruler','rural',
  'sadly','saint','salad','salty','sauce','scale','scare','scarf','scene','scent','scope','score','scout','scrap','sense','serve','seven','shade','shady','shaft','shake','shall','shame','shape','share','sharp','shave','shawl','shear','sheep','sheer','sheet','shelf','shell','shift','shine','shiny','shirt','shock','shore','short','shout','shove','shown','shrub','sight','since','sixth','sixty','sized','skill','skull','slash','slate','slave','sleep','sleet','slice','slide','slope','small','smart','smell','smile','smith','smoke','snack','snail','snake','snare','sneak','solar','solid','solve','sorry','sound','south','space','spare','spark','speak','spear','speed','spell','spend','spice','spicy','spike','spill','spine','spite','split','spoke','spoon','sport','spray','squad','squaw','stack','staff','stage','stain','stair','stake','stale','stall','stamp','stand','stare','stark','start','state','stave','stays','steak','steal','steam','steel','steep','steer','stern','stick','stiff','still','stock','stoic','stoke','stone','stood','stool','stoop','store','stork','storm','story','stout','stove','strap','straw','strip','stuck','study','stuff','stump','stung','stunk','style','sugar','suite','super','surge','swamp','swarm','swear','sweat','sweep','sweet','swell','swept','swift','swing','swirl','sword',
  'table','taken','taste','teach','tempo','thank','theft','their','theme','there','thick','thief','thigh','thing','think','third','thorn','those','three','threw','throw','thumb','tiger','tight','timer','tired','title','toast','today','token','topic','total','touch','tough','tower','toxic','trace','track','trade','trail','train','trait','trash','treat','trend','trial','tribe','trick','tried','troop','trout','truck','truly','trump','trunk','trust','truth','tulip','tumor','tunic','twice','twine','twist',
  'ultra','uncle','under','union','unite','unity','until','upper','upset','urban','usage','usual','utter',
  'vague','valid','value','valve','vapor','vault','venue','verse','video','vigor','vinyl','viral','virus','visit','visor','vista','vital','vivid','vocal','vodka','voice','voter','vouch',
  'wages','wagon','waist','waste','watch','water','weary','weave','wedge','weigh','weird','whale','wheat','wheel','where','which','while','whine','white','whole','whose','wider','witch','woman','world','worry','worse','worst','worth','would','wound','wrath','wreck','wrist','write','wrong','wrote',
  'yacht','yield','young','youth',
  'zebra','zesty',
  // 6-letter words
  'absorb','accent','accept','access','across','action','active','actual','afford','agency','agenda','almost','amount','animal','annual','answer','anyway','appeal','appear','around','arrive','artist','assume','attach','attack','attend','autumn',
  'backup','banner','basket','battle','beauty','become','before','behalf','behind','belong','beside','beyond','bishop','bitter','blanch','bonfire','borrow','bottle','bottom','bounce','branch','breach','breath','breeze','bridge','bright','broken','bronze','browse','bubble','bucket','budget','bundle','burden','butter','button',
  'candle','canvas','carbon','career','castle','casual','caught','center','change','charge','cheese','cherry','choice','choose','church','circle','client','closed','closet','cobalt','coffee','colony','column','combat','common','comply','copper','corner','costly','cotton','county','course','cousin','cradle','create','credit','crisis','custom',
  'damage','danger','dealing','debate','decade','decide','defeat','defend','define','degree','demand','depart','deploy','depend','deputy','derive','desert','design','desire','detail','detect','device','devote','differ','dinner','direct','divide','doctor','domain','donate','double','dragon','driven','driver','during',
  'easily','eating','editor','effect','effort','eleven','emerge','employ','enable','endure','energy','engage','engine','enough','ensure','entire','entity','escape','estate','evolve','exceed','except','excite','excuse','exempt','expand','expect','expert','export','expose','extend','extent','exotic',
  'fabric','facing','factor','fairly','fallen','family','famous','farmer','father','fathom','fellow','female','fierce','figure','filter','finder','finger','finish','fiscal','flavor','flight','flower','flying','follow','forbid','forced','forest','forget','formal','format','former','fossil','foster','freeze','friend','frozen','fulfil','future',
  'galaxy','garden','garlic','gather','gender','gentle','gently','gifted','glance','global','golden','govern','gravel','growth','guitar',
  'handle','happen','hardly','hazard','health','heaven','height','helmet','hidden','honest','horror','hostile','hunger','hunter','hybrid',
  'ignore','impact','import','impose','income','indeed','indoor','infant','inform','injure','injury','insect','insert','inside','insist','intact','intend','intent','invest','island','itself',
  'jacket','jungle','junior',
  'kernel','kidney','knight',
  'ladder','launch','lawyer','layout','league','legend','lender','lesson','letter','likely','linear','liquid','listen','litter','little','lively','living','lonely','lookup','lovely','luxury',
  'magnet','mainly','manage','manner','marble','margin','marine','market','master','matter','meadow','medium','member','memory','mental','mentor','merger','method','middle','mighty','miller','mining','minute','mirror','mobile','modern','modest','modify','moment','monkey','mortal','mostly','mother','motion','motive','museum','mutual','mystic',
  'namely','narrow','nation','nature','nearby','nearly','needle','nobody','normal','notice','notion','number',
  'obtain','occupy','offend','office','offset','online','oppose','option','orange','origin','outfit','outlet','output','oxygen',
  'packet','palace','parent','parish','patrol','patron','patter','peanut','pencil','people','pepper','period','permit','person','phrase','pigeon','pillar','planet','player','please','pledge','plenty','plunge','pocket','poetry','poison','police','policy','polish','polite','ponder','portal','poster','potato','powder','prayer','prefer','pretty','prince','prison','profit','proper','proven','public','pursue','puzzle',
  'rabbit','racial','random','rarely','rather','rating','reader','really','reason','recall','recent','record','reduce','reform','regard','regime','region','regret','reject','relate','relief','remain','remedy','remote','remove','render','rental','repair','repeat','report','rescue','resist','resort','result','retail','retain','retire','return','reveal','review','revolt','reward','rhythm','robust','rocket','roller','rotten','rubber','ruling','rumour','runner',
  'sacred','saddle','safari','safely','safety','sailor','sample','sandal','scheme','school','screen','script','search','season','second','secure','select','senior','serial','series','server','settle','severe','shadow','shaman','shield','signal','silent','silver','simple','simply','singer','single','sister','sketch','slight','slowly','smooth','soccer','social','solely','solemn','solver','source','sphere','spider','spiral','spirit','splash','sponge','spread','spring','square','stable','status','steady','stereo','sticky','stitch','stolen','strain','strand','streak','stream','street','stress','strict','strike','string','stripe','stroke','strong','studio','submit','subtle','sudden','suffer','summer','summit','sunday','sunset','superb','supply','surely','survey','switch','symbol','syntax','system',
  'tackle','talent','target','temple','tenant','tender','terror','thesis','thirst','thorny','thread','threat','thrill','thrive','throne','thrust','ticket','timber','tissue','tongue','travel','treaty','tribal','trophy','tunnel','turkey','twelve','twenty','tycoon',
  'unfair','unfold','unique','united','unlike','unlock','unveil','update','uphold','upturn','useful','utmost',
  'valley','vanish','varied','vendor','vessel','victim','viewer','violet','virgin','vision','visual','volume','vortex',
  'walker','wallet','wander','warmth','wealth','weapon','weekly','weight','wicked','widely','window','winner','winter','wisdom','wonder','worker','worthy','writer',
  'yearly',
  'zenith','zipper','zodiac',
  // 7-letter words
  'abandon','ability','absence','academy','achieve','acquire','address','advance','adverse','advisor','amazing','ancient','anxiety','anybody','applied','arrange','article','attempt','attract','auction','average','awesome',
  'balance','banking','barrier','battery','bearing','because','bedroom','believe','beneath','benefit','besides','between','billion','brother','browser','buffalo','builder','burning','cabinet',
  'calcium','caliber','calling','capable','capital','captain','capture','cardiac','careful','catalog','caution','ceiling','central','century','certain','chamber','chapter','charity','chassis','checker','chicken','chronic','circuit','citizen','classic','climate','closing','cluster','coastal','collect','college','comfort','command','comment','compact','company','compare','compete','complex','compose','compute','concept','concern','conduct','confirm','confuse','connect','consent','consist','contact','contain','content','context','control','convert','correct','corrupt','costume','council','counter','country','courage','creator','cricket','current','cushion','customs','cutting',
  'dealing','decline','default','defence','deficit','deliver','density','deposit','deserve','desktop','despite','destiny','destroy','develop','devoted','dialect','diamond','digital','disable','dismiss','display','dispute','distant','disturb','diverse','dolphin','donated','doorway','dormant','drawing','dressed','driving','dropped','dynamic',
  'eclipse','economy','edition','educate','elderly','elegant','element','elevate','embrace','emotion','emperor','empress','endless','enforce','engaged','enhance','epidemy','erratic','essence','eternal','evening','evident','examine','example','excited','execute','exhibit','expense','expired','explain','exploit','explore','exposed','express','extract','extreme',
  'factory','faculty','failure','fashion','feature','fiction','fifteen','fighter','filling','finally','finance','finding','firefly','fitness','fixture','forever','formula','fortune','forward','founded','founder','freight','fulfill','funding','funeral','furnace','further',
  'gallery','gateway','general','genuine','geology','glamour','glimpse','graphic','grasped','gravity','greater','grocery','growing','habitat','halfway','handful','handler','hanging','harbour','harmony','harvest','heading','healthy','hearing','heating','heavily','helpful','highway','himself','history','holding','holiday','horizon','hosting','housing','however','hundred','hunting','husband',
  'illegal','imagine','immense','implied','improve','impulse','include','inhabit','initial','inquiry','insight','inspect','install','instant','instead','integer','intense','interim','inquiry','invalid','involve','isolate',
  'journal','journey','justice','justify',
  'kitchen','knowing',
  'landing','lasting','leading','learned','leather','lecture','lengthy','liberal','liberty','library','licence','limited','listing','literal','loading','logical','longest','loyalty',
  'machine','manager','mankind','mansion','martial','massive','mastery','measure','medical','meeting','mention','mercury','message','million','mineral','minimal','minimum','miracle','mission','mixture','modular','monitor','monster','monthly','morning','mounted','musical','mystery',
  'narrate','natural','neither','neutral','notable','nothing','noticing','nuclear','nursery','nursing',
  'obvious','offense','officer','opening','operate','opinion','optimal','organic','outline','outlook','outside','overall','oversee','overlap','oxidize',
  'package','painful','painter','parking','partial','partner','passage','passing','passion','passive','patient','patriot','pattern','payload','payment','penalty','pending','pension','percent','perfect','perhaps','persist','pioneer','plastic','playful','pleased','podcast','pointer','polaris','politic','popular','portion','pottery','poverty','predict','premier','premium','prepare','present','prevent','primary','printer','privacy','private','problem','proceed','process','produce','product','profile','program','project','promise','promote','protect','protein','protest','provide','publish','purpose','pursuit','puzzle',
  'qualify','quality','quantum','quarter','quickly','quietly',
  'radical','rainbow','ranging','reading','reality','realize','receipt','receive','recover','recruit','reduced','reflect','refugee','regular','related','relaxed','release','remains','removal','replace','request','require','reserve','resolve','respect','respond','restore','results','retired','retreat','returns','reverse','revival','revolve','routine','royalty','running','rupture',
  'sadness','satisfy','scholar','science','scratch','section','segment','serious','serving','session','setting','seventh','shelter','shortly','shuttle','silence','silicon','similar','skilled','slender','smaller','smoking','snippet','society','soldier','somehow','speaker','special','sponsor','stadium','startup','station','storage','strange','stretch','student','stumble','subject','succeed','success','suggest','summary','sunrise','support','supreme','surface','surgeon','surplus','survive','suspect','suspend','symptom',
  'tactics','teacher','tension','terrain','therapy','thermal','thought','through','thunder','tobacco','tonight','totally','tourism','tourist','trading','traffic','trainer','trouble','turning','typical',
  'umbrella','unhappy','uniform','utility',
  'vaccine','variety','vehicle','venture','verdict','version','veteran','victory','village','vintage','violent','virtual','visible','vitamin','volcano','voltage',
  'walking','wanting','warfare','warming','warning','warrior','wearing','weather','website','wedding','weekend','welcome','welfare','western','whisper','willing','winning','without','witness','working','worship','writing',
  'younger',
  'zealous',
])

const GAME_TIME = 90
const TOTAL_ROUNDS = 3

// Letter sets for different rounds (with good pangram potential)
const LETTER_SETS = [
  // Round 1 - easier
  { center: 't', outer: ['a', 'p', 'l', 'e', 's', 'r'] },
  { center: 'n', outer: ['o', 't', 'e', 's', 'a', 'l'] },
  { center: 'r', outer: ['a', 'i', 'n', 'e', 's', 't'] },
  { center: 'e', outer: ['a', 'r', 't', 's', 'i', 'n'] },
  // Round 2 - medium
  { center: 'g', outer: ['a', 'r', 'd', 'e', 'n', 'i'] },
  { center: 'l', outer: ['p', 'a', 'n', 't', 'i', 'e'] },
  { center: 'm', outer: ['a', 'r', 'c', 'h', 'i', 'n'] },
  { center: 'w', outer: ['a', 't', 'e', 'r', 'i', 'n'] },
  // Round 3 - harder
  { center: 'c', outer: ['h', 'a', 'r', 'm', 'i', 'n'] },
  { center: 'b', outer: ['r', 'a', 'i', 'n', 's', 't'] },
  { center: 'k', outer: ['n', 'i', 'g', 'h', 't', 's'] },
  { center: 'f', outer: ['l', 'a', 'm', 'i', 'n', 'e'] },
]

interface SpellingBeeGameProps {
  onGameComplete: (score: number, accuracy: number, timeMs: number) => void
}

export default function SpellingBeeGame({ onGameComplete }: SpellingBeeGameProps) {
  const { socket, localPlayer } = useGameStore()

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'roundEnd' | 'gameOver'>('countdown')
  const [countdown, setCountdown] = useState(3)
  const [currentRound, setCurrentRound] = useState(1)
  const [centerLetter, setCenterLetter] = useState('t')
  const [outerLetters, setOuterLetters] = useState<string[]>(['a', 'p', 'l', 'e', 's', 'r'])
  const [inputWord, setInputWord] = useState('')
  const [foundWords, setFoundWords] = useState<string[]>([])
  const [invalidWord, setInvalidWord] = useState('')
  const [totalScore, setTotalScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(GAME_TIME)
  const [roundStartTime, setRoundStartTime] = useState(0)
  const [pangramFound, setPangramFound] = useState(false)
  const [scorePop, setScorePop] = useState<{ points: number; id: number } | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval>>()
  const inputRef = useRef<HTMLInputElement>(null)
  const scorePopId = useRef(0)

  const allLetters = useCallback(() => {
    return [centerLetter, ...outerLetters].map(l => l.toLowerCase())
  }, [centerLetter, outerLetters])

  const isPangram = useCallback((word: string): boolean => {
    const letters = allLetters()
    return letters.every(l => word.toLowerCase().includes(l))
  }, [allLetters])

  const isValidWord = useCallback((word: string): { valid: boolean; reason?: string } => {
    const lower = word.toLowerCase()
    if (lower.length < 4) return { valid: false, reason: 'Too short (min 4 letters)' }
    if (!lower.includes(centerLetter.toLowerCase())) return { valid: false, reason: `Must contain "${centerLetter.toUpperCase()}"` }

    const letters = allLetters()
    for (const char of lower) {
      if (!letters.includes(char)) return { valid: false, reason: `Letter "${char.toUpperCase()}" not available` }
    }

    if (!DICTIONARY.has(lower)) return { valid: false, reason: 'Not a valid word' }
    if (foundWords.includes(lower)) return { valid: false, reason: 'Already found' }

    return { valid: true }
  }, [centerLetter, allLetters, foundWords])

  const getWordScore = useCallback((word: string): number => {
    const len = word.length
    let score = 1 // base for 4 letters
    if (len === 5) score = 2
    else if (len === 6) score = 4
    else if (len >= 7) score = len * 2

    if (isPangram(word)) score += 15

    return score
  }, [isPangram])

  // ====== All useCallback declarations (before useEffect) ======

  const startCountdown = useCallback(() => {
    setPhase('countdown')
    setCountdown(3)
  }, [])

  const startRound = useCallback(() => {
    // Pick a letter set based on round
    const roundIndex = (currentRound - 1) % LETTER_SETS.length
    const letterSet = LETTER_SETS[roundIndex]
    setCenterLetter(letterSet.center)
    setOuterLetters(letterSet.outer)
    setFoundWords([])
    setInputWord('')
    setInvalidWord('')
    setPangramFound(false)
    setPhase('playing')
    setTimeLeft(GAME_TIME)
    setRoundStartTime(Date.now())
    inputRef.current?.focus()
  }, [currentRound])

  const endRound = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('roundEnd')
  }, [])

  const submitWord = useCallback(() => {
    const word = inputWord.toLowerCase().trim()
    if (!word) return

    const result = isValidWord(word)
    if (!result.valid) {
      setInvalidWord(result.reason || 'Invalid word')
      setTimeout(() => setInvalidWord(''), 1500)
      setInputWord('')
      return
    }

    const points = getWordScore(word)
    setFoundWords(prev => [...prev, word])
    setInputWord('')
    setScorePop({ points, id: ++scorePopId.current })
    setTimeout(() => setScorePop(null), 800)

    if (isPangram(word)) setPangramFound(true)

    socket?.emit('game:action', {
      type: 'spelling-bee-word-found',
      playerId: localPlayer?.id,
      playerName: localPlayer?.name,
      word,
      score: points,
      isPangram: isPangram(word),
    })
  }, [inputWord, isValidWord, getWordScore, isPangram, socket, localPlayer])

  const nextRound = useCallback(() => {
    // Calculate and add round score
    const roundScore = foundWords.reduce((sum, w) => sum + getWordScore(w), 0)

    if (currentRound >= TOTAL_ROUNDS) {
      setTotalScore(prev => prev + roundScore)
      setPhase('gameOver')
      const totalTime = (TOTAL_ROUNDS * GAME_TIME - timeLeft) * 1000
      const accuracy = foundWords.length > 0 ? Math.min(1, foundWords.length / 15) : 0
      onGameComplete(totalScore + roundScore, accuracy, totalTime)
    } else {
      setTotalScore(prev => prev + roundScore)
      setCurrentRound(prev => prev + 1)
      startCountdown()
    }

    socket?.emit('game:action', {
      type: 'spelling-bee-round-end',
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

  // Honeycomb positions
  const hexPositions = [
    { x: 0, y: -1 },      // top
    { x: 0.87, y: -0.5 }, // top-right
    { x: 0.87, y: 0.5 },  // bottom-right
    { x: 0, y: 1 },       // bottom
    { x: -0.87, y: 0.5 }, // bottom-left
    { x: -0.87, y: -0.5 },// top-left
  ]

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
              className="text-8xl font-bold neon-text-yellow text-neon-yellow"
            >
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="w-full max-w-lg flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold neon-text-yellow text-neon-yellow">🐝 Spelling Bee</h2>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-neon-yellow/50 text-neon-yellow">
            Round {currentRound}/{TOTAL_ROUNDS}
          </Badge>
          <Badge variant="outline" className={`border-neon-yellow/50 font-mono ${timeLeft <= 10 ? 'text-danger timer-pulse' : 'text-neon-yellow'}`}>
            ⏱ {timeLeft}s
          </Badge>
          <Badge variant="outline" className="border-neon-green/50 text-neon-green font-mono">
            {totalScore + foundWords.reduce((s, w) => s + getWordScore(w), 0)} pts
          </Badge>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full max-w-lg mb-4">
        <Progress value={(timeLeft / GAME_TIME) * 100} className="h-1.5 bg-muted" />
      </div>

      <div className="w-full max-w-lg flex flex-col items-center gap-4">
        {/* Honeycomb */}
        <Card className="w-full bg-card/50 neon-border-yellow border">
          <CardContent className="p-6 flex flex-col items-center">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72">
              {/* Center letter */}
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setInputWord(prev => prev + centerLetter.toUpperCase())
                  inputRef.current?.focus()
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center text-2xl sm:text-3xl font-bold bg-neon-yellow/30 border-2 border-neon-yellow text-neon-yellow neon-glow-yellow"
              >
                {centerLetter.toUpperCase()}
              </motion.button>

              {/* Outer letters */}
              {outerLetters.map((letter, i) => {
                const pos = hexPositions[i]
                const radius = 90
                const x = pos.x * radius
                const y = pos.y * radius

                return (
                  <motion.button
                    key={i}
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setInputWord(prev => prev + letter.toUpperCase())
                      inputRef.current?.focus()
                    }}
                    className="absolute top-1/2 left-1/2 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-xl sm:text-2xl font-bold bg-secondary/50 border-2 border-neon-yellow/30 text-foreground hover:border-neon-yellow/60 hover:bg-neon-yellow/10 transition-colors"
                    style={{
                      transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
                    }}
                  >
                    {letter.toUpperCase()}
                  </motion.button>
                )
              })}
            </div>

            {/* Input */}
            <div className="w-full flex gap-2 mt-4">
              <Input
                ref={inputRef}
                value={inputWord}
                onChange={e => setInputWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                onKeyDown={e => { if (e.key === 'Enter') submitWord() }}
                placeholder="Type a word..."
                className="flex-1 bg-secondary/30 border-neon-yellow/30 focus-visible:border-neon-yellow text-foreground font-mono text-center text-lg"
                disabled={phase !== 'playing'}
              />
              <Button
                onClick={submitWord}
                disabled={phase !== 'playing' || inputWord.length < 4}
                className="bg-neon-yellow/20 border border-neon-yellow/50 text-neon-yellow hover:bg-neon-yellow/30 font-bold"
              >
                Enter
              </Button>
            </div>

            {/* Score pop */}
            <AnimatePresence>
              {scorePop && (
                <motion.div
                  key={scorePop.id}
                  initial={{ opacity: 0, y: 0, scale: 0.5 }}
                  animate={{ opacity: 1, y: -30, scale: 1.2 }}
                  exit={{ opacity: 0, y: -50 }}
                  transition={{ duration: 0.6 }}
                  className="text-neon-green font-bold text-xl neon-text-green"
                >
                  +{scorePop.points}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Invalid message */}
            <AnimatePresence>
              {invalidWord && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-danger text-sm mt-2"
                >
                  {invalidWord}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Pangram notice */}
            {pangramFound && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-2 px-4 py-1 rounded-full bg-neon-green/20 border border-neon-green/50 text-neon-green text-sm font-bold"
              >
                ✨ PANGRAM FOUND! +15 Bonus
              </motion.div>
            )}
          </CardContent>
        </Card>

        {/* Found Words */}
        <Card className="w-full bg-card/50 neon-border-yellow border">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-muted-foreground">
                Found: <span className="text-neon-yellow font-mono">{foundWords.length}</span>
              </span>
              <span className="text-sm text-muted-foreground">
                Score: <span className="text-neon-green font-mono">{foundWords.reduce((s, w) => s + getWordScore(w), 0)}</span>
              </span>
            </div>
            <div className="max-h-48 overflow-y-auto custom-scrollbar">
              <div className="flex flex-wrap gap-1.5">
                <AnimatePresence>
                  {foundWords.map((word, i) => (
                    <motion.div
                      key={word}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <Badge
                        variant="outline"
                        className={`${isPangram(word) ? 'border-neon-green/50 text-neon-green' : 'border-neon-yellow/30 text-neon-yellow'} font-mono uppercase`}
                      >
                        {word} +{getWordScore(word)}
                      </Badge>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              {foundWords.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-3">
                  Words must be 4+ letters and contain &quot;{centerLetter.toUpperCase()}&quot;
                </p>
              )}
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
              <Card className="w-full max-w-md bg-card neon-border-yellow border">
                <CardContent className="p-6 text-center space-y-4">
                  {phase === 'gameOver' ? (
                    <>
                      <h3 className="text-2xl font-bold neon-text-yellow text-neon-yellow">Game Over!</h3>
                      <p className="text-lg text-foreground">
                        Final Score: <span className="font-mono neon-text-yellow text-neon-yellow">{totalScore}</span>
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-xl font-bold neon-text-yellow text-neon-yellow">
                        Round {currentRound} Complete!
                      </h3>
                      <p className="text-foreground">
                        Words Found: <span className="font-mono text-neon-yellow">{foundWords.length}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Round Score: <span className="text-neon-green font-mono">{foundWords.reduce((s, w) => s + getWordScore(w), 0)}</span> pts
                      </p>
                      {pangramFound && (
                        <p className="text-neon-green text-sm">✨ Pangram found!</p>
                      )}
                    </>
                  )}
                  <Button
                    onClick={nextRound}
                    className="w-full bg-neon-yellow/20 border border-neon-yellow/50 text-neon-yellow hover:bg-neon-yellow/30"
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
