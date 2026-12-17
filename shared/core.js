// Original playful instrumental and sound design. No samples or external services.
let ctx, musicBus, fxBus, loopTimer, playing=false, phrase=0, musicNodes=new Set(), fxNodes=new Set();
function init(){try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();musicBus=ctx.createGain();musicBus.gain.value=.22;musicBus.connect(ctx.destination);fxBus=ctx.createGain();fxBus.gain.value=.32;fxBus.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return true;}catch{return false;}}
function note(f,t,d,vol,type,bus,track=false,end=f){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(end!==f)o.frequency.exponentialRampToValueAtTime(end,t+d*.8);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+.02);if(track){musicNodes.add(o);o.onended=()=>musicNodes.delete(o);}else if(bus===fxBus){fxNodes.add(o);o.onended=()=>fxNodes.delete(o);}return o;}
const hz=n=>440*2**((n-69)/12);
// V028: two original, independent cartoon-sitcom soundtracks, continuously scheduled.
const themes28={
 toast:{step:.185,bass:[48,45,50,43,48,53,50,43],chords:[[60,64,67],[57,60,64],[62,65,69],[55,59,62],[60,64,67],[65,69,72],[62,65,69],[55,59,62]],melody:[[76,null,79,77,null,74,72,null],[72,69,null,76,74,null,72,71],[74,null,77,81,null,79,77,74],[71,74,null,72,69,null,67,null],[76,79,null,81,84,81,null,79],[77,null,81,79,76,null,74,72],[74,77,null,76,72,74,null,71],[67,71,74,null,72,null,null,null]]},
 dogs:{step:.154,bass:[43,43,41,46,43,48,41,46],chords:[[55,58,62],[55,59,62],[53,57,60],[58,62,65],[55,58,62],[60,64,67],[53,57,60],[58,62,65]],melody:[[67,null,70,72,null,75,72,70],[67,71,null,74,71,69,null,67],[65,69,72,null,69,65,62,null],[70,null,74,77,75,null,74,70],[67,70,null,72,75,77,75,72],[72,76,null,79,76,null,74,72],[69,72,74,null,72,69,65,null],[70,74,null,77,74,72,67,null]]}
};
let musicTheme='',nextBar=0;
function pluck28(n,t,d,amp,bus=musicBus,track=true,voice='triangle'){note(hz(n),t,d,amp,voice,bus,track);note(hz(n+12),t,d*.48,amp*.20,'sine',bus,track);}
function schedule28(){if(!playing||!ctx)return;const q=themes28[musicTheme]||themes28.toast,step=q.step,k=phrase++%q.melody.length;const now=ctx.currentTime;if(nextBar<now+.025)nextBar=now+.06;const t=nextBar;nextBar+=step*8;
 q.melody[k].forEach((n,i)=>{if(n!==null){const swing=musicTheme==='toast'&&i%2?.028:0;pluck28(n,t+i*step+swing,step*.82,.115,musicBus,true,musicTheme==='toast'?'sine':'triangle');if(musicTheme==='dogs'&&i%3===0)note(hz(n-12),t+i*step,.06,.035,'triangle',musicBus,true);}});
 const root=q.bass[k];[0,2,4,6].forEach((i,j)=>{note(hz(root+(j%2?7:0)),t+i*step,step*(musicTheme==='toast'?1.1:.87),musicTheme==='toast'?.11:.14,'triangle',musicBus,true);});
 [1,3,5,7].forEach((i,j)=>{if(musicTheme==='toast'||j!==2)q.chords[k].forEach((n,k2)=>pluck28(n,t+i*step+k2*.012,.065,.027,musicBus,true,'triangle'));if(i===3||i===7)note(hz(93),t+i*step,.035,.02,'triangle',musicBus,true,hz(72));});
 loopTimer=setTimeout(schedule28,Math.max(20,(nextBar-ctx.currentTime-.07)*1000));
}
function stopFX28(){for(const o of fxNodes){try{o.stop()}catch{}}fxNodes.clear();if(ctx&&musicBus){musicBus.gain.cancelScheduledValues(ctx.currentTime);musicBus.gain.setTargetAtTime(.22,ctx.currentTime,.04);}}
function music(enabled){const theme=location.hash==='#hungry-dogs'?'dogs':'toast';if(!enabled||(playing&&musicTheme!==theme)){playing=false;clearTimeout(loopTimer);for(const o of musicNodes){try{o.stop()}catch{}}musicNodes.clear();stopFX28();if(!enabled){musicTheme='';return;}}if(!init()||playing)return;if(musicTheme!==theme)phrase=0;musicTheme=theme;playing=true;nextBar=ctx.currentTime+.065;schedule28();}
// V012: original Foley-style cartoon effects; no samples. All are triggered after scoring.
function noiseFX(t,d,vol,frequency,end=frequency,type='bandpass'){
 const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1);
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=buf;filter.type=type;filter.Q.value=.75;filter.frequency.setValueAtTime(frequency,t);filter.frequency.exponentialRampToValueAtTime(end,t+d);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+d);source.connect(filter).connect(gain).connect(fxBus);source.start(t);source.stop(t+d);fxNodes.add(source);source.onended=()=>fxNodes.delete(source);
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


/* V025: comedy only, independent of score. */
const gag25Tiers=[75,20,4,1],gag25Previous={};
function gag25Pick(game,category,pools){const key=game+category;let n=Math.random()*100,tier=0;while(tier<3&&n>=gag25Tiers[tier]){n-=gag25Tiers[tier++]}let options=pools[tier];const filtered=options.filter(a=>a[0]!==gag25Previous[key]);if(filtered.length)options=filtered;else{const other=pools[0].filter(a=>a[0]!==gag25Previous[key]);if(other.length){options=other;tier=0;}}const choice=options[Math.floor(Math.random()*options.length)];gag25Previous[key]=choice[0];return {id:choice[0],cs:choice[1],en:choice[2],tier};}
const gag26Times={truck:5400,extinguish:4500,halo:4400,broom:4300,push:3600,fan:3400,shade:3200,blush:3000,spark:3000,sweat:3000,cheers:4200,magnify:4000,belly:4100,fart:4500,steal:4300,suitcase:4700,boxing:4000,trophy:3500,question:3200};
function gag26Duration(g){return gag26Times[g?.id]||3500;}
function gag25Clear(stage,completed=false){const prev=stage.dataset.gag;if(!completed&&prev)stopFX28();if(completed&&prev==='suitcase')stage.dataset.departed=stage.dataset.gagside;else if(!completed)stage.dataset.departed='';if(completed&&['truck','extinguish','broom','halo'].includes(prev))stage.dataset.cooled=prev;else if(!completed)stage.dataset.cooled='';stage.dataset.gag='';stage.dataset.gagtier='';const b=$(stage.id+'-gag25');b.hidden=true;}
// V028: timing-specific original foley, cartoon vocal chirps, and a distinct sonic punchline per gag.
function gagSound28(id){
 if(!audio||!init())return;
 const t=ctx.currentTime+.025;
 const N=(f,at,d=.13,v=.13,to=f,w='triangle')=>note(f,t+at,d,v,w,fxBus,false,to);
 const Z=(at,d,v,f,to=f,kind='bandpass')=>noiseFX(t+at,d,v,f,to,kind);
 const S=(at,f,to,d=.18)=>squeak(t+at,f,to,d);
 const B=at=>boing(t+at);
 const M=(at,ns,d=.13)=>ns.forEach((n,i)=>pluck28(n,t+at+i*d,d*.92,.13,fxBus,false,'triangle'));
 function vocal(at,f,up=true){S(at,f,up?f*1.65:f*.58,.18);S(at+.18,up?f*1.45:f*.8,up?f*.95:f*.45,.15);}
 function clink(at){N(1220,at,.18,.12,1115,'sine');N(1700,at+.035,.12,.08,1500,'sine');Z(at,.06,.08,3200,2400);}
 if(musicBus&&playing){musicBus.gain.cancelScheduledValues(t);musicBus.gain.setTargetAtTime(.155,t,.06);musicBus.gain.setTargetAtTime(.22,t+gag26Duration({id})/1000-.18,.10);}
 switch(id){
 case 'truck': // arrive, water burst, engine leaves
   for(let i=0;i<7;i++)N(i%2?480:690,.08+i*.155,.14,.08,i%2?620:510,'triangle');
   N(110,.10,1.04,.075,160,'sawtooth');B(1.22);
   Z(1.39,1.97,.23,2500,1400,'lowpass');
   for(let i=0;i<5;i++){Z(1.55+i*.35,.19,.11,3500,1450);S(1.8+i*.31,430+i*40,185,.12);}
   vocal(3.65,290,false);for(let i=0;i<6;i++)N(i%2?430:580,3.98+i*.16,.13,.073,i%2?530:450,'triangle');N(145,4.0,1.05,.08,55,'sawtooth');break;
 case 'extinguish':B(.05);Z(.95,1.90,.24,2600,550,'lowpass');for(let i=0;i<6;i++)S(1.05+i*.27,520,170,.13);N(165,3.25,.25,.13,95);vocal(3.55,220,false);break;
 case 'halo':S(.12,600,840,.26);M(.62,[72,76,79,84,88],.19);M(1.80,[84,88,91],.22);N(570,2.7,.45,.06,1100,'sine');S(3.5,900,520,.32);break;
 case 'broom':B(.08);for(let i=0;i<6;i++)Z(.76+i*.36,.24,.14,1100+i*100,450);Z(2.92,.17,.18,2200,800);clink(3.10);S(3.4,410,215,.27);break;
 case 'push':B(.08);S(.65,480,220,.28);Z(.94,.17,.14,1000,360);for(let i=0;i<3;i++)N(160,1.1+i*.30,.16,.13,85);B(2.28);vocal(2.65,340,false);break;
 case 'fan':S(.14,540,750,.2);for(let i=0;i<7;i++)Z(.54+i*.34,.20,.09,1600,500);vocal(1.42,420,true);S(2.65,520,350,.26);break;
 case 'shade':S(.12,430,210,.17);clink(.56);M(.78,[60,64,67,69,67],.13);N(175,1.9,.26,.09,220,'sine');S(2.30,490,320,.24);break;
 case 'blush':S(.18,460,235,.30);vocal(.65,340,false);N(200,1.18,.28,.11,130);S(1.66,580,270,.32);Z(2.05,.16,.05,1100,450);break;
 case 'spark':B(.05);M(.48,[72,76,79,84,88],.11);clink(1.32);clink(1.83);M(2.12,[79,84,86,84],.12);break;
 case 'sweat':S(.10,430,270,.25);for(let i=0;i<4;i++){N(690-i*70,.55+i*.36,.09,.12,270);Z(.56+i*.36,.07,.07,2050,700);}vocal(2.2,280,false);break;
 case 'cheers':vocal(.22,360,true);vocal(.74,290,true);clink(1.79);clink(1.87);M(2.23,[67,71,74,79],.14);B(3.18);break;
 case 'magnify':S(.20,420,790,.22);for(let i=0;i<3;i++){N(320,.85+i*.50,.12,.08,215);S(1.0+i*.50,510,340,.15);}N(195,2.75,.39,.11,83);vocal(3.20,245,false);break;
 case 'belly':N(140,.33,.72,.10,240,'sine');for(let i=0;i<4;i++)S(.66+i*.28,250+i*85,400+i*100,.17);Z(1.85,.10,.27,2400,800);B(1.93);N(93,2.06,.40,.22,46,'sawtooth');vocal(2.9,410,false);break;
 case 'fart':N(88,.48,.62,.20,35,'sawtooth');Z(.48,.53,.18,420,120);S(1.60,410,220,.34);vocal(2.08,350,false);B(2.95);N(100,3.15,.28,.12,50);break;
 case 'steal':N(215,.10,.17,.1,330);for(let i=0;i<4;i++)N(440+i*35,.60+i*.30,.10,.08,270);S(1.65,460,780,.27);Z(2.38,.22,.21,1800,390);N(120,2.43,.2,.17,60);vocal(2.9,320,false);break;
 case 'suitcase':Z(.15,.16,.16,2100,700);clink(.33);vocal(.56,310,false);for(let i=0;i<8;i++){Z(1.1+i*.30,.08,.105,800,230);N(i%2?150:120,1.1+i*.30,.08,.07,70);}M(3.35,[65,62,60],.19);break;
 case 'boxing':clink(.17);clink(.94);Z(1.66,.15,.23,1000,240);B(1.71);Z(2.20,.14,.17,1400,300);B(2.26);S(2.7,560,230,.18);clink(3.0);break;
 case 'trophy':M(.2,[67,71,74,79],.16);B(.93);M(1.45,[72,76,79,84,88],.13);clink(2.1);vocal(2.42,460,true);break;
 case 'question':S(.24,510,710,.18);N(280,.74,.19,.13,390);N(340,1.22,.19,.13,220);vocal(1.72,340,false);N(170,2.28,.25,.10,85);break;
 default:B(.12);
 }
}
function gag25Show(stage,g){if(!g)return;stage.style.setProperty('--gag-dur',gag26Duration(g)+'ms');stage.dataset.gag=g.id;stage.dataset.gagtier=String(g.tier);const b=$(stage.id+'-gag25');b.querySelector('span').textContent=lang==='cs'?g.cs:g.en;b.querySelector('small').textContent=g.tier>=2?(lang==='cs'?(g.tier===3?'LEGENDÁRNÍ SCÉNKA':'VZÁCNÁ SCÉNKA'):(g.tier===3?'LEGENDARY GAG':'RARE GAG')):'';b.hidden=false;try{gagSound28(g.id)}catch{}}
