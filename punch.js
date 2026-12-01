(function(root){
'use strict';
class PunchMotion {
 constructor(){this.reset();}
 reset(){this.rush=0;this.leadIn=false;this.rushTime=0;this.start=0;this.limit=168;this.position=0;this.direction=1;this.budget=0;this.quiet=0;this.speed=.6;this.accepted=0;this.lastAccepted=null;this.scene=null;this.finished=false;}
 switchRush(){this.rush=1-this.rush;this.start=this.rush?482:0;this.limit=this.rush?741:168;this.position=this.start;this.direction=1;this.rushTime=0;}
 resetSpeed(){this.speed=.6;this.accepted=0;this.lastAccepted=null;this.budget=0;}
 multiplier(){return Math.min(8,1+Math.floor(this.accepted/10));}
 acceptInput(now){
  if(this.scene||this.finished)return false;
  if(this.lastAccepted!==null&&now-this.lastAccepted>1100)this.resetSpeed();
  const progress=Math.min(1,this.accepted/70),interval=250*(1-progress);
  if(this.lastAccepted!==null&&now-this.lastAccepted<interval)return false;
  this.lastAccepted=now;this.accepted++;this.speed=.6*this.multiplier();return true;
 }
 playIntro(){this.reset();this.scene={kind:'intro',end:1635,fps:30.0149524461898};this.position=1050;}
 playHalfScene(){if(this.scene)return;this.leadIn=false;this.resetSpeed();this.scene={kind:'half',end:482};this.position=169;this.budget=0;}
 holdFinish(){this.scene=null;this.finished=true;this.position=1047;this.budget=0;}
 playFinish(){this.leadIn=false;this.resetSpeed();this.scene={kind:'finish',end:1047};this.position=742;this.direction=1;this.budget=0;}
 trigger(){this.budget=Math.min(24*this.multiplier(),this.budget+7*this.multiplier());this.quiet=0;}
 busy(){return this.budget>0;}
 tick(dt){
  dt=Math.max(0,Math.min(.1,dt));
  if(this.scene&&this.scene.kind==='openingHit'){this.scene.remaining-=dt;if(this.scene.remaining<=0){this.scene={kind:'rushLeadIn',end:1761,fps:30.0149524461898};this.quiet=1;}return;}
  if(this.scene){this.position+=dt*(this.scene.fps||30.026596);if(this.position>=this.scene.end){const scene=this.scene;this.scene=null;this.budget=0;this.quiet=1;if(scene.kind==='intro'){this.leadIn=true;this.start=1635;this.limit=1882;this.position=1635;this.direction=1;this.scene={kind:'openingHit',end:1635,remaining:.7};return 'intro';}if(scene.kind==='rushLeadIn'){this.position=1761;this.start=1761;this.limit=1882;this.direction=1;return 'ready';}if(scene.kind==='finish'){this.holdFinish();return 'finish';}this.rush=1;this.start=482;this.limit=741;this.position=482;this.direction=1;this.rushTime=0;}return;}
  if(this.finished)return;
  this.quiet+=dt;
  if(this.quiet>1.1)this.resetSpeed();
  if(this.quiet>.35){this.budget=0;return;}
  if(this.budget<=0)return;
  if(!this.leadIn){this.rushTime+=dt;if(this.rushTime>=8)this.switchRush();}
  const rate=30*this.speed;
  let travel=Math.min(this.budget,dt*rate);this.budget-=travel;
  this.position+=travel*this.direction;
  if(this.leadIn&&this.position>=1882){this.position-=1882;this.leadIn=false;this.start=0;this.limit=168;this.rushTime=0;}
  while(this.position>this.limit||this.position<this.start){
   if(this.position>this.limit){this.position=2*this.limit-this.position;this.direction=-1;}
   if(this.position<this.start){this.position=2*this.start-this.position;this.direction=1;}
  }
 }
 frame(){return Math.max(0,Math.min(this.finished?1047:this.scene?this.scene.end:this.limit,Math.round(this.position)));}
}
if(typeof module!=='undefined')module.exports=PunchMotion;
root.PunchMotion=PunchMotion;
})(typeof globalThis!=='undefined'?globalThis:this);
