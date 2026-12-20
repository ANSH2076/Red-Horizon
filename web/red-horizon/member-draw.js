import { GREENHOUSE_CONFIG } from './greenhouse.js';
import { SOLAR_CONFIG } from './solar.js';

// Original canvas artwork. Root owns the stage title, dialogue and action cue.
const palette = { night: '#242334', wall: '#716272', edge: '#bca99a', floor: '#3c394b', pale: '#f4dfbd', cyan: '#a5e1d2', gold: '#eab882', red: '#ed8f82', green: '#a8d49a' };
function box(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function ellipse(ctx, x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function line(ctx, points, color, width = 2) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
function text(ctx, value, x, y, size = 18, color = palette.pale, align = 'left') { ctx.font = `600 ${size}px 'Nunito', sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y); }
function bar(ctx, label, value, x, y, color = palette.cyan, width = 155) {
  text(ctx, label, x, y, 16, palette.edge); text(ctx, String(Math.ceil(value)), x + width, y, 23, color, 'right');
  box(ctx, x, y + 17, width, 7, '#191c2b'); box(ctx, x, y + 17, width * Math.max(0, Math.min(100, value)) / 100, 7, color);
}
function background(ctx, time, storm = true) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 540); gradient.addColorStop(0, '#292a40'); gradient.addColorStop(1, '#946b68');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 960, 540);
  for (let i = 0; i < 35; i++) box(ctx, (i * 163 + 31) % 960, (i * 73 + 17) % 120, i % 7 ? 1 : 2, 1, '#dcc4b3');
  for (let i = 0; i < 18; i++) {
    const y = 70 + (i * 37) % 420;
    box(ctx, ((i * 147 + time * (storm ? 27 : 5)) % 1160) - 100, y, 70 + i % 4 * 23, 2, '#c2917d25');
  }
  ellipse(ctx, 690, 590, 800, 330, '#75545e');
  ellipse(ctx, 280, 640, 700, 300, '#4f4254');
}
function astronaut(ctx, x, y, time, moving = false) {
  ellipse(ctx, x, y + 9, 19, 7, '#14182570');
  const stride = moving ? Math.sin(time * 15) * 3 : 0;
  box(ctx, x - 14, y - 31, 7, 22, '#8e919e');
  box(ctx, x - 10, y - 23, 20, 27, '#e4d5c3');
  box(ctx, x - 9, y, 7, 10 + stride, '#d1bea9'); box(ctx, x + 3, y, 7, 10 - stride, '#d1bea9');
  box(ctx, x - 11, y + 7 + stride, 10, 4, '#4b4052'); box(ctx, x + 2, y + 7 - stride, 10, 4, '#4b4052');
  ellipse(ctx, x, y - 28, 16, 15, '#f3ddbe');
  ellipse(ctx, x + 3, y - 29, 12, 9, '#33394d');
  ellipse(ctx, x + 5, y - 32, 7, 3, '#86b9c2');
  box(ctx, x - 10, y - 13, 20, 4, '#d3956e'); box(ctx, x + 5, y - 8, 3, 3, '#a5e1d2');
}

export function drawGreenhouse(ctx, chapter, time = 0) {
  if (!chapter?.view) return;
  ctx.save(); background(ctx, time);
  const cfg = GREENHOUSE_CONFIG, view = chapter.view;
  const sx = x => x * .82 + 70, sy = y => y * .60 + 130;
  box(ctx, 131, 192, 704, 293, '#1c2433');
  box(ctx, 143, 199, 680, 275, '#405657');
  for (let row = 0; row < 8; row++) for (let col = 0; col < 14; col++) box(ctx, 146 + col * 48, 205 + row * 34, 46, 32, (row + col) % 2 ? '#405153' : '#3c4b50');
  // Every wall bay has the same intact silhouette until its damage is scanned.
  for (let i = 0; i < 9; i++) {
    box(ctx, 139 + i * 76, 186, 69, 9, '#b5b8a2'); box(ctx, 140 + i * 76, 179, 67, 7, '#8badae90');
    box(ctx, 139 + i * 76, 476, 69, 9, '#858c89');
  }
  for (let i = 0; i < 6; i++) {
    box(ctx, 128, 196 + i * 48, 11, 42, '#a6b3a7'); box(ctx, 827, 196 + i * 48, 11, 42, '#a6b3a7');
  }
  // Beds and repeated leaf shapes make the room readable before any text.
  for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
    const x = 240 + col * 155, y = 270 + row * 94;
    box(ctx, x - 38, y - 19, 78, 46, '#242b36'); box(ctx, x - 34, y - 16, 70, 35, '#755b50');
    box(ctx, x - 37, y + 21, 76, 6, '#a0957d');
    for (let sprout = 0; sprout < 4; sprout++) {
      const xx = x - 22 + sprout * 15, sway = Math.sin(time + sprout) * 1.3;
      line(ctx, [[xx, y + 11], [xx + sway, y - 6]], '#b4d29c', 2);
      ellipse(ctx, xx - 5 + sway, y - 3, 6, 3, '#88b482'); ellipse(ctx, xx + 4 + sway, y - 7, 6, 3, '#b0d299');
    }
  }
  box(ctx, sx(cfg.drone.start.x) - 28, sy(cfg.drone.start.y) - 17, 56, 36, '#252f3d');
  box(ctx, sx(cfg.drone.start.x) - 23, sy(cfg.drone.start.y) + 11, 46, 4, palette.cyan);
  for (const clue of view.clues) {
    const x = sx(clue.x), y = sy(clue.y);
    if (clue.repaired) {
      box(ctx, x - 15, y - 10, 30, 20, '#7baf9c'); line(ctx, [[x - 8, y], [x - 2, y + 5], [x + 8, y - 6]], palette.pale, 3);
    } else {
      ctx.globalAlpha = .5 + Math.sin(time * 2) * .2; ellipse(ctx, x, y, 22, 17, '#ed9a7370'); ctx.globalAlpha = 1;
      if (clue.kind === 'crack') line(ctx, [[x - 11, y - 11], [x + 2, y - 3], [x - 4, y + 4], [x + 11, y + 12]], '#f1ba92', 3);
      else { box(ctx, x - 13, y - 10, 26, 20, '#1d2e3c'); line(ctx, [[x - 10, y - 7], [x + 8, y + 6]], '#e6a078', 2); }
    }
  }
  const x = sx(view.drone.x), y = sy(view.drone.y);
  if (view.phase === 'inspection') {
    ctx.strokeStyle = '#a5e1d22a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, cfg.drone.scanRadius * .82, cfg.drone.scanRadius * .60, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ellipse(ctx, x, y + 10, 24, 8, '#101d2f66');
  for (const side of [-1, 1]) {
    line(ctx, [[x, y], [x + side * 22, y - 3]], '#d5c9b3', 3);
    ellipse(ctx, x + side * 23, y - 6, 12, 4, '#bbd9cb');
    line(ctx, [[x + side * 33, y - 6], [x + side * 13, y - 6]], '#e6ecd1', 2);
  }
  box(ctx, x - 13, y - 11, 26, 17, '#e2d3b7'); box(ctx, x - 7, y - 7, 14, 7, '#5a8290'); box(ctx, x - 2, y + 5, 5, 5, '#e8bb86');
  bar(ctx, 'DRONE', chapter.resources.battery, 74, 92, chapter.resources.battery < 20 ? palette.gold : palette.cyan);
  text(ctx, `${view.foundCount} / ${cfg.damage.length} clues`, 482, 105, 22, palette.pale, 'center');
  if (view.phase !== 'inspection') {
    text(ctx, `${Math.floor(chapter.resources.water)} water`, 675, 94, 18, palette.cyan);
    text(ctx, `${Math.floor(chapter.resources.power)} power`, 675, 120, 18, palette.gold);
    text(ctx, `${Math.floor(chapter.resources.spareParts)} parts`, 800, 94, 18, palette.pale);
  }
  ctx.restore();
}

export function drawSolar(ctx, chapter, time = 0) {
  if (!chapter?.view) return;
  ctx.save(); background(ctx, time, false);
  const cfg = SOLAR_CONFIG, view = chapter.view;
  const cx = x => 143 + x * 102, cy = y => 175 + y * 69;
  box(ctx, 92, 142, 724, 322, '#735653');
  for (const tile of view.tiles) {
    const x = cx(tile.x), y = cy(tile.y), clean = tile.progress >= 1;
    line(ctx, [[x - 23, y + 19], [x - 28, y + 26], [x + 29, y + 26], [x + 24, y + 19]], '#3a3242', 3);
    box(ctx, x - 43, y - 25, 87, 50, '#9c8a7c'); box(ctx, x - 39, y - 22, 79, 43, clean ? '#344d67' : '#9b7764');
    for (let i = 0; i < 4; i++) line(ctx, [[x - 36 + i * 24, y - 20], [x - 36 + i * 24, y + 19]], clean ? '#7995a3' : '#b08e76', 1);
    line(ctx, [[x - 38, y], [x + 38, y]], clean ? '#7995a3' : '#b08e76', 1);
    if (!clean) for (let i = 0; i < 8; i++) box(ctx, x - 33 + ((i * 19 + tile.x * 11) % 68), y - 15 + ((i * 13 + tile.y * 7) % 28), 5, 2, '#d1a180');
    const reachable = Math.abs(tile.x - cfg.grid.hatch.x) + Math.abs(tile.y - cfg.grid.hatch.y) <= view.tetherLength;
    if (!reachable) { ctx.globalAlpha = .55; box(ctx, x - 43, y - 25, 87, 50, '#332b3b'); ctx.globalAlpha = 1; }
  }
  for (const [index,site] of view.connectors.entries()) {
    const x=cx(site.x)+26,y=cy(site.y)-20,color=site.repaired?palette.cyan:palette.gold;
    box(ctx,x-17,y-14,34,28,'#223644');ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(x-17,y-14,34,28);
    text(ctx,site.repaired?'✓':String(index+1),x,y,21,color,'center');
    line(ctx,[[x-19,y+3],[x-27,y+3],[x-27,y+17]],color,3);
    if(!site.repaired)line(ctx,[[x-26,y+24],[x-22,y+28]],palette.gold,3);
  }
  const hx = cx(cfg.grid.hatch.x), hy = cy(cfg.grid.hatch.y);
  box(ctx, hx - 44, hy - 29, 87, 59, '#474650'); box(ctx, hx - 30, hy - 24, 59, 48, '#8e9393');
  box(ctx, hx - 24, hy - 18, 47, 36, '#354550'); line(ctx, [[hx - 16, hy], [hx + 15, hy]], palette.cyan, 3);
  const px = cx(view.position.x), py = cy(view.position.y);
  if(['active','returning'].includes(view.phase)){
    line(ctx, [[hx, hy + 9], [px, hy + 9], [px, py + 7]], '#3b3547', 5);
    line(ctx, [[hx, hy + 9], [px, hy + 9], [px, py + 7]], '#e6c49b', 2);
    astronaut(ctx, px, py, time, view.phase === 'returning');
    if(view.phase==='active'&&!view.repair){line(ctx,[[px+12,py-10],[px+28,py+4]],'#d6c8af',4);box(ctx,px+24,py+3,14,5,palette.cyan);}
  }
  bar(ctx, 'SUIT', chapter.suitOxygen, 74, 92, view.mustReturn ? palette.gold : palette.cyan);
  bar(ctx, 'OUTPUT', view.efficiency, 705, 92, palette.gold, 175);
  text(ctx, `${view.cleaned} / ${view.tiles.length} clear · ${view.repairedCount} / 2 links`, 480, 105, 20, palette.pale, 'center');
  if(view.phase==='returning')text(ctx,'The tether leads home',480,500,22,palette.cyan,'center');
  else if(view.phase==='active'&&!view.repair&&!chapter.prompt)text(ctx,'Move to sweep dust. Reinsert the two loose plugs.',480,500,20,palette.pale,'center');
  const board=view.repair;
  if(board){
    box(ctx,0,0,960,540,'#10212bed');
    ctx.fillStyle='#223a47';ctx.beginPath();ctx.roundRect(130,128,700,340,16);ctx.fill();
    ctx.strokeStyle='#b7c9b3';ctx.lineWidth=2;ctx.stroke();
    text(ctx,'REINSERT THE LOOSE PLUG',480,160,25,palette.pale,'center');
    text(ctx,'ISOLATED TRAINING CIRCUIT',480,190,15,palette.cyan,'center');
    const plug=board.plug,socket=board.socket;
    ctx.strokeStyle='#1a2834';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(205,365);ctx.bezierCurveTo(260,430,plug.x-80,plug.y+45,plug.x-28,plug.y);ctx.stroke();
    ctx.strokeStyle=palette.gold;ctx.lineWidth=7;ctx.stroke();
    box(ctx,socket.x-41,socket.y-37,82,74,'#69817d');box(ctx,socket.x-27,socket.y-23,54,46,'#102632');
    ctx.strokeStyle=palette.cyan;ctx.lineWidth=4;ctx.strokeRect(socket.x-32,socket.y-28,64,56);
    for(const side of [-1,1])box(ctx,socket.x-12,socket.y+side*10-3,24,6,'#87aaa0');
    text(ctx,'SOCKET',socket.x,socket.y+62,16,palette.cyan,'center');
    if(board.held){ctx.strokeStyle='#fff0b3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(plug.x,plug.y,43,0,Math.PI*2);ctx.stroke();}
    box(ctx,plug.x-30,plug.y-22,52,44,board.held?'#e1bd86':'#b19b7e');
    box(ctx,plug.x+21,plug.y-16,16,32,'#b0c9bc');line(ctx,[[plug.x+25,plug.y-10],[plug.x+34,plug.y-10]],'#405d62',3);
    text(ctx,board.message,480,424,20,palette.pale,'center');
    text(ctx,'Suit supply waits while this isolated plug is handled.',480,451,16,palette.cyan,'center');
    text(ctx,'E / click · Grab     Arrows / WASD or click socket · Move     R · Safe return',480,501,17,palette.pale,'center');
  }
  ctx.restore();
}
