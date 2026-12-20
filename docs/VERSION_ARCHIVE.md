# Playable version archive

Task asked to keep all versions online. Refresh the archives after the accepted all-stage release `red-horizon-full-20261114-r2` is published; do not archive or advertise an unfinished candidate as the completed game. The main game remains on `voiddevs.brenism.com`; the current full-campaign increment is assigned to `voiddevs2.brenism.com`, with future substantial revisions on `voiddevs3` onward. Old root URLs therefore stay available, while archive URLs retain access when a slot receives a later revision.

PVC enabled all five archive routes on 14 November 2026. [The main archive](https://voiddevs.brenism.com/versions/) has three playable versions and [the full-campaign archive](https://voiddevs2.brenism.com/versions/) has one. All indexes and all 57 archived public files passed administrator HTTPS/hash checks. The developer independently checked the four playable index hashes. See [RELEASES.md](RELEASES.md). The instructions below remain the procedure for future refreshes.

## Prepared artifacts

Run as the developer:

```bash
python3 tools/prepare_version_archive.py --output output/version-archive
```

This reads the five fixed release directories and writes local artifacts only:

- `<host-slug>/index.html`: a large-text version list for that host.
- `<host-slug>-nginx.conf`: an exact location snippet for the corresponding existing server.
- `inventory.json`: public URLs, source public directories and index hashes. Every staged record starts with `archive_route_verified: false`.

Current inspected playable historical releases are the two LunarShift browser releases and `red-horizon-merged-20261114` on the main host. Preparation pages and incomplete releases are skipped. The archive selects only complete public `site` directories with a game surface and game script, rejects symlinks inside them, and does not expose adjacent manifests, source, tests or private metadata. Its scan is an archive eligibility check, not new gameplay acceptance.

## Administrator: enable one fixed archive route per existing server

For example, add this to the existing `server` for `voiddevs2.brenism.com`:

```nginx
location ^~ /versions/ {
    alias /var/www/voiddevs2/versions/;
    include /etc/nginx/mime.types;
    types { application/javascript mjs; }
    index index.html;
    autoindex off;
    limit_except GET HEAD { deny all; }
}
```

Use the matching prepared snippet for each of the five servers. The `^~` prevents the existing `.mjs` regex location from intercepting archived module requests; the local MIME map retains normal asset types and explicitly serves `.mjs` as JavaScript. The alias points to a dedicated public archive directory, never the releases parent. Keep the existing security headers, current root and other locations.

Run `nginx -t`, then reload Nginx only after a successful test. No DNS, certificate or gateway change is required. The development session has not modified Nginx or run these administrative actions.

## Administrator: install and verify immutable archive aliases

After the route is configured, and after each new game release, run:

```bash
python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/prepare_version_archive.py \
  --output /var/lib/voiddevs/archive-preparation \
  --install
```

This requires root, uses each host's publication lock, and creates root-owned archive directories plus immutable aliases such as:

```text
/var/www/voiddevs2/versions/red-horizon-full-20261114-r2
  -> /var/www/voiddevs2/releases/red-horizon-full-20261114-r2/site
```

It atomically refreshes the public archive index and checks every archive HTML response against its exact on-disk SHA256 through the existing backend and correct Host header. Existing aliases must point to the same selected public directory; a different target causes refusal. No older release or alias is removed. The current game pointers are untouched by archive installation. If archive verification fails, keep the game release as is and fix the archive route before reporting the version archive as live.

The expected public entry points are `https://voiddevs.brenism.com/versions/`, `https://voiddevs2.brenism.com/versions/`, and the corresponding later slots. Once the administrator reports backend success, independently open the HTTPS archive links and exercise assets and gameplay. Only then mark their public reachability verified.

For one slot only, add `--host voiddevs2.brenism.com`. No arbitrary hostname or filesystem root is accepted. Root commands intentionally stage inventory outside tracked source, so they do not create root-owned repository output.
