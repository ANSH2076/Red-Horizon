import {difficultyRules} from './difficulty.js';

// Authored game geometry, not a NASA underground survey. This adapter runs once
// at chapter entry; the unchanged imported driller owns discovery and retries.
const BOUNDS={left:40,right:920,top:180,bottom:474};
const NECK={x:480,y:212,rx:40,ry:32};
const GAP=8;
const COLUMNS=[[105,285],[355,615],[700,860]];
const POCKETS=[
  ['shallow-west',32,23,1.6],['shallow-mid',38,25,2.4],['shallow-east',34,23,1.4],
  ['deep-west',51,29,4],['deep-mid',52,29,4.5],['deep-east',43,28,3.2]
];
function randomFor(seed){
  let n=seed;
  return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
const integer=(random,lo,hi)=>lo+Math.floor(random()*(hi-lo+1));
const overlaps=(a,b)=>Math.abs(a.x-b.x)<a.rx+b.rx+GAP&&Math.abs(a.y-b.y)<a.ry+b.ry+GAP;
function place(random,shape,xRange,yRange,others){
  const loX=Math.max(xRange[0],BOUNDS.left+shape.rx+GAP),hiX=Math.min(xRange[1],BOUNDS.right-shape.rx-GAP);
  const loY=Math.max(yRange[0],BOUNDS.top+shape.ry+GAP),hiY=Math.min(yRange[1],BOUNDS.bottom-shape.ry-GAP);
  const fits=p=>!overlaps(p,NECK)&&others.every(other=>!overlaps(p,other));
  for(let attempt=0;attempt<96;attempt++){
    const p={...shape,x:integer(random,loX,hiX),y:integer(random,loY,hiY)};
    if(fits(p))return p;
  }
  // A finite deterministic fallback avoids an unbounded random-placement loop.
  for(let y=loY;y<=hiY;y+=4)for(let x=loX;x<=hiX;x+=4){
    const p={...shape,x,y};if(fits(p))return p;
  }
  throw new Error('No clear position for the authored ice terrain.');
}
function pristine(d){
  return d&&d.attempt===1&&d.time===0&&d.budget===200&&d.scansRemaining===1&&
    d.collected===0&&d.activeBore===null&&d.nodes.length===1&&d.pipes.length===0&&
    d.notes.length===0&&d.scans.length===0&&!d.exitRequested&&!d.accepted&&
    d.pockets.every(p=>!p.known&&!p.connected&&p.remaining===p.capacity);
}
export function configureIceTerrain(chapter,{seed=7,difficulty='normal'}={}){
  const d=chapter?.driller;
  if(d?.terrain||!pristine(d))return chapter;
  seed=Number.isFinite(seed)?seed>>>0:7;
  const rules=difficultyRules(difficulty),random=randomFor(seed),pockets=[],rocks=[];
  for(let i=0;i<POCKETS.length;i++){
    const [id,rx,ry,capacity]=POCKETS[i];
    const shape={id,
      rx:Math.max(12,Math.round(rx*(.8+.4*random())*rules.ice.pocketScale)),
      ry:Math.max(8,Math.round(ry*(.8+.4*random())*rules.ice.pocketScale)),
      capacity,remaining:capacity,known:false,connected:false};
    const depths=i<3?[234,310]:[366,430];
    pockets.push(place(random,shape,COLUMNS[i%3],depths.map(y=>y+rules.ice.depthBias),pockets));
  }
  for(let i=0;i<rules.ice.rockCount;i++){
    const shape={id:['west-rock','mid-rock','east-rock'][i]??`rock-${i+1}`,
      rx:integer(random,26,48),ry:integer(random,18,30),known:false};
    const bias=Math.floor(rules.ice.depthBias*.3);
    rocks.push(place(random,shape,[40,920],[235+bias,430+bias],[...pockets,...rocks]));
  }
  d.seed=seed;d.pockets=pockets;d.rocks=rocks;
  d.terrain={version:1,seed,difficulty:rules.id};
  return chapter;
}
