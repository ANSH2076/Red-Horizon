/// Isolated physical plug reinsertion. Fictional coordinates; no live electrical work.
function rh_solar_connector_index(_c){for(var _i=0;_i<array_length(_c.connectors);++_i){var _site=_c.connectors[_i];if(_site.x==_c.x && _site.y==_c.y && !_site.repaired)return _i;}return -1;}
function rh_solar_board_open(_s){
    var _c=_s.chapter,_index=rh_solar_connector_index(_c);if(_index<0 || _c.mode!="active")return false;
    _c.repair={kind:"plug",id:_c.connectors[_index].id,plug:{x:320,y:340},socket:{x:650,y:260},held:false,target:undefined,message:"Grab the loose plug. The circuit is isolated."};return true;
}
function rh_solar_board_update(_s,_input,_dt=1/60){
    var _c=_s.chapter,_b=_c.repair;if(!is_struct(_b))return;
    var _p=variable_struct_exists(_input,"pointer")?_input.pointer:undefined,_click=is_struct(_p) && pocket_flag(_p,"pressed") && pocket_finite(_p.x) && pocket_finite(_p.y);
    if(pocket_flag(_input,"interact") || _click){
        if(!_b.held){if(_click && point_distance(_p.x,_p.y,_b.plug.x,_b.plug.y)>50){_b.message="Grab the loose plug first.";return;}_b.held=true;_b.message="Guide the plug into the open socket.";}
        else if(_click)_b.target={x:clamp(_p.x,180,780),y:clamp(_p.y,210,410)};
    }
    if(!_b.held || !pocket_finite(_dt) || _dt<=0)return;
    var _dx=sign(real(pocket_flag(_input,"right"))-real(pocket_flag(_input,"left"))),_dy=sign(real(pocket_flag(_input,"down"))-real(pocket_flag(_input,"up"))),_travel=260*min(_dt,.05);
    if(_dx!=0 || _dy!=0){var _len=sqrt(_dx*_dx+_dy*_dy);_b.target=undefined;_b.plug.x+=_dx/_len*_travel;_b.plug.y+=_dy/_len*_travel;}
    else if(is_struct(_b.target)){var _len=point_distance(_b.plug.x,_b.plug.y,_b.target.x,_b.target.y),_move=min(_len,_travel);if(_len>0){_b.plug.x+=(_b.target.x-_b.plug.x)/_len*_move;_b.plug.y+=(_b.target.y-_b.plug.y)/_len*_move;}if(_len<=_travel)_b.target=undefined;}
    _b.plug.x=clamp(_b.plug.x,180,780);_b.plug.y=clamp(_b.plug.y,210,410);
    if(point_distance(_b.plug.x,_b.plug.y,_b.socket.x,_b.socket.y)<=32){for(var _i=0;_i<array_length(_c.connectors);++_i)if(_c.connectors[_i].id==_b.id){_c.connectors[_i].repaired=true;_c.connectors[_i].matched=[true,true,true];}_c.repair=undefined;var _all=true;for(var _i=0;_i<array_length(_c.connectors);++_i)if(!_c.connectors[_i].repaired)_all=false;rh_flag_set(_s,"solarConnectorsRepaired",_all);}
}
function rh_solar_board_draw(_s,_font){
    var _b=_s.chapter.repair;draw_set_font(_font);draw_set_halign(fa_left);draw_set_valign(fa_top);draw_set_alpha(1);draw_clear(rh_color($101e2c));rh_box(145,115,670,325,$263b49);
    draw_set_halign(fa_center);rh_text(480,35,"Reconnect the isolated panel lead",$f4e9d0,.95);rh_text(480,96,"Training circuit isolated - no suit countdown",$abdace,.65);
    rh_box(_b.socket.x-45,_b.socket.y-30,90,60,$9cb7af);rh_box(_b.socket.x-28,_b.socket.y-18,56,36,$142d3b);rh_text(_b.socket.x,180,"OPEN SOCKET",$dce5cc,.65);
    draw_set_color(rh_color($d0ae78));draw_line_width(180,390,250,390,12);draw_line_width(250,390,_b.plug.x,_b.plug.y,12);rh_box(_b.plug.x-32,_b.plug.y-21,64,42,_b.held?$e6c78c:$a0b7b4);rh_box(_b.plug.x+25,_b.plug.y-13,18,26,$c6d5cb);
    rh_text(480,460,_b.message,$d4e0cf,.7);rh_text(480,503,"E grabs. Arrows guide. Or click the plug, then socket. R returns.",$c5d8cb,.55);draw_set_halign(fa_left);
}
