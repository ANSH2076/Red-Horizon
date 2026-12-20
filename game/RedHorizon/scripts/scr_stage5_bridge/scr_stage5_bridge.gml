/// Compatibility hook for the separately tested native Ansh model.
/// The full campaign enters greenhouse after handover; its later circuit enters Stage 5.
function rh_enter_leak(_s){
    if(_s.phase!="handover" || !_s.chapterRequested)return false;
    _s.chapterRequested=false;rh_campaign_enter(_s,"leak");return true;
}
function rh_leak_tick(_s,_dt,_input){if(_s.phase=="leak")rh_campaign_tick(_s,_dt,_input);}
function rh_campaign_frames(_s,_count,_input){repeat(_count)rh_campaign_tick(_s,1/60,_input);}
function rh_merged_tests(){
    var _s=rh_new(),_none=rh_input(),_press=rh_input();_press.interact=true;
    rh_expect(!rh_enter_leak(_s),"Stage 5 cannot be entered before an authorized chapter transition");
    _s.phase="handover";_s.chapterRequested=true;rh_expect(rh_enter_leak(_s),"native Stage 5 uses the real Ansh model");
    rh_campaign_frames(_s,120,_none);rh_expect(_s.leak.time==0,"crew introduction freezes nested life support");rh_choose_story(_s,"begin");
    _s.paused=true;rh_campaign_frames(_s,120,_none);rh_expect(_s.leak.time==0,"parent pause freezes nested leak");_s.paused=false;
    rh_leak_test_patch(_s);rh_expect(_s.leak.leakSealed && _s.leak.pressureVerified,"manual patch and hold test verify hull before reserve");
    rh_expect(_s.leak.pressureRestored,"mixed cabin reserve refills only after seal verification");
    var _water=_s.leak.water;var _copy=rh_retry(_s);rh_expect(_copy.leak.pressureRestored && _copy.leak.water==_water,"nested safe snapshot restores water and pressure");
    rh_leak_test_oxygen(_s);rh_expect(_s.leak.oxygenRestored && _s.leak.water<_water,"manual timed batches consume nested water and battery");
    rh_leak_test_heat(_s);rh_campaign_tick(_s,1/60,_none);rh_expect(_s.leak.allStable && _s.phase=="leak","manual thermostat still requires physical hatch");
    rh_test_use(_s,860,450);rh_expect(_s.phase=="solar" && rh_flag(_s,"habitatSafe"),"real Stage5 hatch advances into Kelvin solar chapter");
    rh_expect(array_length(_s.leak.discoveries)==5 && array_length(_s.mission.discoveries)>=5,"all five successful NASA task discoveries reach campaign journal");
    var _latestSaved=_s.saved;_s.saved=_copy.saved;var _recovered=rh_retry(_s);_s.saved=_latestSaved;
    rh_expect(array_length(_recovered.leak.discoveries)==5 && array_length(_recovered.mission.discoveries)>=5,"retry retains earned discovery union across an older checkpoint");
    show_debug_message("MERGED MISSION TEST PASS: native Ansh model, pause, manual stations, checkpoint, water/power, heat and solar transition");
}
