ui_font=-1;leak_ui_font=-1;leak_media=[];leak_audio=undefined;leakNotes=false;leakNotesPage=0;leakNotesDeep=false;leakUseRelease=false;nativeRenderTest=false;nativeRenderFrame=0;nativeRenderCount=30;
mission=rh_new();
photoMoments=rh_photo_new();photoMissionSeed=mission.mission.seed;
window_set_caption("Red Horizon - Junior Astronaut Mission Trainer");
display_set_gui_size(960,540);
for(var _i=1;_i<=parameter_count();++_i)if(parameter_string(_i)=="--mission-test") {
    global.rh_checks=0;leak_challenge_tests();rh_photo_tests();rh_home_tests();rh_ending_task_tests();rh_hands_tests();rh_hands_solar_tests();rh_hands_survey_tests();rh_radiation_tests();rh_drill_conservation_tests();rh_flight_v3_tests();
    show_debug_message("MISSION TEST PASS: focused homecoming route, explicit startup difficulty, diverse tasks, manual leak challenge, solar, survey, conservation and flight acceptance");
    show_debug_message("NATIVE CAMPAIGN ASSERTIONS: "+string(global.rh_checks)+" FAILURES: 0");game_end();exit;
}
for(var _i=1;_i<=parameter_count();++_i)if(parameter_string(_i)=="--render-test")nativeRenderTest=true;
ui_font=font_add("Nunito.ttf",24,false,false,32,255);
if(ui_font<0)ui_font=font_add("DejaVuSans.ttf",24,false,false,32,255);

leak_ui_font=font_add("DejaVuSans.ttf",14,false,false,32,255);
leak_media=leak_demo_media_load();leak_audio=rh_leak_audio_new();
