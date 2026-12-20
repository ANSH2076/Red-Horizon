// Host-owned presentation controller. Keep outside mission checkpoints.
// tick=true skips world processing, including the dismissal frame.
function rh_photo_new() {
    return {seen:[],queue:[],active:undefined,sprites:array_create(5,-1),status:array_create(5,"unloaded"),seed:undefined};
}
function rh_photo_get(_value,_key,_fallback=undefined) {
    if(!is_struct(_value) || !variable_struct_exists(_value,_key))return _fallback;
    return variable_struct_get(_value,_key);
}
function rh_photo_moment(_index) {
    var _ids=["descent","solar","ice","explore","return"];
    var _files=["nasa-perseverance-landing.jpg","nasa-insight-dust.jpg","nasa-phoenix-ice.jpg","nasa-perseverance-sample.jpg","nasa-earth-apollo17.jpg"];
    var _facts=["Mars pulls with about 38% of Earth's gravity.","Dust on InSight's solar panels blocked sunlight and reduced its power.","Phoenix saw exposed ice disappear over four days on Mars.","Perseverance's rover selfie combines 57 pictures.","Apollo 17's crew photographed Earth on 7 December 1972."];
    var _credits=["NASA/JPL-Caltech","NASA/JPL-Caltech","NASA/JPL-Caltech/University of Arizona/Texas A&M University","NASA/JPL-Caltech/MSSS","NASA / Earth Science and Remote Sensing Unit, Johnson Space Center"];
    var _urls=["https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html","https://science.nasa.gov/photojournal/insights-final-selfie/","https://science.nasa.gov/photojournal/disappearing-ice/","https://science.nasa.gov/photojournal/perseverances-selfie-at-rochette/","https://svs.gsfc.nasa.gov/30613/"];
    var _records=["NSSDCA Mars Fact Sheet / Bulk parameters / surface gravity (mean)","PIA25287 / InSight final selfie / 2022-04-24","PIA10906 / Phoenix SSI / Sols 20 and 24","PIA24836 / WATSON / 2021-09-10 / Sol 198","AS17-148-22727 / NASA SVS 30613"];
    var _units=["m/s2 mean gravity; rounded Mars/Earth ratio","Qualitative dust and power context","Days in the source comparison","Images per selfie version","UTC calendar date"];
    return {index:_index,id:_ids[_index],file:_files[_index],fact:_facts[_index],credit:_credits[_index],sourceUrl:_urls[_index],recordId:_records[_index],units:_units[_index]};
}
function rh_photo_sprite(_controller,_index) {
    if(_index<0 || _index>=5)return -1;
    if(_controller.status[_index]!="unloaded")return _controller.sprites[_index];
    var _moment=rh_photo_moment(_index),_sprite=-1;
    if(file_exists(_moment.file))_sprite=sprite_add(_moment.file,1,false,false,0,0);
    if(_sprite>=0 && sprite_exists(_sprite)) {
        _controller.sprites[_index]=_sprite;_controller.status[_index]="loaded";
    } else {
        _controller.status[_index]="failed";
        show_debug_message("NASA PHOTO LOAD FAILED: "+_moment.file+"; source journal remains available.");
    }
    return _controller.sprites[_index];
}
function rh_photo_seen(_controller,_id) {
    for(var _i=0;_i<array_length(_controller.seen);++_i)if(_controller.seen[_i]==_id)return true;
    return false;
}
function rh_photo_history(_state,_phase) {
    var _history=rh_photo_get(_state.mission,"history",[]);
    for(var _i=0;_i<array_length(_history);++_i)if(_history[_i]==_phase)return true;
    return false;
}
function rh_photo_observe(_controller,_state) {
    var _seed=rh_photo_get(_state.mission,"seed",undefined);
    if(_state.phase=="title" || (!is_undefined(_controller.seed) && _controller.seed!=_seed)) {
        _controller.seen=[];_controller.queue=[];_controller.active=undefined;
    }
    _controller.seed=_seed;
    if(_state.phase=="title")return;
    var _flags=_state.mission.flags,_home=rh_photo_get(_state,"homecoming",undefined);
    var _lab=_state.phase=="homecoming" && rh_photo_get(_home,"phase","")=="lab-intro";
    var _earned=[rh_photo_get(rh_photo_get(_state,"flight",undefined),"completed",false) && _state.phase!="descent",
        rh_photo_history(_state,"radiation"),rh_photo_get(_flags,"shipSupplied",false),rh_photo_history(_state,"return"),
        _lab && rh_photo_get(_flags,"returnedToEarth",false)];
    for(var _i=0;_i<5;++_i) {
        var _moment=rh_photo_moment(_i);
        if(_earned[_i] && !rh_photo_seen(_controller,_moment.id)) {
            array_push(_controller.seen,_moment.id);array_push(_controller.queue,_i);
        }
    }
    if(!is_undefined(_controller.active) || array_length(_controller.queue)==0 || _state.paused
        || !is_undefined(_state.story) || rh_photo_get(_state,"credits",false)
        || is_struct(rh_photo_get(_state,"stationChallenge",undefined)))return;
    var _chapter=rh_photo_get(_state,"chapter",undefined);
    if(is_struct(rh_photo_get(_chapter,"repair",undefined)))return;
    if(_state.phase=="homecoming" && !_lab)return;
    var _index=_controller.queue[0];array_delete(_controller.queue,0,1);
    if(rh_photo_sprite(_controller,_index)>=0)_controller.active=rh_photo_moment(_index);
}
function rh_photo_tick(_controller,_state,_dt,_input) {
    rh_photo_observe(_controller,_state);
    if(is_undefined(_controller.active))return false;
    var _pointer=rh_photo_get(_input,"pointer",undefined),_click=rh_photo_get(_pointer,"pressed",false);
    var _x=rh_photo_get(_pointer,"x",-100),_y=rh_photo_get(_pointer,"y",-100);
    var _hit=_click && (point_in_rectangle(_x,_y,900,10,950,60) || point_in_rectangle(_x,_y,715,476,945,530));
    var _dismiss=rh_photo_get(_input,"interact",false) || rh_photo_get(_input,"close",false) || _hit;
    if(is_struct(_input)) {
        _input.interact=false;_input.close=false;
        if(is_struct(_pointer))_pointer.pressed=false;
    }
    if(_dismiss)_controller.active=undefined;
    return true;
}
function rh_photo_draw(_controller,_font) {
    if(is_undefined(_controller.active))return false;
    var _moment=_controller.active,_sprite=_controller.sprites[_moment.index];
    var _oldFont=draw_get_font(),_oldColor=draw_get_color(),_oldAlpha=draw_get_alpha(),_oldH=draw_get_halign(),_oldV=draw_get_valign();
    draw_set_alpha(1);draw_set_color(make_color_rgb(8,11,16));draw_rectangle(0,0,960,540,false);
    if(_sprite>=0 && sprite_exists(_sprite)) {
        var _w=sprite_get_width(_sprite),_h=sprite_get_height(_sprite),_scale=min(960/_w,436/_h);
        draw_sprite_ext(_sprite,0,(960-_w*_scale)/2,(436-_h*_scale)/2,_scale,_scale,0,c_white,1);
    }
    draw_set_font(_font);draw_set_halign(fa_center);draw_set_valign(fa_middle);draw_set_color(c_white);
    draw_text_ext(480,456,_moment.fact,26,920);
    draw_set_halign(fa_left);draw_text_transformed(18,491,_moment.sourceUrl,.35,.35,0);
    draw_text_transformed(18,514,_moment.credit,.48,.48,0);
    draw_set_color(make_color_rgb(24,36,45));draw_roundrect(900,10,950,60,false);
    draw_set_color(c_white);draw_set_halign(fa_center);draw_text(925,35,"X");
    draw_set_color(make_color_rgb(201,226,221));draw_roundrect(715,476,945,530,false);
    draw_set_color(make_color_rgb(19,32,42));draw_text_transformed(830,503,"Continue  E / Enter",.7,.7,0);
    draw_set_font(_oldFont);draw_set_color(_oldColor);draw_set_alpha(_oldAlpha);draw_set_halign(_oldH);draw_set_valign(_oldV);
    return true;
}
function rh_photo_cleanup(_controller) {
    for(var _i=0;_i<array_length(_controller.sprites);++_i) {
        var _sprite=_controller.sprites[_i];
        if(_sprite>=0 && sprite_exists(_sprite))sprite_delete(_sprite);
        _controller.sprites[_i]=-1;_controller.status[_i]="unloaded";
    }
    _controller.active=undefined;_controller.queue=[];
}
