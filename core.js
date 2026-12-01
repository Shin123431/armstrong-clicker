(function(root){
'use strict';
const UNIT=10000,MAX_DAMAGE=99999*UNIT,BOSS_HP=500000000*UNIT;
function fresh(){return {mode:'boss',balanceVersion:4,total:0,hits:0,hp:BOSS_HP,bossMaxHp:BOSS_HP,best:0,halfPlayed:false,phaseStartHp:BOSS_HP,defeated:false};}
function maxHp(s){return s.bossMaxHp||BOSS_HP;}
function rematch(s){if(!s.defeated)return false;s.bossMaxHp=Math.min(Number.MAX_SAFE_INTEGER,Math.round(maxHp(s)*1.5));s.hp=s.bossMaxHp;s.phaseStartHp=s.hp;s.halfPlayed=false;s.defeated=false;return true;}
function power(s){const start=s.phaseStartHp??maxHp(s);const progress=Math.max(0,(start-s.hp)/(maxHp(s)*.4));return Math.min(MAX_DAMAGE,(1+Math.floor(49999*Math.sqrt(progress)))*UNIT);}
function damage(s,n){if(s.hp<=0||s.defeated)return false;n=Math.max(0,Math.min(s.hp,MAX_DAMAGE,Number(n)||0));s.total+=n;s.hp=Math.max(0,s.hp-n);return s.hp===0;}
function resetPower(s){s.phaseStartHp=s.hp;}
function restore(raw){const s=fresh();if(!raw||typeof raw!=='object')return s;for(const k of ['total','hits','best'])if(Number.isFinite(raw[k])&&raw[k]>=0)s[k]=Math.min(raw[k],1e15);if(raw.mode==='boss'){
 const oldMax=Number.isSafeInteger(raw.bossMaxHp)&&raw.bossMaxHp>0?raw.bossMaxHp:1000000;
 const hp=Number.isFinite(raw.hp)&&raw.hp>=0?Math.min(raw.hp,oldMax):oldMax;
 s.halfPlayed=raw.halfPlayed===true;s.defeated=hp===0&&raw.defeated===true;
 if(raw.balanceVersion===4){s.bossMaxHp=Math.max(BOSS_HP,oldMax);s.hp=Math.min(hp,s.bossMaxHp);s.phaseStartHp=Number.isFinite(raw.phaseStartHp)?Math.max(s.hp,Math.min(s.bossMaxHp,raw.phaseStartHp)):(s.halfPlayed?s.hp:s.bossMaxHp);}
 else{s.bossMaxHp=Math.min(Number.MAX_SAFE_INTEGER,Math.max(BOSS_HP,oldMax*5));s.hp=Math.round(s.bossMaxHp*hp/oldMax);const oldStart=Number.isFinite(raw.phaseStartHp)?Math.max(hp,Math.min(oldMax,raw.phaseStartHp)):(s.halfPlayed?hp:oldMax);s.phaseStartHp=Math.round(s.bossMaxHp*oldStart/oldMax);}
 }return s;}
const api={fresh,maxHp,power,damage,resetPower,rematch,restore};if(typeof module!=='undefined')module.exports=api;root.ClickerCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
