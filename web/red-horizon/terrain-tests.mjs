import test from 'node:test';
import assert from 'node:assert/strict';
import {createIceState} from './members/ice/ice.js';
import {createDrillState,interactDrill,updateDrill,retryDrill} from './members/ice/pocket-driller.js';
import {configureIceTerrain} from './terrain.js';

const create=(seed,difficulty='normal')=>configureIceTerrain(createIceState(),{seed,difficulty});
const map=d=>({seed:d.seed,terrain:d.terrain,pockets:d.pockets,rocks:d.rocks});
const overlap=(a,b,gap=0)=>Math.abs(a.x-b.x)<a.rx+b.rx+gap&&Math.abs(a.y-b.y)<a.ry+b.ry+gap;

test('different mission seeds produce substantially different underground maps',()=>{
  const a=configureIceTerrain(createIceState(),{seed:1,difficulty:'normal'}).driller;
  const b=configureIceTerrain(createIceState(),{seed:2,difficulty:'normal'}).driller;
  assert.notDeepEqual(a.pockets,b.pockets);
  assert.notDeepEqual(a.rocks,b.rocks);
  assert.ok(a.pockets.some((p,i)=>Math.hypot(p.x-b.pockets[i].x,p.y-b.pockets[i].y)>60));
});

test('the same seed and difficulty reproduce a plain JSON map without changing drilling rules',()=>{
  for(const difficulty of ['normal','hard','extreme']){
    const a=create(319025,difficulty),b=create(319025,difficulty);
    assert.deepEqual(map(a.driller),map(b.driller));
    assert.deepEqual(JSON.parse(JSON.stringify(a)),a);
    assert.equal(a.driller.pockets.length,6);
    assert.equal(a.driller.goal,7);
    assert.equal(a.driller.budget,200);
    assert.equal(a.driller.scansRemaining,1);
    assert.deepEqual(a.driller.nodes,[{id:0,x:480,y:166,rig:true,drilled:true,parent:null}]);
    assert.equal(a.resources.power,32);
    assert.equal(a.driller.pockets.reduce((n,p)=>n+p.remaining,0),17.1);
    assert.equal(a.driller.terrain.difficulty,difficulty);
  }
});

test('bounded placements keep pockets, rocks and the fixed-base neck apart across seeded maps',()=>{
  const neck={x:480,y:212,rx:40,ry:32};
  for(const difficulty of ['normal','hard','extreme'])for(let seed=0;seed<128;seed++){
    const d=create(seed,difficulty).driller,all=[...d.pockets,...d.rocks];
    assert.equal(d.rocks.length,{normal:3,hard:5,extreme:7}[difficulty]);
    for(const [i,p]of all.entries()){
      assert.ok(p.x-p.rx>=40&&p.x+p.rx<=920,`${difficulty}/${seed}/${p.id} x bounds`);
      assert.ok(p.y-p.ry>=180&&p.y+p.ry<=474,`${difficulty}/${seed}/${p.id} y bounds`);
      assert.equal(overlap(p,neck),false,`${difficulty}/${seed}/${p.id} base neck`);
      for(const q of all.slice(i+1))assert.equal(overlap(p,q),false,`${difficulty}/${seed}/${p.id}/${q.id} overlap`);
    }
  }
});

test('hard and extreme add routing obstacles and narrow and deepen matched seeded pockets',()=>{
  const normal=create(583,'normal').driller,hard=create(583,'hard').driller,extreme=create(583,'extreme').driller;
  const average=(d,k)=>d.pockets.reduce((n,p)=>n+p[k],0)/6;
  assert.ok(average(normal,'rx')>average(hard,'rx'));
  assert.ok(average(hard,'rx')>average(extreme,'rx'));
  assert.ok(average(normal,'ry')>average(hard,'ry'));
  assert.ok(average(hard,'ry')>average(extreme,'ry'));
  assert.ok(average(normal,'y')<average(hard,'y'));
  assert.ok(average(hard,'y')<average(extreme,'y'));
  assert.equal(normal.rocks.length,3);assert.equal(hard.rocks.length,5);assert.equal(extreme.rocks.length,7);
});

test('fresh missions change geometry broadly rather than moving the old layout by a few pixels',()=>{
  const states=Array.from({length:48},(_,i)=>create(i*919+17).driller);
  for(let p=0;p<6;p++){
    const values=k=>states.map(d=>d.pockets[p][k]);
    assert.ok(Math.max(...values('x'))-Math.min(...values('x'))>110,`pocket ${p} horizontal variation`);
    assert.ok(Math.max(...values('y'))-Math.min(...values('y'))>35,`pocket ${p} depth variation`);
    assert.ok(new Set(values('rx')).size>8,`pocket ${p} shape variation`);
  }
});

// A small independent visibility planner for test proof only. It routes outside
// conservative rock rectangles; actual driller inputs decide whether it works.
function clear(a,b,rocks){
  return rocks.every(r=>{
    let lo=0,hi=1;
    for(const [axis,radius]of [['x','rx'],['y','ry']]){
      const delta=b[axis]-a[axis],min=r[axis]-r[radius]-1,max=r[axis]+r[radius]+1;
      if(Math.abs(delta)<1e-9){if(a[axis]<min||a[axis]>max)return true;}
      else{
        const p=(min-a[axis])/delta,q=(max-a[axis])/delta;
        lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
        if(lo>hi)return true;
      }
    }
    return false;
  });
}
function route(from,to,rocks){
  const points=[from,to,...rocks.flatMap(r=>[-1,1].flatMap(x=>[-1,1].map(y=>({x:r.x+x*(r.rx+4),y:r.y+y*(r.ry+4)}))))]
    .filter((p,i)=>i<2||(p.x>=40&&p.x<=920&&p.y>=180&&p.y<=474));
  const costs=points.map(()=>Infinity),previous=points.map(()=>-1),seen=new Set();costs[0]=0;
  while(seen.size<points.length){
    let u=-1;for(let i=0;i<points.length;i++)if(!seen.has(i)&&(u<0||costs[i]<costs[u]))u=i;
    if(u<0||!Number.isFinite(costs[u]))break;
    if(u===1){const path=[];for(let i=1;i!==0;i=previous[i])path.unshift(points[i]);return {path,cost:costs[1]};}
    seen.add(u);
    for(let v=1;v<points.length;v++){
      const length=Math.hypot(points[u].x-points[v].x,points[u].y-points[v].y);
      if(v===u||seen.has(v)||length<20||!clear(points[u],points[v],rocks))continue;
      const cost=costs[u]+5+length*.1;
      if(cost<costs[v]){costs[v]=cost;previous[v]=u;}
    }
  }
  return null;
}
function usefulRoute(d){
  let best=null;
  for(const a of d.pockets)for(const b of d.pockets){
    if(a===b||a.capacity+b.capacity<7)continue;
    const first=route({x:480,y:166},a,d.rocks),second=route(a,b,d.rocks);
    if(first&&second&&(!best||first.cost+second.cost<best.cost))best={path:[...first.path,...second.path],cost:first.cost+second.cost};
  }
  return best;
}
function drillPath(d,path){
  let ticks=0;
  for(const point of path){
    if(d.collected>=7)break;
    const result=interactDrill(d,point);assert.equal(result.action,'pipe-started',`${d.seed}/${d.terrain.difficulty}: ${d.message}`);
    while(d.activeBore!==null&&ticks++<10000)updateDrill(d,.05);
    assert.ok(ticks<10000,'finite pipe completion');
    assert.equal(d.pipes.at(-1).blocked,false,'known-map route must avoid rock');
  }
  while(d.collected<7&&ticks++<10000)updateDrill(d,.05);
  assert.ok(ticks<10000,'finite water goal completion');
  return ticks;
}

test('known maps reach seven through actual pipes on one finite 200-credit attempt at every difficulty',()=>{
  for(const difficulty of ['normal','hard','extreme'])for(const seed of [0,1,7,19,583,10983,4294967295]){
    const d=create(seed,difficulty).driller,path=usefulRoute(d);
    assert.ok(path,`${difficulty}/${seed}: reachable pair`);
    assert.ok(path.cost<=200,`${difficulty}/${seed}: finite budget ${path.cost}`);
    drillPath(d,path.path);
    assert.equal(d.status,'ready');assert.equal(d.collected,7);assert.equal(d.attempt,1);
    assert.ok(d.budget>=0&&d.budget<=200);assert.equal(d.scansRemaining,1);
    const extracted=d.pockets.reduce((n,p)=>n+p.capacity-p.remaining,0);
    assert.ok(Math.abs(extracted-7)<1e-8,`${difficulty}/${seed}: finite pockets conserve extraction (${extracted})`);
    const before=d.collected;for(let i=0;i<200;i++)updateDrill(d,.05);assert.equal(d.collected,before,'victory never duplicates ice');
    assert.ok(d.notes.every(n=>n.kind!=='bore'||n.radius===26),'original bore reveal retained');
  }
});

// Prepared pump fixtures isolate the actual finite transfer after connection;
// the route test above independently proves that pipes can make connections.
function pumpFixture(capacities,power,dt){
  const d=createDrillState({power});
  d.pockets=capacities.map((capacity,i)=>({id:`finite-${i}`,x:400+i*100,y:330,
    rx:30,ry:20,capacity,remaining:capacity,known:true,connected:true}));
  for(let i=0;i<Math.ceil(20/dt);i++)updateDrill(d,dt);
  return d;
}
test('exactly seven units in connected pockets reach the goal without losing finite stock',()=>{
  for(const dt of [1/60,1/30,.05,.25]){
    const d=pumpFixture([3,4],32,dt);
    assert.equal(d.status,'ready',`${dt}: finite seven-unit stock must not strand the mission at ${d.collected}`);
    assert.equal(d.collected,7);
    assert.ok(d.pockets.every(p=>p.remaining<1e-8));
    assert.ok(Math.abs(d.power-25)<1e-8);
  }
});
test('exactly seven power transfers seven stock units without creating or erasing ice',()=>{
  for(const dt of [1/60,1/30,.05,.25]){
    const d=pumpFixture([4,4.5],7,dt),extracted=d.pockets.reduce((n,p)=>n+p.capacity-p.remaining,0);
    assert.equal(d.status,'ready');assert.equal(d.collected,7);
    assert.ok(Math.abs(d.power)<1e-8);
    assert.ok(Math.abs(extracted-d.collected)<1e-8,`${dt}: extracted ${extracted} differs from collected ${d.collected}`);
  }
});

test('retry and JSON restoration retain the map, scan notes and finite depleted pockets',()=>{
  const chapter=create(492,'hard'),d=chapter.driller;
  interactDrill(d,{x:180,y:110});interactDrill(d,{x:450,y:340});
  const originalNotes=JSON.parse(JSON.stringify(d.notes));
  const pocket=d.pockets.find(p=>p.id==='deep-mid'),path=route({x:480,y:166},pocket,d.rocks);
  assert.ok(path);
  d.tool='pipe';
  for(const point of path.path){interactDrill(d,point);for(let i=0;i<1000&&d.activeBore!==null;i++)updateDrill(d,.05);}
  for(let i=0;i<30;i++)updateDrill(d,.05);
  assert.ok(d.collected>0&&d.collected<7);
  const before=JSON.parse(JSON.stringify(map(d))),collected=d.collected;
  const restored=JSON.parse(JSON.stringify(chapter));
  for(const c of [chapter,restored]){
    retryDrill(c.driller);const snapshot=JSON.stringify(c);
    configureIceTerrain(c,{seed:999,difficulty:'extreme'});
    assert.equal(JSON.stringify(c),snapshot,'configure-once guard preserves every retry field');
    assert.deepEqual(c.driller.notes.slice(0,originalNotes.length),originalNotes);
    assert.equal(c.driller.collected,collected);
    assert.equal(c.driller.budget,200);assert.equal(c.driller.scansRemaining,1);
    assert.deepEqual(c.driller.pockets.map(p=>({...p,connected:before.pockets.find(q=>q.id===p.id).connected})),before.pockets);
    assert.deepEqual(c.driller.rocks,before.rocks);
    assert.equal(c.driller.seed,492);
  }
  assert.deepEqual(restored,chapter);
});

test('late configuration cannot rewrite an imported save that already has discoveries or pipe work',()=>{
  for(const progress of ['scan','pipe','time']){
    const chapter=createIceState(),d=chapter.driller;
    if(progress==='scan'){interactDrill(d,{x:180,y:110});interactDrill(d,{x:480,y:300});}
    if(progress==='pipe')interactDrill(d,{x:480,y:230});
    if(progress==='time')updateDrill(d,.05);
    const snapshot=JSON.stringify(chapter);configureIceTerrain(chapter,{seed:42,difficulty:'extreme'});
    assert.equal(JSON.stringify(chapter),snapshot);
  }
});
