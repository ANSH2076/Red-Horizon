# Downloadable certificate and louder sound

Candidate `red-horizon-story-20261115-r6` targets https://voiddevs3.brenism.com/. Output: `output/red-horizon-certificate-download-v3/`. It includes the complete prepared R4/R5 campaign plus Kelvin's approved delta `41d8d91b4f2de69e1c26bcae32257180069e4d0b`. Dedicated-domain support from `15d1d13` is preserved. No native project, gameplay rule or chapter was changed.

## Inputs, state and visible result

- **Download certificate** saves a real 2400 × 1700 PNG with the earned stars, message, original smiling astronaut and NASA's unchanged official insignia. It uses local SVG/Canvas, collects no personal data and needs no network or additional library.
- The button disables during export. Success gives a download confirmation; failure leaves a retryable action. Temporary image URLs are released. The popup and PNG identify a game achievement inspired by NASA science.
- Initial focus moves to the heading. Tab reaches the actions, the dialog scrolls on small displays, and Escape/close returns focus to the ending. Mission scoring, one-time presentation and reopening remain owned by the existing R5 binding.
- Mission output gain increases from 0.55 to 0.85; Stage 5 output increases from 1.0 to 1.5. Existing mute, background, pause and cue deduplication remain in place. Native sound and implementation remain unchanged.

Manual check: finish the mission, confirm the displayed rating, download/open the PNG, compare its stars/art/message, then close/reopen the popup and test shared mute. At a narrow width, read from the heading and reach Download by scrolling or Tab. An export failure must allow Retry without changing mission data.

## Attribution and proof

The official SVG source, SHA256, credit, retrieval date, record ID, units and interpretation are retained in `web/red-horizon/data/certificate-art-source.json`. The new file is a strict citation-compiler input, so regeneration preserves the NASA asset and brand reference automatically. The canonical ledger now has **213 records, 172 URLs and zero uncovered URLs**; six historical metadata omissions remain explicit. This fictional game achievement is not a NASA-issued qualification.

Task applied the exact committed component/art/data files and checked/applied the narrow patch. Rebuilt HTML SHA256 matches Kelvin's accepted artifact: `0005e7ed239c44d527edb55f504f187e11cbba604d9960513f7ae6a129224207`. After canonical citation regeneration, the only public-file difference is the expanded `CITATIONS.md`; the HTML and other 25 public files remain identical.

Kelvin's **42 focused browser checks** are preserved unchanged in `certificate-checks/`, including real PNG downloads for all three ratings, image dimensions and NASA pixels, 390/728px touch layouts, focus/Escape/reopen/failure recovery, actual bundled-game startup and mute/gain behavior. They report zero browser errors. Task also ran the three certificate rule checks and 24 existing audio checks. Audio graph evidence measured certificate peak 0.036411 versus 0.023560 previously, zero tail after 0.5 seconds and zero muted output; the louder oxygen cue peak was 0.139274 with zero muted output. Physical speaker loudness is unmeasured.

**No new long campaign run is claimed.** The earlier R5 106-check route is historical baseline evidence under `campaign-baseline/`. Task hash-checked 50 unchanged gameplay/dependency sources against that baseline. Current `browser-checks/results.json` explicitly says `passed-focused-browser-delta`, binds the focused checks and baseline hashes, and records the citation-only difference. The packager requires an explicit baseline for this acceptance mode and rejects changed protected gameplay inputs.

The native package is reused unchanged with its original 102-file source binding, 196 assertions and 30 render fixtures. Those checks are historical proof for those exact native bytes. The new download/art/louder-audio feature is browser-only. Existing R4/R5 artifacts remain retained; their pending publication requests are superseded only after R6 is ready.

## Administrator handoff

Use `output/red-horizon-certificate-download-v3/deployment-request.json` when `ready_for_publication=true`. The administrator publishes these exact bytes without rebuilding, refreshes the archive and returns exit codes, resolved current target and trusted-HTTPS hashes for all 26 files:

```bash
python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/publish_red_horizon.py \
  --host voiddevs3.brenism.com \
  --site /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-certificate-download-v3/site \
  --manifest /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-certificate-download-v3/manifest.json \
  --version red-horizon-story-20261115-r6

python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/prepare_version_archive.py \
  --output /var/lib/voiddevs/archive-preparation \
  --install
```

All published versions and other slots must remain intact. The developer's `NoNewPrivileges=1` session cannot perform the root-owned switch, and the earlier PVC thread is unavailable here. Publication remains pending until an administrator receipt arrives; no renewed owner approval or secret is required.
