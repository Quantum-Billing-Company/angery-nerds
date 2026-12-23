const ctx=require('./load.js')();const {Core}=ctx;
const D2R=Math.PI/180;
function shotPull(th,mag){return {x:-Math.cos(th*D2R)*mag,y:Math.sin(th*D2R)*mag}}
// play: shots = [{th,mag,tap}] tap: null | {x:number} | {touch:frames}
function play(i,shots){
  const s=new Core.Sim(i);
  for(const sh of shots){
    if(s.state!=='aim')break;
    const p=shotPull(sh.th,sh.mag);s.setPull(p.x,p.y);s.release();
    let tapped=false,touchF=0,guard=0;
    while((s.state==='fly'||s.state==='settle')&&guard++<2000){
      if(!tapped&&sh.tap&&s.canPower()){const b=s.birds[0];
        if(sh.tap.x!=null&&b.position.x>=sh.tap.x){s.power();tapped=true}
        else if(sh.tap.touch!=null&&b.touched){if(++touchF>=sh.tap.touch){s.power();tapped=true}}}
      s.update();
    }
  }
  // finish win countdown
  let g=0;while(s.alive()===0&&s.state!=='won'&&g++<200)s.update();
  return s;
}
function value(s){const boss=s.boss();return (s.bugs.length-s.alive())*1e6+s.score+(boss&&!boss.dead?(boss.hp0-boss.hp)*30:0)}
function solve(i){
  const lv=Core.LEVELS[i];const committed=[];let first=0;const t0=Date.now();let s=null;
  for(let k=0;k<lv.birds.length;k++){
    const kind=lv.birds[k],pw=Core.BIRDS[kind].power;
    const cands=[];
    for(let th=-10;th<=75;th+=5)for(const mag of[60,80,95,110,125])cands.push({th,mag,tap:null});
    let res=cands.map(c=>{const r=play(i,committed.concat([c]));return {c,v:value(r),s:r}});
    if(k===0)first=res.filter(r=>r.s.state==='won').length;
    res.sort((a,b)=>b.v-a.v);
    if(pw){const top=res.slice(0,12);const taps=pw==='bomb'?[{touch:1},{touch:8},{x:700},{x:850},{x:950}]:[{x:450},{x:600},{x:720},{x:820},{x:920}];
      for(const t of top)for(const tp of taps){const c={...t.c,tap:tp};const r=play(i,committed.concat([c]));res.push({c,v:value(r),s:r})}
      res.sort((a,b)=>b.v-a.v);}
    committed.push(res[0].c);s=res[0].s;
    if(s.state==='won')break;
  }
  return {i,name:lv.name,won:s.state==='won',used:committed.length,birds:lv.birds.length,alive:s.alive(),score:s.score,stars:s.state==='won'?s.stars:0,t2:s.t2,t3:s.t3,boss:s.boss()?Math.round(s.boss().hp):null,first,shots:committed,ms:Date.now()-t0};
}
const ids=process.argv.slice(2).map(Number);
for(const i of ids){const r=solve(i);console.log(JSON.stringify(r))}
