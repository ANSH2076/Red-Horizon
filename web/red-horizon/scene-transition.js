// World-canvas crossfade only. DOM stories, photos and account UI are never copied.
// One reusable frame buffer; no simulation fields or input gates are changed.
export class SceneTransition {
  constructor(canvas) {
    this.canvas=canvas;this.frame=null;this.frameContext=null;
    this.key=null;this.mission=null;this.time=null;this.active=false;
    this.stationTask=null;this.stationKind=null;this.stationVariant=null;this.drillOpen=false;
    this.subphase=null;
    this.width=canvas.width;this.height=canvas.height;this.elapsed=0;this.duration=.32;
  }
  begin(state,dt=0,reducedMotion=false) {
    const canvas=this.canvas,station=state.stationChallenge;
    const drillOpen=Boolean(state.chapter?.drillOpen);
    const subphase=state.homecoming?.phase||null;
    const changed=this.key!==state.phase||this.stationTask!==station?.task
      ||this.stationKind!==station?.kind||this.stationVariant!==station?.variant||this.drillOpen!==drillOpen||this.subphase!==subphase;
    const resized=this.width!==canvas.width||this.height!==canvas.height;
    const restarted=this.mission!==state.mission||Number.isFinite(state.time)&&state.time<this.time;
    const privateScene=state.paused||state.phase==='title'||state.phase==='complete'||state.phase==='takeoff'
      ||state.phase==='return'&&state.chapter?.phase!=='preflight';
    const skip=reducedMotion||privateScene||resized||restarted||!Number.isFinite(dt)||dt<=0;
    if(skip) {
      this.active=false;
      if(this.frameContext)this.frameContext.clearRect(0,0,this.frame.width,this.frame.height);
    } else if(this.key!==null&&changed) {
      if(!this.frame) {
        this.frame=canvas.ownerDocument?.createElement('canvas')
          ||(typeof OffscreenCanvas==='function'?new OffscreenCanvas(canvas.width,canvas.height):null);
        if(this.frame)this.frameContext=this.frame.getContext('2d',{alpha:false});
      }
      if(this.frameContext) {
        if(this.frame.width!==canvas.width||this.frame.height!==canvas.height) {
          this.frame.width=canvas.width;this.frame.height=canvas.height;
        }
        this.frameContext.drawImage(canvas,0,0);
        this.elapsed=0;this.active=true;
      }
    }
    if(this.active) {
      this.elapsed+=Math.min(.05,Math.max(0,dt));
      if(this.elapsed>=this.duration)this.active=false;
    }
    this.key=privateScene||reducedMotion||!Number.isFinite(dt)||dt<=0?null:state.phase;
    this.mission=state.mission;this.time=state.time;
    this.stationTask=station?.task;this.stationKind=station?.kind;this.stationVariant=station?.variant;this.drillOpen=drillOpen;
    this.subphase=subphase;
    this.width=canvas.width;this.height=canvas.height;
  }
  finish(context) {
    if(!this.active)return;
    const progress=this.elapsed/this.duration;
    context.save();context.setTransform(1,0,0,1,0,0);
    context.globalAlpha=1-progress*progress*(3-2*progress);
    context.drawImage(this.frame,0,0);context.restore();
  }
}
