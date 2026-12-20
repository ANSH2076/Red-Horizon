/// Loose Stage 8 model script. Add this complete file as one GML Code script.
/// Config is json_parse(src/data/stage08.json contents); no tuning is copied here.
function explore__copy(_value) {
    if (is_array(_value)) {
        var _array = [];
        for (var _i = 0; _i < array_length(_value); ++_i) array_push(_array, explore__copy(_value[_i]));
        return _array;
    }
    if (is_struct(_value)) {
        var _result = {};
        var _names = struct_get_names(_value);
        for (var _i = 0; _i < array_length(_names); ++_i) {
            var _key = _names[_i];
            struct_set(_result, _key, explore__copy(struct_get(_value, _key)));
        }
        return _result;
    }
    return _value;
}
function explore__get(_value, _key, _default = undefined) {
    return is_struct(_value) && struct_exists(_value, _key) ? struct_get(_value, _key) : _default;
}
function explore__finite(_value) {
    return (is_real(_value) || is_int64(_value)) && !is_nan(_value) && !is_infinity(_value);
}
function explore__point(_point) {
    return explore__finite(explore__get(_point, "x")) && explore__finite(explore__get(_point, "y"));
}
function explore__say(_state, _message) {
    _state.message = _message;
    _state.messageTime = _state.config.messageSeconds;
}
function explore_objects(_config) {
    return explore__copy(_config.objects);
}
function explore_create(_config, _resources = undefined, _flags = undefined) {
    if (!is_struct(_config)) throw "explore_create expects a parsed Stage 8 config struct";
    var _config_copy = explore__copy(_config);
    var _saved = explore__copy(_config_copy.initialResources);
    if (is_struct(_resources)) {
        var _keys = struct_get_names(_resources);
        for (var _i = 0; _i < array_length(_keys); ++_i) {
            var _key = _keys[_i];
            var _value = struct_get(_resources, _key);
            if (!explore__finite(_value) || _value < 0) throw "Invalid resource: " + _key;
            struct_set(_saved, _key, _value);
        }
    }
    var _saved_flags = is_struct(_flags) ? explore__copy(_flags) : {};
    _saved_flags.sampleCollected = false;
    _saved_flags.sampleSealed = false;
    _saved_flags.contaminationCleaned = false;
    _saved_flags.explorationComplete = false;
    _saved_flags.exploreLongRoute = false;
    _saved_flags.exploreManualRechargeUsed = false;
    return {
        config: _config_copy, objects: explore_objects(_config_copy), resources: _saved, flags: _saved_flags,
        paused: false, time: 0, prompt: undefined,
        message: "Mission 8: choose a drone survey, seal a Martian dust sample, then clear our Earth-origin tracer.",
        messageTime: _config_copy.messageSeconds, checkpoint: "exploration-start", complete: false,
        phase: "planning", route: undefined, surveyProgress: 0, sealProgress: 0,
        targets: [], shots: [], process: undefined, targetId: "shortRoute"
    };
}
function explore__choices(_state) {
    if (is_struct(_state.process)) return [];
    var _keys = ["facts"];
    if (_state.resources.battery < _state.config.charge.batteryCapacity) array_push(_keys, "charge");
    switch (_state.phase) {
        case "planning": array_push(_keys, "shortRoute", "longRoute"); break;
        case "sampling": array_push(_keys, "sample"); break;
        case "cleanup": array_push(_keys, "cleanup"); break;
        case "report": array_push(_keys, "exit"); break;
    }
    return _keys;
}
function explore__nearest(_state, _player) {
    if (!explore__point(_player)) return undefined;
    var _keys = explore__choices(_state);
    var _nearest = undefined;
    var _best = _state.config.interactionRadius + 1;
    for (var _i = 0; _i < array_length(_keys); ++_i) {
        var _key = _keys[_i];
        var _object = struct_get(_state.objects, _key);
        var _distance = point_distance(_player.x, _player.y, _object.x, _object.y);
        if (_distance <= _state.config.interactionRadius && _distance < _best) {
            _nearest = _key;
            _best = _distance;
        }
    }
    return _nearest;
}
function explore__cue(_state, _player) {
    var _key = explore__nearest(_state, _player);
    _state.prompt = undefined;
    if (!is_undefined(_key)) {
        var _object = struct_get(_state.objects, _key);
        var _label = _object.label;
        if (_key == "shortRoute" || _key == "longRoute") {
            var _route = struct_get(_state.config.routes, _key == "shortRoute" ? "short" : "long");
            _label = _route.label + ": " + string(_route.duration) + "s, " + string(_route.batteryCost) + " battery, +" + string(_route.scienceReward) + " science";
        }
        _state.prompt = { key: "E", label: _label, x: _object.x, y: _object.y };
    }
    if (is_struct(_state.process)) {
        switch (_state.process.kind) {
            case "charge": _state.targetId = "charge"; break;
            case "survey": _state.targetId = _state.route + "Route"; break;
            default: _state.targetId = "sample"; break;
        }
    } else {
        switch (_state.phase) {
            case "planning": _state.targetId = _state.resources.battery < _state.config.routes.short.batteryCost ? "charge" : "shortRoute"; break;
            case "sampling": _state.targetId = "sample"; break;
            case "cleanup": _state.targetId = "cleanup"; break;
            case "report": case "complete": _state.targetId = "exit"; break;
            default: _state.targetId = "shortRoute"; break;
        }
    }
}
function explore__clear(_state, _target) {
    if (!is_struct(_target) || !_target.active) return;
    _target.active = false;
    explore__say(_state, "Earth-origin tracer cleared. The sealed Martian dust stays safe.");
    var _remaining = 0;
    for (var _i = 0; _i < array_length(_state.targets); ++_i) if (_state.targets[_i].active) _remaining += 1;
    if (_remaining == 0 && !_state.flags.contaminationCleaned) {
        _state.flags.contaminationCleaned = true;
        _state.resources.scienceScore += _state.config.cleanup.scienceReward;
        _state.phase = "report";
        _state.checkpoint = "tracer-cleaned";
        explore__say(_state, "Tracer cleared! Take the sealed Martian dust sample to the report beacon.");
    }
}
function explore__finish(_state, _process) {
    _state.process = undefined;
    switch (_process.kind) {
        case "charge":
            _state.resources.battery = max(_state.resources.battery, _state.config.charge.batteryCapacity);
            explore__say(_state, "Drone battery ready. Choose a route when you are ready.");
            break;
        case "survey":
            _state.surveyProgress = 1;
            _state.resources.scienceScore += struct_get(_state.config.routes, _state.route).scienceReward;
            _state.phase = "sampling";
            _state.checkpoint = "survey-complete";
            explore__say(_state, "Survey complete! Visit the marked dust site to collect and seal one Martian sample.");
            break;
        case "seal":
            _state.sealProgress = 1;
            _state.flags.sampleSealed = true;
            _state.phase = "cleanup";
            _state.targets = explore__copy(_state.config.cleanup.targets);
            for (var _i = 0; _i < array_length(_state.targets); ++_i) {
                _state.targets[_i].radius = _state.config.cleanup.radius;
                _state.targets[_i].active = true;
            }
            _state.checkpoint = "sample-sealed";
            explore__say(_state, "Sample sealed. Our equipment spilled pretend purple Earth-origin tracer! Click each dot, or use E at the vacuum.");
            break;
    }
}
function explore_update(_state, _dt, _input = undefined, _player = undefined) {
    if (_state.paused || _state.complete || !explore__finite(_dt) || _dt <= 0) return _state;
    var _step = min(_dt, _state.config.maxFrameSeconds);
    _state.time += _step;
    _state.messageTime = max(0, _state.messageTime - _step);
    var _shots = [];
    for (var _i = 0; _i < array_length(_state.shots); ++_i) {
        var _shot = _state.shots[_i];
        _shot.life -= _step;
        if (_shot.life > 0) array_push(_shots, _shot);
    }
    _state.shots = _shots;
    if (is_struct(_state.process)) {
        var _process = _state.process;
        var _previous = _process.progress;
        _process.progress = min(1, _process.progress + _step / _process.duration);
        if (_process.progress > 1 - 0.0000000000000002220446049250313 * _process.duration) _process.progress = 1;
        if (_process.kind == "survey") {
            _state.surveyProgress = _process.progress;
            _state.resources.battery = max(0, _state.resources.battery - (_process.progress - _previous) * struct_get(_state.config.routes, _state.route).batteryCost);
        }
        if (_process.kind == "seal") _state.sealProgress = _process.progress;
        if (_process.progress >= 1) explore__finish(_state, _process);
    }
    if (_state.phase == "cleanup") {
        var _arena = _state.config.cleanup.arena;
        for (var _i = 0; _i < array_length(_state.targets); ++_i) {
            var _target = _state.targets[_i];
            if (!_target.active) continue;
            _target.x += _target.vx * _step;
            _target.y += _target.vy * _step;
            if (_target.x < _arena.left + _target.radius || _target.x > _arena.right - _target.radius) {
                _target.x = clamp(_target.x, _arena.left + _target.radius, _arena.right - _target.radius);
                _target.vx *= -1;
            }
            if (_target.y < _arena.top + _target.radius || _target.y > _arena.bottom - _target.radius) {
                _target.y = clamp(_target.y, _arena.top + _target.radius, _arena.bottom - _target.radius);
                _target.vy *= -1;
            }
        }
        var _aim = explore__get(_input, "aim");
        if (is_undefined(_aim)) _aim = { x: explore__get(_input, "targetX"), y: explore__get(_input, "targetY") };
        if (explore__get(_input, "shoot", false) && explore__point(_aim)) {
            array_push(_state.shots, { x: _aim.x, y: _aim.y, life: _state.config.cleanup.shotLife });
            var _hit = undefined;
            var _distance = infinity;
            for (var _i = 0; _i < array_length(_state.targets); ++_i) {
                var _target = _state.targets[_i];
                if (!_target.active) continue;
                var _d = point_distance(_target.x, _target.y, _aim.x, _aim.y);
                if (_d <= _target.radius && _d < _distance) { _hit = _target; _distance = _d; }
            }
            explore__clear(_state, _hit);
        }
    }
    explore__cue(_state, _player);
    return _state;
}
function explore_interact(_state, _player) {
    if (_state.paused || _state.complete || !explore__point(_player)) return { handled: false, action: undefined };
    var _action = explore__nearest(_state, _player);
    if (is_undefined(_action)) return { handled: false, action: undefined };
    var _config = _state.config;
    switch (_action) {
        case "facts":
            var _paragraph = "";
            for (var _i = 0; _i < array_length(_config.science.paragraphs); ++_i) _paragraph += (_i > 0 ? " " : "") + _config.science.paragraphs[_i];
            explore__say(_state, _paragraph);
            break;
        case "charge":
            var _powered = _state.resources.power >= _config.charge.powerCost;
            if (_powered) _state.resources.power -= _config.charge.powerCost;
            else _state.flags.exploreManualRechargeUsed = true;
            _state.process = { kind: "charge", progress: 0, duration: _powered ? _config.charge.poweredDuration : _config.charge.manualDuration };
            explore__say(_state, _powered ? "Charging the drone with base power. Watch the charge bar." : "Base power is too low. The crew cranks automatically: no supplies needed, but this takes longer.");
            break;
        case "shortRoute": case "longRoute":
            var _route_id = _action == "shortRoute" ? "short" : "long";
            var _route = struct_get(_config.routes, _route_id);
            if (_state.resources.battery < _route.batteryCost) {
                explore__say(_state, "This route needs " + string(_route.batteryCost) + " battery units. Visit the charger; a hand crank works without base power.");
                _state.targetId = "charge";
                return { handled: true, action: _action };
            }
            _state.route = _route_id;
            _state.flags.exploreLongRoute = _route_id == "long";
            _state.phase = "surveying";
            _state.process = { kind: "survey", progress: 0, duration: _route.duration };
            explore__say(_state, _route.label + " underway. The drone surveys automatically while its battery drains.");
            break;
        case "sample":
            _state.flags.sampleCollected = true;
            _state.phase = "sealing";
            _state.process = { kind: "seal", progress: 0, duration: _config.sample.duration };
            explore__say(_state, "Martian dust collected. The sample container is sealing automatically.");
            break;
        case "cleanup":
            var _nearest = undefined;
            var _distance = infinity;
            for (var _i = 0; _i < array_length(_state.targets); ++_i) {
                var _target = _state.targets[_i];
                if (!_target.active) continue;
                var _d = point_distance(_target.x, _target.y, _player.x, _player.y);
                if (_d < _distance) { _nearest = _target; _distance = _d; }
            }
            explore__clear(_state, _nearest);
            break;
        case "exit":
            _state.flags.explorationComplete = true;
            _state.phase = "complete";
            _state.complete = true;
            _state.checkpoint = "exploration-complete";
            _state.prompt = undefined;
            _state.targetId = "exit";
            explore__say(_state, "Exploration complete! A sealed Martian sample and a clean work area are ready for the base lab.");
            return { handled: true, action: _action };
    }
    explore__cue(_state, _player);
    return { handled: true, action: _action };
}
