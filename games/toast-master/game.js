
const tm25={
 perfect:[[['spark','Křupavý zvenku, něžný uvnitř.','Crispy outside, tender inside.'],['fan','Dneska jsem nějak moc žhavý.','I am way too hot today.']],[['shade','Jsem prostě k nakousnutí.','Too hot to handle.']],[['fan','Takový žár a ještě jsem při smyslech.','All that heat and I still have my senses.']],[['spark','Toastový šampion vesmíru!','Toast champion of the universe!']]],
 close:[[['sweat','Ještě pár sekund a bylo by to perfektní.','A little longer and it would have been perfect.'],['spark','Těsně, ale dobrý!','Close, but good!']],[['fan','Příště to zkus trochu pomaleji.','Try a little slower next time.']],[['shade','Zvládl jsem to s přehledem. Skoro.','Cool as ever. Almost.']],[['spark','Tohle bylo na nervy!','That was nerve-racking!']]],
 early:[[['blush','Promiň, normálně vydržím déle.','Sorry, I usually last longer.'],['sweat','Už? Tak brzo?','Already? So soon?']],[['push','Počkej! Ještě nejsem hotový!','Wait! I am not done yet!']],[['blush','Tak tohle se mi ještě nestalo.','That has never happened before.']],[['push','Zpátky dovnitř! Nikdo nic neviděl.','Back inside! Nobody saw that.']]],
 burnt:[[['shade','Nespálil jsem se. Jen jsem se opálil.','Not burnt. Just tanned.'],['broom','Tady se vůbec nic nestalo.','Nothing happened here.']],[['extinguish','Říkal jsem lehce dozlatova!','I said lightly golden!']],[['truck','Tak tohle už není obyčejné opékání.','Well, this is no ordinary toasting.']],[['halo','Odešel jako hrdina. Vrátil se jako drobek.','Went out a hero. Came back a crumb.']]]};

const LEVELS=Object.freeze([[3,5,1.5],[4,6,1.25],[5,7,1],[6,8,.9],[7,9,.8],[8,10,.7],[9,12,.6],[10,14,.5],[12,16,.4],[15,20,.3]].map(Object.freeze));
const DEFAULTS=Object.freeze({visible:3,mult:1,maxRounds:10});
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function sanitize(s={}){const num=(v,d,min,max)=>v===''||!Number.isFinite(Number(v))?d:clamp(Number(v),min,max);return {visible:num(s.visible,3,1,10),mult:num(s.mult,1,.5,3),maxRounds:Math.round(num(s.maxRounds,10,1,10))};}
function isDefault(s){return Object.keys(DEFAULTS).every(k=>s[k]===DEFAULTS[k]);}
function makeRound(level,s=DEFAULTS,rng=Math.random){const [lo,hi,tol]=LEVELS[level-1];const hiddenMs=Math.round((lo+rng()*(hi-lo))*1000);return {hiddenMs,visibleMs:Math.round(s.visible*1000),toleranceMs:Math.round(tol*s.mult*1000)};}
function evaluate(errorMs,toleranceMs,expired=false){const burnt=expired||errorMs>0;const error=burnt?Math.max(0,Math.round(errorMs)):Math.round(errorMs);const pass=!burnt&&errorMs>=-toleranceMs;const points=pass?Math.round((1000-500*Math.abs(error)/toleranceMs)/10)*10:0;const look=burnt?'burnt':pass&&Math.abs(error)<=Math.min(150,toleranceMs/3)?'perfect':'early';return {error,pass,points,look,burnt};}

let best=Math.max(0,Number(stored('otw-toast-best-v024','0'))||0),state='idle',level=1,score=0,config={...DEFAULTS},roundData=null,started=0,frame=0,deadline=0,advance=0,last=null,newBest=false;
const configInputs=['visible','mult','max-rounds'];
function readConfig(){const s=sanitize({visible:$('visible').value,mult:$('mult').value,maxRounds:$('max-rounds').value});$('visible').value=s.visible;$('mult').value=s.mult;$('max-rounds').value=s.maxRounds;return s;}
function settingsLock(locked){for(const id of [...configInputs,'defaults'])$(id).disabled=locked;}
let gag25Timer=0,gag25End=0;let unlock=0,toastBusy=false;const toastPrevious={};
function pickToast(category){const options=[0,1,2].filter(v=>v!==toastPrevious[category]);const v=options[Math.floor(Math.random()*options.length)];toastPrevious[category]=v;return String(v);}
function cancel(){clearTimeout(gag25Timer);clearTimeout(gag25End);gag25Clear($('stage'));cancelAnimationFrame(frame);clearTimeout(deadline);clearTimeout(advance);clearTimeout(unlock);frame=0;deadline=0;advance=0;unlock=0;toastBusy=false;}

// Visual treatment is separate from the scoring engine. No gesture animation.
function setStage(s){const stage=$('stage');stage.dataset.state=last&&last.burnt?'burnt':s;stage.dataset.outcome=last?(last.pass?'pass':'fail'):'';stage.dataset.comedy=last?.category||'';stage.dataset.variant=last?.variant||'';}
function updateStats(){$('round').textContent=`${level}/${state==='idle'?readConfig().maxRounds:config.maxRounds}`;$('score').textContent=format(score);$('best').textContent=format(best);}
function control(text,disabled=false,stop=false){$('action').textContent=text;$('action').disabled=disabled;$('action').classList.toggle('stop',stop);}
function render(){$('hint').hidden=state!=='idle';updateStats();$('clock-label').textContent=tr('seconds');$('stage-bottom').textContent=(state==='idle'?!isDefault(readConfig()):!isDefault(config))?tr('custom'):'';$('result').hidden=!last;$('reset').hidden=!(state==='between'||state==='finished'||state==='aborted');
 if(state==='idle'){setStage('idle');$('stage-label').textContent=tr('ready');$('clock').textContent='--.--';$('status').textContent=tr('idleStatus');control(tr('start'));}
 else if(state==='visible'){setStage('visible');$('stage-label').textContent=tr('watch');$('status').textContent=tr('watchStatus');control(tr('waiting'),true);}
 else if(state==='hidden'){setStage('hidden');$('stage-label').textContent=tr('estimate');$('clock').textContent='??.??';$('status').textContent=tr('hiddenStatus');control('STOP',false,true);}
 else if(state==='aborted'){setStage('idle');$('stage-label').textContent=tr('ready');$('clock').textContent='--.--';$('status').textContent=tr('interrupted');control(tr('again'));}
 else if(last){setStage(last.look);$('stage-label').textContent=tr(last.look);$('clock').textContent='00.00';$('status').textContent=tr(last.burnt?'burntFail':state==='between'?'passed':last.pass?'won':'failed');control(tr(state==='between'?'next':'again'),toastBusy);$('error').textContent=last.burnt?tr('expired'):`${(Math.abs(last.error)/1000).toFixed(2)} s ${tr(last.error<0?'before':last.error>0?'after':'exact')}`;$('points').textContent=`+${format(last.points)}`;$('tolerance').textContent=`${tr('limit')}: −${(roundData.toleranceMs/1000).toFixed(2)} ${lang==='cs'?'až':'to'} 0 s`;}}
function reset(){cancel();state='idle';level=1;score=0;last=null;newBest=false;settingsLock(false);render();}
function startRun(){config=readConfig();level=1;score=0;newBest=false;settingsLock(true);startRound();}
function startRound(){cancel();if(audio&&!document.hidden)music(true);last=null;newBest=false;roundData=makeRound(level,config);state='visible';started=performance.now();$('clock').textContent=((roundData.visibleMs+roundData.hiddenMs)/1000).toFixed(2);render();frame=requestAnimationFrame(tick);deadline=setTimeout(expireToast,roundData.visibleMs+roundData.hiddenMs);
function expireToast(){if(state!=='visible'&&state!=='hidden')return;const remaining=started+roundData.visibleMs+roundData.hiddenMs-performance.now();if(remaining>0){deadline=setTimeout(expireToast,Math.max(1,remaining));return;}finish(0,true);}}
function tick(now){if(state!=='visible'&&state!=='hidden')return;const elapsed=now-started;if(elapsed>=roundData.visibleMs&&state==='visible'){state='hidden';render();}if(state==='visible')$('clock').textContent=(Math.max(0,roundData.visibleMs+roundData.hiddenMs-elapsed)/1000).toFixed(2);if(elapsed>=roundData.visibleMs+roundData.hiddenMs){finish(0,true);return;}frame=requestAnimationFrame(tick);}
function stop(){if(state!=='hidden')return;const now=performance.now();finish(now-started-roundData.visibleMs-roundData.hiddenMs);}
function toastExtraSound(category,v){if(!audio||!init())return;try{const t=ctx.currentTime+1.12;if(category==='perfect'){if(v==='1'){squeak(t,650,1100,.22);squeak(t+.3,880,540,.18)}else if(v==='2'){boing(t);note(740,t+.35,.2,.08,'triangle',fxBus,false,980)}}else if(category==='close'){if(v==='1')squeak(t,310,620,.27);else if(v==='2'){squeak(t,460,260,.18);note(580,t+.24,.15,.1,'triangle',fxBus)}}else if(category==='early'){if(v==='1')note(210,t,.65,.1,'triangle',fxBus,false,65);else if(v==='2'){squeak(t,390,180,.2);squeak(t+.3,500,200,.22)}}else if(v==='1'){noiseFX(t,.35,.15,1700,350);squeak(t,330,100,.32)}else if(v==='2'){boing(t);note(110,t+.28,.5,.12,'triangle',fxBus,false,55)}}catch{}}
function finish(error,expired=false){if(state!=='visible'&&state!=='hidden')return;cancel();last=evaluate(error,roundData.toleranceMs,expired);last.category=last.burnt?'burnt':last.pass?(last.look==='perfect'?'perfect':'close'):'early';last.variant=pickToast(last.category);last.gag=gag25Pick('toast',last.category,tm25[last.category]);toastBusy=true;score+=last.points;state=last.pass&&level<config.maxRounds?'between':'finished';newBest=false;if(state==='finished'){settingsLock(false);if(isDefault(config)&&score>best){best=score;store('otw-toast-best-v024',best);newBest=true;}}render();sound(last.burnt?'burnt':last.pass?(last.look==='perfect'?'perfect':'next'):'earlyFail',audio);toastExtraSound(last.category,last.variant);gag25Timer=setTimeout(()=>gag25Show($('stage'),last.gag),2100);const gagEnd=2100+gag26Duration(last.gag);gag25End=setTimeout(()=>gag25Clear($('stage'),true),gagEnd);unlock=setTimeout(()=>{toastBusy=false;render()},gagEnd+50);if(audio&&!document.hidden)music(true);if(state==='between')advance=setTimeout(()=>{if(state==='between'&&!document.hidden){level++;startRound();}},gagEnd+500);}
function interrupt(){music(false);if(state==='visible'||state==='hidden'||state==='between'){cancel();state='aborted';last=null;newBest=false;settingsLock(false);render();}}
function navigate(){const show=location.hash==='#toast-master';if(!show){music(false);if(state!=='idle')reset();}$('home').hidden=show||location.hash==='#hungry-dogs';$('toast').hidden=!show;window.scrollTo(0,0);if(show){render();if(audio&&!document.hidden)music(true);}}
function translate(){document.documentElement.lang=lang;document.querySelectorAll('[data-i]').forEach(e=>{const key=e.dataset.i;if(key==='hero')e.innerHTML=tr(key);else e.textContent=tr(key);});$('lang').textContent=lang==='cs'?'EN':'CZ';$('sound').title=tr('sound');$('sound').setAttribute('aria-label',tr('sound'));$('sound').setAttribute('aria-pressed',String(audio));render();}
$('action').addEventListener('click',()=>{if(toastBusy)return;if(audio&&!document.hidden)music(true);if(state==='idle'||state==='finished'||state==='aborted')startRun();else if(state==='between'){level++;startRound();}else if(state==='hidden')stop();});
// Score at pointer-down, not on release; keyboard activation is supported separately.
$('action').addEventListener('pointerdown',e=>{if(state==='hidden'&&e.isPrimary&&e.button===0){e.preventDefault();stop();suppressClick=true;setTimeout(()=>{suppressClick=false},500);}else{suppressClick=false;}});
let suppressClick=false;
$('action').addEventListener('click',e=>{if(suppressClick){e.stopImmediatePropagation();suppressClick=false;}},true);
$('reset').addEventListener('click',reset);$('open-toast').addEventListener('click',()=>{location.hash='toast-master';if(audio)music(true)});$('back').addEventListener('click',()=>{location.hash='home'});window.addEventListener('hashchange',navigate);document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();else if(audio&&location.hash==='#toast-master')music(true)});$('lang').addEventListener('click',()=>{lang=lang==='cs'?'en':'cs';store('otw-lang',lang);translate()});$('sound').addEventListener('click',()=>{audio=!audio;store('otw-sound',audio?'on':'off');$('sound').setAttribute('aria-pressed',String(audio));if(!audio)music(false);else if(location.hash==='#toast-master'&&!document.hidden)music(true);});$('defaults').addEventListener('click',()=>{$('visible').value=3;$('mult').value=1;$('max-rounds').value=10;if(state==='idle')render()});for(const id of configInputs)$(id).addEventListener('change',()=>{readConfig();if(state==='idle')render()});translate();navigate();


;(()=>{

'use strict';
const $=id=>document.getElementById('s29-'+id);
const set=(id,...attrs)=>{const el=$(id);for(let i=0;i<attrs.length;i+=2){if(attrs[i]==='opacity'&&['truck','water','smoke','steam'].includes(id))el.style.opacity=attrs[i+1];else el.setAttribute(attrs[i],attrs[i+1]);}};
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,x)=>a+(b-a)*clamp(x);
const range=(t,a,b)=>clamp((t-a)/(b-a));
const svgNS='http://www.w3.org/2000/svg';
const drops=[];
for(let i=0;i<28;i++){
 const node=document.createElementNS(svgNS,'ellipse');node.setAttribute('rx',i%3===0?5.8:3.8);node.setAttribute('ry',i%3===0?3.2:2.6);$('droplets').appendChild(node);drops.push(node);
}
const puffs=Array.from(document.querySelectorAll('#s29-smoke .smoke-puff'));
const END=7.6;
function draw(t){
 // black toast jumps out of the slot, then recoils repeatedly under the hose
 const pop=range(t,.16,.9);
 let by=t<.16?184:184*(1-ease(pop))-24*Math.sin(pop*Math.PI)*Math.sin(pop*Math.PI);
 const spraying=t>=2.55&&t<=4.88;
 const jetOn=ease(range(t,2.52,2.72))*(1-ease(range(t,4.70,4.92)));
 const rollIn=ease(range(t,1.05,2.43)),rollOut=ease(range(t,5.08,6.85));
 const tx=t<2.43?mix(-120,115,rollIn):mix(115,770,rollOut);
 const moving=(t>1.05&&t<2.43)||(t>5.08&&t<6.85);
 const bounce=moving?Math.sin(t*37)*1.8:0;
 const ty=430+bounce;
 const recoil=spraying?jetOn*Math.sin(t*27):0;
 const wiggle=t>.16&&t<.99?Math.sin(t*19)*4*(1-pop):recoil*4;
 set('bread','transform',`translate(${recoil*3} ${by})`);
 set('breadBody','transform',`translate(322 248) rotate(${wiggle}) scale(${1+Math.abs(recoil)*.045} ${1-Math.abs(recoil)*.035}) translate(-322 -248)`);
 const burn=t>=.16;
 set('crust','fill',burn?'#373235':'#9f7047');set('crumb','fill',burn?'#595250':'#d7bc84');
 set('charMarks','opacity',burn?.78:0);
 const squint=spraying&&jetOn>.2;const relief=t>=4.94;
 set('toastEyes','opacity',squint?0:1);set('toastSquint','opacity',squint?1:0);
 set('toastPupils','transform',`translate(${relief?Math.min(14,(tx-245)/27):t>1.1?-5:1} ${relief?2:0})`);
 set('toastBrows','d',squint?'M281 146l29 6M333 152l29-6':relief?'M281 148l27-7M334 141l27 7':'M282 142Q293 131 308 142M334 142Q349 131 361 142');
 set('toastMouth','d',squint?'M305 209Q322 201 339 209L335 220Q322 212 309 220Z':'M307 210Q321 195 335 210Q321 223 307 210Z','opacity',relief?0:1);
 set('reliefMouth','opacity',relief?1:0);
 set('wet','opacity',relief?(1-.38*range(t,6.4,END)):jetOn*.8);
 // Smoke rises and shrinks away under the water.
 const smokeFade=ease(range(t,.45,1.0))*(1-ease(range(t,2.60,4.15)));
 puffs.forEach((p,i)=>{
   const phase=((t*.56+i*.30)%1);
   const cx=322+Math.sin(phase*4+i*1.6)*27;
   const cy=97-phase*125;
   const scale=.42+phase*.6;
   p.setAttribute('transform',`translate(${cx} ${cy}) scale(${scale})`);
   p.setAttribute('opacity',smokeFade*Math.sin(phase*Math.PI)*.91);
 });
 set('steam','opacity',.55*Math.sin(range(t,4.86,5.63)*Math.PI));
 // Wheels really rotate, and truck moves on the counter's plane.
 set('truck','transform',`translate(${tx} ${ty})`);
 set('truckBody','transform',`rotate(${moving?Math.sin(t*22)*1.5:0} 0 -12)`);
 set('wheelA','transform',`translate(-59 -10) rotate(${(tx+120)*3.58})`);
 set('wheelB','transform',`translate(54 -10) rotate(${(tx+120)*3.58})`);
 set('siren','fill',Math.sin(t*18)>0?'#84e9ff':'#fff4a8');
 const look=t>1.08&&t<6.8?Math.max(-11,Math.min(11,(tx-320)/18)):0;
 set('toasterPupils','transform',`translate(${look} ${spraying?-5:0})`);
 set('toasterBrows','d',spraying?'M283 283l33-6M338 277l32 6':'M286 280q16-10 30 0M340 280q14-10 29 0');
 set('toasterMouth','d',spraying?'M312 351q16-16 32 0q-1 15-16 15t-16-15Z':relief?'M313 352q15 16 30 0':'M313 351Q328 364 343 351','fill',spraying?'#324744':'none');
 set('lever','transform',`translate(0 ${-15*ease(range(t,.16,.45))})`);
 // Continuously redrawn arc from nozzle to bread, with moving highlights.
 const sx=tx+25,sy=ty-97;
 const ix=290+Math.sin(t*13)*8,iy=164+Math.sin(t*15)*10;
 const cx=sx+40,cy=iy+18;
 set('water','opacity',jetOn);
 set('waterOutline','d',`M${sx-3},${sy-2} Q${cx-8},${cy-16} ${ix-8},${iy-19} Q${ix+12},${iy-8} ${ix+16},${iy+15} Q${cx+8},${cy+17} ${sx+4},${sy+4}Z`);
 set('waterCore','d',`M${sx},${sy} Q${cx},${cy} ${ix},${iy}`,'stroke-dashoffset',-t*225);
 set('waterStreak','d',`M${sx},${sy+1} Q${cx+5},${cy+13} ${ix+9},${iy+7}`,'stroke-dashoffset',-t*345);
 set('impact','transform',`translate(${ix} ${iy}) rotate(${Math.sin(t*30)*9}) scale(${.87+.2*Math.sin(t*24)})`);
 drops.forEach((d,i)=>{
   const u=(t*2.7+i*.177)%1;const a=i*2.39996;const speed=42+i%5*10;
   const dx=Math.cos(a)*speed*u,dy=Math.sin(a)*speed*u+u*u*35;
   d.setAttribute('transform',`translate(${ix+dx} ${iy+dy}) rotate(${a*180/Math.PI})`);
   d.setAttribute('opacity',Math.sin(u*Math.PI)*jetOn);
 });
}

const stage=document.getElementById('stage');
let prevState='',prevGag='',prevCooled='',stateStart=performance.now(),gagStart=stateStart,raf=0,force=true,truckPose=false,initialized=false;
window.sitcom29Reset=()=>{force=true;};
function easeOut(x){x=clamp(x);return 1-(1-x)**3;}
function tick29(now){
 const state=stage.dataset.state||'idle',gag=stage.dataset.gag||'',cooled=stage.dataset.cooled||'';
 if(force||state!==prevState){stateStart=now;prevState=state;force=false;}
 if(gag!==prevGag){gagStart=now;prevGag=gag;}
 const age=(now-stateStart)/1000,gAge=(now-gagStart)/1000,active=['visible','hidden','idle'].includes(state);
 const burnt=state==='burnt',pass=stage.dataset.outcome==='pass',pop=Math.min(1,age/.78);
 const truck=gag==='truck',cooledTruck=cooled==='truck';
 // Truck uses the very same path, water geometry and facial choreography as the approved demo.
 if(truck||cooledTruck){
   if(!cooledTruck||!truckPose||prevCooled!=='truck')draw(cooledTruck?7.6:1.05+6.55*clamp(gAge/5.4));truckPose=true;initialized=true;$('truck').style.opacity=truck?'1':'0';$('smoke').style.opacity='1';
   set('extra','opacity',0);
 }else{
   // Reset the approved pose first; alter only animation and facial expressions.
   if(!initialized||truckPose){draw(0);initialized=true;truckPose=false;}$('truck').style.opacity='0';$('water').style.opacity='0';$('steam').style.opacity='0';
   let y=active?184:184*(1-easeOut(pop))-23*Math.sin(pop*Math.PI)**2;
   let wob=active?0:Math.sin(age*15)*5*Math.max(0,1-age/.9), sx=1,sy=1;
   let look=0,eyeY=0;
   if(gag==='push'){let p=gAge/3.6;y+=p>.21&&p<.72?Math.sin((p-.21)/.51*Math.PI)*100:0;}
   if(gag==='halo'){let p=gAge/4.4;y-=Math.max(0,p-.16)*430;}
   if(gag==='fan'){wob+=Math.sin(gAge*14)*4;}
   if(gag==='broom'){look=Math.sin(gAge*4)*8;eyeY=3;}
   if(gag==='shade'){look=2;}
   if(gag==='sweat'){look=Math.sin(gAge*6)*4;}
   if(gag==='blush'){wob+=Math.sin(gAge*6)*3;}
   if(gag==='spark'){sy=1+Math.sin(gAge*9)*.025;}
   set('bread','transform',`translate(0 ${y})`,'opacity',cooled==='halo'?0:1);
   set('breadBody','transform',`translate(322 248) rotate(${wob}) scale(${sx} ${sy}) translate(-322 -248)`);
   set('crust','fill',burnt?'#373235':pass?'#a56d43':'#c3a073');
   set('crumb','fill',burnt?'#595250':pass?'#e4bc77':'#f1dcb0');
   set('charMarks','opacity',burnt?.78:0);set('wet','opacity',0);
   set('toastEyes','opacity',1);set('toastSquint','opacity',0);set('reliefMouth','opacity',0);
   set('toastPupils','transform',`translate(${look} ${eyeY})`);
   set('toastBrows','d',pass?'M282 144Q292 129 308 143M334 141Q346 126 361 140':burnt?'M281 148l27-7M334 141l27 7':'M281 146l29 6M333 152l29-6');
   set('toastMouth','opacity',pass?0:1,'d',burnt?'M307 210Q321 195 335 210Q321 223 307 210Z':'M304 220Q321 203 338 220');
   if(!pass&&!burnt)set('toastMouth','fill','none');else set('toastMouth','fill','#332838');
   set('extra','opacity',pass&&!active?1:0);set('blush','opacity',0);
   if(gag==='extinguish'||cooled==='extinguish'){
       const p=gAge/4.5;
       if(cooled||p>.56){set('toastEyes','opacity',1);set('toastMouth','opacity',0);set('reliefMouth','opacity',1);}
       else if(p>.2){set('toastEyes','opacity',0);set('toastSquint','opacity',1);}
       set('wet','opacity',cooled?.5:Math.min(.8,p*1.3));
   }
   set('toasterPupils','transform',`translate(${active?Math.sin(now/1800)*2:look} ${active?-2:-3})`);
   set('toasterBrows','d',pass?'M286 280q16-10 30 0M340 280q14-10 29 0':burnt?'M283 283l33-6M338 277l32 6':'M286 280q16-10 30 0M340 280q14-10 29 0');
   set('toasterMouth','d',active?'M313 351Q328 364 343 351':pass?'M305 349q22 16 45 0q-8 22-23 23t-22-23Z':burnt?'M312 351q16-16 32 0q-1 15-16 15t-16-15Z':'M311 361q17-15 33 0','fill',!active&&(burnt||pass)?'#324744':'none');
   set('lever','transform',`translate(0 ${active&&state!=='idle'?0:-15})`);
   let smoke=burnt&&!cooled&&!active?ease(range(age,.3,.85)):0;
   if(gag==='extinguish')smoke*=1-ease(range(gAge,.9,2.4));
   if(gag==='halo'||gag==='broom')smoke*=1-ease(range(gAge,.4,1.8));
   $('smoke').style.opacity=String(smoke);
   puffs.forEach((p,i)=>{const u=(age*.56+i*.30)%1;p.setAttribute('transform',`translate(${322+Math.sin(u*4+i*1.6)*27} ${97-u*125}) scale(${.42+u*.6})`);p.setAttribute('opacity',Math.sin(u*Math.PI)*.91);});
 }
 prevCooled=cooled;
}
function loop29(now){
 if(location.hash==='#toast-master'&&!document.hidden)tick29(now);
 raf=requestAnimationFrame(loop29);
}
tick29(performance.now());raf=requestAnimationFrame(loop29);

})();
