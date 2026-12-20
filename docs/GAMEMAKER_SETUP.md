# GameMaker native project and VM setup

Checked on 2026-11-14 (UTC). The project is in **team design**. This setup adds only GameMaker's official blank GML Code project; Task must authorize gameplay implementation after the design questionnaires. Existing prototypes and the asset library remain separate.

## Project

Open `game/JuniorAstronautMissionTrainer/JuniorAstronautMissionTrainer.yyp` from your own registered workspace listed in `docs/WORKSPACES.md`.

The starter comes from the installed IDE's `x86_64/ProjectTemplates/new_blank/new_blank.yyz`. Only the project name, filenames, and room parent reference changed. The shared project tracks the `.yyp` and `rooms/Room1/Room1.yy`; GameMaker's local `.resource_order` file is ignored using its standard Git convention. `defaultScriptType: 0` selects GML Code. Room1 is the original empty 1366 × 768 room with a black background. There are no objects, scripts, events, imported art, NASA values, or gameplay rules.

**Inputs:** open the `.yyp`, then use Run when the environment checks below are resolved. **State:** one empty room; nothing changes during play. **Output:** an empty black room. **Manual verification:** check that the Asset Browser lists only Room1, inspect its empty Instances layer, and confirm that the project uses GML Code. Building this starter is an environment check, not approval to start gameplay work.

## Installed tools

| Component | Version / location |
| --- | --- |
| GameMaker LTS 2026 IDE | `2026.0.0.16`, `/opt/GameMaker-LTS2026/GameMaker` |
| Matching downloaded runtime | `2026.0.0.23` |
| Shared runtime, root owned and read-only to members | `/opt/ftl-dev/gamemaker-runtime/runtime-2026.0.0.23` |
| Steam Runtime Scout SDK | `/opt/steam-runtime` |

The IDE was obtained through [GameMaker's official LTS Ubuntu download](https://gamemaker.io/en/download/ubuntu/lts/GameMaker.zip). Its blank-template SHA-256 is `52739edc30f236420148dc866170884ff61d410d3be5b3110c8305cbf0979b45`.

The runtime `receipt.json` records official `gms.yoyogames.com` package URLs for the base, Linux x64 tools, Linux runner, and Opera GX modules. Only program/runtime files were shared. No account credentials, tokens, user profiles, or licenses were copied. Each desktop user keeps their own GameMaker preferences and signs in themselves if a later operation requests it. The test user's `unknownUser_unknownUserID` folder is a guest profile; it does not establish that an account is authenticated or licensed for exports.

The [Valve Steam Runtime Scout SDK archive](https://repo.steampowered.com/steamrt-images-scout/snapshots/latest-steam-client-general-availability/com.valvesoftware.SteamRuntime.Sdk-amd64,i386-scout-sysroot.tar.gz) was retrieved on 2026-11-14. The server reported last modification on 2026-10-21. Archive size: 706,668,346 bytes. SHA-256: `c1a3ff99348908e82e845d83a5a689f3e9b95c815ea896df9923d068b4c5c5cb`. It was downloaded first, its member paths checked, and extracted into `/opt/steam-runtime` as root-owned files. Two links in `/opt/ftl-dev/gamemaker-runtime/compat-libs` point to the SDK's x64 `libcrypto.so.1.0.0` and `libssl.so.1.0.0`. Only that narrow directory belongs in the GameMaker process's `LD_LIBRARY_PATH`; do not add the SDK's entire library directory or change system OpenSSL links.

The official runtime `bin/linux-post-install.sh` assumes ARM directories even in this x64-only download. Running it with Bash fixes the executable bits, then stops at the absent ARM directory. The equivalent x64 resource links were created under `bin/igor/linux/x64` for `ParticleImages`, `Shaders`, and `BuiltinFonts` (and the script's optional `FiltersAndEffects` link). `/bin/sh` was not changed.

Debian 13 is the installed VM OS. These checks demonstrate the observed behavior on this VM; they do not make it an officially supported GameMaker Ubuntu environment. Native prerequisites include the installed build SDK packages, Clang, FFmpeg, Mesa/OpenGL, Xvfb, PulseAudio, and FUSE support.

## Checks actually run

- The IDE launched as the `task` desktop user under an isolated Xvfb display with software OpenGL and logged `IDE Loaded`. It reached its welcome screen. The test process was then stopped; no member's desktop was captured.
- A template comparison verified that all three project files preserve the official template except the project-name substitutions. Resource paths resolve, GML Code is selected, and the single room has no instances or creation code.
- Direct Igor `linux Compile` using runtime `2026.0.0.23` succeeded as both the setup operator and the `task` user. Its asset summary reports one room and zero objects, scripts, sprites, and sounds. The result is a ZIP containing `assets/game.unx` and `assets/options.ini`.
- The first direct runner check found missing `libcrypto.so.1.0.0` and `libssl.so.1.0.0`. Debian's installed OpenSSL 3 does not supply those ABI versions. Steam Runtime Scout is installed separately for the runner's compatibility libraries; system libraries are not replaced or relinked.
- With the compatibility directory scoped through `LD_LIBRARY_PATH`, `ldd` found every runner dependency. The `task` user's native runner created an OpenGL window under isolated Xvfb/software rendering, loaded Room1, and logged `Entering main loop`. It ran for 12 seconds before an intentional timeout stopped it. This proves blank native startup; the actual RDP desktop and audible output were not tested.

### Repeat a blank native compilation

Run this from your own terminal after setting `PROJECT` to your workspace's absolute `.yyp` path. Outputs go to a fresh temporary directory, outside the source tree. These are ordinary shell variables, not shared machine configuration.

```bash
PROJECT="/absolute/path/to/your/workspace/game/JuniorAstronautMissionTrainer/JuniorAstronautMissionTrainer.yyp"
GM_RUNTIME="/opt/ftl-dev/gamemaker-runtime/runtime-2026.0.0.23"
GM_CHECK_DIR="$(mktemp -d /tmp/gamemaker-blank-check.XXXXXX)"
cd "$GM_CHECK_DIR"
"$GM_RUNTIME/bin/igor/linux/x64/Igor" \
  --runtimePath="$GM_RUNTIME" \
  --project="$PROJECT" --runtime=VM --config=Default \
  --cache="$GM_CHECK_DIR/cache" --temp="$GM_CHECK_DIR/temp" \
  --of="$GM_CHECK_DIR/JuniorAstronautMissionTrainer.zip" linux Compile
```

Use the compiler's success messages and the resulting archive to verify the check. Igor can emit a zero process status after an asset-compiler failure, so exit status alone is insufficient.

To repeat the direct Linux runner check after that compilation:

```bash
mkdir "$GM_CHECK_DIR/native-run"
cd "$GM_CHECK_DIR/native-run"
unzip -q "$GM_RUNTIME/linux/runner.zip"
unzip -q "$GM_CHECK_DIR/JuniorAstronautMissionTrainer.zip"
chmod +x runner
LD_LIBRARY_PATH="/opt/ftl-dev/gamemaker-runtime/compat-libs${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" \
  ./runner -game assets/game.unx
```

In a desktop session, expect the blank black room and close its window to end the check. The automated headless check prefixed the runner with `timeout --signal=TERM --kill-after=3s 12s xvfb-run -a env LIBGL_ALWAYS_SOFTWARE=1` and the same scoped library path. To make IDE Run inherit these compatibility libraries, the installed `/usr/local/bin/ftl-gamemaker` launcher sets this same path only for GameMaker and its child processes. Each member’s desktop shortcut uses that launcher, and each account’s runtime preferences point to the matching shared runtime. An interactive IDE Run-button check is still outstanding.

## VM follow-up owned by the administrator

The IDE's internal MQTT broker listened on `0.0.0.0:9001` and `[::]:9001`, then its own client tried `192.168.20.125:9001`. The collaborator firewall blocks that self-address connection. Its private-network rejection counter increased during a task-user connection test. Port 9001 is the only broker port observed; multi-instance allocation was not tested. Static IDE metadata includes `GetLocalIP`, but no supported host/port preference was identified.

A narrow exception now permits collaborator TCP only to this VM's own IPv4 addresses on port 9001. Non-loopback incoming connections to port 9001 are dropped. A controlled listener reproduced the blocked member self-connection before the change; afterward all five member UIDs could connect while a LAN connection from pvc remained blocked. The ordinary private-network restrictions remain in place. This fixes the observed self-connection path without exposing the broker over Tailscale or LAN. Multi-instance broker allocation and the interactive IDE workflow remain to be checked; a wider port range has not been opened.

The headless IDE check also logged PulseAudio access/device failures. Audio and the interactive RDP desktop workflow still need a check in each user's actual desktop session. The initial IDE download/package-manager warnings were first-run initialization messages; export entitlements and every target platform were not tested.
