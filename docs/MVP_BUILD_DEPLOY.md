# Lunar MVP build and deployment handoff

## Public browser release — now live

Play at https://voiddevs.brenism.com/. The owner authorized getting it hosted
anyhow, so a separate faithful browser port now ships the same mission rules,
messages, assets and NASA records. Native GML source is preserved. This is not
claimed to be an official GameMaker export; the official build tool below
still correctly requires its own authorization.

Both power routes, stars, journal/source controls, keyboard/mouse, retry,
independent visitor state and mobile layout pass real public-browser tests.
The public VPS route uses trusted HTTPS; all 22 served files match source.
A private Git bundle of browser source, tests and deployment scripts is saved
alongside this project's output as voiddevs-hosting-source.bundle.


Task authorized this bounded GameMaker/GML MVP on 2026-11-14; see [the agreed scope](design/task-mvp.md). Use Task's registered checkout. These tools build and stage files locally. They do not connect to PVC, change authentication, configure a server, or publish a release.

## Build and verify

From the repository root:

```bash
python3 tools/prepare_lunar_mvp.py
python3 tools/build_lunar_mvp.py --test
python3 -m unittest discover -s tests -v
```

The build tool uses the official Igor in `/opt/ftl-dev/gamemaker-runtime/runtime-2026.0.0.23` and `game/JuniorAstronautMissionTrainer/JuniorAstronautMissionTrainer.yyp`. Override these only with explicit `--runtime` and `--project` paths. Native builds invoke `linux Compile` with VM/Default. Every invocation gets fresh temporary cache/build directories and its own persistent `output/lunar-mvp/builds/<timestamp>-<target>-<suffix>/` directory. Generated output is ignored by Git. Source assets and other member folders remain in place.

Igor sometimes returns status zero after compiler failure. The wrapper checks the log and a fresh, readable distribution ZIP containing nonempty `assets/game.unx`. It searches the fresh working directory because Igor may place the distribution in `temp/output/<project>/` despite an explicit `--of` filename. A raw compiler file named `.zip` is not accepted as a distribution archive. Build logs remain available on failure; a `build.json` record is written only after all requested verification passes.

`--test` extracts the official Linux runner and game ZIP into a temporary directory, then runs `xvfb-run -a runner -game assets/game.unx --mission-test`. It requires a zero runner exit status, no recognized fatal error, and `MISSION TEST PASS`. The scoped environment uses `LD_LIBRARY_PATH=/opt/ftl-dev/gamemaker-runtime/compat-libs`, `LIBGL_ALWAYS_SOFTWARE=1`, and `ALSOFT_DRIVERS=null`. No machine environment or account setting is changed. Compilation times out after 180 seconds and mission checks after 45 seconds; `--timeout` and `--test-timeout` explicitly override these. Timed-out process groups are stopped. Native verification exercises GML behavior; browser rendering and input still need manual checks.

## Official browser export

```bash
python3 tools/build_lunar_mvp.py --target web
```

This invokes official `operagx Package` with `--packagetype=OperaGXPackage_Zip`. It requires a valid web ZIP and checks its HTML entry point and local HTML asset references. It never substitutes a hand-written browser game or runtime for the GML project.

**Current blocker, verified 2026-11-14:** the installed profile cannot execute this export. Igor reports `Permission Error : Unable to obtain permission to execute` with reason `00000284`; the wrapper returns failure and retains `compile.log`. The administrator must supply an approved, licensed export environment or the resulting official export ZIP. If the administrator explicitly provides a permitted GameMaker user-folder path, pass it with `--user-folder /explicit/approved/profile`. This maps to Igor's supported `--user` option. The tool does not search profiles, read account files itself, request tokens, alter licenses, or bypass permission checks. It does not print profile contents.

## Stage an export for review

After an authorized export is available:

```bash
python3 tools/package_lunar_web.py /explicit/path/to/official-export.zip \
  --version lunar-mvp-20261114-01 \
  --include-doc docs/PROJECT_BRIEF.md \
  --include-doc docs/design/task-mvp.md
```

The input can also be the official export folder. The tool normalizes a single nested entry folder, verifies a nonempty `index.html`, requires JavaScript, and checks HTML `src`, `poster`, and stylesheet/icon `link` references. Archives with unsafe paths, duplicate paths, symlinks, special files, more than 10,000 entries, or over 1 GiB unpacked are rejected. Export folders also reject symlinks and special files. Missing local referenced assets fail packaging. External HTML references are listed in the manifest for review. Runtime-generated URLs inside JavaScript and CSS are checked by the browser smoke test, not by this static validator. The operator remains responsible for supplying an official export; a generic ZIP has no cryptographic proof of its origin.

Outputs appear in `output/lunar-mvp/releases/<version>/`:

- `site/`: the complete selected web export, ready for static serving.
- `lunar-mvp-<version>.zip`: the same site with `index.html` at archive root.
- `manifest.json`: UTC timestamp, source name, sizes and SHA-256 checksums for every site file, and archive checksum.
- `documentation/`: explicitly selected supporting documents, if provided.

A release name is never overwritten. Use a new version for a new artifact. Keep the exported science credits/data and transferred CC0 license records with the release; add their actual files using repeated `--include-doc` arguments when handing off supporting documentation. Only site files are included in the deployable ZIP. Supporting documentation and the manifest travel alongside it.

## Deployment destination and rollback

The public name selected by the owner is `voiddevs.brenism.com`. The hosting administrator has prepared Nginx on this same dev VM (`192.168.20.125:8080`), with the web root `/var/www/voiddevs/current` pointing into versioned releases under `/var/www/voiddevs/releases/`. Public DNS and the exact VPS/Gateway route are configured; trusted HTTPS is verified. The remaining browser-publication input is the approved official GameMaker export. See [the hosting destination](HOSTING_DESTINATION.md). Task produces the staged export; the administrator verifies and switches the release. No infrastructure credential belongs in this repository.

The operator should unpack the staged site into a **new versioned release directory**, compare its files against `manifest.json`, and test that directory before switching the approved site's current-release pointer or server root. Preserve the prior release and the current server configuration first. A rollback restores that pointer/root and prior configuration. Do not overwrite an existing site's files in place. Source code and release documentation should remain available to the team separately from the public static root.

The following Nginx fragment is a review example only. Replace `APPROVED_RELEASE_SITE_PATH`, fit it into the operator's existing TLS/proxy configuration, and validate with `nginx -t` before any approved reload. This is not an instruction to install or start Nginx.

```nginx
server {
    # Existing operator-managed listen/TLS configuration belongs here.
    server_name voiddevs.brenism.com;
    root APPROVED_RELEASE_SITE_PATH;
    index index.html;
    include /etc/nginx/mime.types;

    location = /index.html {
        add_header Cache-Control "no-store";
        try_files $uri =404;
    }
    location ~ \.wasm$ {
        types { application/wasm wasm; }
        add_header Cache-Control "no-cache";
        try_files $uri =404;
    }
    location ~ \.(js|mjs)$ {
        types { application/javascript js mjs; }
        add_header Cache-Control "no-cache";
        try_files $uri =404;
    }
    location / {
        add_header Cache-Control "no-cache";
        try_files $uri $uri/ =404;
    }
}
```

Keep missing assets as 404 responses; an HTML fallback for a missing `.wasm` or `.js` masks a broken export. Revalidation is intentional because GameMaker export filenames can be reused between releases. Check any export-created service worker and its update behavior during rollout. If the actual export requires cross-origin isolation/`SharedArrayBuffer`, configure the required COOP/COEP headers with the operator and check every external dependency before publication; this has not been established without a working export.

## Manual verification members can repeat

### Gameplay in plain language

**Inputs:** click an action or a labelled object; use `1`, `2`, `3` to change rooms, `Tab` to select an action, and `Enter`/`E` to use it. `F` opens the NASA journal and `Escape` closes it. Reading and room navigation do not spend mission resources.

**State changes:** landing starts the handover. Inspecting the habitat reveals the air-system power fault. Sharing lab power restores oxygen generation and pauses research; using a reserve keeps research available and spends one reserve. Repairing the solar link restores normal power. Air/supplies checks and a simulated Earth reply unlock the outgoing crew's departure. Optional research and leaving two reserve packs earn the extra stars. Retry creates a fresh mission.

**Outputs:** the four status cards, checklist, and mission message show what changed and why. Air values are invented status points, not measured oxygen percentages. The journal separates NASA facts from game rules and provides source links. The base and its repair sequence are fictional. There is no lethal countdown or live NASA telemetry.

**Try it:** press Enter to land, meet Mira, inspect the air system, and share lab power. Notice that research pauses. Go to the landing pad (`1`), repair solar and send an update. Finish the habitat checks (`2`), save the lab research (`3`), then return to Mira and depart. Retry and choose the reserve instead; research can now finish before solar repair, but one reserve is spent. Refill it after restoring solar power to earn all three stars. This is a short MVP slice, not the complete planned 30–60-minute experience.

### Build and hosting

**Inputs:** an official runtime and the `.yyp` project for a build; an authorized GameMaker web export and release name for packaging. **State changes:** fresh temporary build files and a new ignored output directory; staging adds a new versioned release directory. **Outputs:** build logs, a verified archive, mission-test log when requested, and a package manifest. No gameplay source change or live server update is performed by these tools.

For the native build, open the output archive and confirm `assets/game.unx`, then read `mission-test.log` for `MISSION TEST PASS`. Play from GameMaker's normal Run workflow to inspect text and mouse/keyboard interactions visually.

For an authorized web export, serve the staged `site/` using the operator's approved static server or a local `python3 -m http.server --bind 127.0.0.1 --directory <site-path>` during a supervised check. Open it in a desktop browser. Confirm all assets load, `.wasm` uses `application/wasm`, JavaScript has a JavaScript MIME type, and the console has no startup error. Restore cabin air through each resource-choice path, complete the checks and outgoing-crew departure, inspect the three-star result, and retry. Reading time must not consume resources. Check the credits/science labels, focus/keyboard controls, and readable text at the supported desktop size. Inspect the Network panel after a new release to confirm it loads the new game, then confirm a deliberately missing asset returns 404.

## Checks recorded for these tools

On 2026-11-14, `python3 -m unittest discover -s tests -v` passed seven tests: normal nested export/checksums and overwrite refusal, archive traversal, ZIP symlinks, folder symlinks, missing HTML assets, references escaping the export, and Igor zero-status failure handling. The official web build command was also run and failed clearly on the permission blocker described above. No browser export, public deployment, server change, or PVC connection was completed by these tools at that point. The coordinating agent records the final native build/mission result after the GML work is integrated.

Final integrated native verification on 2026-11-14 passed official Igor compilation and the GML mission tests. The reviewer found an early-research path that weakened the power trade-off; a failing regression test reproduced it, the model now requires the air decision first, and the test passes. Real X11 keyboard/mouse smoke runs completed both choices with three stars, exercised retry and the NASA journal, and captured the resulting screens. The bundled DejaVu font and line spacing were corrected after visual inspection. Source/resource paths, included files, Python syntax, packaging tests, and whitespace checks also passed. The isolated headless runtime reports unavailable PulseAudio; audible output was not verified. Browser runtime, browser font loading, HTTPS, and public hosting remain unverified until an authorized export and PVC route are available.

The native smoke helper can reproduce those UI checks after extracting the official runner and verified native archive into one directory:

```bash
python3 tools/smoke_lunar_native.py /absolute/native-run-directory \
  --sequence Return,Return,Return,Return,1,Return,Return,2,Return,Return,3,Return,wait:3,1,Return,Return,shot:result
```

It sends actual X11 input on its own isolated Xvfb display and writes screenshots and `runner.log` under the ignored output directory. The trace must contain `UI RESULT: stars=3`; inspect the screenshots as well. This does not verify a browser export.
