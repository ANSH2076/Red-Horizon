import { WORLD, PADS, PLATFORMS, OBJECTS, APPROACH_GATES, flightGate } from './engine.js';
import { CREW_ROSTER, drawCrewPatch } from './crew.js';
import { presentationProfile, drawSceneAtmosphere } from './presentation.js';
import { drawRouteChallenge } from './route-challenge-draw.js';
import { drawStationChallenge } from './station-challenges.js';
import { drawRelayCamera } from './relay-camera.js';
import { SceneTransition } from './scene-transition.js';

// All scene art is original canvas drawing. Coordinates are shared with engine.js.
const C = { ink:'#302837', deep:'#222334', night:'#40354e', plum:'#655066', rust:'#a65b57', clay:'#c77c68', sand:'#e0a17b', light:'#f4d3a1', ivory:'#eee7cc', orange:'#f19b5b', cyan:'#a5e1d2', green:'#a8d49a', red:'#ee7d71' };
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const noise = n => { const v=Math.sin(n*127.1+311.7)*43758.5453; return v-Math.floor(v); };
const entries = value => Array.isArray(value) ? value : Object.values(value || {});

export class Renderer {
  constructor(canvas, { assets = {}, stage5Draw = null, chapterDraw = null } = {}) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d', { alpha:false });
    this.assets=assets;
    this.stage5Draw=stage5Draw;
    this.chapterDraw=chapterDraw;
    this.width=960;
    this.height=540;
    this.tick=0;
    this.prefersReducedMotion=Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    this.transition=new SceneTransition(canvas);
  }
  rect(x,y,w,h,color) { const c=this.ctx;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
  line(points,color,width=2) { const c=this.ctx;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(); }
  poly(points,color) { const c=this.ctx;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=color;c.fill(); }
  ellipse(x,y,rx,ry,color) { const c=this.ctx;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);c.fillStyle=color;c.fill(); }
  label(text,x,y,size=11,color=C.ivory,align='center') { const c=this.ctx;c.font=`600 ${size}px 'Nunito', sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y); }
  render(state,dt=0) {
    if (!state) return;
    const c=this.ctx;
    const bounds=this.canvas.getBoundingClientRect();
    const ratio=Math.min(window.devicePixelRatio || 1,2);
    const width=Math.max(1,Math.round((bounds.width || 960)*ratio));
    const height=Math.max(1,Math.round((bounds.height || 540)*ratio));
    if(this.canvas.width!==width || this.canvas.height!==height) {this.canvas.width=width;this.canvas.height=height;}
    c.setTransform(width/960,0,0,height/540,0,0);c.imageSmoothingEnabled=false;
    this.reducedMotion=state.reducedMotion===true || this.prefersReducedMotion;
    this.transition.begin(state,dt,this.reducedMotion);
    if(!state.paused && !state.story)this.tick+=Math.min(.05,dt || 0);
    this.t=this.reducedMotion?0:Number.isFinite(state.time)?state.time:this.tick;
    this.state=state;
    this.mood=presentationProfile(state,this.reducedMotion);
    this.cam={x:state.camera?.x || 0,y:state.camera?.y || 0};
    if(state.stationChallenge){
      if(state.stationChallenge.kind==='relay')drawRelayCamera(c,state.stationChallenge,{reducedMotion:this.reducedMotion});
      else drawStationChallenge(c,state.stationChallenge,{reducedMotion:this.reducedMotion});
      this.transition.finish(c);return;
    }
    const title=state.phase==='title';
    if(title) { this.sky(true); this.titleWorld(); }
    else if(state.phase==='descent') {
      this.sky();this.terrain();
      c.save();c.translate(-Math.round(this.cam.x),-Math.round(this.cam.y));
      this.surface();this.habitat();this.pads();this.platforms();this.landingWake();this.flightCorridor();
      if(state.ship)this.lander(state.ship);
      this.particles();this.routeCue();c.restore();this.hud();
      if(!state.story)this.flightMap();
    } else {
      this.cam={x:0,y:0};
      const chapterDrawn=this.chapterDraw?.(c,state,this.t) === true;
      if (!chapterDrawn) {
        if(state.phase==='surface')this.footSurface();
        else if(state.phase==='leak' && this.stage5Draw) this.stage5Draw(c,state.leak,state.player,this.t);
        else this.footInterior();
        if(state.phase!=='leak')this.footEquipment();
        if(state.phase==='surface' && state.routeChallenge)drawRouteChallenge(c,state.routeChallenge,this.t);
        if(state.crewVisible || ['handover','complete'].includes(state.phase))this.footCrew();
        if(state.player)this.footAstronaut(state.player);
        if(!state.story && state.phase!=='leak')this.footCue();
        if(!state.story && state.prompt && !['complete','leak'].includes(state.phase))this.prompt(state.prompt);
        if(state.phase!=='leak')this.hud();
      }
    }
    drawSceneAtmosphere(c,state,this.t,this.reducedMotion);this.finish();this.transition.finish(c);
  }
  sky(title=false) {
    const c=this.ctx;
    const g=c.createLinearGradient(0,0,0,540);
    g.addColorStop(0,'#24283f');g.addColorStop(.38,'#69556d');g.addColorStop(.76,'#c98577');g.addColorStop(1,'#db9c7c');
    c.fillStyle=g;c.fillRect(0,0,960,540);
    for(let i=0;i<62;i++) {
      const x=(noise(i+18)*1200-this.cam.x*.025+1200)%1200-100;
      const y=noise(i+105)*255;
      const a=(.2+noise(i+33)*.5)*(1-y/390);
      c.globalAlpha=a;this.rect(x,y,i%13===0?2:1,i%13===0?2:1,'#fff0d0');
    }
    c.globalAlpha=1;
    // A small setting sun sits in the thin dusty atmosphere.
    const sunX=738-this.cam.x*.035;
    const glow=c.createRadialGradient(sunX,235,2,sunX,235,110);
    glow.addColorStop(0,'#f8d7ad65');glow.addColorStop(1,'#f8d7ad00');c.fillStyle=glow;c.fillRect(sunX-110,125,220,220);
    this.ellipse(sunX,235,13,13,'#f6cc9d');
    if(!title) {
      this.ridge(285, .07, C.plum, 46, 12);
      this.ridge(333, .16, '#855d6b', 54, 37);
      this.ridge(370, .28, '#ad726f', 38, 71);
      this.distantOutpost();
      c.globalAlpha=.12;this.rect(0,346-this.cam.y*.1,960,24,C.light);c.globalAlpha=1;
    }
  }
  ridge(base,parallax,color,height,seed) {
    const points=[[-100,540],[-100,base]];
    for(let i=-2;i<24;i++) {
      const x=i*85-(this.cam.x*parallax)%85;
      const world=i+Math.floor(this.cam.x*parallax/85);
      const y=base-noise(world+seed)*height-this.cam.y*.12;
      points.push([x,y]);
    }
    points.push([1150,540]);this.poly(points,color);
  }
  distantOutpost() {
    const x=700-this.cam.x*.3, y=347-this.cam.y*.12;
    this.rect(x,y-22,53,22,'#77596a');this.rect(x+5,y-27,44,5,'#b68b85');
    this.rect(x+12,y-17,27,5,'#eac7a0');this.line([[x+64,y],[x+64,y-49]],'#77596a',2);
    this.line([[x+56,y-46],[x+74,y-55]],'#77596a',3);
    for(let j=0;j<3;j++)this.poly([[x-37-j*22,y-5],[x-21-j*22,y-5],[x-25-j*22,y-13],[x-41-j*22,y-13]],'#7c6676');
  }
  titleWorld() {
    const c=this.ctx;
    // The horizon curves across the whole frame, leaving the title calm and open.
    const glow=c.createRadialGradient(495,1030,650,495,1030,880);
    glow.addColorStop(0,'#d8866a');glow.addColorStop(.8,'#d8866a');glow.addColorStop(.95,'#f0ae7e');glow.addColorStop(1,'#f0ae7e00');
    c.fillStyle=glow;c.beginPath();c.ellipse(495,1120,1280,850,0,0,Math.PI*2);c.fill();
    this.ellipse(495,1150,1275,855,'#ae685e');
    this.poly([[0,434],[93,400],[187,426],[292,391],[402,422],[509,403],[643,440],[761,403],[852,431],[960,400],[960,540],[0,540]],'#8c5860');
    this.poly([[0,498],[100,469],[226,493],[364,459],[503,505],[680,473],[815,488],[960,457],[960,540],[0,540]],'#614957');
    this.poly([[0,530],[146,509],[224,527],[358,512],[535,540],[960,540]],'#413847');
    for(let i=0;i<32;i++){const x=noise(i+56)*960;const y=435+noise(i+81)*100;this.rect(x,y,3+noise(i)*11,2,'#b47a6a');}
    c.save();c.translate(750,157+Math.sin(this.t*.8)*5);c.rotate(-.08);
    this.lander({x:0,y:0,vx:0,vy:10,fuel:76,landed:false,fault:false},.78);
    c.restore();
    this.line([[712,202],[701,223],[697,238]],'#dca47d55',1);
    this.line([[790,212],[784,233]],'#dca47d55',1);
  }
  terrain() {
    const y=(WORLD.groundY || 520)-this.cam.y;
    const c=this.ctx;
    const g=c.createLinearGradient(0,y,0,540);g.addColorStop(0,'#b97666');g.addColorStop(.25,'#9f615c');g.addColorStop(1,'#754b55');
    c.fillStyle=g;c.fillRect(0,y,960,540-y);
    this.rect(0,y,960,4,'#dfaa83');
    for(let i=Math.floor(this.cam.x/38)-1;i<(this.cam.x+1000)/38;i++) {
      const x=i*38-this.cam.x;
      const n=noise(i+542);
      this.rect(x,y+10+n*27,6+n*14,2,'#d39a79');
      this.rect(x+17,y+49+n*27,8+n*9,2,'#82505a');
      if(i%3===0)this.poly([[x,y+3],[x+7,y-2-noise(i)*5],[x+16,y+3]],'#b77a68');
    }
  }
  surface() {
    const ground=WORLD.groundY || 520;
    for(let i=0;i<35;i++) {
      const x=120+i*96+noise(i)*50;
      if(x<this.cam.x-100 || x>this.cam.x+1060)continue;
      if(x>2180)continue;
      const w=8+noise(i+4)*17;
      this.poly([[x,ground],[x+3,ground-5-noise(i+5)*10],[x+w*.7,ground-8-noise(i+1)*9],[x+w,ground]],i%2?'#8b5c60':'#956365');
      this.line([[x+4,ground-5],[x+w*.7,ground-9]],'#ce9277',1);
    }
    // Physical guide cable follows the ground from the nearby pad to the airlock.
    this.line([[2028,519],[2060,514],[2105,515],[2140,508],[2166,514],[2210,514]],'#403648',3);
    for(const x of [1810,2045,2165]) {
      this.rect(x,486,3,34,C.ink);this.rect(x-2,481,7,9,'#b49683');
      this.rect(x-1,481,5,4,this.state.tasks?.batteryDelivered?C.cyan:C.orange);
      this.rect(x+5,489,7,2,'#ac7f6c');
    }
    // A low communications array and folded solar panels make the outpost legible.
    this.line([[2460,290],[2460,231],[2436,214]],'#4c3d4b',4);
    this.poly([[2412,202],[2451,221],[2439,236],[2422,231]],'#d1b29a');
    this.line([[2414,205],[2440,231]],'#eee0bd',2);
    this.rect(2455,281,11,13,'#b69d89');
    if(this.state.phase!=='interior' && this.state.phase!=='complete') {
      for(let i=0;i<4;i++) {
        const x=2580+i*73;
        this.line([[x+29,510],[x+42,475]],'#544253',4);
        this.poly([[x,467],[x+62,467],[x+74,486],[x+12,486]],'#383b57');
        for(let j=0;j<4;j++)this.line([[x+8+j*14,469],[x+18+j*14,483]],'#73728d',1);
        this.line([[x+7,476],[x+66,476]],'#73728d',1);
      }
    }
  }
  pads() {
    for(const [i,pad] of entries(PADS).entries()) {
      const x=pad.x-pad.w/2,w=pad.w,y=pad.y;
      this.rect(x-10,y-3,w+20,7,'#594a54');this.rect(x,y-5,w,5,'#b2a08a');
      this.rect(x+13,y-5,w-26,2,'#e9d5ae');
      for(let k=0;k<4;k++)this.rect(x+10+k*(w-28)/3,y-4,9,3,this.state.ship?.landed?C.cyan:C.orange);
      this.rect(x+w/2-20,y-5,40,2,'#5a505b');
      this.rect(x+w/2-1,y-5,2,2,C.ivory);
      for(const bx of [x+2,x+w-6]) {
        this.rect(bx,y-22,4,18,'#4b4050');this.rect(bx-2,y-26,8,5,C.orange);
        if(!this.state.ship?.landed) {this.ctx.globalAlpha=.18+.1*Math.sin(this.t*3);this.ellipse(bx+2,y-25,15,9,C.orange);this.ctx.globalAlpha=1;}
      }
      // A windsock is a recognizable, non-text landing landmark.
      if(i===0) {
        this.rect(x-31,y-64,3,64,'#5e4955');
        this.poly([[x-28,y-64],[x+14,y-55+Math.sin(this.t*2)*3],[x+10,y-48+Math.sin(this.t*2)*3],[x-28,y-53]],'#e7bb94');
        this.poly([[x-17,y-61],[x-10,y-59],[x-12,y-51],[x-20,y-52]],'#b2675b');
      }
    }
  }
  platforms() {
    for(const p of entries(PLATFORMS)) {
      const w=p.w || p.width || 0,h=p.h || 24;
      if(!w)continue;
      this.poly([[p.x,p.y+5],[p.x+10,p.y],[p.x+w-13,p.y],[p.x+w,p.y+7],[p.x+w,p.y+h],[p.x,p.y+h]],'#79545a');
      this.line([[p.x+10,p.y],[p.x+w-13,p.y]],'#ca9377',3);
      this.line([[p.x+w*.4,p.y+6],[p.x+w*.55,p.y+h]],'#5c4351',2);
      this.rect(p.x+14,p.y+9,Math.min(w-28,22),3,'#986960');
    }
  }
  habitat() {
    const inside=['interior','complete'].includes(this.state.phase);
    const x=2228,y=294,w=880,h=226;
    this.ellipse(x+w/2,524,w/2+25,9,'#593e4d');
    // The hull sits on short articulated feet, above the dusty surface.
    for(const leg of [x+54,x+278,x+584,x+812]) {this.rect(leg,504,9,16,'#554451');this.rect(leg-9,516,28,4,'#b3947e');}
    this.poly([[x-19,y+46],[x+11,y+10],[x+64,y],[x+w-59,y],[x+w-12,y+21],[x+w+11,y+57],[x+w+11,y+h-15],[x+w-4,y+h],[x+2,y+h],[x-19,y+h-19]],'#4b3e4e');
    this.poly([[x-12,y+47],[x+17,y+19],[x+62,y+9],[x+w-61,y+9],[x+w-20,y+26],[x+w+1,y+58],[x+w+1,y+h-21],[x+w-12,y+h-9],[x+8,y+h-9],[x-12,y+h-25]],'#c0a78f');
    this.rect(x+38,y+13,w-88,8,'#e2c5a2');
    this.rect(x+41,y+23,w-90,12,'#a58678');
    if(inside) this.interior(x,y,w,h);
    else {
      this.rect(x+40,y+42,w-81,h-64,'#ac9682');
      this.rect(x+43,y+50,w-87,3,'#d2b89b');
      for(let i=0;i<4;i++) {
        const wx=x+101+i*177;
        this.rect(wx-5,y+73,119,65,'#6c5d62');this.rect(wx,y+78,109,55,'#333649');
        this.rect(wx+6,y+84,97,42,'#666d78');this.rect(wx+8,y+87,93,28,'#b1c9bc');
        this.rect(wx+8,y+115,93,8,'#e3d6ac');
        this.rect(wx+53,y+82,4,46,'#6c6468');
        this.line([[wx+8,y+88],[wx+31,y+88],[wx+12,y+107]],'#e3e1bb',2);
      }
      this.rect(x+43,y+167,w-87,20,'#8d7970');
      for(let i=0;i<12;i++)this.rect(x+80+i*60,y+173,27,3,'#b6a18b');
      this.rect(x+w-106,y+47,33,13,'#6b5a60');
      this.label('03',x+w-89,y+54,10,'#e2c8a6');
      // A warm human shape behind glass gives the destination a purpose.
      this.astronaut({x:x+320,y:y+124,facing:-1,grounded:true,vx:0},.53,'#b1c4b5',true);
    }
    // Entry chamber and two pressure doors stay visibly distinct.
    const doorX=OBJECTS.airlock?.x || 2220;
    this.rect(doorX-28,411,61,109,'#5e515b');this.rect(doorX-22,416,49,102,'#d4b99a');
    this.rect(doorX-17,423,39,94,inside?'#4b5159':'#615b62');
    this.rect(doorX-12,432,29,31,inside?'#a0bbab':'#8ba09a');
    this.rect(doorX+2,424,3,91,'#b99b82');
    this.rect(doorX+9,478,6,13,'#e0c3a0');
    const open=this.state.tasks?.batteryDelivered;
    this.rect(doorX-17,417,39,3,open?C.cyan:C.orange);
    this.rect(doorX+36,450,10,19,'#493f4c');this.rect(doorX+38,453,6,8,open?C.cyan:C.red);
    this.rect(doorX-35,515,80,5,'#d9bd98');
  }
  interior(x,y,w,h) {
    const c=this.ctx,s=this.state;
    const powered=s.power!=='air';
    this.rect(x+34,y+38,w-69,h-51,powered?'#71696b':'#4c4d5d');
    this.rect(x+36,y+40,w-73,50,powered?'#8d8580':'#626271');
    for(let i=0;i<6;i++) {
      const px=x+60+i*136;
      this.rect(px,y+44,5,h-73,'#53505b');this.rect(px+5,y+44,2,h-73,'#aca18f');
      this.rect(px+12,y+54,94,3,'#bcb49b');
      this.rect(px+11,y+61,96,4,powered?'#e8d9b3':'#7c7c87');
      if(powered) {
        const glow=c.createLinearGradient(px,y+65,px,y+180);glow.addColorStop(0,'#f7dfae19');glow.addColorStop(1,'#f7dfae00');c.fillStyle=glow;c.fillRect(px,y+65,120,120);
      }
    }
    for(let i=0;i<3;i++) {
      const wx=x+135+i*239;
      this.rect(wx-6,y+91,137,62,'#3c3d50');this.rect(wx,y+96,125,50,'#93828b');
      const grad=c.createLinearGradient(0,y+95,0,y+145);grad.addColorStop(0,'#665d78');grad.addColorStop(1,'#d09079');c.fillStyle=grad;c.fillRect(wx+3,y+98,119,43);
      this.poly([[wx+3,y+136],[wx+35,y+120],[wx+70,y+134],[wx+100,y+124],[wx+122,y+137],[wx+122,y+142],[wx+3,y+142]],'#9e6869');
      this.rect(wx+59,y+97,4,47,'#494957');
      this.line([[wx+8,y+102],[wx+29,y+102],[wx+8,y+122]],'#c2b0ac',1);
    }
    // Exposed overhead trunk: bright pulses visibly travel toward the selected circuit.
    this.line([[x+60,y+81],[x+w-48,y+81],[x+w-48,y+177]],'#343546',7);
    this.line([[x+60,y+80],[x+w-48,y+80],[x+w-48,y+177]],s.tasks?.batteryDelivered?'#baa57d':'#70636c',2);
    if(s.tasks?.batteryDelivered)for(let i=0;i<6;i++){const px=x+65+((this.t*42+i*125)%(w-125));this.rect(px,y+78,7,3,powered?C.light:C.cyan);}
    this.rect(x+34,y+h-22,w-69,9,'#aaa28c');
    this.rect(x+34,y+h-13,w-69,9,'#4c4653');
    for(let i=0;i<20;i++)this.rect(x+45+i*41,y+h-21,18,2,'#e6cd9e');
    // Compact bunk and personal objects, in the background of the equipment route.
    this.rect(x+285,y+169,96,32,'#494b58');this.rect(x+290,y+164,89,10,'#b5ad9b');
    this.rect(x+294,y+160,22,7,'#ddd1b6');this.rect(x+322,y+166,53,7,'#7f9b94');
    this.rect(x+406,y+174,44,28,'#aea28d');this.rect(x+409,y+177,38,3,'#d3c4a7');
    this.rect(x+418,y+160,10,13,'#b3ccac');this.rect(x+416,y+158,15,4,'#e1d1aa');
    this.line([[x+423,y+160],[x+423,y+145]],'#749b88',2);
    this.ellipse(x+419,y+151,5,2,'#8fb29a');this.ellipse(x+427,y+146,5,2,'#8fb29a');
    if(s.tasks?.airFixed) {
      c.globalAlpha=.1;this.rect(x+35,y+40,w-70,h-54,C.cyan);c.globalAlpha=1;
      for(let i=0;i<9;i++){const px=x+80+i*90;this.line([[px,y+96+(this.t*12+i*9)%70],[px+7,y+91+(this.t*12+i*9)%70]],'#b4d6c752',1);}
    }
  }
  equipment() {
    const s=this.state,tasks=s.tasks || {};
    const battery=s.batteryItem || OBJECTS.battery;
    if(battery && !battery.carried && !battery.installed && !tasks.batteryDelivered)this.battery(battery.x,battery.y);
    const socket=OBJECTS.socket;
    if(socket) {
      this.rect(socket.x-17,socket.y-51,34,51,'#443b4b');this.rect(socket.x-13,socket.y-48,26,43,'#baa48c');
      this.rect(socket.x-9,socket.y-39,18,24,'#5b5860');this.rect(socket.x-6,socket.y-35,12,3,tasks.batteryDelivered?C.cyan:C.orange);
      this.bolt(socket.x,socket.y-24,8,tasks.batteryDelivered?C.cyan:C.light);
      this.rect(socket.x-20,socket.y-5,40,5,'#68515b');
      if(tasks.batteryDelivered)this.battery(socket.x,socket.y-5,true);
      this.line([[socket.x+17,socket.y-25],[socket.x+29,socket.y-25],[socket.x+37,socket.y-53],[socket.x+73,socket.y-53]],tasks.batteryDelivered?C.cyan:'#514351',3);
    }
    if(['interior','complete'].includes(s.phase)) {
      const spare=s.spareItem || OBJECTS.spare;
      const base=OBJECTS.spare;
      if(base) {
        this.rect(base.x-29,base.y-40,58,40,'#454552');this.rect(base.x-26,base.y-40,52,5,'#b7ac96');
        this.rect(base.x-25,base.y-34,50,4,'#8a8380');this.rect(base.x-19,base.y-22,38,18,'#77767a');
      }
      if(spare && !spare.carried && !spare.installed) {
        const onShelf=base && Math.abs(spare.x-base.x)<1 && Math.abs(spare.y-base.y)<1;
        this.spare(spare.x,spare.y-(onShelf?41:0));
      }
      this.powerSwitch();this.airUnit();
    }
  }
  bolt(x,y,size,color) {this.poly([[x+size*.05,y-size*.7],[x-size*.45,y+size*.05],[x-size*.05,y+size*.05],[x-size*.15,y+size*.7],[x+size*.45,y-size*.13],[x+size*.08,y-size*.13]],color);}
  battery(x,y,installed=false) {
    this.ellipse(x,y+1,15,3,'#3a334655');
    this.rect(x-11,y-27,23,27,'#303442');this.rect(x-9,y-25,19,23,'#d6c2a0');
    this.rect(x-5,y-31,11,5,'#474653');this.rect(x-3,y-29,7,2,'#b0aa99');
    this.rect(x-5,y-19,10,12,'#5b6470');this.bolt(x,y-13,7,C.cyan);
    this.rect(x-9,y-3,19,3,'#f0a469');this.rect(x+6,y-21,2,5,installed?C.cyan:C.light);
  }
  spare(x,y) {
    this.rect(x-12,y-18,24,18,'#3b3d4e');this.rect(x-10,y-16,20,13,'#c8c5ac');
    for(let j=0;j<4;j++)this.rect(x-7+j*4,y-13,2,7,'#66747a');
    this.rect(x-13,y-17,3,17,C.orange);this.rect(x+10,y-17,3,17,C.orange);
    this.rect(x-8,y-3,16,3,'#8e9a91');
  }
  powerSwitch() {
    const p=OBJECTS.powerSwitch || {x:2660,y:520};
    const powered=this.state.power!=='air';
    this.rect(p.x-21,p.y-67,43,67,'#3c3d4d');this.rect(p.x-17,p.y-63,35,57,'#bdb39b');
    this.rect(p.x-11,p.y-56,23,23,'#4c505b');this.bolt(p.x,p.y-45,10,powered?C.orange:C.cyan);
    this.rect(p.x-11,p.y-25,24,13,'#5f6067');
    this.rect(p.x+(powered?-8:4),p.y-24,8,11,powered?C.orange:C.cyan);
    this.line([[p.x,p.y-67],[p.x,p.y-132],[p.x-15,p.y-132]],'#a08b78',3);
    this.icon('lamp',p.x-12,p.y-76,powered?C.light:'#767283',.65);
    this.icon('air',p.x+13,p.y-76,powered?'#767283':C.cyan,.65);
  }
  airUnit() {
    const p=OBJECTS.airUnit || {x:2920,y:520},s=this.state;
    this.rect(p.x-52,p.y-116,104,116,'#393c4c');this.rect(p.x-48,p.y-112,96,105,'#aaa995');
    this.rect(p.x-47,p.y-110,94,7,'#d5c8aa');
    this.rect(p.x-40,p.y-96,80,25,'#4b5963');
    this.icon('air',p.x-21,p.y-83,s.tasks?.airFixed?C.cyan:C.orange,.85);
    for(let i=0;i<5;i++)this.rect(p.x+i*7-2,p.y-87,4,8,(s.tasks?.airFixed || i<2)?C.cyan:'#6f7479');
    for(const side of [-1,1]) {
      this.ellipse(p.x+side*24,p.y-45,19,20,'#5e6570');this.ellipse(p.x+side*24,p.y-45,15,16,'#3d4355');
      const a=this.t*(s.power==='air'?4:.4)+side;
      for(let k=0;k<3;k++) {
        const ang=a+k*Math.PI*2/3;
        this.line([[p.x+side*24,p.y-45],[p.x+side*24+Math.cos(ang)*12,p.y-45+Math.sin(ang)*12]],s.tasks?.airFixed?'#a7c9b9':'#8c9795',5);
      }
      this.ellipse(p.x+side*24,p.y-45,4,4,'#c7b99f');
    }
    this.rect(p.x-34,p.y-17,68,7,'#6d7577');
    for(let i=0;i<8;i++)this.rect(p.x-29+i*8,p.y-16,3,5,'#3a4254');
    this.line([[p.x+52,p.y-91],[p.x+65,p.y-91],[p.x+65,p.y-183]],'#8d9390',8);
    this.line([[p.x-52,p.y-91],[p.x-64,p.y-91],[p.x-64,p.y-183]],'#8d9390',8);
    if(s.spareItem?.installed)this.spare(p.x,p.y-69);
    if((s.repairProgress || 0)>0) {
      this.rect(p.x-31,p.y-128,62,5,'#343a4c');this.rect(p.x-30,p.y-127,60*s.repairProgress,3,C.cyan);
    }
  }
  lander(ship,scale=1) {
    const c=this.ctx;
    const x=ship.x || 0,y=ship.y || 0;
    if(x<this.cam.x-200 || x>this.cam.x+1160) {
      if(this.state.phase!=='title')return;
    }
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
    const tilt=ship.landed||this.reducedMotion?0:clamp((ship.vx || 0)*.0008+(this.mood?.bank||0),-.14,.14);c.rotate(tilt);
    if(ship.landed)this.ellipse(0,2,48,5,'#302b3d55');
    // Functional four-leg stance and a warm, original rounded pressure cabin.
    for(const side of [-1,1]) {
      this.line([[side*19,-33],[side*39,-2]],'#393747',6);
      this.line([[side*20,-32],[side*37,-3]],'#c6b69c',3);
      this.line([[side*17,-14],[side*33,-14]],'#bfa48b',3);
      this.rect(side<0?-48:32,-3,16,4,'#4c4050');this.rect(side<0?-46:34,-3,12,2,'#d9b995');
    }
    this.poly([[-27,-34],[-25,-67],[-16,-88],[15,-88],[26,-67],[28,-34]],'#3d3b4b');
    this.poly([[-23,-36],[-22,-66],[-13,-84],[12,-84],[22,-65],[24,-36]],'#ddc6a4');
    this.rect(-24,-46,48,9,'#a47767');this.rect(-21,-43,42,5,'#edac76');
    this.rect(-11,-30,22,12,'#494452');this.rect(-8,-26,16,8,'#7d6b69');
    this.poly([[-14,-70],[-9,-78],[9,-78],[16,-69],[13,-57],[-13,-57]],'#696d76');
    this.poly([[-11,-69],[-7,-75],[7,-75],[12,-69],[10,-61],[-10,-61]],'#abd0c0');
    this.rect(-7,-73,7,3,'#e6e8c6');this.rect(11,-53,4,3,ship.fault?C.red:C.cyan);
    // Local amber hull lights signal a rough approach without flashing the screen.
    if(this.mood?.warning) {
      const pulse=this.reducedMotion?.7:.58+Math.sin(this.t*4)*.18;
      c.globalAlpha=pulse;this.ellipse(-24,-49,9,5,'#f4ba7e55');this.ellipse(24,-49,9,5,'#f4ba7e55');
      this.rect(-26,-51,4,4,C.orange);this.rect(22,-51,4,4,C.orange);c.globalAlpha=1;
    }
    this.rect(-19,-54,9,2,'#f2dcba');this.rect(-3,-85,6,4,'#f6e2bc');
    this.line([[0,-88],[0,-104]],'#c1b39e',2);this.rect(-2,-105,4,4,C.orange);
    this.line([[19,-38],[19,-4]],'#665361',3);this.line([[12,-11],[22,-11]],'#c0ab90',2);this.line([[12,-19],[22,-19]],'#c0ab90',2);
    if(!ship.landed && (ship.fuel>0 || this.state?.landingAssist)) {
      const thrust=this.state?.thrusting || ship.thrusting || ship.thrust || this.state?.phase==='title';
      if(thrust || ship.vy<0 || this.state?.landingAssist) {
        const len=27+noise(Math.floor(this.t*18))*23+(this.mood?.enginePulse||0)*18;
        this.poly([[-7,-18],[-9,-7],[-3,len],[2,len+8],[8,-8],[6,-18]],'#e69a6d');
        this.poly([[-4,-18],[-4,-5],[0,len*.75],[4,-5],[4,-18]],'#ffe1a6');
        c.globalAlpha=.12;this.ellipse(0,4,24,40,C.orange);c.globalAlpha=1;
        for(let i=0;i<5;i++) {
          const distance=(this.t*45+i*14)%77;
          this.ellipse((noise(i+7)-.5)*(distance*.3+5),distance,1.2,2.5,'#ffd69a55');
        }
      } else {
        this.poly([[-4,-18],[0,-8],[4,-18]],'#c79883');
      }
    }
    if(ship.fault && !ship.landed && Math.floor(this.t*7)%2===0) {
      this.line([[23,-41],[29,-37],[33,-41]],C.orange,2);
    }
    c.restore();
  }
  landingWake() {
    const ship=this.state.ship;
    if(!ship || ship.landed)return;
    const height=WORLD.groundY-ship.y,thrust=ship.thrusting||this.state.landingAssist;
    if(height>170 || !thrust)return;
    const strength=clamp(1-height/170,0,1),c=this.ctx;
    c.save();
    const glow=c.createRadialGradient(ship.x,WORLD.groundY,0,ship.x,WORLD.groundY,100);
    glow.addColorStop(0,`rgba(247,187,120,${strength*(.25+(this.mood?.landingFlare||0)*.08)})`);glow.addColorStop(1,'#e4b27b00');
    c.fillStyle=glow;c.fillRect(ship.x-100,WORLD.groundY-50,200,60);
    for(let side of [-1,1])for(let i=0;i<7;i++) {
      const travel=(this.t*.7+i/7)%1,x=ship.x+side*(20+travel*126*strength);
      const y=WORLD.groundY-4-Math.sin(travel*Math.PI)*15*strength;
      c.globalAlpha=(1-travel)*strength*.18;
      this.ellipse(x,y,9+travel*22,3+travel*5,'#e6bc94');
    }
    c.restore();
  }
  astronaut(p,scale=1,suit=C.ivory,wave=false) {
    const c=this.ctx;
    const x=p.x || 0,y=p.y || 0;
    const walk=p.grounded!==false?Math.min(1,Math.abs(p.vx || 0)/90):0;
    const cycle=this.t*13;
    const leg=Math.sin(cycle)*5*walk;
    const bob=p.grounded!==false?Math.abs(Math.cos(cycle))*1.5*walk:-1;
    const face=p.facing<0?-1:1;
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale*face,scale);
    if(p.grounded!==false)this.ellipse(0,1,13,3,'#30283755');
    c.translate(0,-bob);
    this.rect(-14,-32,8,22,'#363848');this.rect(-14,-29,7,15,'#a5a89a');this.rect(-15,-25,3,9,'#d3c4a7');
    this.rect(-12,-33,6,3,C.orange);this.line([[-13,-31],[-17,-36],[-15,-40]],'#a6a392',2);
    // Rear leg and articulated boot.
    this.rect(-7-leg*.55,-14,6,11+leg*.2,'#b0a79a');this.rect(-8-leg*.55,-5,10,5,'#3d3d4b');
    this.rect(2+leg*.55,-14,6,11-leg*.2,suit);this.rect(2+leg*.55,-5,11,5,'#49434c');
    if(p.grounded===false) {
      this.rect(-10,-10,6,5,'#c6bcaa');this.rect(7,-14,5,9,'#d0c5b0');
    }
    this.rect(-9,-31,18,20,'#585461');this.rect(-7,-31,15,18,suit);
    this.rect(-7,-17,15,4,'#ca8b62');this.rect(-1,-29,7,7,'#919e9b');this.rect(0,-28,5,4,'#464d60');
    this.rect(4,-27,2,2,C.cyan);this.rect(-6,-29,3,7,'#f6e6c4');
    this.rect(-5,-13,12,3,'#6c6263');
    const arm=p.carrying?0:Math.sin(cycle+Math.PI)*4*walk;
    this.rect(-9,-28,6,9,'#bfb7a4');
    if(wave) {
      const wy=-37-Math.sin(this.t*7)*3;
      this.line([[8,-27],[15,-30],[17,wy]],suit,5);this.rect(15,wy-3,5,5,'#786b64');
    } else if(p.carrying) {
      this.line([[6,-27],[12,-20],[18,-20]],suit,5);this.rect(15,-22,5,5,'#695e62');
    } else {
      this.rect(7,-28,5,11+arm,suit);this.rect(7,-18+arm,5,5,'#726364');
    }
    // Large pressure helmet, not an exposed face or a military silhouette.
    this.rect(-10,-49,19,3,'#4b4855');this.rect(-14,-45,28,19,'#494653');
    this.rect(-12,-46,24,19,suit);this.rect(-15,-41,3,10,'#b1b2a2');
    this.rect(-8,-46,16,2,'#fff0ce');
    this.rect(-6,-43,20,13,'#343e53');this.rect(-3,-42,15,10,'#c5aa78');
    this.rect(-3,-42,12,3,'#f2ce8c');this.rect(8,-38,3,4,'#463c47');
    this.rect(-4,-40,4,2,'#e9debb');this.rect(-5,-30,15,3,'#a4a694');
    this.rect(-10,-38,4,7,'#eee7ca');this.rect(-9,-36,2,3,'#a7ac9f');
    this.rect(-4,-27,13,2,'#c5ba9e');
    if(p.carrying==='battery')this.battery(20,-7);
    else if(p.carrying)this.spare(20,-12);
    c.restore();
  }
  crew() {
    const s=this.state;
    const ending=s.endingTime || s.phaseTime || 0;
    const interior=s.phase==='interior' || s.phase==='complete';
    const positions=interior?[{x:2780,y:520},{x:3020,y:520}]:[{x:2259,y:520},{x:2306,y:520}];
    positions.forEach((p,i)=>{
      const jump=s.phase==='complete' && Math.sin(ending*3+i*2)>.68?Math.abs(Math.sin(ending*3+i*2))*8:0;
      this.astronaut({...p,y:p.y-jump,grounded:!jump,facing:i?-1:1,vx:0},.93,i?'#c3cbb7':'#d3a07c',true);
    });
    if(s.phase==='complete')for(let i=0;i<16;i++) {
      const x=2730+noise(i+40)*330;
      const y=375+((ending*26+i*17)%100);
      this.rect(x+Math.sin(ending+i)*5,y,3,3,[C.cyan,C.light,C.orange][i%3]);
    }
  }
  particles() {
    for(const p of this.state.particles || []) {
      const life=p.life ?? p.alpha ?? 1;
      this.ctx.globalAlpha=clamp(life,0,.65);
      this.rect(p.x,p.y,p.size || 3,p.size || 3,p.color || C.sand);
    }
    this.ctx.globalAlpha=1;
    // Sparse near-ground drifting grit, never a screen-filling weather layer.
    for(let i=0;i<18;i++) {
      const x=((noise(i+1)*WORLD.width+this.t*(3+noise(i)*5))%WORLD.width);
      if(x<this.cam.x || x>this.cam.x+960 || x>2230)continue;
      const y=WORLD.groundY-8-noise(i+50)*35;
      this.ctx.globalAlpha=.16;this.rect(x,y,3+noise(i+2)*8,1,C.light);
    }
    this.ctx.globalAlpha=1;
  }
  prompt(p) {
    const c=this.ctx;
    const label=String(p.label || 'Use').replace(/^hold\s+E\s+to\s+/i,'').replace(/^E\s+to\s+/i,'');
    c.font='600 18px "Nunito", sans-serif';
    const width=Math.min(330,Math.max(140,c.measureText(label).width+68));
    const x=clamp(p.x,width/2+16,944-width/2),y=clamp(p.y,115,435);
    this.rect(x-width/2,y-23,width,46,'#202c3aee');
    this.line([[x-width/2,y-23],[x+width/2,y-23]],'#d4c8a5',2);
    this.rect(x-width/2+8,y-15,31,30,'#efcea0');
    this.label('E',x-width/2+23,y,18,'#26343d');
    c.font='600 18px "Nunito", sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillStyle=C.ivory;
    c.fillText(label,x-width/2+49,y,width-58);
    this.line([[p.x,y+25],[p.x,y+34]],'#f3d5a478',2);
    c.globalAlpha=1;
  }

  routeCue() {
    const s=this.state;
    if(s.phase==='descent' && !APPROACH_GATES[s.flight?.gateIndex || 0]) {
      const pads=entries(PADS);
      for(const p of pads) {
        if(p.x+p.w/2<this.cam.x || p.x-p.w/2>this.cam.x+960)continue;
        const mx=p.x;
        this.ctx.globalAlpha=.65;
        this.line([[mx-8,p.y-48],[mx,p.y-40],[mx+8,p.y-48]],C.light,2);
        this.line([[mx,p.y-63],[mx,p.y-42]],C.light,2);
        this.ctx.globalAlpha=1;
      }
    }
    if(!s.player || s.prompt || s.phase==='complete' || s.phase==='descent')return;
    const tasks=s.tasks || {};
    let target;
    if(!tasks.batteryDelivered) target=s.player.carrying==='battery'?OBJECTS.socket:(s.batteryItem || OBJECTS.battery);
    else if(s.phase!=='interior')target=OBJECTS.airlock;
    else if(!s.spareItem?.installed && s.player.carrying!=='spare')target=s.spareItem || OBJECTS.spare;
    else if(s.power!=='air')target=OBJECTS.powerSwitch;
    else if(!tasks.airFixed)target=OBJECTS.airUnit;
    if(!target)return;
    const screenX=target.x-this.cam.x;
    if(screenX>40 && screenX<920) {
      const y=target.y-89+Math.sin(this.t*3)*3;
      this.line([[target.x-4,y-4],[target.x,y],[target.x+4,y-4]],C.light,2);
    } else {
      const x=this.cam.x+(screenX<40?28:932),y=this.cam.y+303;
      const dir=screenX<40?-1:1;
      this.line([[x-dir*5,y-6],[x+dir*2,y],[x-dir*5,y+6]],C.light,2);
      if(s.player.carrying)this.bolt(x-dir*17,y,8,C.light);
    }
  }
  flightCorridor() {
    const c=this.ctx,index=this.state.flight?.gateIndex || 0;
    c.save();
    // A quiet dotted trail connects only the beacons still ahead.
    c.setLineDash([3,15]);c.globalAlpha=.22;
    this.line(APPROACH_GATES.slice(index).map(p=>[p.x,p.y]),C.ivory,2);
    c.setLineDash([]);c.globalAlpha=1;
    for(let i=index;i<APPROACH_GATES.length;i++) {
      const gate=flightGate(this.state,i),active=i===index;
      if(gate.x+gate.radius<this.cam.x || gate.x-gate.radius>this.cam.x+960)continue;
      if(active) {
        if(this.mood?.beaconBoost) {
          c.globalAlpha=.12;
          this.ellipse(gate.x,gate.y,gate.radius+13,gate.radius+13,C.cyan);c.globalAlpha=1;
        }
        const glow=c.createRadialGradient(gate.x,gate.y,gate.radius*.6,gate.x,gate.y,gate.radius+22);
        glow.addColorStop(0,'#a5e1d200');glow.addColorStop(.7,'#a5e1d21f');glow.addColorStop(1,'#a5e1d200');
        c.fillStyle=glow;c.fillRect(gate.x-gate.radius-22,gate.y-gate.radius-22,(gate.radius+22)*2,(gate.radius+22)*2);
      }
      c.globalAlpha=active?1:.23;c.beginPath();c.arc(gate.x,gate.y,gate.radius,0,Math.PI*2);
      c.strokeStyle=active?C.cyan:C.ivory;c.lineWidth=active?4:1.5;c.stroke();
      if(active) {
        for(const side of [-1,1]) {
          this.ellipse(gate.x+side*gate.radius,gate.y,5,5,C.ivory);
          this.ellipse(gate.x,gate.y+side*gate.radius,4,4,C.cyan);
        }
        this.label(String(i+1),gate.x,gate.y,23,C.ivory);
      }
    }
    c.restore();
    const gate=flightGate(this.state,index);
    if(!gate)return;
    // An offscreen active beacon keeps one clear direction through wide turns.
    const sx=gate.x-this.cam.x,sy=gate.y-this.cam.y;
    if(sx<75 || sx>885 || sy<155 || sy>425) {
      const x=clamp(sx,75,885),y=clamp(sy,175,425),angle=Math.atan2(sy-y,sx-x);
      c.save();c.translate(this.cam.x+x,this.cam.y+y);c.rotate(angle);
      this.poly([[13,0],[-7,-8],[-3,0],[-7,8]],C.cyan);c.restore();
      this.label(`Beacon ${index+1}`,this.cam.x+x,this.cam.y+y+23,15,C.ivory);
    }
  }
  flightMap(){
    const flight=this.state.flight,index=flight?.gateIndex || 0;
    const gate=APPROACH_GATES[index];
    this.rounded(580,57,350,58,9,'#202c3ae8');
    this.label(gate?`Fly through beacon ${index+1} of ${APPROACH_GATES.length}`:'Choose a landing pad',755,78,18);
    if(gate) {
      for(let i=0;i<APPROACH_GATES.length;i++) {
        const x=715+i*20;
        this.ellipse(x,100,i===index?4:3,i===index?4:3,i<index?C.cyan:i===index?C.ivory:'#737784');
      }
    } else {
      this.label('A / D to the depot or habitat',755,100,14,C.cyan);
      const left=330,top=470,width=300;
      this.rounded(left-20,top-24,width+40,59,8,'#202c3ae8');
      this.line([[left,top],[left+width,top]],'#d2b99a66',2);
      for(const p of PADS){const x=left+p.x/2200*width;this.rect(x-9,top-5,18,10,p.id==='backup'?C.orange:C.cyan);this.label(p.id==='backup'?'DEPOT':'HABITAT',x,top+22,14);}
      const x=left+this.state.ship.x/2200*width;
      this.poly([[x,top-7],[x-6,top-18],[x+6,top-18]],C.ivory);
    }
    if(flight?.recovering || this.state.landingAssist)this.label('Reserve thrusters helping',755,133,14,C.cyan);
  }
  icon(type,x,y,color=C.ivory,scale=1) {
    const c=this.ctx;c.save();c.translate(x,y);c.scale(scale,scale);
    if(type==='fuel') {
      this.poly([[-6,-9],[2,-9],[2,8],[-8,8],[-8,-7]],color);this.rect(-5,-6,5,4,C.deep);
      this.line([[2,-5],[6,-5],[8,-1],[8,6],[5,6],[5,0]],color,2);this.rect(-10,8,14,2,color);
    } else if(type==='battery') {
      this.rect(-9,-6,16,12,color);this.rect(7,-3,3,6,color);this.rect(-6,-3,10,6,C.deep);this.bolt(-1,0,5,color);
    } else if(type==='air') {
      this.line([[-9,-5],[4,-5],[8,-7],[9,-5],[7,-2]],color,2);
      this.line([[-10,0],[6,0]],color,2);this.line([[-8,5],[1,5],[5,7],[7,5],[6,3]],color,2);
    } else if(type==='lamp') {
      this.ellipse(0,-3,5,6,color);this.rect(-3,2,6,4,color);this.rect(-2,7,4,2,color);
      this.line([[-10,-4],[-8,-4]],color,1);this.line([[8,-4],[10,-4]],color,1);
    }
    c.restore();
  }
  rounded(x,y,w,h,r,color) {
    const c=this.ctx;c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  footSurface() {
    const c=this.ctx;
    const g=c.createLinearGradient(0,0,960,540);g.addColorStop(0,'#a56768');g.addColorStop(.45,'#c48770');g.addColorStop(1,'#a76d64');c.fillStyle=g;c.fillRect(0,0,960,540);
    // A high landscape rim keeps the travel map grounded in the same Mars valley.
    this.poly([[0,0],[960,0],[960,133],[891,120],[814,144],[720,121],[610,145],[501,132],[390,154],[293,125],[180,145],[95,123],[0,147]],'#694c60');
    this.poly([[0,0],[960,0],[960,94],[894,82],[815,102],[725,73],[620,110],[507,89],[401,111],[296,81],[181,108],[88,78],[0,104]],'#463e55');
    this.line([[0,146],[95,123],[180,145],[293,125],[390,154],[501,132],[610,145],[720,121],[814,144],[891,120],[960,133]],'#d7a183',3);
    for(let i=0;i<125;i++) {
      const x=noise(i+401)*960,y=156+noise(i+570)*385;
      this.rect(x,y,2+noise(i+21)*7,1,i%3?'#e2a78366':'#784f5866');
    }
    // Broad, worn footpaths and a ground cable connect the visible equipment.
    this.line([[153,398],[260,438],[622,438],[705,352],[761,350],[800,265]],'#a36b62',37);
    this.line([[153,398],[260,438],[622,438],[705,352],[761,350],[800,265]],'#d7a07a66',29);
    this.line([[205,412],[279,455],[631,455],[716,369],[765,368],[812,300]],'#624852',3);
    this.line([[761,350],[767,323],[790,306],[800,265]],this.state.tasks?.batteryDelivered?C.cyan:'#6c5260',3);
    for(let i=0;i<11;i++) {const x=270+i*31;this.ellipse(x,438+Math.sin(i*2)*3,3,1.6,'#a7716566');}
    const landingX=this.state.landingPad==='habitat'?600:150;
    this.ellipse(landingX,365,103,51,'#604b5760');
    this.ellipse(landingX,359,97,47,'#b3a08b');this.ellipse(landingX,359,89,40,'#8f8079');
    this.ellipse(landingX,359,70,30,'#ae9b85');
    this.line([[landingX-20,359],[landingX+20,359]],'#d7c8a6',3);this.line([[landingX,348],[landingX,370]],'#d7c8a6',3);
    for(const side of [-1,1])this.rect(landingX+side*88-3,355,6,5,C.orange);
    this.lander({x:landingX,y:359,landed:true,fuel:100},.92);
    // Habitable module: raised roof, front wall, and an unmistakable pressure door.
    this.ellipse(800,272,119,25,'#59434f66');
    this.rounded(698,177,213,91,17,'#5c5060');
    this.rounded(698,156,213,91,17,'#d0b99b');
    this.rounded(708,162,193,72,13,'#e4ceab');
    this.rect(717,219,175,15,'#b8a18b');
    for(let i=0;i<3;i++) {
      this.rounded(728+i*55,176,40,29,6,'#706d75');this.rounded(732+i*55,179,32,20,4,'#8faeaa');
      this.line([[735+i*55,182],[749+i*55,182],[736+i*55,191]],'#d0ddc1',2);
    }
    this.rect(778,224,45,44,'#75646a');this.rounded(783,230,35,37,4,'#c7b69c');
    this.rect(788,235,25,27,'#555a64');this.rect(799,235,3,27,'#bdb599');
    this.rect(782,225,37,3,this.state.tasks?.batteryDelivered?C.cyan:C.orange);
    this.rect(775,264,51,7,'#e5cca4');this.rect(774,271,54,5,'#8a746e');
    this.icon('air',849,244,C.ivory,.6);
    // Solar equipment sits off the walking route.
    for(let j=0;j<3;j++) {
      const x=693+j*75,y=473;
      this.poly([[x,y-14],[x+56,y-14],[x+64,y+6],[x+8,y+6]],'#554b5f');
      this.poly([[x,y-20],[x+56,y-20],[x+64,y],[x+8,y]],'#373f5c');
      for(let k=1;k<4;k++)this.line([[x+k*14,y-19],[x+8+k*14,y-1]],'#747c95',1);
      this.line([[x+4,y-10],[x+59,y-10]],'#747c95',1);
    }
    this.footBlock(350,320,90,60,'crate');this.footBlock(500,210,80,55,'rock');
    for(const [x,y] of [[66,224],[274,205],[435,476],[657,189],[900,380],[83,478]]) {
      this.ellipse(x+2,y+3,16,7,'#6f4f5860');this.poly([[x-14,y],[x-8,y-12],[x+7,y-16],[x+17,y-4],[x+13,y+5],[x-8,y+6]],'#96616a');
      this.line([[x-8,y-11],[x+6,y-15],[x+11,y-9]],'#d69b7f',2);
    }
    for(const [x,y] of [[270,452],[615,452],[716,375]]) {
      this.ellipse(x,y,6,3,'#6c5159');this.rect(x-2,y-14,4,14,'#7b6570');this.rect(x-3,y-17,6,5,C.orange);
    }
    this.yardDetails();
  }
  yardDetails() {
    const c=this.ctx,s=this.state,powered=s.tasks?.batteryDelivered;
    // Faint rover tracks and bootprints suggest the crew's work beyond this visit.
    for(let i=0;i<18;i++) {
      const x=298+i*25,y=490-Math.sin(i*.12)*17;
      for(const side of [-1,1])this.line([[x,y+side*11],[x+7,y+side*11-2]],'#79596345',3);
    }
    for(let i=0;i<9;i++) {
      const x=612+i*19,y=316+i*7;
      this.ellipse(x,y+(i%2?3:-3),3,1.4,'#78545c55');
    }
    // Practical pools of light connect the habitat door and powered equipment.
    const glow=c.createRadialGradient(801,277,3,801,292,110);
    glow.addColorStop(0,powered?'#d5e5c642':'#e4b77f25');glow.addColorStop(1,'#c8d3ad00');
    c.fillStyle=glow;c.fillRect(691,243,220,129);
    this.poly([[785,273],[816,273],[845,310],[754,310]],powered?'#e6d8b31a':'#e6b78b0c');
    for(let i=0;i<5;i++)this.line([[781-i*4,280+i*5],[820+i*4,280+i*5]],'#d8bf9d2b',1);
    // Ari's little rock rack and Nia's closed plant case remain off the cargo route.
    this.ellipse(607,261,26,10,'#624b5655');this.rounded(582,243,48,20,4,'#6b6570');
    this.rounded(582,237,48,15,4,'#b6ac96');
    for(let i=0;i<3;i++) {
      const x=591+i*14;this.ellipse(x,242,5,3,['#a7746c','#746b73','#d6ad83'][i]);
      this.line([[x-2,240],[x+1,239]],'#efd6af',1);
    }
    this.rounded(892,401,31,32,5,'#53636b');this.rounded(895,397,25,29,4,'#b5c6b299');
    this.rect(895,421,25,6,'#ae9276');this.rect(900,416,16,6,'#6d5c55');
    this.line([[907,416],[908,404]],'#567e62',2);
    this.ellipse(903,407,5,2.5,'#8bab78');this.ellipse(912,403,5,2.5,'#a4c48b');
    this.line([[899,400],[902,400],[899,412]],'#f1e4bf99',1);
    // Commander antenna, tool roll and a distant second dome tell a working-outpost story.
    this.ellipse(930,327,17,6,'#684d5966');this.line([[930,326],[930,268]],'#524c60',3);
    this.poly([[917,269],[943,269],[939,275],[922,275]],'#c3b49c');
    this.line([[921,272],[929,279],[938,272]],'#e9d4b2',2);
    this.rect(928,292,4,6,powered?C.cyan:C.orange);
    this.rounded(652,365,22,12,3,'#675567');
    for(let i=0;i<3;i++)this.line([[657+i*6,367],[657+i*6,374]],'#d3ba95',2);
    this.line([[658,367],[660,364]],'#d3ba95',2);
    this.ellipse(341,151,36,5,'#865c6666');
    this.poly([[310,148],[314,128],[329,118],[351,118],[366,129],[371,148]],'#b18c81');
    this.poly([[317,145],[320,131],[331,124],[349,124],[360,133],[363,145]],'#7f8081');
    this.line([[322,133],[355,133],[360,141]],'#d2c3a2',2);
  }
  footBlock(x,y,w,h,type='table') {
    this.rounded(x+4,y+5,w,h,7,'#30313f38');
    if(type==='rock') {
      this.poly([[x,y+10],[x+15,y-14],[x+w-18,y-20],[x+w,y+4],[x+w-4,y+h-4],[x+11,y+h]],'#8e6068');
      this.poly([[x,y+10],[x+15,y-14],[x+w-18,y-20],[x+w,y+4],[x+w-19,y+19],[x+19,y+24]],'#b17a72');
      this.line([[x+17,y-12],[x+w-21,y-18],[x+w-7,y-4]],'#d6a082',3);return;
    }
    this.rounded(x,y,w,h,7,type==='crate'?'#6c585f':'#4d525f');
    this.rounded(x,y-17,w,h,7,type==='crate'?'#b18e74':'#b8b09a');
    this.rect(x+7,y+h-17,w-14,7,type==='crate'?'#8b6d64':'#767b7b');
    if(type==='crate') {
      this.rect(x+12,y-12,8,h-8,'#d2b18b');this.rect(x+w-20,y-12,8,h-8,'#d2b18b');
      this.rect(x+29,y-4,w-58,15,'#6b626a');this.bolt(x+w/2,y+3,7,'#d6c5a3');
    } else {
      this.rounded(x+7,y-11,w-14,h-16,3,'#d1c5a8');
      this.rect(x+15,y-5,25,20,'#6b8d8a');this.line([[x+18,y+10],[x+30,y-1]],'#b6d0ba',1);
      this.rect(x+w-29,y+1,15,10,'#79727b');this.rect(x+w-25,y-2,7,4,'#d9ae80');
      this.rect(x+12,y+h-4,7,8,'#4c4c59');this.rect(x+w-19,y+h-4,7,8,'#4c4c59');
    }
  }
  footInterior() {
    const c=this.ctx,s=this.state,air=s.power==='air',fixed=s.tasks?.airFixed;
    const g=c.createLinearGradient(0,0,0,540);g.addColorStop(0,'#252d42');g.addColorStop(1,'#424052');c.fillStyle=g;c.fillRect(0,0,960,540);
    // Cutaway hull with a high back wall and shallow side walls: the floor stays open.
    this.rounded(70,124,830,382,24,'#191f3155');
    this.rounded(74,105,814,389,22,'#3c4355');
    this.rounded(83,115,796,367,16,air?'#606a72':'#8a8e89');
    this.rounded(92,145,778,327,9,air?'#56616b':'#79837f');
    for(let y=169;y<472;y+=41) {
      this.line([[94,y],[868,y]],air?'#64717b':'#8e9790',1);
      for(let x=125+((y/41|0)%2)*43;x<870;x+=86)this.line([[x,y],[x,y+40]],air?'#606c76':'#869189',1);
    }
    this.rect(93,145,776,8,'#424f60');this.rect(93,153,776,3,'#aaa893');
    this.rect(83,128,796,17,'#b5b39c');
    this.rect(83,121,796,8,'#d9caae');
    for(let i=0;i<8;i++) {const x=125+i*98;this.rect(x,126,53,4,air?'#7b929a':'#f6dfb0');}
    // Tall viewing windows open onto the Mars ridge without adding a dashboard.
    for(let i=0;i<3;i++) {
      const x=169+i*244;
      this.rounded(x,74,143,47,8,'#222c41');this.rounded(x+5,79,133,37,5,'#9c7b83');
      this.poly([[x+6,107],[x+30,93],[x+70,105],[x+102,91],[x+136,109],[x+136,115],[x+6,115]],'#bd8272');
      this.rect(x+70,80,4,35,'#606a75');this.line([[x+10,82],[x+34,82],[x+11,103]],'#c9c3b1',1);
    }
    // Emergency floor strips remain lit when the bright walking circuit is rerouted.
    this.line([[103,457],[853,457]],'#384853',8);
    for(let i=0;i<19;i++)this.rect(114+i*39,454,16,3,fixed?C.cyan:'#dbb17e');
    this.rect(83,145,10,324,'#b8b19b');this.rect(869,145,10,324,'#b8b19b');
    this.rect(84,468,795,13,'#444d5d');this.rect(89,468,784,4,'#a6a591');
    // The airlock remains a physical doorway at the lower left.
    this.rect(116,455,66,29,'#313c50');this.rect(120,458,58,13,'#c0b79d');
    this.line([[124,462],[175,462]],C.cyan,2);
    this.footBlock(360,235,80,70);this.footBlock(620,235,100,50);
    // Personal touches live along the wall, beyond the travel route.
    this.rounded(112,166,77,69,7,'#465266');this.rounded(117,169,67,47,5,'#a7b5a4');
    this.rect(121,173,58,12,'#e1d4b6');this.rect(121,188,58,24,'#7d9c98');this.rect(117,218,67,7,'#677d7d');
    this.rounded(802,168,43,40,5,'#c1b397');this.ellipse(823,181,10,6,'#776e6e');
    this.line([[823,181],[824,158]],'#7fa18a',3);this.ellipse(818,165,8,4,'#95b396');this.ellipse(830,157,9,4,'#95b396');
    // Clearly routed power cable runs around the room perimeter to the air machine.
    this.line([[490,210],[490,169],[756,169],[785,208],[785,318],[750,350]],'#344451',5);
    this.line([[490,210],[490,169],[756,169],[785,208],[785,318],[750,350]],air?C.cyan:'#b5a681',2);
    if(s.tasks?.batteryDelivered)for(let i=0;i<7;i++){const px=500+((this.t*30+i*37)%254);this.rect(px,167,6,3,air?C.cyan:C.light);}
    if(air && !fixed){c.globalAlpha=.075;this.rect(94,156,775,311,'#222d50');c.globalAlpha=1;}
    if(fixed)for(let i=0;i<10;i++){const x=550+noise(i+20)*265,y=204+((this.t*13+i*19)%230);this.line([[x,y],[x+5,y-3]],'#b4d6c74a',1);}
    if(['handover','complete'].includes(s.phase)) {
      this.rect(837,406,27,54,'#313e50');this.rect(840,410,21,44,'#90aaa0');this.rect(840,410,21,4,C.cyan);
      this.line([[844,431],[856,431],[852,427]],C.ivory,2);this.line([[856,431],[852,435]],C.ivory,2);
    }
  }
  footEquipment() {
    const s=this.state,t=s.tasks || {},outside=s.phase==='surface';
    const battery=s.batteryItem;
    if(outside) {
      if(battery && !battery.carried && !battery.installed) {
        this.ellipse(battery.x,battery.y,20,10,'#f0cc8b25');this.battery(battery.x,battery.y);
      }
      const p=OBJECTS.socket;
      this.ellipse(p.x,p.y+5,27,13,'#493e4b55');this.rounded(p.x-22,p.y-30,44,36,6,'#4e4857');
      this.rounded(p.x-22,p.y-40,44,35,6,'#bdad91');this.rect(p.x-15,p.y-35,30,5,t.batteryDelivered?C.cyan:C.orange);
      if(t.batteryDelivered)this.battery(p.x,p.y-4,true);else this.bolt(p.x,p.y-19,12,C.light);
      return;
    }
    const spare=s.spareItem;
    const base=OBJECTS.spare;
    this.rounded(base.x-29,base.y-25,58,30,4,'#4a5361');this.rounded(base.x-29,base.y-35,58,27,4,'#a8ad9e');
    this.rect(base.x-23,base.y-28,46,3,'#d3c9a9');
    if(spare && !spare.carried && !spare.installed)this.spare(spare.x,spare.y);
    const sw=OBJECTS.powerSwitch;
    this.rounded(sw.x-25,sw.y-31,50,40,6,'#3d485c');this.rounded(sw.x-25,sw.y-43,50,40,6,'#b0b6a5');
    this.rounded(sw.x-18,sw.y-37,36,19,3,'#475666');
    this.icon('lamp',sw.x-8,sw.y-28,s.power==='lights'?C.light:'#79848a',.58);
    this.icon('air',sw.x+10,sw.y-28,s.power==='air'?C.cyan:'#79848a',.58);
    this.rect(sw.x-16,sw.y-10,32,8,'#687476');this.rect(sw.x+(s.power==='air'?4:-13),sw.y-10,9,7,s.power==='air'?C.cyan:C.orange);
    const p=OBJECTS.airUnit,fixed=t.airFixed,air=s.power==='air';
    this.ellipse(p.x,p.y+8,49,19,'#25344855');
    this.rounded(p.x-47,p.y-54,94,67,9,'#3e4a5a');this.rounded(p.x-47,p.y-72,94,66,9,'#b0b5a3');
    this.rounded(p.x-40,p.y-66,80,18,4,'#405564');this.icon('air',p.x-21,p.y-57,fixed?C.cyan:C.orange,.7);
    for(let i=0;i<5;i++)this.rect(p.x-3+i*6,p.y-60,3,6,fixed?C.cyan:'#91a594');
    for(const side of [-1,1]) {
      const x=p.x+side*23,y=p.y-26;
      this.ellipse(x,y,18,17,'#586b73');this.ellipse(x,y,14,13,'#344957');
      for(let k=0;k<3;k++){const a=this.t*(air?4:.2)+k*2.094;this.line([[x,y],[x+Math.cos(a)*10,y+Math.sin(a)*9]],fixed?'#aacbb5':'#8d9d94',4);}
      this.ellipse(x,y,3,3,'#d7ccaa');
    }
    for(let i=0;i<7;i++)this.rect(p.x-31+i*10,p.y+3,5,3,'#8da094');
    if(spare?.installed)this.spare(p.x,p.y-45);
    if(s.repairProgress>0){this.rect(p.x-32,p.y-82,64,5,'#314454');this.rect(p.x-31,p.y-81,62*s.repairProgress,3,C.cyan);}
  }
  footAstronaut(p,suit=C.ivory,scale=1,wave=false) {
    const c=this.ctx,x=p.x || 0,y=p.y || 0;
    const speed=Math.hypot(p.vx || 0,p.vy || 0),walk=clamp(speed/100,0,1),cycle=this.t*13;
    const step=Math.sin(cycle)*3.4*walk,bob=Math.abs(Math.cos(cycle))*1.4*walk;
    const up=(p.facingY || 0)<0,side=!p.facingY?(p.facing<0?-1:1):0;
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
    this.ellipse(1,2,17,7,'#202b3d48');c.translate(0,-bob);
    // Rounded pressure suit, separate boots, orange harness and a substantial helmet.
    this.rounded(-12-step*.3,-11,10,13,4,'#343d50');this.rounded(3+step*.3,-11,10,13,4,'#343d50');
    this.rounded(-10-step*.3,-11,7,9+step*.3,3,'#b1b6a5');this.rounded(5+step*.3,-11,6,9-step*.3,3,suit);
    if(!up){this.rounded(-19,-32,11,24,4,'#354354');this.rounded(-18,-30,8,19,3,'#a7b1a2');this.rect(-19,-26,3,9,C.orange);}
    this.rounded(-15,-39,31,33,12,'#303d50');this.rounded(-12,-37,25,28,10,suit);
    this.rect(-11,-14,23,5,'#dd9c68');this.rect(-2,-15,5,7,'#565e65');
    if(!up){this.rounded(-5,-28,13,10,3,'#a6b6ac');this.rect(-1,-25,5,3,'#536a76');this.rect(6,-25,2,2,C.cyan);}
    if(p.crewId && !up)drawCrewPatch(c,p.crewId,2,-24,10);
    // Individual arms remain visible when walking or carrying a bulky object.
    if(wave) {
      this.line([[12,-26],[21,-31],[21,-42-Math.sin(this.t*6)*3]],suit,7);this.ellipse(21,-43-Math.sin(this.t*6)*3,4,4,'#718485');
    } else if(p.carrying) {
      this.line([[-11,-25],[-14,-16],[-7,-12]],suit,6);this.line([[12,-25],[16,-17],[8,-12]],suit,6);
    } else {
      this.rounded(-16,-27,6,12+step,3,'#b6beab');this.rounded(11,-27,6,12-step,3,suit);
      this.ellipse(-13,-15+step,3,3,'#6e7c7d');this.ellipse(14,-15-step,3,3,'#6e7c7d');
    }
    this.rounded(-17,-55,35,30,13,'#303d50');this.rounded(-14,-53,29,26,11,suit);
    this.line([[-6,-50],[4,-50]],'#fff0ce',2);
    if(up) {
      this.rounded(-10,-43,22,14,5,'#a4afa0');this.rounded(-6,-40,14,11,3,'#718d89');this.rect(-3,-38,8,5,'#e1c49a');
      this.rect(-13,-45,3,9,'#d9a371');this.rect(11,-45,3,9,'#d9a371');
    } else {
      const vx=side<0?-16:side>0?-7:-12,vw=side?26:29;
      this.rounded(vx,-47,vw,16,7,'#334f66');this.rounded(vx+2,-46,vw-4,11,5,'#9fcac6');
      this.line([[vx+5,-43],[vx+12,-43]],'#edf0d1',2);this.line([[vx+4,-34],[vx+vw-6,-34]],'#6c9fa9',2);
      this.rect(side<0?9:-13,-40,4,8,'#d5c5a2');
    }
    if(up){this.rounded(-12,-28,25,19,5,'#5b6c74');this.rounded(-9,-26,19,14,4,'#b7bdaa');this.rect(-9,-14,19,3,C.orange);this.rect(-3,-23,7,6,'#78958d');}
    if(p.carrying==='battery')this.battery(side<0?-14:side>0?17:0,-3);
    else if(p.carrying)this.spare(side<0?-14:side>0?17:0,-7);
    c.restore();
  }
  footCrew() {
    const s=this.state;
    const celebrating=['handover','complete'].includes(s.phase);
    const inside=[{x:545,y:355},{x:605,y:409},{x:820,y:275},{x:250,y:235}];
    for(const [i,crew] of CREW_ROSTER.entries()) {
      const p=s.phase==='surface'?crew.surface:inside[i];
      const jump=celebrating?Math.max(0,Math.sin(this.t*3+i*2))*4:0;
      this.footAstronaut({...p,y:p.y-jump,vx:0,vy:0,facingY:1,crewId:crew.id},crew.suit,.91,celebrating || (s.phase==='surface' && crew.id==='leo'));
      if(!celebrating && crew.id!=='leo') {
        this.rounded(p.x+9,p.y-26,14,19,3,'#354d5a');
        this.rect(p.x+11,p.y-23,10,11,crew.id==='nia'?'#94b898':'#a9b9b1');
        this.line([[p.x+13,p.y-20],[p.x+19,p.y-20]],'#e6dfbd',1);
        this.line([[p.x+13,p.y-16],[p.x+17,p.y-16]],crew.accent,1);
      }
      this.rounded(p.x-29,p.y+10,58,23,5,'#25303ce8');
      this.label(crew.name,p.x,p.y+22,16,C.ivory);
    }
  }
  footCue() {
    const s=this.state,t=s.tasks || {},p=s.player;
    if(!p || s.phase==='complete')return;
    let target;
    if(s.phase==='surface')target=!t.batteryDelivered?(p.carrying==='battery'?OBJECTS.socket:s.batteryItem):OBJECTS.airlock;
    else if(s.phase==='handover')target=OBJECTS.exit || {x:850,y:430};
    else if(!t.spareCollected || (s.spareItem && !s.spareItem.installed && !s.spareItem.carried))target=s.spareItem;
    else if(s.power!=='air')target=OBJECTS.powerSwitch;
    else if(!t.airFixed)target=OBJECTS.airUnit;
    if(!target || s.prompt && Math.abs(s.prompt.x-target.x)<20)return;
    const y=target.y-72+Math.sin(this.t*3)*3;
    this.line([[target.x-5,y-4],[target.x,y+1],[target.x+5,y-4]],C.light,2);
    // A few ground dots show direction only while physically carrying equipment.
    if(p.carrying && Math.hypot(p.x-target.x,p.y-target.y)>110) {
      const dx=target.x-p.x,dy=target.y-p.y,len=Math.hypot(dx,dy);
      for(let i=1;i<4;i++)this.ellipse(p.x+dx/len*(23+i*12),p.y+dy/len*(23+i*12),2,1.5,'#f3d4a759');
    }
  }
  hud() {
    const s=this.state;
    const descent=s.phase==='descent';
    if(s.phase==='complete')return;
    const val=descent?(s.ship?.fuel ?? 100):(s.battery ?? 100);
    const color=val<25?C.orange:C.ivory;
    // One symbolic gauge: fuel in flight, shared battery after landing.
    this.ctx.globalAlpha=.76;this.rect(24,120,130,39,'#252a3b');this.ctx.globalAlpha=1;
    this.icon(descent?'fuel':'battery',43,140,color,.83);
    for(let i=0;i<12;i++)this.rect(63+i*6,134,4,12,i<Math.ceil(val/100*12)?color:'#665b68');
    if(descent && s.ship?.fault && !s.ship?.landed) {
      this.ctx.globalAlpha=.7+.3*Math.sin(this.t*7);
      this.line([[177,127],[188,148],[165,148],[177,127]],C.orange,2);this.rect(176,134,2,7,C.orange);this.rect(176,144,2,2,C.orange);this.ctx.globalAlpha=1;
    }

  }
  finish() {
    const c=this.ctx;
    const vignette=c.createRadialGradient(480,250,180,480,260,650);
    vignette.addColorStop(0,'#14182900');vignette.addColorStop(.75,'#14182900');vignette.addColorStop(1,'#14182943');
    c.fillStyle=vignette;c.fillRect(0,0,960,540);
  }
}
