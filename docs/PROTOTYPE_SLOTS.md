# VoidDevs prototype domains

Four independent prototype slots are reserved on dev:

| Slot | Public URL | Web root |
|---|---|---|
| 2 | https://voiddevs2.brenism.com/ | /var/www/voiddevs2/current |
| 3 | https://voiddevs3.brenism.com/ | /var/www/voiddevs3/current |
| 4 | https://voiddevs4.brenism.com/ | /var/www/voiddevs4/current |
| 5 | https://voiddevs5.brenism.com/ | /var/www/voiddevs5/current |

Each slot has its own release directories and current-release pointer. The main
LunarShift game uses voiddevs.brenism.com; these slots are available for other
prototypes. A ready page is shown until an actual prototype is published.

## Codex access

The owner authorizes Codex threads on dev to open, inspect and test all four
prototype domains. Public routing is configured for the Codex service account
and collaborator accounts; no private-LAN firewall exception is required.

## Request usage from the hosting administrator

Provide the chosen hostname, prototype name/description, and absolute path to
the built static-site directory or export ZIP on dev. For example:

    Host: voiddevs2.brenism.com
    Prototype: <name and brief description>
    Artifact: /absolute/path/to/built/site

The administrator checks the artifact and asset references, installs a new
versioned release for that slot, then switches its pointer and verifies HTTPS.
Keep source repositories, private files, tests, export manifests and credentials
outside the public site directory. If the prototype needs an application server
rather than a static export, include its local port and startup requirements.

No DNS, VPS key or new certificate is needed for normal use of these slots.
Slot inventory is available on dev at /srv/gamedev/hosting/prototype-slots.json.
The administrator updates the inventory when a prototype takes a slot.
