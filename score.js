(function(root){
'use strict';
class ScoreRun{
 static points(damage){return Math.floor(Math.max(0,Number(damage)||0)/10000000);}
 constructor(){this.state=ClickerCore.fresh();this.status='ready';this.deadline=null;}
 start(now){if(this.status!=='ready')return false;this.deadline=now+60000;this.status='running';return true;}
 remaining(now){return this.deadline===null?60000:Math.max(0,this.deadline-now);}
 expire(now){if(this.status==='running'&&now>=this.deadline){this.status='finishing';return true;}return false;}
 power(){return ClickerCore.power({...this.state,hp:ClickerCore.maxHp(this.state)-this.state.total});}
 add(amount,now){if(this.status!=='running'||now>=this.deadline)return false;this.state.total+=amount;return true;}
 complete(){if(this.status==='finishing')this.status='done';}
}
if(typeof module!=='undefined')module.exports=ScoreRun;root.ScoreRun=ScoreRun;
})(typeof globalThis!=='undefined'?globalThis:this);
