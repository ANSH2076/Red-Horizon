# Full mission release handoff

**Next candidate:** `red-horizon-story-20261115-r6` adds Kelvin's downloadable PNG certificate, attributed NASA artwork and louder browser sound to the complete R4/R5 campaign. Use [CERTIFICATE_R6_RELEASE.md](CERTIFICATE_R6_RELEASE.md) and `output/red-horizon-certificate-download-v3/deployment-request.json` for the exact readiness/hash gate and administrator command. The unchanged native archive and dedicated-domain support are preserved. Do not use a previous release's completed commands to install r6.

**Retained prepared R5:** [CERTIFICATE_R5_RELEASE.md](CERTIFICATE_R5_RELEASE.md) records the initial completion certificate and 106-check campaign proof. Its artifacts remain in `output/red-horizon-certificate-v3/`; those full-route checks are historical baseline evidence for R6, not a new full-route run. The pending R5 request is superseded only when R6 is ready.

**Retained prepared R4:** [LEAK_R4_RELEASE.md](LEAK_R4_RELEASE.md) records Ansh's integration and acceptance. Its artifacts remain in `output/red-horizon-leak-v3/`; R5 supersedes its pending publication request once ready. Preserve the R4 package and any already installed R4 release, while selecting the newest approved ready request for the live switch.

**Published on slot 3:** the homecoming revision `red-horizon-story-20261115-r3` is live at https://voiddevs3.brenism.com/. The administrator completed publication and archive refresh with exit 0, verified all 19 public manifest files and passed 29 trusted-HTTPS checks. Current resolves to `/var/www/voiddevs3/releases/red-horizon-story-20261115-r3/site`; index SHA256 is `693247b7617d3a635bcc060c3d288d478de1a60feb8cf6f4c145fdece78d6053`. The request `output/red-horizon-homecoming-v3/deployment-request.json` is fulfilled, with its receipt in `administrator-result.json` beside it. Do not rerun the immutable name.

The completed commands, ending/difficulty scope and acceptance are in [HOMECOMING_V3_RELEASE.md](HOMECOMING_V3_RELEASE.md). [Forgejo source and downloads](https://forgejo.brenism.com/void_devs/junior-astronaut-mission-trainer/releases/tag/red-horizon-story-20261115-r3) provide source `11c542623cf01497216e9fdde8c8a262dfcaf930`, browser ZIP, native YYZ and checksums. R1/r2 remain online in the slot-3 archive; main, slot 2 and slots 4 and 5 remain preserved. This receipt update changes documentation only.

The hands-on revision **`red-horizon-story-20261115-r2` is published on slot 3**. Its exact completed commands, administrator receipt and reduced-QA acceptance are in [HANDS_ON_V3_RELEASE.md](HANDS_ON_V3_RELEASE.md). The request `output/red-horizon-hands-on-v3/deployment-request.json` is fulfilled. Keep r1 and all earlier releases; do not rerun any of these immutable release names.

The story revision is **published on slot 3**. Its exact release, acceptance status and completed administrator procedure are in [STORY_V3_RELEASE.md](STORY_V3_RELEASE.md) and `output/red-horizon-story-v3/deployment-request.json`. Keep slot 2 and its archives intact. The slot-2 commands below are historical.

**Published:** `red-horizon-full-20261114-r2` is live at https://voiddevs2.brenism.com/. PVC completed the root-owned switch on 14 November 2026. Do not rerun this release name. See [RELEASES.md](RELEASES.md) for the exact source, hash and verification record. Commands below describe the completed procedure and future releases must use a new reviewed version.

The owner selected **https://voiddevs2.brenism.com/** for this increment. Keep **https://voiddevs.brenism.com/** unchanged. Larger later increments use voiddevs3, then the remaining reserved slots. This is a browser port with native GameMaker/GML source, not an official GameMaker browser export.

## Slot-2 hosting state at 14 November 2026 (historical)

Administrator receipt and independent public verification on 14 November 2026 confirmed:

- Main: `/var/www/voiddevs/current` points to `/var/www/voiddevs/releases/red-horizon-merged-20261114/site`.
- Slot 2: `/var/www/voiddevs2/current` points to `/var/www/voiddevs2/releases/red-horizon-full-20261114-r2/site`. Slots 3 through 5 retain their preparation pages.
- All five hostnames already use the existing VM140 Nginx backend on `127.0.0.1:8080`, existing gateway routing and HTTPS.
- All five HTTPS `/versions/` indexes are configured. The main archive has three playable versions and slot 2 has the full campaign; the other indexes are empty and ready.

The development session runs as `gamedev` (uid 1001), has no effective Linux capabilities, cannot write the root-owned hosting paths, and has `NoNewPrivileges=1`. Standard `/usr/local/bin` and `/usr/local/sbin` expose no approved deployment helper; no linked administrator environment or administrator thread is available through the current tools. The hosting administrator must execute the concrete commands below in an existing root session. No password, key, DNS change, new certificate, account reset or service creation is needed. Staging and `--check-only` do not mean the new release is live.

## Release acceptance gate

This handoff covers **all integrated stages**, including the pocket driller, exploration, contamination cleanup, return-to-Earth arrival and five-member credits. The last reviewable source before these final integrations is not the final publication artifact.

Read `output/red-horizon-full-v2/deployment-request.json` first. **Do not publish until `ready_for_publication` is `true`**, its `expected_index_sha256` matches the adjacent manifest and index, and the final browser evidence reaches Earth arrival and credits on those exact bytes. The release coordinator fills these fields after the final checks. Until then, the file is a concrete pending request, not acceptance.

Release name: `red-horizon-full-20261114-r2`. The administrator should return the publisher output, current symlink target, and public HTTPS index hash to Task. If the release name already exists, stop and use a new reviewed version rather than replacing it.

## Validate the finished build without publication

Run after the combined campaign's gameplay and browser acceptance. The development coordinator builds the final artifact with `python3 tools/build_red_horizon.py`; the administrator publishes those exact finished bytes without rebuilding at the switch.

```bash
cd /srv/gamedev/projects/task/junior-astronaut-mission-trainer
python3 tools/publish_red_horizon.py \
  --host voiddevs2.brenism.com \
  --site /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-full-v2/site \
  --manifest /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-full-v2/manifest.json \
  --version red-horizon-full-20261114-r2 \
  --check-only
```

The publisher accepts only the main hostname and the four exact reserved prototype hostnames. A selected hostname fixes its web root, releases, current pointer, health-check Host header, lock and metadata filename. The prototype slots write metadata such as `/var/lib/voiddevs/deployment-voiddevs2.json`; they do not overwrite the main `deployment.json`.

The validator checks the browser-port label, canonical manifest paths, exact file allowlist, byte counts and SHA256 hashes, no symlinks, a playable canvas/script, local script references, science JSON and no placeholder. It does not replace gameplay checks.

## Administrator: publish only to slot 2

Review the script and artifact, then run on VM140 as root:

```bash
python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/publish_red_horizon.py \
  --host voiddevs2.brenism.com \
  --site /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-full-v2/site \
  --manifest /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-full-v2/manifest.json \
  --version red-horizon-full-20261114-r2
```

The script takes the slot's release lock, creates a new immutable `releases/red-horizon-full-20261114-r2/site`, copies only manifest-listed public files, and validates the staged bytes again. Manifest and previous-release records stay beside `site`, outside the public game. An existing release name causes refusal instead of overwriting it.

The live pointer switches atomically. An exact HTML SHA256 check against the existing backend with `Host: voiddevs2.brenism.com` must pass; otherwise the previous pointer is restored automatically. A failed candidate remains available for inspection. The initial reserved preparation-page layout is recognized solely for safe preservation and rollback. No main-site paths are changed.

Only `Published ... on voiddevs2.brenism.com; backend verified` reports a successful switch. Then independently verify the public HTTPS bytes and play the full campaign in a fresh browser. Match the HTML hash with `output/red-horizon-full-v2/manifest.json`, check asset requests and console errors, and exercise pause, retry, story choices, member-stage handoffs, launch and credits. Do not call the public game verified until these checks run.

## Keep every playable version online

Follow [VERSION_ARCHIVE.md](VERSION_ARCHIVE.md) once for all five servers, then refresh the archives after each publication. The prepared tool never deletes or edits earlier game folders. It exposes only each release's public `site` directory; private adjacent manifests and metadata remain inaccessible.

Current prepared archive indexes and exact server snippets are in:

```text
/srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/version-archive/
```

The administrator installed the archive routes and verified all five HTTPS indexes plus 57 files across four playable archived versions. The development session independently checked the archived game index hashes. Future archive refreshes preserve earlier versions.

## Rollback without removing versions

Every new release has an adjacent private `previous-live.json` with the exact old target. In the existing root session, select the correct host and read that record before changing anything. If another release has since gone live, stop and review its own record rather than using an earlier handoff.

```bash
python3 - <<'PY'
import fcntl
import os
from pathlib import Path
import sys
from datetime import datetime, timezone
sys.path.insert(0, '/srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools')
import publish_red_horizon as release
if os.geteuid() != 0:
    raise SystemExit('Rollback requires the hosting root administrator')
dest = release.destination('voiddevs2.brenism.com')
expected = dest.releases / 'red-horizon-full-20261114-r2/site'
if dest.current.resolve(strict=True) != expected:
    raise SystemExit('Current release differs; review its own previous-live.json')
record = release.read_json(expected.parent / 'previous-live.json')
old = Path(record['target'])
release.no_symlinks(old)
if not old.is_dir() or not (old / 'index.html').is_file():
    raise SystemExit('Previous public directory is missing')
release.no_symlinks(dest.lock)
with dest.lock.open('a') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    if dest.current.resolve(strict=True) != expected:
        raise SystemExit('Current release changed while waiting for the lock')
    metadata = release.read_json(dest.metadata)
    metadata.update(current_release=record['version'], previous_release=expected.parent.name,
                    site_root=str(old), release=str(old), version=record['version'],
                    deployed_utc=datetime.now(timezone.utc).isoformat())
    release.switch(old, dest)
    try:
        release.write_json(dest.metadata, metadata)
    except Exception:
        release.switch(expected, dest)
        raise
print('Restored', old)
PY
```

Verify the restored host over HTTPS. Both game releases and any immutable archive aliases remain intact.
