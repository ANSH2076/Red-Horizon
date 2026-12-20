/** Finale scenery only. The campaign shell owns actors, dialogue and credits. */
const CREAM = '#fff2cf';
const CYAN = '#8de9ed';
const GREEN = '#aff0ba';
const STATIONS = { weather: [185, 185], supplies: [475, 345], crew: [720, 185], lander: [825, 425], facts: [120, 400] };
function circle(ctx, x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function box(ctx, x, y, w, h, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function label(ctx, text, x, y, color = CREAM, size = 18) {
  ctx.font = `700 ${size}px 'Nunito', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 20;
  box(ctx, x - w / 2, y - 15, w, 30, '#112239ed');
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function line(ctx, points, color, width = 2) {
  ctx.beginPath(); ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function progress(ctx, x, y, w, value) {
  box(ctx, x, y, w, 10, '#112239');
  const amount = Math.max(0, Math.min(1, value ?? 0));
  if (amount) box(ctx, x, y, w * amount, 10, GREEN);
}
function lander(ctx, x, y, scale = 1, thrust = false, time = 0) {
  ctx.save();
  try {
    ctx.translate(x, y); ctx.scale(scale, scale);
    if (thrust) {
      ctx.fillStyle = '#f8cf8b';
      ctx.beginPath(); ctx.moveTo(-14, 20); ctx.lineTo(0, 61 + Math.sin(time * 15) * 7); ctx.lineTo(14, 20); ctx.fill();
      ctx.fillStyle = CYAN;
      ctx.beginPath(); ctx.moveTo(-7, 20); ctx.lineTo(0, 43); ctx.lineTo(7, 20); ctx.fill();
    }
    line(ctx, [[-19, 10], [-35, 29], [-43, 29]], '#dce1ce', 5);
    line(ctx, [[19, 10], [35, 29], [43, 29]], '#dce1ce', 5);
    ctx.fillStyle = '#e6dfc8'; ctx.beginPath();
    ctx.moveTo(-25, 17); ctx.lineTo(-20, -21); ctx.quadraticCurveTo(0, -57, 20, -21);
    ctx.lineTo(25, 17); ctx.closePath(); ctx.fill();
    box(ctx, -14, -24, 28, 21, '#2d647a', '#8de9ed');
    box(ctx, -17, 14, 34, 9, '#405564');
  } finally {
    ctx.restore();
  }
}
function earth(ctx, x, y, r, time) {
  circle(ctx, x, y, r + 10, '#8de9ed18');
  circle(ctx, x, y, r + 4, '#8de9ed42');
  const ocean = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  ocean.addColorStop(0, '#78d8eb'); ocean.addColorStop(1, '#255a93');
  circle(ctx, x, y, r, ocean, '#a4f1ed');
  ctx.save();
  try {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#9bc78f';
    ctx.beginPath(); ctx.moveTo(x - r * 0.68, y - r * 0.61);
    ctx.lineTo(x - r * 0.2, y - r * 0.72); ctx.lineTo(x + r * 0.02, y - r * 0.32);
    ctx.lineTo(x - r * 0.3, y - r * 0.12); ctx.lineTo(x - r * 0.12, y + r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.76); ctx.lineTo(x - r * 0.57, y + r * 0.17); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + r * 0.38, y - r * 0.57);
    ctx.lineTo(x + r * 0.87, y - r * 0.22); ctx.lineTo(x + r * 0.62, y + r * 0.07);
    ctx.lineTo(x + r * 0.3, y + r * 0.48); ctx.lineTo(x + r * 0.14, y + r * 0.06); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f0fff49a'; ctx.lineWidth = r * 0.075;
    for (let i = 0; i < 3; i += 1) {
      const cy = y - r * 0.55 + i * r * 0.5;
      ctx.beginPath(); ctx.ellipse(x + Math.sin(time * 0.1 + i) * r * 0.12, cy, r * 0.7, r * 0.08, -0.15, 0, Math.PI); ctx.stroke();
    }
  } finally {
    ctx.restore();
  }
}
function stars(ctx,time=0) {
  ctx.fillStyle = '#102038'; ctx.fillRect(0, 0, 960, 540);
  for (let i = 0; i < 85; i += 1) circle(ctx, ((i * 173 + 37-time*.8)%960+960)%960, (i * 97 + 31) % 540, i % 7 === 0 ? 2 : 1, i % 3 ? '#d5e7e7' : '#6d94b9');
}
function base(ctx, state, time) {
  const ready = state.readiness ?? {};
  const work=state.process,p=Math.max(0,Math.min(1,work?.progress||0));
  const sky = ctx.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, '#17283f'); sky.addColorStop(0.45, '#8b6866'); sky.addColorStop(1, '#bc7757');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = '#72545a'; ctx.beginPath();
  ctx.moveTo(0, 190); ctx.lineTo(110, 120); ctx.lineTo(220, 187); ctx.lineTo(385, 127);
  ctx.lineTo(550, 190); ctx.lineTo(720, 116); ctx.lineTo(960, 194); ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.fill();
  ctx.fillStyle = '#a96e55'; ctx.fillRect(0, 247, 960, 293);
  for (let i = 0; i < 12; i += 1) {
    const x = (i * 157 + time * 9) % 1060 - 50;
    line(ctx, [[x, 280 + i * 18], [x + 38, 278 + i * 18]], '#efbd8c55', 2);
  }
  // Habitat and connected pressure corridor remain calm as each station turns ready.
  box(ctx, 300, 200, 330, 114, '#6b7c7c', '#d6d7bf');
  box(ctx, 320, 216, 290, 74, '#2d4656');
  for (let i = 0; i < 4; i += 1) box(ctx, 339 + i * 67, 229, 44, 38, '#78b8bd', '#c1e3d5');
  label(ctx, 'MARS BASE', 465, 188);
  box(ctx, 113, 178, 144, 33, '#3d5362', '#c5d8c6');
  line(ctx, [[185, 178], [185, 132], [218, 116]], '#d5d9c1', 5);
  ctx.beginPath(); ctx.arc(185, 137, 27, Math.PI, Math.PI * 2); ctx.strokeStyle = CYAN; ctx.lineWidth = 4; ctx.stroke();
  circle(ctx, 185, 193, 9, ready.weather ? GREEN : '#e8bd83');
  label(ctx, ready.weather ? 'WEATHER CHECKED' : 'WEATHER STATION', 185, 245, ready.weather ? GREEN : CREAM);
  box(ctx, 662, 145, 116, 69, '#3d5362', '#c5d8c6');
  box(ctx, 686, 157, 68, 43, ready.crew ? '#6aaf92' : '#487786');
  // Three readiness lights stand in for the checked-in crew, not character actors.
  for (let i = 0; i < 3; i += 1) circle(ctx, 703 + i * 17, 178, 5, ready.crew || work?.kind==='crew'&&p>=(i+1)/3 ? GREEN : CREAM);
  label(ctx, ready.crew ? 'CREW READY' : 'CREW CHECK-IN', 720, 245, ready.crew ? GREEN : CREAM);
  ctx.beginPath(); ctx.ellipse(475, 369, 88, 26, 0, 0, Math.PI * 2); ctx.fillStyle = '#74554c'; ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const loaded=work?.kind==='supplies'?Math.max(0,Math.min(1,p*3-i)):state.flags.returnSuppliesLoaded?1:0;
    const eased=loaded*loaded*(3-2*loaded),start=403+i*48,x=start+(755+i*25-start)*eased;
    const y=327-(i%2)*12+eased*61-Math.sin(loaded*Math.PI)*20;
    box(ctx, x, y, 43, 41, ready.supplies ? '#a8bea2' : '#c69d72', '#f0d2a1');
    line(ctx, [[x + 12, y+3], [x + 12, y+37]], '#52645c', 5);
  }
  label(ctx, ready.supplies ? 'SUPPLIES PACKED' : 'PACK SUPPLIES', 475, 402, ready.supplies ? GREEN : CREAM);
  box(ctx, 99, 375, 42, 46, '#3d5362', '#c5d8c6');
  label(ctx, 'i', 120, 396, CYAN, 24);
  label(ctx, 'FLIGHT NOTES', 120, 452);
  ctx.beginPath(); ctx.ellipse(825, 452, 88, 26, 0, 0, Math.PI * 2); ctx.fillStyle = '#314657'; ctx.fill(); ctx.strokeStyle = '#c5d8c6'; ctx.stroke();
  line(ctx, [[770, 450], [794, 450]], CREAM, 4); line(ctx, [[853, 450], [879, 450]], CREAM, 4);
  const departing = state.phase === 'departing';
  const ascent = departing ? Math.max(0, Math.min(1, state.departureProgress ?? 0)) * 260 : 0;
  lander(ctx, 825 - ascent * 0.13, 420 - ascent, 1, departing, time);
  label(ctx, departing ? 'DEPARTING MARS' : 'RETURN LANDER', 810, 502, departing ? GREEN : CREAM);
  if(work){
    const [x,y]=work.kind==='supplies'?[475,435]:work.kind==='crew'?[720,280]:[185,280];
    const title={weather:'Checking weather',supplies:'Loading supplies',crew:'Preparing crew'}[work.kind]||'Preparing';
    label(ctx,`${title} · ${Math.max(1,Math.ceil(work.duration*(1-p)))}s`,x,y,CYAN,17);
    progress(ctx,x-105,y+22,210,p);
  }else if(state.lastCompletedProcess&&state.time-state.lastCompletedProcess.time<1.5){
    const done=state.lastCompletedProcess.kind,labelText={weather:'Weather confirmed',supplies:'Supplies packed',crew:'Crew prepared'}[done];
    label(ctx,'✓ '+labelText,480,105,GREEN,20);
  }
  const target = STATIONS[state.targetId];
  if (target && !departing) {
    ctx.lineWidth = 3;
    circle(ctx, ...target, 49 + Math.sin(time * 3) * 3, null, '#fff0a9');
    ctx.fillStyle = '#fff0a9'; ctx.beginPath();
    ctx.moveTo(target[0] - 7, target[1] - 65); ctx.lineTo(target[0] + 7, target[1] - 65); ctx.lineTo(target[0], target[1] - 54); ctx.fill();
  }
}
export function drawReturn(ctx, state, player, time = state.time) {
  ctx.save();
  try {
    ctx.lineWidth = 2;
    const clock = Number.isFinite(time) ? time : 0;
    if (state.phase === 'preflight' || state.phase === 'departing') {
      base(ctx, state, clock);
    } else {
      stars(ctx,clock);
      if (state.phase === 'arrived') {
        earth(ctx, 625, 283, 190, clock);
        lander(ctx, 329, 343, 0.9);
        label(ctx, 'EARTH • WELCOME HOME', 618, 502, GREEN, 22);
      } else {
        circle(ctx, 140, 340, 71, '#b96950', '#e6a578');
        circle(ctx, 121, 319, 19, '#985347'); circle(ctx, 158, 365, 26, '#a25c48');
        earth(ctx, 791, 238, 104, clock);
        ctx.setLineDash([6, 10]);
        line(ctx, [[217, 332], [350, 280], [500, 238], [678, 235]], '#8de9ed88', 3);
        ctx.setLineDash([]);
        const p = Math.max(0, Math.min(1, state.journeyProgress ?? 0));
        lander(ctx, 238 + p * 437, 321 - Math.sin(p * Math.PI / 2) * 84, 0.7, true, clock);
        label(ctx, 'MARS', 140, 440);
        label(ctx, 'EARTH', 791, 370, CYAN);
        label(ctx, 'TRAINING JOURNEY • TIME SCALED', 480, 104, CREAM, 20);
        progress(ctx, 300, 448, 360, p);
        label(ctx,p<.34?'The whole crew is coming home.':p<.68?'Careful containment protects our sample.':'Earth is ahead. Our handover is complete.',480,394,CREAM,18);
        label(ctx,'Real Mars journeys take months. This is a story animation.',480,476,CREAM,16);
        label(ctx,'E / Enter or click · Skip cruise',480,511,CYAN,17);
      }
    }
  } finally {
    ctx.restore();
  }
}
