'use strict';
const C=ClickerCore,$=id=>document.getElementById(id),KEY='armstrong-clicker-v1';
let s=C.fresh();try{s=C.restore(JSON.parse(localStorage.getItem(KEY)));}catch{}
let rematchWait=.8,scoreRun=null,normalState=null,scoreBest=0;
try{scoreBest=Math.max(0,Number(localStorage.getItem('armstrong-score-best-v1'))||0);}catch{}
let started=false,paused=false,combo=0,lastHit=0,lastFrame=performance.now(),ctx,toastTimer,saveTimer=0;
const video=$('video'),music=$('music'),arena=$('arena');music.volume=.35;
const motion=new PunchMotion(),screen=video.getContext("2d"),pages=new Map();let lastSprite=-1,lastBlend=0,loadWarning=false;
function loadPage(page){
 if(page<0||page>313)return null;
 if(pages.has(page)){const image=pages.get(page);pages.delete(page);pages.set(page,image);return image;}
 const image=new Image();pages.set(page,image);
 image.decoding="async";
 image.decoded=false;
 (async()=>{
  let objectUrl;
  try{
   const response=await mediaCache?.match(atlasUrl(page));
   if(!response)throw new Error("Missing cached frame");
   objectUrl=URL.createObjectURL(await response.blob());
   image.src=objectUrl;
   await image.decode();
   image.decoded=true;
   if(!started&&page===0)drawPunch();
  }catch{
   if(!loadWarning){loadWarning=true;toast("映像を読み込めません。ページを再読み込みしてください");}
  }finally{
   if(objectUrl)URL.revokeObjectURL(objectUrl);
  }
 })();
 while(pages.size>5)pages.delete(pages.keys().next().value);
 return image;
}
const introVideo=$('introVideo');
const introFps=30.0149524461898;
let introPhase=null,introFailed=false;
introVideo.addEventListener('error',()=>{introFailed=true;introVideo.hidden=true;});
function syncIntro(active){
 const kind=motion.scene?.kind;
 if(introFailed||!['intro','openingHit','rushLeadIn'].includes(kind)){
  if(introPhase!==null){introVideo.pause();introPhase=null;}
  introVideo.hidden=true;
  return false;
 }
 if(kind!==introPhase){
  if(kind==='intro')introVideo.currentTime=0;
  if(kind==='openingHit')introVideo.currentTime=(1635-1050)/introFps;
  introPhase=kind;
 }
 if(!active||kind==='openingHit')introVideo.pause();
 else if(introVideo.paused)introVideo.play().catch(()=>{introFailed=true;introVideo.hidden=true;});
 introVideo.hidden=introVideo.readyState<2;
 if(active&&kind!=='openingHit'&&introVideo.readyState>=2){
  motion.position=Math.max(motion.position,1050+introVideo.currentTime*introFps);
 }
 return true;
}
function drawPunch(){
 $('openingHit').hidden=motion.scene?.kind!=='openingHit';
 if(!introVideo.hidden){
  if(motion.scene?.kind==='rushLeadIn')loadPage(293);
  return;
 }
 const smooth=!motion.scene&&!motion.finished&&motion.accepted<20;
 const position=smooth?Math.max(motion.start,Math.min(motion.limit,motion.position)):motion.frame();
 const i=Math.floor(position),page=Math.floor(i/6),image=loadPage(page),cell=i%6;
 if(image?.decoded){
  const fraction=position-i,next=Math.min(motion.limit,i+1);
  const nextImage=smooth&&fraction>0?loadPage(Math.floor(next/6)):null;
  const blend=nextImage?.decoded?fraction:0;
  if(position!==lastSprite||blend!==lastBlend){
   screen.globalAlpha=1;
   screen.drawImage(image,(cell%3)*1918,Math.floor(cell/3)*1078,1918,1078,0,0,1918,1078);
   if(blend>0){
    const nextCell=next%6;screen.globalAlpha=blend;
    screen.drawImage(nextImage,(nextCell%3)*1918,Math.floor(nextCell/3)*1078,1918,1078,0,0,1918,1078);
    screen.globalAlpha=1;
   }
   lastSprite=position;lastBlend=blend;
  }
 }
 const direction=motion.scene?1:motion.direction;
 const endPage=Math.floor((motion.scene?.end??motion.limit)/6);
 const startPage=Math.floor((motion.scene?0:motion.start)/6);
 // Keep the next two sheets ready before crossing a sheet boundary.
 for(let offset=1;offset<=2;offset++){
  const nextPage=page+offset*direction;
  if(nextPage>=startPage&&nextPage<=endPage)loadPage(nextPage);
 }
}

const normalNumber=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0}),compactNumber=new Intl.NumberFormat('ja-JP',{notation:'compact',maximumFractionDigits:0});
const fmt=n=>(n>=100000?compactNumber:normalNumber).format(n);
// Integer game units represent 0.0001 damage each; existing saves retain their balance.
const amountNumber=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0,useGrouping:false});
const fmtAmount=n=>amountNumber.format(n/10000);
const fmtScore=n=>normalNumber.format(ScoreRun.points(n))+' pt';
function toast(t){$('toast').textContent=t;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2200);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(scoreRun?normalState:s));$('saveStatus').textContent='ブラウザに自動保存';}catch{$('saveStatus').textContent='保存できないため、この画面のみで記録';}}
function renderSpeed(){const x=motion.multiplier();$('speedBar').style.width=((x-1)/7*100)+'%';$('speedText').textContent='×'+x;}
function render(){
 renderSpeed();
 $('trainingPower').textContent=fmtAmount(scoreRun?scoreRun.power():C.power(s));
 $('trainingNext').textContent='最大 99999';
 
 $('totalLabel').textContent=scoreRun?'スコア':'累計ダメージ';
 for(const k of ['total','hits','best'])$(k).textContent=k==='total'?(scoreRun?fmtScore(s[k]):fmtAmount(s[k])):fmt(s[k]);
 renderScore();
 $('bossStatus').textContent=s.defeated?'撃破':'ARMSTRONG';
 $('hpText').textContent=fmtAmount(s.hp)+' / '+fmtAmount(C.maxHp(s));
 $('hpBar').style.width=(s.hp/C.maxHp(s)*100)+'%';
 $('combo').querySelector('b').textContent=combo;
}
function feedback(t){const f=$('feedback');f.textContent=t;f.classList.remove('show');void f.offsetWidth;f.classList.add('show');}
function hitSound(critical){if(!ctx||music.muted)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(critical?180:110,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(38,ctx.currentTime+.09);g.gain.setValueAtTime(.11,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.11);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.12);}
function apply(n){if(scoreRun){scoreRun.add(n,performance.now());return;}const half=!s.halfPlayed&&s.hp-n<=C.maxHp(s)/2;const defeated=C.damage(s,n);if(defeated){motion.playFinish();combo=0;arena.querySelectorAll('.damage').forEach(n=>n.remove());feedback('FINISH');save();}else if(half){s.halfPlayed=true;C.resetPower(s);motion.playHalfScene();save();}}
function playVideo(){if(!motion.scene)motion.trigger();}
const MAX_DAMAGE_LABELS=70;
const damageLabels=arena.getElementsByClassName('damage');
function showDamage(amount,critical,rect){
 if(damageLabels.length>=MAX_DAMAGE_LABELS)return;
 const node=document.createElement('span');
 node.className='damage damage-wide'+(critical?' critical':'');
 if(critical){const label=document.createElement('small');label.textContent='CRITICAL';node.append(label);}
 const number=document.createElement('span');number.textContent=fmtAmount(amount);node.append(number);
 node.style.left=(Math.random()*rect.width)+'px';
 node.style.top=(Math.random()*rect.height)+'px';
 node.style.setProperty('--drift',((Math.random()-.5)*100)+'px');
 node.style.setProperty('--tilt',((Math.random()-.5)*20)+'deg');
 arena.append(node);
 setTimeout(()=>node.remove(),1600);
}
function punch(e){
 if(scoreRun){checkScoreTime(performance.now());if(scoreRun.status!=='running')return;}
 if(!started||paused||document.hidden||motion.scene||s.hp<=0||$('resetDialog').open)return;
 const now=performance.now();if(!motion.acceptInput(now))return;
 const attacks=motion.multiplier(),rect=arena.getBoundingClientRect();
 if(now-lastHit>=1100)combo=0;lastHit=now;let anyCritical=false;
 for(let i=0;i<attacks;i++){
  if(scoreRun){checkScoreTime(performance.now());if(scoreRun.status!=='running')break;}
  if(motion.scene||s.hp<=0)break;
  const baseDamage=scoreRun?scoreRun.power():C.power(s);s.hits++;combo++;s.best=Math.max(s.best,combo);
  const critical=false;anyCritical=anyCritical||critical;
  const damage=scoreRun?baseDamage:Math.min(s.hp,baseDamage);
  apply(damage);showDamage(damage,critical,rect);
 }
 playVideo();hitSound(anyCritical);render();
 const x=e&&e.clientX?e.clientX-rect.left:rect.width*(.4+Math.random()*.2),y=e&&e.clientY?e.clientY-rect.top:rect.height*.5;
 const ring=$('ring');ring.style.left=x+'px';ring.style.top=y+'px';ring.classList.remove('fire');arena.classList.remove('impact');void ring.offsetWidth;ring.classList.add('fire');arena.classList.add('impact');
}
arena.addEventListener('click',punch);
arena.addEventListener('contextmenu',e=>{
 if(!started||paused||document.hidden||$('resetDialog').open)return;
 e.preventDefault();punch(e);
});
function isPunchKey(e){
 if(e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return false;
 if(e.key.length===1)return true;
 return ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Backspace','Delete','Insert','Home','End','PageUp','PageDown'].includes(e.key);
}
document.addEventListener('keydown',e=>{
 if(scoreRun?.status==='ready'&&!e.repeat&&!e.isComposing&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!['Escape','Control','Alt','Meta','Tab'].includes(e.key)&&!/^F\d+$/.test(e.key)&&!e.target.closest('input,textarea,select')){e.preventDefault();scoreRun.start(performance.now());lastFrame=performance.now();music.play().catch(()=>{});renderScore();if(isPunchKey(e))punch();return;}
 if(!started||paused||document.hidden||$('resetDialog').open||!isPunchKey(e))return;
 const target=e.target;
 if(target instanceof Element){
  if(target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]'))return;
  if((e.key==='Enter'||e.code==='Space')&&target.closest('button,a,[role="button"]')&&target!==arena)return;
 }
 e.preventDefault();punch();
});
function renderScore(){
 const active=!!scoreRun;
 document.querySelector('.boss-hud').hidden=active;
 $('scoreHud').hidden=!active;$('scorePrompt').hidden=!active||scoreRun.status!=='ready';
 $('scoreResult').hidden=!active||scoreRun.status!=='done';
 if(!active)return;
 $('scoreTime').textContent=(scoreRun.remaining(performance.now())/1000).toFixed(1);
 $('scoreValue').textContent=fmtScore(s.total);
 $('scoreRecord').textContent=fmtScore(scoreBest);
 $('scoreFinal').textContent=fmtScore(s.total);
}
function checkScoreTime(now){
 if(!scoreRun?.expire(now))return;
 scoreBest=Math.max(scoreBest,s.total);
 try{localStorage.setItem('armstrong-score-best-v1',String(scoreBest));}catch{}
 motion.playFinish();combo=0;arena.querySelectorAll('.damage').forEach(n=>n.remove());
 feedback('TIME UP');render();
}
function openScore(){
 if(!mediaCache||$('startScore').disabled)return;
 if(!scoreRun){save();normalState=s;}
 if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)();ctx.resume();}catch{}}
 scoreRun=new ScoreRun();s=scoreRun.state;started=true;paused=false;combo=0;lastHit=0;
 motion.reset();lastSprite=-1;lastFrame=performance.now();
 $('startOverlay').hidden=true;$('pause').disabled=true;$('reset').disabled=true;
 $('normalMode').hidden=false;$('scoreMode').textContent='スコア再挑戦';
 arena.querySelectorAll('.damage').forEach(n=>n.remove());$('feedback').textContent='';
 render();drawPunch();arena.focus();
}
function closeScore(){
 if(!scoreRun)return;
 s=normalState;normalState=null;scoreRun=null;combo=0;lastHit=0;paused=false;
 motion.playIntro();if(s.hp<=0&&!s.defeated)motion.playFinish();if(s.defeated)motion.holdFinish();
 lastSprite=-1;lastFrame=performance.now();$('pause').disabled=false;$('reset').disabled=false;
 $('pause').textContent='Ⅱ 一時停止';$('normalMode').hidden=true;$('scoreMode').textContent='スコアモード';
 render();drawPunch();arena.focus();
}
$('scoreMode').onclick=openScore;$('startScore').onclick=openScore;$('retryScore').onclick=openScore;
$('normalMode').onclick=closeScore;$('returnNormal').onclick=closeScore;
$('scoreResult').addEventListener('click',e=>e.stopPropagation());
$('start').onclick=()=>{started=true;paused=false;$('startOverlay').hidden=true;try{ctx=new (window.AudioContext||window.webkitAudioContext)();ctx.resume();}catch{}music.play().catch(()=>toast('BGMを再生できません。音声ボタンから再試行してください'));motion.playIntro();if(s.hp<=0&&!s.defeated)motion.playFinish();if(s.defeated)motion.holdFinish();lastSprite=-1;drawPunch();arena.focus();feedback(s.defeated?'撃破':s.hp<=0?'FINISH':'');};
$('volume').oninput=e=>{music.volume=+e.target.value/100;$('volumeText').textContent=e.target.value+'%';};
$('sound').onclick=()=>{music.muted=!music.muted;$('sound').textContent=music.muted?'♫ OFF':'♫ ON';$('sound').setAttribute('aria-label',music.muted?'BGMのミュートを解除':'BGMをミュート');if(started&&!paused&&!music.muted)music.play().catch(()=>toast('音声ファイルを再生できません'));};
function setPause(value){if(scoreRun)return;paused=value;$('pause').textContent=paused?'▶ 再開':'Ⅱ 一時停止';if(paused){motion.resetSpeed();renderSpeed();music.pause();introVideo.pause();}else if(started){music.play().catch(()=>{});lastFrame=performance.now();}}
$('pause').onclick=()=>setPause(!paused);document.addEventListener('visibilitychange',()=>{if(document.hidden&&started){setPause(true);save();}});
let pausedBeforeReset=false;
$('reset').onclick=()=>{pausedBeforeReset=paused;setPause(true);arena.append($('resetDialog'));$('resetDialog').showModal();};
$('resetDialog').addEventListener('click',e=>e.stopPropagation());
$('resetDialog').addEventListener('close',()=>{setPause(pausedBeforeReset);arena.focus();});
$('cancelReset').onclick=()=>$('resetDialog').close();
$('confirmReset').onclick=()=>{s=C.fresh();rematchWait=.8;combo=0;lastHit=0;saveTimer=0;motion.playIntro();lastSprite=-1;arena.querySelectorAll('.damage').forEach(n=>n.remove());renderSpeed();drawPunch();save();render();$('resetDialog').close();toast('データを初期化しました');};
music.addEventListener('error',()=>toast('BGMが読み込めません。theme.mp3を確認してください'));
function frame(now){const nativeIntro=syncIntro(started&&!paused&&!document.hidden);if(scoreRun)checkScoreTime(now);const dt=Math.min(.1,(now-lastFrame)/1000);lastFrame=now;if(started&&!paused&&!document.hidden){if(s.defeated){rematchWait-=dt;if(rematchWait<=0){C.rematch(s);motion.playIntro();lastSprite=-1;combo=0;lastHit=0;render();save();feedback('再戦');}}if(now-lastHit>1100&&combo){combo=0;render();}const completed=motion.tick(nativeIntro&&motion.scene?.kind!=='openingHit'?0:dt);if(nativeIntro&&!motion.scene)syncIntro(false);if(completed==='ready')feedback('FIGHT!');if(completed==='finish'&&scoreRun){scoreRun.complete();renderScore();}else if(completed==='finish'){s.defeated=true;rematchWait=.8;combo=0;lastHit=0;render();save();feedback('撃破');}drawPunch();renderSpeed();if(scoreRun)renderScore();saveTimer+=dt;if(saveTimer>3){save();saveTimer=0;}}requestAnimationFrame(frame);}window.addEventListener('pagehide',save);render();requestAnimationFrame(frame);

// Fullscreen is requested only from an explicit button click.
const fullscreenButton=$('fullscreen'),toolbar=$('toolbar'),toolbarHome=toolbar.parentElement;
toolbar.addEventListener('click',e=>e.stopPropagation());
toolbar.addEventListener('contextmenu',e=>e.stopPropagation());
function updateFullscreen(){
 const active=!!document.fullscreenElement||document.body.classList.contains("cinema");
 (active?arena:toolbarHome).append(toolbar);
 fullscreenButton.textContent=active?'⛶ 全画面解除':'⛶ 映像を全画面';
 fullscreenButton.setAttribute('aria-label',active?'全画面を解除':'全画面表示');
 fullscreenButton.setAttribute('aria-pressed',String(active));
}
fullscreenButton.onclick=async()=>{
 try{
  if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');exitCinema.hidden=true;}
  else if(document.fullscreenElement)await document.exitFullscreen();
  else if(arena.requestFullscreen){await arena.requestFullscreen();arena.focus();}
  else enterCinema();
 }catch{enterCinema();}
 updateFullscreen();
};
document.addEventListener('fullscreenchange',updateFullscreen);
updateFullscreen();

const exitCinema=document.createElement('button');exitCinema.id='exitCinema';exitCinema.textContent='戻る · Esc';exitCinema.hidden=true;document.body.append(exitCinema);
function enterCinema(){document.body.classList.add('cinema');exitCinema.hidden=true;arena.focus();}
function leaveCinema(){document.body.classList.remove('cinema');exitCinema.hidden=true;updateFullscreen();}
exitCinema.onclick=leaveCinema;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('cinema'))leaveCinema();});

const loadStatus=$('loadStatus'),loadRetry=$('loadRetry');
async function prepareMedia(){
 loadRetry.hidden=true;
 loadStatus.hidden=false;
 loadStatus.textContent='映像を読み込み中…';
 try{
  await preloadGameMedia((loaded,total)=>{
   loadStatus.textContent='映像を読み込み中… '+Math.floor(loaded/total*100)+'%';
  });
  const source=await mediaCache.match('intro.mp4');
  introVideo.src=URL.createObjectURL(await source.blob());
  loadPage(0);loadPage(1);
  loadStatus.hidden=true;
  $('start').disabled=false;$('startScore').disabled=false;
 }catch(error){
  loadStatus.textContent=error.name==='QuotaExceededError'
   ?'映像の保存容量が足りません。ブラウザの空き容量を確保して再試行してください。'
   :'映像を読み込めませんでした。再試行できます。';
  loadRetry.hidden=false;
 }
}
loadRetry.onclick=prepareMedia;
prepareMedia();
