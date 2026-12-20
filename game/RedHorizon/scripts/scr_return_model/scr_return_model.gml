/// Loose return model script. Add this complete file as one GML Code script.
/// Config is json_parse(src/data/return.json contents); tuning stays in that JSON.
function return__copy(_value) {
    if (is_array(_value)) {
        var _array = [];
        for (var _i = 0; _i < array_length(_value); ++_i) array_push(_array, return__copy(_value[_i]));
        return _array;
    }
    if (is_struct(_value)) {
        var _result = {};
        var _names = struct_get_names(_value);
        for (var _i = 0; _i < array_length(_names); ++_i) {
            var _key = _names[_i];
            struct_set(_result, _key, return__copy(struct_get(_value, _key)));
        }
        return _result;
    }
    return _value;
}
function return__get(_value, _key, _default = undefined) {
    return is_struct(_value) && struct_exists(_value, _key) ? struct_get(_value, _key) : _default;
}
function return__finite(_value) {
    return (is_real(_value) || is_int64(_value)) && !is_nan(_value) && !is_infinity(_value);
}
function return__flag(_state, _key) {
    return return__get(_state.flags, _key, false);
}
function return__say(_state, _message) {
    _state.message = _message;
    _state.messageTime = _state.config.messageSeconds;
}
function return__containment(_state) {
    return return__flag(_state, "sampleCollected") && !return__flag(_state, "sampleSealed") && !return__flag(_state, "returnSampleContained");
}
function return_objects(_config) {
    return {
        weather: { id: "weather", label: "Check departure weather", x: 185, y: 185, radius: _config.interactionRadius },
        supplies: { id: "supplies", label: "Prepare return supplies", x: 475, y: 345, radius: _config.interactionRadius },
        crew: { id: "crew", label: "Prepare the crew", x: 720, y: 185, radius: _config.interactionRadius },
        lander: { id: "lander", label: "Launch for Earth", x: 825, y: 425, radius: _config.interactionRadius },
        facts: { id: "facts", label: "Why this matters", x: 120, y: 400, radius: _config.interactionRadius }
    };
}
function return__readiness(_state) {
    var _supplies = true;
    var _keys = struct_get_names(_state.requirements);
    for (var _i = 0; _i < array_length(_keys); ++_i) {
        var _key = _keys[_i];
        if (struct_get(_state.resources, _key) < struct_get(_state.requirements, _key)) _supplies = false;
    }
    _state.readiness = {
        weather: return__flag(_state, "returnWeatherCleared"), supplies: _supplies,
        crew: return__flag(_state, "returnCrewServiced") && _state.resources.crewHealth >= _state.config.minimumCrewHealth && !return__containment(_state)
    };
    _state.flags.returnSuppliesReady = _state.readiness.supplies;
    _state.flags.returnCrewReady = _state.readiness.crew;
    _state.targetId = "lander";
    if (!_state.readiness.crew) _state.targetId = "crew";
    if (!_state.readiness.supplies) _state.targetId = "supplies";
    if (!_state.readiness.weather) _state.targetId = "weather";
    if (is_struct(_state.process)) _state.targetId = _state.process.kind;
}
function return_create(_config, _resources = undefined, _flags = undefined) {
    if (!is_struct(_config)) throw "return_create expects a parsed return config struct";
    var _saved_config = return__copy(_config);
    var _saved = return__copy(_saved_config.defaults);
    if (is_struct(_resources)) {
        var _keys = struct_get_names(_resources);
        for (var _i = 0; _i < array_length(_keys); ++_i) {
            var _key = _keys[_i];
            struct_set(_saved, _key, return__copy(struct_get(_resources, _key)));
        }
    }
    var _all_keys = struct_get_names(_saved);
    for (var _i = 0; _i < array_length(_all_keys); ++_i) {
        var _key = _all_keys[_i];
        var _value = struct_get(_saved, _key);
        if (!return__finite(_value) || _value < 0) throw "Invalid resource " + _key + ": expected a finite nonnegative number";
    }
    var _saved_flags = is_struct(_flags) ? return__copy(_flags) : {};
    var _requirements = return__copy(_saved_config.requiredSupplies);
    var _consequence_keys = struct_get_names(_saved_config.consequences);
    for (var _i = 0; _i < array_length(_consequence_keys); ++_i) {
        var _flag = _consequence_keys[_i];
        if (!return__get(_saved_flags, _flag, false)) continue;
        var _increases = struct_get(_saved_config.consequences, _flag);
        var _keys = struct_get_names(_increases);
        for (var _j = 0; _j < array_length(_keys); ++_j) {
            var _key = _keys[_j];
            struct_set(_requirements, _key, struct_get(_requirements, _key) + struct_get(_increases, _key));
        }
    }
    var _arrived = return__get(_saved_flags, "returnedToEarth", false);
    var _launched = return__get(_saved_flags, "returnLaunched", false);
    var _state = {
        config: _saved_config, objects: return_objects(_saved_config), resources: _saved, flags: _saved_flags,
        paused: false, time: 0, prompt: undefined,
        message: "Prepare weather, supplies, and crew. The return cache is finite; using it takes time.",
        messageTime: _saved_config.messageSeconds, checkpoint: "return:arrival",
        complete: _arrived, phase: (_arrived ? "arrived" : (_launched ? "cruise" : "preflight")),
        weatherProgress: return__get(_saved_flags, "returnWeatherCleared", false) ? 1 : 0,
        departureProgress: _arrived || _launched ? 1 : 0, journeyProgress: _arrived ? 1 : 0,
        process: undefined, readiness: {}, targetId: "weather", requirements: _requirements,
        reserveSupplies: return__copy(_saved_config.cachedSupplies), reserveUsed: {}, serviceTime: 0,
        facts: return__copy(_saved_config.facts)
    };
    return__readiness(_state);
    return _state;
}
function return__nearest(_state, _player) {
    if (!return__finite(return__get(_player, "x")) || !return__finite(return__get(_player, "y"))) return undefined;
    var _keys = ["weather", "supplies", "crew", "lander", "facts"];
    for (var _i = 0; _i < array_length(_keys); ++_i) {
        var _object = struct_get(_state.objects, _keys[_i]);
        if (point_distance(_player.x, _player.y, _object.x, _object.y) <= _object.radius) return _object;
    }
    return undefined;
}
function return__start(_state, _kind, _duration, _message) {
    _state.process = { kind: _kind, progress: 0, duration: _duration };
    _state.prompt = undefined;
    _state.targetId = _kind;
    return__say(_state, _message);
}
function return__finish(_state) {
    var _process = _state.process;
    switch (_process.kind) {
        case "weather":
            _state.flags.returnWeatherCleared = true;
            _state.weatherProgress = 1;
            return__say(_state, "Weather window confirmed. The departure route is ready.");
            break;
        case "supplies":
            var _keys = struct_get_names(_process.transfer);
            for (var _i = 0; _i < array_length(_keys); ++_i) {
                var _key = _keys[_i];
                var _amount = struct_get(_process.transfer, _key);
                struct_set(_state.resources, _key, struct_get(_state.resources, _key) + _amount);
                struct_set(_state.reserveSupplies, _key, struct_get(_state.reserveSupplies, _key) - _amount);
                struct_set(_state.reserveUsed, _key, return__get(_state.reserveUsed, _key, 0) + _amount);
            }
            _state.flags.returnReserveUsed = true;
            _state.flags.returnSuppliesLoaded = true;
            return__say(_state, "The crew loaded only the missing supplies from the finite return cache. Less surplus remains for home.");
            break;
        case "crew":
            _state.resources.crewHealth = max(_state.resources.crewHealth, _state.config.minimumCrewHealth);
            _state.flags.returnCrewServiced = true;
            if (_process.containSample) _state.flags.returnSampleContained = true;
            return__say(_state, _process.containSample ? "Crew rested and double-bagged the unsealed sample. Earlier contamination history stays in the mission record." : "Crew rest and safety service complete. Everyone is ready for the return.");
            break;
    }
    _state.checkpoint = "return:" + _process.kind;
    _state.process = undefined;
    return__readiness(_state);
}
function return_update(_state, _dt, _input = undefined, _player = undefined) {
    // Movement and E-key edges belong to the parent controller; no key must be held.
    if (_state.paused || _state.complete || !return__finite(_dt) || _dt <= 0) return _state;
    var _step = min(_dt, _state.config.maxStepSeconds);
    _state.time += _step;
    _state.messageTime = max(0, _state.messageTime - _step);
    switch (_state.phase) {
        case "preflight":
            if (is_struct(_state.process)) {
                _state.serviceTime += _step;
                _state.process.progress = min(1, _state.process.progress + _step / _state.process.duration);
                if (_state.process.kind == "weather") _state.weatherProgress = _state.process.progress;
                if (_state.process.progress >= 1 - 0.0000000000000002220446049250313 * 100) return__finish(_state);
            }
            return__readiness(_state);
            var _object = is_struct(_state.process) ? undefined : return__nearest(_state, _player);
            _state.prompt = is_struct(_object) ? { key: "E", label: _object.label, x: _object.x, y: _object.y } : undefined;
            break;
        case "departing":
            _state.prompt = undefined;
            _state.departureProgress = min(1, _state.departureProgress + _step / _state.config.durations.departure);
            if (_state.departureProgress >= 1 - 0.0000000000000002220446049250313 * 100) {
                _state.departureProgress = 1;
                _state.phase = "cruise";
                return__say(_state, "Ascent complete. Months pass on our imagined journey, shown here in seconds.");
            }
            break;
        case "cruise":
            _state.journeyProgress = min(1, _state.journeyProgress + _step / _state.config.durations.journey);
            if (_state.journeyProgress >= 1 - 0.0000000000000002220446049250313 * 100) {
                _state.journeyProgress = 1;
                _state.phase = "arrived";
                _state.complete = true;
                _state.flags.returnedToEarth = true;
                _state.checkpoint = "return:earth-arrival";
                return__say(_state, "Earth arrival! The whole team brought the mission home.");
            }
            break;
    }
    return _state;
}
function return_interact(_state, _player) {
    if (_state.paused || _state.complete || _state.phase != "preflight") return { handled: false, action: undefined };
    var _object = return__nearest(_state, _player);
    if (!is_struct(_object)) return { handled: false, action: undefined };
    if (is_struct(_state.process)) {
        return__say(_state, "The crew is working. Watch the progress indicator; there is no need to press E again.");
        return { handled: true, action: "busy" };
    }
    return__readiness(_state);
    var _kind = _object.id;
    var _config = _state.config;
    switch (_kind) {
        case "facts":
            var _text = "";
            for (var _i = 0; _i < array_length(_config.facts); ++_i) _text += (_i > 0 ? " " : "") + _config.facts[_i].text;
            return__say(_state, _text);
            break;
        case "weather":
            if (_state.readiness.weather) return__say(_state, "The departure weather window is already confirmed.");
            else {
                var _duration = return__flag(_state, "stormCleared") ? _config.durations.stormCleared : (return__flag(_state, "dustStormWarning") ? _config.durations.stormWarning : _config.durations.weather);
                return__start(_state, _kind, _duration, return__flag(_state, "dustStormWarning") && !return__flag(_state, "stormCleared") ? "The earlier dust-storm warning means a longer weather-window wait. The crew will check automatically." : "Checking a safe weather window. The crew will finish this check automatically.");
            }
            break;
        case "supplies":
            if (_state.readiness.supplies) return__say(_state, "Your carried supplies already cover the return. The finite cache stays untouched.");
            else {
                var _transfer = {};
                var _keys = struct_get_names(_state.requirements);
                for (var _i = 0; _i < array_length(_keys); ++_i) {
                    var _key = _keys[_i];
                    var _amount = min(max(0, struct_get(_state.requirements, _key) - struct_get(_state.resources, _key)), struct_get(_state.reserveSupplies, _key));
                    struct_set(_transfer, _key, _amount);
                }
                return__start(_state, _kind, _config.durations.supplies, "Loading missing supplies from the finite cached return reserve takes time and reduces surplus. Earlier greenhouse and power damage can require more.");
                _state.process.transfer = _transfer;
            }
            break;
        case "crew":
            if (_state.readiness.crew) return__say(_state, "The crew is healthy and the sample containment check is ready.");
            else {
                var _contain = return__containment(_state);
                var _duration = _config.durations.crew + (_state.resources.crewHealth < _config.minimumCrewHealth ? _config.durations.restExtra : 0) + (_contain ? _config.durations.sampleExtra : 0);
                return__start(_state, _kind, _duration, _contain ? "The crew is resting and double-bagging the unsealed sample. Containment adds service time." : "The crew is resting and completing safety service. Health will recover when this finishes.");
                _state.process.containSample = _contain;
            }
            break;
        case "lander":
            if (!_state.readiness.weather || !_state.readiness.supplies || !_state.readiness.crew) {
                return__say(_state, "Departure needs a confirmed weather window, enough return supplies, and a ready crew. Follow the next station marker.");
                return { handled: true, action: "blocked" };
            }
            var _keys = struct_get_names(_state.requirements);
            for (var _i = 0; _i < array_length(_keys); ++_i) {
                var _key = _keys[_i];
                struct_set(_state.resources, _key, struct_get(_state.resources, _key) - struct_get(_state.requirements, _key));
            }
            _state.flags.returnLaunched = true;
            _state.phase = "departing";
            _state.checkpoint = "return:launch";
            _state.prompt = undefined;
            _state.endingSummary = {
                resourcesRemaining: return__copy(_state.resources), cacheRemaining: return__copy(_state.reserveSupplies),
                reserveUsed: return__copy(_state.reserveUsed), serviceTime: _state.serviceTime,
                greenhouseDamaged: return__flag(_state, "greenhouseDamaged"), powerShortage: return__flag(_state, "powerShortage")
            };
            return__say(_state, "Return supplies committed once. Lifting off! This 45-second journey is compressed fiction; real Mars travel takes months.");
            return { handled: true, action: "launch" };
    }
    return { handled: true, action: _kind };
}
