rh_photo_cleanup(photoMoments);
if (ui_font>=0) font_delete(ui_font);

if(leak_ui_font>=0)font_delete(leak_ui_font);
leak_demo_media_free(leak_media);
if(is_struct(leak_audio))rh_leak_audio_free(leak_audio);
