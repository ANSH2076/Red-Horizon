/// Root story adapters. Source quantities never set gameplay harvest or dose.
function rh_narrative_create(){return {version:1,visits:[],decisions:{}};}
function rh_narrative_merge(_saved,_learned){
    for(var _i=0;_i<array_length(_learned.visits);++_i)if(!array_contains(_saved.visits,_learned.visits[_i]))array_push(_saved.visits,_learned.visits[_i]);
    var _ids=variable_struct_get_names(_learned.decisions);
    for(var _i=0;_i<array_length(_ids);++_i){var _id=_ids[_i],_entry=variable_struct_get(_learned.decisions,_id);
        if(!variable_struct_exists(_saved.decisions,_id)){variable_struct_set(_saved.decisions,_id,json_parse(json_stringify(_entry)));continue;}
        var _old=variable_struct_get(_saved.decisions,_id),_latest=_old;
        if(_entry.resolved || (!_old.resolved && _entry.attempts>=_old.attempts))_latest=_entry;
        variable_struct_set(_saved.decisions,_id,{attempts:max(_old.attempts,_entry.attempts),mistakes:max(_old.mistakes,_entry.mistakes),resolved:_old.resolved || _entry.resolved,lastChoice:_latest.lastChoice});
    }
}
function rh_narrative_resolved(_s,_id){
    var _entries=_s.mission.narrative.decisions;
    return variable_struct_exists(_entries,_id) && variable_struct_get(_entries,_id).resolved;
}
function rh_narrative_offer(_s,_id){
    if(rh_narrative_resolved(_s,_id))return false;
    var _library=rh_config("deep-story.json");if(!variable_struct_exists(_library.decisions,_id))return false;
    var _decision=variable_struct_get(_library.decisions,_id),_entries=_s.mission.narrative.decisions,_text=_decision.text;
    if(variable_struct_exists(_entries,_id)){
        var _entry=variable_struct_get(_entries,_id);
        for(var _i=0;_i<array_length(_decision.choices);++_i){var _choice=_decision.choices[_i];if(_choice.id==_entry.lastChoice && variable_struct_exists(_choice,"feedback"))_text=_choice.feedback;}
    }
    var _choices=[];for(var _i=0;_i<array_length(_decision.choices);++_i){var _c=_decision.choices[_i];array_push(_choices,rh_choice(_c.id,_c.label,_c.detail));}
    rh_story(_s,"narrative:"+_id,_decision.speaker,_text,_choices);return true;
}
function rh_narrative_choose(_s,_id,_choiceId){
    var _library=rh_config("deep-story.json");if(!variable_struct_exists(_library.decisions,_id))return false;
    var _decision=variable_struct_get(_library.decisions,_id),_choice=undefined;
    for(var _i=0;_i<array_length(_decision.choices);++_i)if(_decision.choices[_i].id==_choiceId)_choice=_decision.choices[_i];
    if(is_undefined(_choice))return false;
    if(rh_narrative_resolved(_s,_id))return true;
    var _entries=_s.mission.narrative.decisions;
    if(!variable_struct_exists(_entries,_id))variable_struct_set(_entries,_id,{attempts:0,mistakes:0,resolved:false,lastChoice:""});
    var _entry=variable_struct_get(_entries,_id);_entry.attempts++;_entry.lastChoice=_choiceId;
    _entry.resolved=variable_struct_exists(_choice,"correct") && _choice.correct;
    if(!_entry.resolved){_entry.mistakes++;rh_narrative_offer(_s,_id);return false;}
    rh_message(_s,_decision.correctFeedback);return true;
}
function rh_chapter_story(_s,_phase){
    var _library=rh_config("deep-story.json");if(!variable_struct_exists(_library.chapters,_phase))return false;
    var _entry=variable_struct_get(_library.chapters,_phase);
    if(_phase=="garden" && rh_flag(_s,"greenhouseDamaged"))_entry.text="Some greenhouse gaps remain, so the blue-string tray gives us a smaller harvest. Compare the growing notes, then help with dinner and the crew check. Everyone still eats.";
    if(_phase=="ice" && rh_flag(_s,"radiationMissionComplete"))_entry.text="The simulated particle alert ended. Background space radiation remains. Noah has the next job: find ice, filter water, save a drinking reserve, then make oxygen for the ship.";
    var _choices=[];for(var _i=0;_i<array_length(_entry.choices);++_i){var _c=_entry.choices[_i];array_push(_choices,rh_choice(_c.id,_c.label,variable_struct_exists(_c,"detail")?_c.detail:""));}
    rh_story(_s,_entry.id,_entry.speaker,_entry.text,_choices);
    if(!array_contains(_s.mission.narrative.visits,_phase))array_push(_s.mission.narrative.visits,_phase);return true;
}
function rh_science_earn(_s,_chapter){
    var _catalog=rh_config("science-catalog-v3.json");
    for(var _i=0;_i<array_length(_catalog.cards);++_i){
        var _card=_catalog.cards[_i];if(_card.chapter!=_chapter || array_contains(_s.mission.discoveries,_card.id))continue;
        array_push(_s.mission.discoveries,_card.id);_s.discovery=rh_science_card(_card.id);_s.discoveryTime=7;
    }
}
function rh_science_card(_id){
    var _catalog=rh_config("science-catalog-v3.json");
    for(var _i=0;_i<array_length(_catalog.cards);++_i){var _c=_catalog.cards[_i];if(_c.id==_id)return {id:_c.id,title:_c.title,fact:_c.text,details:_c.details+"\n\n"+_c.limitations,recordId:_c.recordId,sourceUrl:_c.sourceUrl};}
    return stage5_discovery(_id);
}
function rh_science_read(_s){
    if(array_length(_s.mission.discoveries)==0)return false;
    _s.journalIndex=(_s.journalIndex+1) mod array_length(_s.mission.discoveries);
    _s.discovery=rh_science_card(_s.mission.discoveries[_s.journalIndex]);
    if(!is_struct(_s.discovery))return false;
    rh_story(_s,"discovery:read",_s.discovery.title,_s.discovery.details,[rh_choice("continue","Back to the crew","H reads the next earned card. P opens this source.")]);return true;
}
function rh_garden_plant_story(_s){
    rh_story(_s,"garden:plant","Chloe / Botanist","Help me get dinner ready. The greenhouse work shaped what we can grow.",[rh_afford(_s,{water:6,power:4})?rh_choice("plant","Plant Chloe's next tray","Our protected plants become food."):rh_choice("ration","Check the stored harvest","We can continue with food already stored.")]);
}
function rh_narrative_corrected(_s,_id){return rh_narrative_resolved(_s,_id) && variable_struct_get(_s.mission.narrative.decisions,_id).mistakes>0;}
function rh_ending_callbacks(_s){
    var _cards=rh_config("crew-endings.json"),_leo="other",_nia="other",_mira="normal",_ari="notes";
    if(rh_flag(_s,"inverterFixed"))_leo="fixed";else if(rh_flag(_s,"inverterBypassed"))_leo="bypass";
    if(rh_narrative_corrected(_s,"circuit-evidence"))_leo+="-corrected";
    if(rh_flag(_s,"sharedEmergencyMeal"))_nia="share";
    else if(rh_flag(_s,"freshMeal"))_nia=rh_flag(_s,"greenhouseDamaged")?"fresh-damaged":"fresh-full";
    else if(rh_flag(_s,"packedMeal"))_nia="packed";
    if(rh_narrative_resolved(_s,"plant-comparison"))_nia+="-compared";
    if(rh_flag(_s,"radiationMissionComplete") && rh_flag(_s,"radiationCrewGathered") && rh_flag(_s,"radiationVentilationKept"))_mira="protected";
    if(rh_narrative_corrected(_s,"return-plan"))_mira+="-corrected";
    if(rh_flag(_s,"sampleCollected") && rh_flag(_s,"sampleSealed"))_ari="sealed";
    else if(rh_flag(_s,"sampleCollected") && rh_flag(_s,"returnSampleContained"))_ari="contained";
    return [variable_struct_get(_cards.leo,_leo),variable_struct_get(_cards.nia,_nia),variable_struct_get(_cards.mira,_mira),variable_struct_get(_cards.ari,_ari)];
}
