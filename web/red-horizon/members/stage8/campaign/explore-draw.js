/** Stage 8 scenery only. The campaign shell draws the astronaut, dialogue and HUD. */
const STATIONS = {
  charge: [150, 400], shortRoute: [280, 180], longRoute: [700, 180],
  sample: [730, 365], cleanup: [485, 320], exit: [850, 450], facts: [110, 190],
};
const INK = '#112239';
const CREAM = '#fff2cf';
const CYAN = '#8de9ed';
const GREEN = '#aff0ba';

function circle(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function box(ctx, x, y, w, h, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function label(ctx, text, x, y, color = CREAM, size = 18) {
  ctx.font = `700 ${size}px 'Nunito', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width + 20;
  box(ctx, x - width / 2, y - 14, width, 28, '#112239ed');
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function path(ctx, points, color, width = 3, dashed = false) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dashed ? [8, 10] : []);
  ctx.stroke();
  ctx.setLineDash([]);
}
function progress(ctx, x, y, width, value) {
  box(ctx, x, y, width, 10, INK);
  const amount = Math.max(0, Math.min(1, value ?? 0));
  if (amount > 0) box(ctx, x, y, width * amount, 10, GREEN);
}
function consoleAt(ctx, x, y, selected) {
  box(ctx, x - 32, y - 27, 64, 43, '#30465b', '#d8d6b4');
  box(ctx, x - 23, y - 19, 46, 25, selected ? '#7fcaa1' : '#397d8d');
  path(ctx, [[x - 14, y - 4], [x - 5, y - 12], [x + 2, y - 7], [x + 15, y - 14]], CREAM, 2);
  box(ctx, x - 20, y + 16, 40, 9, '#1b2c3c');
}
function landscape(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, '#12263d');
  sky.addColorStop(0.42, '#795e60');
  sky.addColorStop(1, '#be7358');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 540);
  circle(ctx, 838, 83, 27, '#ffdbac');
  ctx.fillStyle = '#73535a';
  ctx.beginPath();
  ctx.moveTo(0, 165); ctx.lineTo(95, 105); ctx.lineTo(165, 156);
  ctx.lineTo(314, 93); ctx.lineTo(462, 163); ctx.lineTo(625, 101);
  ctx.lineTo(782, 163); ctx.lineTo(960, 123); ctx.lineTo(960, 540);
  ctx.lineTo(0, 540); ctx.fill();
  ctx.fillStyle = '#a46754';
  ctx.beginPath();
  ctx.moveTo(0, 248); ctx.bezierCurveTo(240, 170, 530, 287, 960, 204);
  ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.fill();
  ctx.strokeStyle = '#d99a6e55';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i += 1) {
    const x = (i * 173 + time * 6) % 1050 - 50;
    const y = 245 + (i * 41) % 250;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 35, y - 3); ctx.stroke();
  }
  for (let i = 0; i < 17; i += 1) {
    const x = 34 + (i * 163) % 900;
    const y = 275 + (i * 53) % 230;
    ctx.fillStyle = i % 2 ? '#774d46' : '#d18b64';
    ctx.beginPath(); ctx.ellipse(x, y, 9 + i % 5, 4 + i % 3, -0.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawScanFeedback(ctx,state,reducedMotion){
  const scan=state.scanFeedback,age=scan?state.time-scan.startedAt:1;
  if(!scan||age<0||age>=.6)return;
  const progress=age/.6,eased=1-(1-progress)*(1-progress);
  ctx.save();ctx.globalAlpha=reducedMotion?.85:1-progress*.8;
  ctx.lineWidth=3;
  circle(ctx,scan.x,scan.y,reducedMotion?40:24+eased*35,null,GREEN);
  if(!reducedMotion){
    const angle=-Math.PI/2+progress*Math.PI*2;
    path(ctx,[[scan.x,scan.y],[scan.x+Math.cos(angle)*34,scan.y+Math.sin(angle)*34]],CYAN,2);
    circle(ctx,scan.droneX,scan.droneY+3,8+eased*13,null,CYAN);
  }
  ctx.restore();
}
function drawSurvey(ctx,state,reducedMotion){
  const clock=reducedMotion?0:state.time,drone=state.drone,points=state.landmarks;
  const ground=ctx.createLinearGradient(0,0,960,540);ground.addColorStop(0,'#745c60');ground.addColorStop(1,'#b9795b');
  ctx.fillStyle=ground;ctx.fillRect(0,0,960,540);
  // Original overhead terrain. These rings and rocks are fictional landmarks.
  for(let i=0;i<13;i++){
    const x=75+(i*179)%830,y=145+(i*97)%340;
    ctx.beginPath();ctx.ellipse(x,y,34+i%4*12,14+i%3*7,-.35,0,Math.PI*2);
    ctx.fillStyle='#5a424e30';ctx.fill();ctx.strokeStyle='#e0a87a30';ctx.lineWidth=3;ctx.stroke();
    path(ctx,[[x-17,y],[x-7,y-9],[x+10,y-6],[x+18,y+3]],'#79545b',5);
  }
  path(ctx,[[150,400],...points.map(p=>[p.x,p.y])],'#e3c6a34a',2,true);
  circle(ctx,150,400,35,'#354952',CYAN);box(ctx,134,389,32,20,'#91b9ae',CREAM);
  label(ctx,'RECHARGE',150,452,CYAN,14);
  if(state.process?.kind==='charge')progress(ctx,105,425,90,state.process.progress);
  for(const [i,p]of points.entries()){
    circle(ctx,p.x,p.y,36,p.scanned?'#7bcbb344':'#1d334451',p.scanned?GREEN:'#ffe4a3');
    circle(ctx,p.x,p.y,17,p.scanned?'#77b59e':'#465260');
    label(ctx,p.scanned?'✓':String(i+1),p.x,p.y,p.scanned?GREEN:CREAM,19);
    if(!p.scanned){path(ctx,[[p.x-7,p.y-49],[p.x,p.y-42],[p.x+7,p.y-49]],CREAM,3);}
  }
  if(drone.target)path(ctx,[[drone.x,drone.y],[drone.target.x,drone.target.y]],'#8de9ed70',2,true);
  ctx.beginPath();ctx.ellipse(drone.x+6,drone.y+18,24,9,0,0,Math.PI*2);ctx.fillStyle='#23314555';ctx.fill();
  for(const [dx,dy]of [[-23,-14],[23,-14],[-23,14],[23,14]]){
    path(ctx,[[drone.x,drone.y],[drone.x+dx,drone.y+dy]],'#e1d1b2',4);
    circle(ctx,drone.x+dx,drone.y+dy,12,'#314553',CYAN);
    const a=clock*18+dx;
    path(ctx,[[drone.x+dx-Math.cos(a)*11,drone.y+dy-Math.sin(a)*11],[drone.x+dx+Math.cos(a)*11,drone.y+dy+Math.sin(a)*11]],CREAM,2);
  }
  box(ctx,drone.x-13,drone.y-11,26,22,'#d9d1b9','#324956');circle(ctx,drone.x,drone.y+2,5,'#4b8790');
  drawScanFeedback(ctx,state,reducedMotion);
  label(ctx,`SURVEY ${points.filter(p=>p.scanned).length} / ${points.length}`,480,108,CREAM,20);
  label(ctx,`BATTERY ${Math.max(0,Math.round(state.resources.battery))}`,800,108,CYAN,16);
  label(ctx,'WASD / arrows fly · E scans · Click a marker to fly there',480,512,CREAM,16);
}

export function drawExplore(ctx, state, player, time = state.time, reducedMotion = state.reducedMotion===true) {
  ctx.save();
  try {
    if(state.phase==='surveying'){drawSurvey(ctx,state,reducedMotion);return;}
    const flags = state.flags ?? {};
    const clock = reducedMotion?0:Number.isFinite(time) ? time : 0;
    ctx.lineWidth = 2;
    landscape(ctx, clock);
    // Both routes remain visible; the chosen survey route becomes a bright trail.
    path(ctx, [[150, 400], [205, 295], [280, 180], [440, 230], [730, 365]], state.route === 'short' ? CYAN : '#ebbf8e70', 4, true);
    path(ctx, [[150, 400], [350, 465], [610, 455], [830, 300], [700, 180], [730, 365]], state.route === 'long' ? CYAN : '#ebbf8e70', 4, true);
    consoleAt(ctx, 280, 180, state.route === 'short');
    consoleAt(ctx, 700, 180, state.route === 'long');
    if (state.phase !== 'cleanup') {
      label(ctx, 'SHORT SURVEY', 280, 128, state.route === 'short' ? GREEN : CREAM);
      label(ctx, 'LONG SURVEY', 700, 128, state.route === 'long' ? GREEN : CREAM);
    }
    // A small recharge platform and an information marker anchor the return route.
    ctx.beginPath(); ctx.ellipse(150, 416, 45, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#263a4c'; ctx.fill(); ctx.strokeStyle = CYAN; ctx.stroke();
    box(ctx, 128, 366, 44, 48, '#30465b', '#d4d9bc');
    box(ctx, 138, 377, 24, 22, '#64aaa2');
    path(ctx, [[152, 378], [145, 389], [153, 389], [147, 399]], CREAM, 3);
    if (state.process?.kind === 'charge') progress(ctx, 105, 434, 90, state.process.progress);
    label(ctx, 'RECHARGE', 150, 462, CYAN);
    box(ctx, 91, 165, 38, 43, '#31485b', '#d4d9bc');
    label(ctx, 'i', 110, 185, CYAN, 22);
    label(ctx, 'FIELD NOTES', 110, 233);
    // Layered rocks and the sample cradle visibly distinguish collection and sealing.
    ctx.fillStyle = '#694947';
    ctx.beginPath(); ctx.moveTo(666, 375); ctx.lineTo(683, 340); ctx.lineTo(711, 329);
    ctx.lineTo(748, 344); ctx.lineTo(777, 379); ctx.closePath(); ctx.fill();
    path(ctx, [[682, 352], [711, 345], [729, 363]], '#b88165', 3);
    box(ctx, 750, 350, 36, 42, '#283d4d', CREAM);
    box(ctx, 759, 345, 18, 48, flags.sampleCollected ? '#d6a77a' : '#456271', CYAN);
    if (flags.sampleSealed) {
      box(ctx, 755, 343, 26, 9, GREEN);
      path(ctx, [[760, 371], [766, 377], [777, 363]], INK, 3);
    } else if (state.phase === 'sealing') {
      progress(ctx, 720, 402, 90, state.sealProgress);
    }
    label(ctx, flags.sampleSealed ? 'SAMPLE SEALED' : flags.sampleCollected ? 'SEAL SAMPLE' : 'DUST SAMPLE', 738, 430, flags.sampleSealed ? GREEN : CREAM);
    // The cleanup area is a contained training exercise, not a life discovery.
    ctx.strokeStyle = '#ffdf9a77'; ctx.lineWidth = 2; ctx.setLineDash([7, 10]);
    ctx.strokeRect(240, 135, 560, 265); ctx.setLineDash([]);
    box(ctx, 460, 306, 50, 32, '#31485b', flags.contaminationCleaned ? GREEN : CYAN);
    circle(ctx, 485, 320, 9, flags.contaminationCleaned ? GREEN : '#b9d1c7');
    if (state.phase === 'cleanup') {
      label(ctx, 'PURPLE TRAINING TRACER', 480, 91, '#e5bcff', 20);
      label(ctx, 'EARTH-ORIGIN • FICTIONAL', 480, 119, CREAM, 18);
      for (const target of state.targets ?? []) {
        if (!target.active) continue;
        circle(ctx, target.x, target.y, target.radius + 5, '#bb82eb30');
        circle(ctx, target.x, target.y, target.radius, '#ad68d5', '#efd5ff');
        circle(ctx, target.x - target.radius * 0.25, target.y - target.radius * 0.3, target.radius * 0.25, '#e9c8ff');
      }
      for (const shot of state.shots ?? []) {
        circle(ctx, shot.x, shot.y, 5, CYAN);
        circle(ctx, shot.x, shot.y, 10, null, '#c1ffff80');
      }
    }
    label(ctx, flags.contaminationCleaned ? 'SITE CLEAN' : 'TRACER CLEANUP', 470, 365, flags.contaminationCleaned ? GREEN : CREAM);
    // A collection beacon leads back to base after reporting.
    ctx.beginPath(); ctx.ellipse(850, 464, 49, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#304052'; ctx.fill(); ctx.strokeStyle = '#e3bd8a'; ctx.stroke();
    box(ctx, 834, 420, 32, 42, '#d8d7bd', '#294454');
    circle(ctx, 850, 431, 7, flags.explorationComplete ? GREEN : CYAN);
    label(ctx, 'BASE RETURN', 835, 503, flags.explorationComplete ? GREEN : CREAM);
    // The last earned scan can finish its brief visual confirmation after the
    // chapter returns to the astronaut, without delaying the next interaction.
    drawScanFeedback(ctx,state,reducedMotion);
    const target = STATIONS[state.targetId];
    if (target && !state.complete) {
      const [x, y] = target;
      ctx.lineWidth = 3;
      circle(ctx, x, y, 47 + Math.sin(clock * 3) * 3, null, '#fff0a9');
      ctx.fillStyle = '#fff0a9';
      ctx.beginPath(); ctx.moveTo(x - 7, y - 63); ctx.lineTo(x + 7, y - 63); ctx.lineTo(x, y - 52); ctx.closePath(); ctx.fill();
    }
  } finally {
    ctx.restore();
  }
}
