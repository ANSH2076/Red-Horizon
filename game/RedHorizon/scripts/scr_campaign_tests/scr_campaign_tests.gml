function rh_pocket_click(_s,_x,_y){var _click=rh_input();_click.pointer={x:_x,y:_y,pressed:true};rh_campaign_tick(_s,1/60,_click);rh_campaign_tick(_s,1/60,rh_input());}
function rh_test_use(_s,_x,_y){_s.player.x=_x;_s.player.y=_y;var _input=rh_input();_input.interact=true;rh_campaign_tick(_s,1/60,_input);}
function rh_story_v3_tests(){
    var _s=rh_new({seed:7});rh_campaign_enter(_s,"greenhouse");rh_choose_story(_s,"begin");
    _s.chapter.found=[true,true,true,true];_s.chapter.mode="repair";rh_greenhouse_menu(_s);
    rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="diagnose","v3 greenhouse offers only the next diagnosis action");
    rh_choose_story(_s,"diagnose");
    rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="repair:0","v3 greenhouse follows first discovered repair in config order");
    rh_expect(!rh_choose_story(_s,"repair:2") && !rh_choose_story(_s,"finish"),"v3 greenhouse cannot skip ahead while a repair is possible");
    for(var _i=0;_i<4;++_i)rh_choose_story(_s,"repair:"+string(_i));
    rh_choose_story(_s,"finish");rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="accept","v3 greenhouse result advances without a resource menu");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"greenhouse");rh_choose_story(_s,"begin");_s.chapter.mode="repair";_s.chapter.found=[true,true,true,true];_s.chapter.diagnosed=true;
    _s.mission.resources.water=0;_s.mission.resources.power=0;_s.mission.resources.spareParts=0;rh_greenhouse_menu(_s);rh_choose_story(_s,"finish");rh_choose_story(_s,"accept");
    rh_expect(_s.phase=="circuit" && rh_flag(_s,"greenhouseDamaged"),"v3 exhausted greenhouse has a safe story continuation");
    rh_test_continue(_s);_s.chapter.reading=true;_s.chapter.inspection=true;_s.chapter.sent=true;_s.chapter.reply=true;rh_narrative_choose(_s,"circuit-evidence","trace-inverter");rh_test_use(_s,730,220);
    rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="bypass","v3 depleted inverter uses a single safe backup action");rh_choose_story(_s,"bypass");rh_expect(_s.chapter.fixed,"v3 inverter fallback restores onward travel");
    rh_campaign_enter(_s,"garden");rh_test_continue(_s);rh_test_use(_s,470,350);rh_test_use(_s,730,220);
    rh_expect(is_undefined(_s.story) && !_s.chapter.fed && !_s.chapter.health,"v3 dinner and health jobs wait for the crop story");
    rh_test_use(_s,240,220);rh_choose_story(_s,"matched-controls");rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="ration","v3 exhausted crop uses stored-food story");rh_choose_story(_s,"ration");
    _s.mission.resources.food=0;rh_test_use(_s,470,350);rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="share","v3 exhausted dinner shares emergency food");rh_choose_story(_s,"share");rh_test_use(_s,730,220);rh_test_use(_s,860,450);
    rh_expect(_s.phase=="comms" && rh_flag(_s,"healthRecorded"),"v3 depleted crew care completes in story order");rh_test_continue(_s);_s.chapter.tuned=true;rh_test_use(_s,730,220);
    rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="crew","v3 communications sends one combined crew report");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"solar");rh_test_continue(_s);rh_choose_story(_s,"dust");rh_choose_story(_s,"output");rh_choose_story(_s,"diagnose");rh_choose_story(_s,"start");rh_solar_finish(_s);rh_solar_menu(_s);
    rh_expect(array_length(_s.story.choices)==1 && _s.story.choices[0].id=="accept","v3 solar result keeps one onward crew action");
    show_debug_message("STORY V3 TEST PASS: canonical crew actions, sequence guards and depleted-supply continuation");
}
function rh_campaign_tests(){
    var _s=rh_new({seed:7}),_none=rh_input();
    rh_campaign_enter(_s,"greenhouse");rh_choose_story(_s,"begin");
    var _cfg=_s.chapter.config,_press=rh_input();_press.interact=true;
    for(var _i=0;_i<4;++_i){_s.chapter.drone.x=_cfg.damage[_i].x;_s.chapter.drone.y=_cfg.damage[_i].y;rh_campaign_tick(_s,1/60,_press);}
    rh_expect(rh_native_count(_s.chapter.found)==4 && _s.chapter.mode=="repair","native greenhouse scans only nearby clues");
    rh_expect(!rh_choose_story(_s,"repair:0"),"repair action unavailable before clue diagnosis");
    rh_choose_story(_s,"diagnose");for(var _i=0;_i<4;++_i)rh_choose_story(_s,"repair:"+string(_i));
    rh_expect(_s.mission.resources.water==28 && _s.mission.resources.power==44 && _s.mission.resources.spareParts==2,"native greenhouse uses exact shared JSON repair costs");
    rh_choose_story(_s,"finish");rh_expect(!rh_flag(_s,"greenhouseDamaged"),"complete greenhouse repair protects later crops");rh_choose_story(_s,"accept");rh_expect(_s.phase=="circuit","greenhouse acceptance advances to inverter investigation");
    rh_test_continue(_s);rh_test_use(_s,730,220);rh_expect(is_undefined(_s.story) && !_s.chapter.sent,"inverter diagnosis requires two clues");
    rh_test_use(_s,240,220);rh_test_continue(_s);rh_test_use(_s,470,350);rh_test_continue(_s);rh_test_use(_s,730,220);rh_choose_story(_s,"trace-inverter");rh_choose_story(_s,"confirm");
    rh_campaign_frames(_s,600,_none);rh_expect(!_s.chapter.reply,"Earth confirmation cannot arrive instantly");
    _s.paused=true;var _wait=_s.chapter.wait;rh_campaign_frames(_s,300,_none);rh_expect(_s.chapter.wait==_wait,"pause freezes communication wait");_s.paused=false;rh_campaign_frames(_s,180,_none);
    rh_test_use(_s,730,220);rh_choose_story(_s,"replace");rh_expect(_s.chapter.fixed && _s.mission.resources.spareParts==1 && _s.mission.resources.power==41,"confirmed spare repair consumes part and power");
    rh_test_use(_s,860,450);rh_expect(_s.phase=="leak","restored circuit opens real leak chapter");
    var _bad=rh_new({seed:7});rh_campaign_enter(_bad,"greenhouse");rh_choose_story(_bad,"begin");_bad.chapter.drone.x=_bad.chapter.config.damage[0].x;_bad.chapter.drone.y=_bad.chapter.config.damage[0].y;rh_campaign_tick(_bad,1/60,_press);
    _bad.chapter.mode="repair";rh_greenhouse_menu(_bad);rh_choose_story(_bad,"diagnose");rh_choose_story(_bad,"repair:0");rh_choose_story(_bad,"finish");var _before=_bad.mission.resources.water;
    rh_campaign_retry(_bad);rh_expect(_bad.chapter.repaired[0] && _bad.chapter.found[0] && _bad.mission.resources.water==_before-3,"paid greenhouse retry retains repair and spending");
    _bad.mission.resources.water=0;_bad.mission.resources.power=0;_bad.mission.resources.spareParts=0;rh_campaign_retry(_bad);rh_expect(_bad.chapter.mode=="result" && !is_undefined(_bad.story),"depleted greenhouse still offers a partial outcome");rh_choose_story(_bad,"accept");rh_expect(_bad.phase=="circuit" && rh_flag(_bad,"greenhouseDamaged"),"damaged greenhouse continues with a saved consequence");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"solar");rh_test_continue(_s);rh_expect(!rh_choose_story(_s,"start"),"native solar departure is clue gated");
    rh_choose_story(_s,"dust");rh_choose_story(_s,"output");rh_choose_story(_s,"diagnose");rh_choose_story(_s,"start");
    rh_expect(_s.mission.resources.oxygen==78 && _s.mission.resources.battery==88,"native solar departure uses exact shared JSON costs");
    _s.chapter.x=1;_s.chapter.y=2;_s.chapter.leftHatch=true;rh_campaign_tick(_s,1/60,_press);rh_campaign_frames(_s,100,_none);
    var _tile=rh_solar_tile(_s.chapter);rh_expect(_s.chapter.tiles[_tile].progress>=1 && !_s.chapter.brushing,"one E brushes automatically and stops on completion");
    _s.chapter.x=6;_s.chapter.y=2;var _down=rh_input();_down.down=true;rh_campaign_frames(_s,30,_down);rh_expect(_s.chapter.y==2,"tether prevents movement outside its reach");
    _s.chapter.suit=1;rh_campaign_frames(_s,180,_none);rh_expect(_s.chapter.mode=="result" && rh_flag(_s,"powerShortagePending"),"low suit supply safely returns with poor cleaning consequence");
    var _oldProgress=_s.chapter.tiles[_tile].progress;rh_campaign_retry(_s);rh_expect(_s.chapter.tiles[_tile].progress==_oldProgress && _s.mission.resources.oxygen==58,"paid solar retry keeps cleaned panels");
    _s.chapter.mode="returning";_s.chapter.x=0;_s.chapter.y=2;_s.chapter.leftHatch=true;rh_campaign_tick(_s,1/60,_none);rh_choose_story(_s,"accept");rh_expect(_s.phase=="radiation","solar outcome reaches separate radiation chapter");rh_test_radiation_route(_s);rh_expect(_s.phase=="ice" && rh_flag(_s,"radiationMissionComplete"),"shelter all-clear and actual exit reach Aaditya ice chapter");
    rh_choose_story(_s,"begin");var _power=_s.chapter.resources.power;
    rh_test_use(_s,240,220);rh_expect(_s.chapter.drillOpen,"drill station opens real cutaway and freezes astronaut");
    var _actorX=_s.player.x,_actorY=_s.player.y,_reticle=rh_input();_reticle.right=true;rh_campaign_frames(_s,10,_reticle);
    rh_expect(_s.player.x==_actorX && _s.player.y==_actorY,"drilling arrows move reticle instead of actor");
    rh_pocket_click(_s,180,110);var _d=_s.chapter.driller,_deposit=_d.pockets[4];rh_pocket_click(_s,_deposit.x,_deposit.y);rh_expect(_d.budget==200 && _d.scansRemaining==0 && _deposit.known,"native campaign scans are free and reveal the map");
    rh_pocket_click(_s,390,266);rh_pocket_click(_s,685,235);rh_pocket_click(_s,535,416);
    rh_expect(_d.scansRemaining==0 && array_length(_d.scans)==1 && _d.budget==200,"exactly one scan is free; later scans cannot spend credits or create another scan");
    rh_pocket_click(_s,70,110);rh_pocket_click(_s,_deposit.x,166);rh_pocket_click(_s,_deposit.x,_deposit.y);rh_campaign_frames(_s,650,_none);
    rh_expect(abs(_d.collected-4.5)<.001 && _d.power<32,"real deep pocket pumps ice using finite power");
    rh_pocket_click(_s,70,110);_deposit=_d.pockets[1];rh_pocket_click(_s,_deposit.x,166);rh_pocket_click(_s,_deposit.x,_deposit.y);rh_campaign_frames(_s,300,_none);
    var _bank=_d.collected,_ledgerPower=_d.power,_notes=array_length(_d.notes);rh_campaign_retry(_s);
    rh_expect(_d.collected==_bank && _d.power==_ledgerPower && array_length(_d.notes)==_notes && array_length(_d.nodes)==1 && _d.nodes[0].x==480 && _d.scansRemaining==1,"native R keeps banked ice, power and known map while resetting paid layout");
    _deposit=_d.pockets[0];rh_pocket_click(_s,_deposit.x,166);rh_pocket_click(_s,_deposit.x,_deposit.y);rh_campaign_frames(_s,200,_none);
    rh_expect(_d.status=="ready" && _d.collected==7,"knowledgeable multi-attempt route fills return-ship ice goal");
    rh_campaign_tick(_s,1/60,_press);rh_expect(!_s.chapter.drillOpen && abs(_s.chapter.resources.ice-7)<.001,"accept transfers extracted ice exactly once into melt loop");
    var _iceBank=_s.chapter.resources.ice;rh_campaign_retry(_s);rh_expect(_s.chapter.resources.ice==_iceBank && _s.chapter.driller.collected==7,"closed Stage7 retry never refunds or erases drilling ledger");
    rh_test_use(_s,480,330);rh_campaign_frames(_s,430,_none);rh_test_use(_s,240,400);
    rh_expect(_s.chapter.crewReserve>=3 && _s.chapter.resources.water>0,"ice chapter locks drinking water away from oxygen machine");
    rh_test_use(_s,730,220);rh_campaign_frames(_s,260,_none);rh_expect(_s.chapter.ready && _s.chapter.crewReserve>=3 && _s.chapter.resources.power<_power,"Aaditya native model spends finite ice, water and power for ship oxygen");
    rh_test_use(_s,860,450);rh_expect(_s.phase=="garden" && rh_flag(_s,"shipSupplied"),"completed ice supplies hand off to crew care");
    rh_test_continue(_s);rh_test_use(_s,240,220);rh_choose_story(_s,"matched-controls");rh_choose_story(_s,_s.story.choices[0].id);rh_test_use(_s,470,350);rh_choose_story(_s,_s.story.choices[0].id);rh_test_use(_s,730,220);rh_test_use(_s,860,450);rh_expect(_s.phase=="comms" && rh_flag(_s,"healthRecorded"),"crop/meal choices and health check reach communications");
    rh_test_continue(_s);rh_test_use(_s,470,350);rh_expect(!_s.chapter.tuned,"radio alignment needs camera clue first");rh_test_use(_s,240,220);rh_test_continue(_s);rh_test_use(_s,470,350);rh_test_use(_s,730,220);rh_choose_story(_s,"crew");rh_choose_story(_s,"M9.8");rh_expect(!_s.chapter.sent,"wrong archived flare answer does not send unchecked report");rh_choose_story(_s,"X5.8");rh_campaign_frames(_s,960,_none);rh_test_use(_s,860,450);rh_expect(_s.phase=="explore" && rh_flag(_s,"reportReceived"),"aligned report and delayed reply unlock science exploration");
    rh_test_continue(_s);
    rh_test_use(_s,730,365);rh_expect(!_s.chapter.flags.sampleCollected,"native sample collection needs completed survey");
    var _charge=_s.mission.resources.battery;
    rh_test_use(_s,280,180);rh_campaign_frames(_s,660,_none);
    rh_expect(_s.chapter.phase=="sampling" && abs(_s.mission.resources.battery-(_charge-16))<.001,"actual survey costs battery across timed automatic work");
    rh_test_use(_s,730,365);rh_campaign_frames(_s,270,_none);
    rh_expect(_s.chapter.flags.sampleSealed && array_length(_s.chapter.targets)==5,"sample sealing creates five fictional Earth tracer targets");
    _s.paused=true;var _frozen=json_stringify(_s.chapter);rh_campaign_frames(_s,120,_none);rh_expect(json_stringify(_s.chapter)==_frozen,"pause freezes tracer motion and expedition process");_s.paused=false;
    var _shot=rh_input();_shot.shoot=true;_shot.aim={x:_s.chapter.targets[0].x,y:_s.chapter.targets[0].y};rh_campaign_tick(_s,1/60,_shot);
    rh_expect(!_s.chapter.targets[0].active,"mouse aiming clears a real active tracer target");
    repeat(4)rh_test_use(_s,485,320);
    rh_expect(_s.chapter.flags.contaminationCleaned && _s.chapter.phase=="report","E vacuum alternative clears remaining targets");
    var _science=_s.mission.resources.scienceScore;rh_test_use(_s,485,320);rh_expect(_s.mission.resources.scienceScore==_science,"repeated cleanup cannot farm science");
    rh_test_use(_s,850,450);rh_expect(_s.phase=="return" && rh_flag(_s,"contaminationCleaned"),"actual exploration report preserves sample history into return");
    rh_test_continue(_s);rh_test_use(_s,825,425);rh_expect(_s.chapter.phase=="preflight" && !rh_flag(_s,"returnLaunched"),"launch blocked until weather, supplies and deliberate crew check");
    rh_test_use(_s,185,185);rh_choose_story(_s,"crew-checklist");rh_test_use(_s,185,185);rh_campaign_frames(_s,270,_none);rh_test_use(_s,475,345);rh_campaign_frames(_s,510,_none);rh_test_use(_s,720,185);rh_campaign_frames(_s,270,_none);
    rh_expect(_s.chapter.readiness.weather && _s.chapter.readiness.supplies && _s.chapter.readiness.crew,"all actual return readiness checks complete");
    var _fuel=_s.mission.resources.fuel;rh_test_use(_s,825,425);rh_expect(_s.chapter.phase=="departing" && _s.mission.resources.fuel==_fuel-35,"launch consumes inherited supplies exactly once");
    rh_test_use(_s,825,425);rh_expect(_s.mission.resources.fuel==_fuel-35,"a repeated launch input cannot spend supplies twice");
    rh_campaign_frames(_s,510,_none);rh_expect(_s.chapter.phase=="cruise" && _s.phase=="return","ascent reaches visible cruise without early completion");
    rh_campaign_frames(_s,2220,_none);rh_expect(_s.phase=="complete" && rh_flag(_s,"returnedToEarth"),"full native campaign ends only at actual Earth arrival");
    var _zero=rh_new({seed:7}),_resourceNames=variable_struct_get_names(_zero.mission.resources);
    for(var _i=0;_i<array_length(_resourceNames);++_i)variable_struct_set(_zero.mission.resources,_resourceNames[_i],0);
    rh_flag_set(_zero,"greenhouseDamaged");rh_flag_set(_zero,"powerShortagePending");rh_flag_set(_zero,"dustStormWarning");rh_flag_set(_zero,"sampleCollected");
    rh_campaign_enter(_zero,"return");rh_test_continue(_zero);
    rh_expect(_zero.chapter.requirements.power==26 && _zero.chapter.requirements.food==19,"damaged base increases return requirements without resetting history");
    rh_test_use(_zero,185,185);rh_choose_story(_zero,"crew-checklist");rh_test_use(_zero,185,185);rh_campaign_frames(_zero,660,_none);rh_test_use(_zero,475,345);rh_campaign_frames(_zero,510,_none);rh_test_use(_zero,720,185);rh_campaign_frames(_zero,1020,_none);
    rh_expect(_zero.chapter.readiness.weather && _zero.chapter.readiness.supplies && _zero.chapter.readiness.crew,"finite cache and rest recover all-zero supplies and unsealed sample");
    rh_expect(_zero.chapter.reserveSupplies.power==6 && _zero.chapter.reserveSupplies.food==5 && rh_flag(_zero,"returnSampleContained"),"only deficits drain finite cache and containment preserves sample history");
    rh_test_use(_zero,825,425);rh_campaign_frames(_zero,2800,_none);rh_expect(_zero.phase=="complete" && rh_flag(_zero,"greenhouseDamaged"),"depleted damaged mission reaches Earth with consequences intact");
    var _ice=ice_create({power:0,ice:0,water:0,oxygen:0});ice_interact(_ice,{x:240,y:400});repeat(2000)ice_update(_ice,1/60,{},undefined);rh_expect(_ice.resources.power==32,"depleted ice power recovers through backup solar");
    var _exact=ice_create({power:8,ice:0,water:7,oxygen:0});ice_interact(_exact,{x:240,y:400});ice_interact(_exact,{x:730,y:220});
    repeat(600)ice_update(_exact,1/60,{},undefined);
    rh_expect(_exact.ready && _exact.crewReserve>=3 && abs(_exact.resources.oxygen-8)*100000000<1,"exact water and power budget reaches ready at 60Hz without per-frame rounding loss");
    rh_expect(abs(_exact.resources.power)*100000000<1 && abs(_exact.resources.water)*100000000<1,"exact-budget electrolysis conserves final finite inputs");
    show_debug_message("FULL CAMPAIGN TEST PASS: member JSON rules, clues, retries, consequences, delayed Earth, E toggles, finite ice, crew care, science and guarded final return");
}

// Rendering fixtures exercise real chapter state shapes in the normal Draw event.
function rh_native_render_fixture(_index) {
    var _s=rh_new({seed:7});
    if(_index==0){rh_campaign_enter(_s,"leak");_s.story=undefined;}
    if(_index==1 || _index==2){
        rh_campaign_enter(_s,"ice");_s.story=undefined;
        if(_index==2){_s.chapter.drillOpen=true;pocket_interact(_s.chapter.driller,{x:180,y:110});pocket_interact(_s.chapter.driller,{x:535,y:416});pocket_interact(_s.chapter.driller,{x:70,y:110});pocket_interact(_s.chapter.driller,{x:535,y:166});pocket_interact(_s.chapter.driller,{x:535,y:416});repeat(30)pocket_update(_s.chapter.driller,.05,{});}
    }
    if(_index==3 || _index==4){
        rh_campaign_enter(_s,"explore");_s.story=undefined;
        if(_index==4){explore_interact(_s.chapter,{x:280,y:180});repeat(220)explore_update(_s.chapter,.05,{},_s.player);explore_interact(_s.chapter,{x:730,y:365});repeat(90)explore_update(_s.chapter,.05,{},_s.player);}
    }
    if(_index==5 || _index==6 || _index==7 || _index==8){
        if(_index==6)rh_flag_set(_s,"returnLaunched");
        if(_index==7 || _index==8)rh_flag_set(_s,"returnedToEarth");
        rh_campaign_enter(_s,"return");_s.story=undefined;
        if(_index==6)repeat(400)return_update(_s.chapter,.05,{},_s.player);
        if(_index==7 || _index==8){
            rh_home_enter(_s);_s.homecoming.phase="credits";
            if(_index==7){rh_home_finish(_s.homecoming);_s.phase="complete";}
        }
    }
    if(_index==4){rh_route_advance(_s,1/60);}
    if(_index==9){rh_campaign_enter(_s,"leak");_s.story=undefined;_s.paused=true;}
    if(_index==10){rh_start(_s);rh_choose_story(_s,"begin");rh_frames(_s,120,rh_pilot(_s,650));}
    if(_index==11 || _index==12){rh_start(_s);rh_choose_story(_s,"begin");_s.flight.gateIndex=5;_s.flight.gatesPassed=5;_s.ship.x=1850;rh_land(_s,1850);if(_index==12){rh_test_continue(_s);_s.discoveryTime=0;_s.player.x=520;_s.player.y=300;rh_frames(_s,18,rh_input());}}
    if(_index==13){rh_campaign_enter(_s,"ice");_s.story=undefined;_s.chapter.drillOpen=true;_s.chapter.driller.collected=7;pocket_refresh(_s.chapter.driller);}
    if(_index==14){rh_campaign_enter(_s,"greenhouse");rh_choose_story(_s,"begin");_s.chapter.found=[true,true,true,true];_s.chapter.mode="repair";rh_greenhouse_menu(_s);}
    if(_index==15){rh_campaign_enter(_s,"radiation");rh_test_continue(_s);}
    if(_index==16 || _index==17){
        rh_campaign_enter(_s,"radiation");rh_test_continue(_s);rh_test_use(_s,150,170);rh_test_use(_s,625,315);rh_test_use(_s,150,365);rh_test_use(_s,440,440);rh_test_use(_s,810,425);rh_test_use(_s,815,175);rh_campaign_frames(_s,660,rh_input());rh_test_use(_s,700,250);
        if(_index==17){rh_campaign_frames(_s,510,rh_input());rh_test_use(_s,655,157);}else rh_campaign_frames(_s,180,rh_input());
    }
    if(_index==18){rh_campaign_enter(_s,"garden");rh_test_continue(_s);rh_test_use(_s,240,220);rh_choose_story(_s,"bigger-is-better");}
    if(_index==19){rh_campaign_enter(_s,"garden");_s.story=undefined;rh_science_earn(_s,"garden");_s.journalIndex=0;rh_science_read(_s);}
    if(_index==20){rh_flag_set(_s,"radiationMissionComplete");rh_flag_set(_s,"radiationCrewGathered");rh_flag_set(_s,"radiationVentilationKept");rh_home_enter(_s);_s.homecoming.phase="lab";rh_home_refresh(_s.homecoming);}
    if(_index==21){rh_start(_s);rh_choose_story(_s,"begin");repeat(2400){if(_s.flight.gateIndex>=2 && _s.opening.dust>.48)break;rh_tick(_s,1/60,rh_pilot(_s,650));}}
    if(_index>=22 && _index<=29){
        rh_campaign_enter(_s,"leak");rh_test_continue(_s);
        if(_index==24){var _site=leak_demo_sites()[_s.leak.caseId];rh_test_use(_s,_site.x,_site.y);rh_test_use(_s,180,380);rh_test_use(_s,_site.x,_site.y);}
        else {
            rh_leak_test_patch(_s);
            if(_index==22)rh_test_use(_s,735,350);
            if(_index==23){var _hold=rh_input();_hold.held=true;_s.player.x=470;_s.player.y=350;rh_campaign_frames(_s,100,_hold);rh_leak_test_read(_s);rh_test_use(_s,470,350);rh_leak_test_action(_s,"operate",{sensor:true});rh_leak_test_action(_s,"operate",{power:1});}
            if(_index>=25){rh_leak_test_oxygen(_s);rh_leak_test_heat(_s);_s.leak.readDiscoveries=[];leak_demo_restore_reading(_s.leak);repeat(_index-25)leak_demo_dismiss_discovery(_s.leak);rh_leak_challenge_sync(_s);}
        }
    }
    return _s;
}
