const ctx=require('./load.js')();const {Core,Matter}=ctx;
let bad=0;const only=process.argv[2]?process.argv[2].split(',').map(Number):null;
Core.LEVELS.forEach((lv,i)=>{ if(only&&!only.includes(i))return;
  const r=Core.Raw(i);const bodies=r.blocks.concat(r.bugs,r.statics);const issues=[];
  for(let a=0;a<bodies.length;a++)for(let b=a+1;b<bodies.length;b++){const A=bodies[a].bounds,B=bodies[b].bounds;
    if(bodies[a].isStatic&&bodies[b].isStatic)continue;
    const ox=Math.min(A.max.x,B.max.x)-Math.max(A.min.x,B.min.x),oy=Math.min(A.max.y,B.max.y)-Math.max(A.min.y,B.min.y);
    if(ox>0.6&&oy>0.6){const col=Matter.Collision.collides(bodies[a],bodies[b]);if(col&&col.depth>0.6)issues.push(`overlap ${bodies[a].label}/${bodies[a].mat||bodies[a].kind}@${bodies[a].x0|0},${bodies[a].y0|0} x ${bodies[b].label}/${bodies[b].mat||bodies[b].kind}@${bodies[b].x0|0},${bodies[b].y0|0} d=${col.depth.toFixed(1)}`)}}
  // floating check: anything whose bottom isn't supported will fall in settle
  const s=new Core.Sim(i);const moved=[];
  s.blocks.concat(s.bugs).forEach(b=>{const d=Math.hypot(b.position.x-b.x0,b.position.y-b.y0);if(d>3||Math.abs(b.angle)>.08)moved.push(`${b.label}/${b.mat||b.kind}@${b.x0|0},${b.y0|0} moved ${d.toFixed(1)} rot ${b.angle.toFixed(2)}`)});
  if(issues.length||moved.some(m=>+m.split('moved ')[1].split(' ')[0]>8))bad++;
  console.log(`${i} ${lv.name}: bodies ${s.blocks.length}+${s.bugs.length} t2 ${s.t2} t3 ${s.t3}`+(issues.length||moved.length?'\n  '+issues.concat(moved).join('\n  '):' OK'));
});
if(bad){console.error(bad+' level(s) have overlapping or unsteady pieces');process.exit(1)}
