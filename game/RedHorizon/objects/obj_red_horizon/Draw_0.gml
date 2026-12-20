if(is_struct(leak_audio))rh_leak_audio_tick(leak_audio,mission,leakNotes || is_struct(photoMoments.active));
if(rh_photo_draw(photoMoments,ui_font))exit;
if(mission.phase=="homecoming" || mission.phase=="complete"){rh_home_draw(mission,ui_font);exit;}
if(mission.phase=="solar" && is_struct(mission.chapter.repair)){rh_solar_board_draw(mission,ui_font);if(mission.paused)rh_campaign_overlay(mission,ui_font);exit;}
if(is_struct(mission.stationChallenge)){rh_station_draw(mission,ui_font);if(mission.paused)rh_campaign_overlay(mission,ui_font);exit;}
if(rh_is_campaign(mission.phase) || mission.phase=="complete")rh_campaign_draw(mission,ui_font,leak_ui_font);
else rh_draw(mission,ui_font);
rh_campaign_overlay(mission,ui_font);

if(mission.phase=="leak"){
    draw_set_font(leak_ui_font>=0?leak_ui_font:ui_font);
    if(!mission.paused && is_undefined(mission.story))leak_demo_task_draw(mission.leak);
    if(leakNotes){
        var _count=array_length(mission.leak.discoveries);
        if(_count>0)leak_demo_discovery_draw(mission.leak.discoveries[clamp(leakNotesPage,0,_count-1)],leak_media,true,leakNotesDeep);
        else {stage5_box(150,180,660,180,make_color_rgb(239,242,231));stage5_label("YOUR NASA FIELD NOTES",480,211,make_color_rgb(28,58,67));stage5_label("Inspect, seal, test, make oxygen and regulate heat to earn facts.",480,267,make_color_rgb(28,58,67));stage5_label("H / Escape returns to the cabin",480,316,make_color_rgb(28,58,67));}
    }else if(mission.leak.activeDiscovery!="")leak_demo_discovery_draw(mission.leak.activeDiscovery,leak_media,false,false);
    if(!leakNotes && mission.leak.activeDiscovery=="" && !mission.paused && is_undefined(mission.story))stage5_label("H NASA notes    M sound: "+(leak_audio.muted?"OFF":"ON"),480,525,make_color_rgb(211,226,214));
    draw_set_halign(fa_left);draw_set_color(c_white);
}
