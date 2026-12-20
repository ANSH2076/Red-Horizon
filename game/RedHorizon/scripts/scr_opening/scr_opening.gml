/// Root-owned transcription of opening.js. All effects and accelerations are game balance.
function rh_opening_create() {
    return {beat:"approach",beatTime:0,dustTime:0,dust:0,gust:0,beaconBoost:false,bank:0,enginePulse:0,landingFlare:0,tension:.2,cue:undefined,cueSerial:0,cueTime:0,seen:[]};
}
function rh_opening_update(_p,_dt,_t) {
    if(!pocket_finite(_dt) || _dt<=0)return _p;
    var _d=min(_dt,.05),_gate=_t.gateIndex,_landed=_t.completed;
    if(_gate>=2 && !_landed)_p.dustTime+=_d;
    _p.beaconBoost=_p.beaconBoost || _p.dustTime>=3;
    var _dustTarget=0;if(_gate==2 && !_landed)_dustTarget=_p.beaconBoost?.34:.6;
    _p.dust=lerp(_p.dust,_dustTarget,1-exp(-_d*1.7));
    var _entry=0;if(_t.elapsed>=1.2 && _t.elapsed<4)_entry=sin((_t.elapsed-1.2)/2.8*pi)*6;
    _p.gust=_landed?0:_entry+_p.dust*sin(_t.elapsed*1.65)*6;
    var _beat="approach";
    if(_landed)_beat="landed";else if(_t.fault)_beat="booster";else if(_gate>=4)_beat="final";else if(_gate>=3)_beat="beacons";else if(_gate==2)_beat="dust";
    _p.beatTime=_beat==_p.beat?_p.beatTime+_d:0;_p.beat=_beat;
    _p.bank=_landed?0:lerp(_p.bank,clamp(_t.steer*.55+_t.vx/82*.45,-1,1),1-exp(-_d*8));
    var _pulse=_t.recovering?.72:clamp(_t.throttle,0,1);_p.enginePulse=_landed?0:lerp(_p.enginePulse,_pulse,1-exp(-_d*14));
    _p.landingFlare=_landed?1:(_gate>=5?clamp((_t.y-460)/60,0,1):0);
    _p.tension=.25;if(_landed)_p.tension=0;else if(_t.fault)_p.tension=.9;else if(_gate==2)_p.tension=.72;else if(_gate>=4)_p.tension=.55;
    _p.cueTime=max(0,_p.cueTime-_d);if(_p.cueTime==0)_p.cue=undefined;
    var _candidates=[
        {id:"touchdown",when:_landed,speaker:"Jack / Engineer",text:"Welcome home. I will meet you by the airlock.",duration:3},
        {id:"booster-fault",when:_t.fault,speaker:"Jack / Engineer",text:"Booster dip. Backup valve opening.",duration:2.2},
        {id:"reserve-help",when:_t.recovering,speaker:"Jack / Engineer",text:"Reserve thrusters have us. Watch the bright beacon.",duration:3},
        {id:"approach",when:_t.elapsed>=.25,speaker:"Emma / Commander",text:"Storm over home. Keep those beacons in sight.",duration:3},
        {id:"booster-restored",when:array_contains(_p.seen,"booster-fault") && !_t.fault,speaker:"Jack / Engineer",text:"Full lift is back. Follow the gentle curve.",duration:3},
        {id:"dust-wall",when:_gate>=2,speaker:"Chloe / Botanist",text:"Lost sight of you! Turning our landing lights up.",duration:3},
        {id:"beacons-boosted",when:_p.beaconBoost,speaker:"Jack / Engineer",text:"Ground lights are bright. Follow their glow.",duration:3},
        {id:"through-dust",when:_gate>=3,speaker:"Noah / Scientist",text:"Got you! Your battery cable is ready.",duration:3},
        {id:"final-turn",when:_gate>=4,speaker:"Emma / Commander",text:"Everyone is waiting down there. Bring us home.",duration:3},
        {id:"pads-ready",when:_gate>=5,speaker:"Jack / Engineer",text:"Both pads clear. Choose left or right.",duration:3},
        {id:"landing-flare",when:_gate>=5 && _t.y>=485,speaker:"Emma / Commander",text:"Landing feet down. Nice and steady.",duration:3}];
    for(var _i=0;_i<array_length(_candidates);++_i){
        var _cue=_candidates[_i];if(!_cue.when || array_contains(_p.seen,_cue.id))continue;
        if(is_undefined(_p.cue) || _cue.id=="booster-fault" || _cue.id=="touchdown"){
            _p.cue=_cue;_p.cueTime=_cue.duration;_p.cueSerial++;array_push(_p.seen,_cue.id);
        }break;
    }
    return _p;
}
