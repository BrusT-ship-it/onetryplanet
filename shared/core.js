// Original playful instrumental and sound design. No samples or external services.
let ctx, musicBus, fxBus, loopTimer, playing=false, phrase=0, musicNodes=new Set();
function init(){try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();musicBus=ctx.createGain();musicBus.gain.value=.22;musicBus.connect(ctx.destination);fxBus=ctx.createGain();fxBus.gain.value=.32;fxBus.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return true;}catch{return false;}}
function note(f,t,d,vol,type,bus,track=false,end=f){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(end!==f)o.frequency.exponentialRampToValueAtTime(end,t+d*.8);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+.02);if(track){musicNodes.add(o);o.onended=()=>musicNodes.delete(o);}return o;}
const hz=n=>440*2**((n-69)/12);
// Bouncy, original syncopated motif; mallet-like lead and soft pizzicato bass.
const bars=[[72,76,null,79,77,null,74,71],[69,null,72,76,null,74,71,null],[74,77,null,81,79,77,null,74],[67,71,74,null,72,69,67,null],[76,79,null,81,84,null,81,76],[77,null,81,79,null,76,74,null],[72,74,77,null,76,74,71,null],[69,67,null,71,72,null,null,null]];
const bass=[48,45,50,43,48,53,50,43];
const dogBars=[[67,null,70,72,null,75,72,70],[65,null,69,72,69,null,67,65],[70,74,null,77,75,74,null,70],[67,null,71,74,null,71,69,67],[72,75,null,79,77,null,75,72],[69,null,72,76,72,69,null,65],[70,74,77,null,75,74,72,null],[67,70,null,69,67,null,null,null]];
const dogBass=[43,41,46,43,48,41,46,43];let musicTheme='';
function scheduleToast(){if(!playing||!ctx)return;const t=ctx.currentTime+.045,step=.19+Math.random()*.045,k=phrase++%bars.length;bars[k].forEach((n,i)=>{if(n!==null){note(hz(n),t+i*step,.16,.17,'sine',musicBus,true);note(hz(n+12),t+i*step,.08,.035,'triangle',musicBus,true);}});[0,4].forEach((i,j)=>note(hz(bass[k]+j*7),t+i*step,.28,.14,'triangle',musicBus,true));loopTimer=setTimeout(schedule,step*8000);}
function scheduleDogs(){if(!playing||!ctx)return;const t=ctx.currentTime+.045,step=.165,k=phrase++%dogBars.length;dogBars[k].forEach((n,i)=>{if(n!==null){note(hz(n),t+i*step,.13,.115,'triangle',musicBus,true,hz(n-.25));note(hz(n-12),t+i*step,.085,.043,'sine',musicBus,true);}});[0,2,4,6].forEach((i,j)=>{note(hz(dogBass[k]+(j%2?7:0)),t+i*step,.17,.13,'sine',musicBus,true);if(j%2)note(hz(91),t+i*step,.035,.025,'triangle',musicBus,true,hz(72));});loopTimer=setTimeout(schedule,step*8000);}
function schedule(){if(musicTheme==='dogs')scheduleDogs();else scheduleToast();}
function music(enabled){const theme=location.hash==='#hungry-dogs'?'dogs':'toast';if(!enabled||(playing&&musicTheme!==theme)){playing=false;clearTimeout(loopTimer);for(const o of musicNodes){try{o.stop()}catch{}}musicNodes.clear();if(!enabled){musicTheme='';return;}}if(!init()||playing)return;if(musicTheme!==theme)phrase=0;musicTheme=theme;playing=true;schedule();}
// V012: original Foley-style cartoon effects; no samples. All are triggered after scoring.
function noiseFX(t,d,vol,frequency,end=frequency,type='bandpass'){
 const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1);
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=buf;filter.type=type;filter.Q.value=.75;filter.frequency.setValueAtTime(frequency,t);filter.frequency.exponentialRampToValueAtTime(end,t+d);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+d);source.connect(filter).connect(gain).connect(fxBus);source.start(t);source.stop(t+d);
}
function boing(t){note(115,t,.15,.25,'triangle',fxBus,false,490);note(490,t+.095,.23,.14,'sine',fxBus,false,180);noiseFX(t,.09,.07,1700,500);}
function squeak(t,f,end,d=.16){note(f,t,d,.12,'triangle',fxBus,false,end);note(f*2,t,d*.7,.024,'sine',fxBus,false,end*2);}
function sound(kind,enabled){if(!enabled||!init())return;try{
 const t=ctx.currentTime+.012;
 if(kind==='burnt'){
  // Spring eject, two comic coughs, low descending trombone-like note, smoke hiss.
  boing(t);noiseFX(t+.20,.24,.21,1300,360);squeak(t+.23,280,115,.21);noiseFX(t+.52,.16,.17,1000,310);squeak(t+.53,240,100,.18);
  note(205,t+.70,.46,.13,'sawtooth',fxBus,false,67);noiseFX(t+.14,1.30,.095,2100,450,'lowpass');
 }else if(kind==='earlyFail'){
  boing(t);squeak(t+.26,530,190,.33);squeak(t+.62,350,120,.35);note(155,t+.85,.29,.12,'triangle',fxBus,false,80);
 }else if(kind==='perfect'||kind==='next'){
  boing(t);squeak(t+.27,430,700,.13);squeak(t+.41,620,960,.16);
  const melody=kind==='perfect'?[72,76,79,84]:[72,76,79];melody.forEach((n,i)=>{note(hz(n),t+.56+i*.095,.22,.15,'triangle',fxBus);note(hz(n+12),t+.56+i*.095,.10,.045,'sine',fxBus);});
  noiseFX(t+.90,.13,.055,3800,1700);
 }else if(kind==='start'){note(260,t,.12,.12,'triangle',fxBus,false,390);}
 }catch{}}



const $=id=>document.getElementById(id);
const words={cs:{hero:'Jeden den. Jeden pokus.<br>Jedna planeta.',intro:'První čtyři hry OneTryPlanet. Vyzkoušej první dva hratelné prototypy.',playable:'HRATELNÉ',planned:'V PLÁNU',toastDesc:'Zachraň toast před spálením!',dogsDesc:'Rozděl pamlsek spravedlivě.',orangeDesc:'Vymačkej přesné množství džusu.',burgerDesc:'Poskládej ingredience ve správném pořadí.',play:'HRÁT',labNote:'Neomezené testovací pokusy • Bez účtu • Výsledky pouze v tomto prohlížeči',back:'‹ Hry',round:'KOLO',score:'SKÓRE',best:'REKORD',restart:'Nová hra',deviation:'ODCHYLKA',roundPoints:'BODY ZA KOLO',settings:'Vývojářské nastavení',settingsNote:'V testovacím režimu lze měnit parametry. Úprava nastavení nezapisuje rekord.',visibility:'Viditelný odpočet (s)',multiplier:'Tolerance ×',maxRounds:'Počet kol',defaults:'Výchozí nastavení',testNote:'Testovací verze • Žádné oficiální žebříčky ani ochrana proti podvádění.',ready:'PŘIPRAVEN?',seconds:'SEKUND',start:'ZAČÍT HRU',watch:'SLEDUJ ODPOČET',watchStatus:'Sleduj odpočet. Za chvíli zmizí.',waiting:'Počkej na skrytí…',estimate:'ODHADNI NULU!',hiddenStatus:'Stiskni STOP těsně před nulou. Po vypršení času se toast spálí.',idleStatus:'Sleduj čísla. Až zmizí, zastav odpočet těsně před nulou. Po vypršení času automaticky prohráváš.',next:'DALŠÍ KOLO',again:'HRÁT ZNOVU',early:'Moc brzy!',perfect:'Zlatavý toast!',late:'Trochu připečený!',burnt:'Spálený toast!',expired:'ČAS VYPRŠEL',burntFail:'Toast se spálil. Konec hry.',passed:'Postupuješ do dalšího kola.',failed:'Mimo toleranci. Konec hry.',won:'Všechna kola zvládnuta!',limit:'Tolerance',before:'dříve',after:'později',exact:'přesně',newBest:'Nový osobní rekord!',interrupted:'Pokus přerušen – stránka nebyla aktivní. Zahraj si znovu.',custom:'Vlastní testovací nastavení',sound:'Zvuk'},en:{hero:'One day. One try.<br>One planet.',intro:'The first four OneTryPlanet games. Try our first two playable prototypes.',playable:'PLAYABLE',planned:'PLANNED',toastDesc:'Save the toast from burning!',dogsDesc:'Share the treat fairly.',orangeDesc:'Squeeze the right amount of juice.',burgerDesc:'Stack the ingredients in order.',play:'PLAY',labNote:'Unlimited test runs • No account • Results stored in this browser',back:'‹ Games',round:'ROUND',score:'SCORE',best:'BEST',restart:'New game',deviation:'DEVIATION',roundPoints:'ROUND POINTS',settings:'Developer settings',settingsNote:'Change parameters in test mode. Custom settings do not count toward your best.',visibility:'Visible countdown (s)',multiplier:'Tolerance ×',maxRounds:'Rounds',defaults:'Restore defaults',testNote:'Test build • No official leaderboards or anti-cheat.',ready:'READY?',seconds:'SECONDS',start:'START GAME',watch:'WATCH THE TIMER',watchStatus:'Watch the countdown. It will disappear soon.',waiting:'Wait for the timer…',estimate:'GUESS ZERO!',hiddenStatus:'Press STOP just before zero. When time runs out, the toast burns.',idleStatus:'Watch the numbers. When they disappear, stop just before zero. Running out of time ends the game.',next:'NEXT ROUND',again:'PLAY AGAIN',early:'Too early!',perfect:'Golden toast!',late:'A little overdone!',burnt:'Burnt toast!',expired:'TIME IS UP',burntFail:'The toast burned. Game over.',passed:'On to the next round.',failed:'Outside the tolerance. Game over.',won:'All rounds completed!',limit:'Tolerance',before:'early',after:'late',exact:'exact',newBest:'New personal best!',interrupted:'Run interrupted — the page was not active. Try again.',custom:'Custom test settings',sound:'Sound'}};
function stored(k,d){try{return localStorage.getItem(k)??d}catch{return d}}
function store(k,v){try{localStorage.setItem(k,String(v))}catch{}}
let lang=stored('otw-lang','cs')==='en'?'en':'cs',audio=stored('otw-sound','on')==='on';
const tr=k=>words[lang][k]??k;
const format=n=>Number(n).toLocaleString(lang==='cs'?'cs-CZ':'en-US');
