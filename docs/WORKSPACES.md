# Member workspaces

The team is in **design**, using GameMaker LTS 2026 with GML Code as the planned platform. Answer your own [design questionnaire](design/README.md) and record decisions before gameplay work resumes. Task explicitly authorizes the implementation scope.

All five member folders are already registered in the shared T3 instance at **https://ftl-dev.tailb4d6bd.ts.net/**. Refresh T3 and choose your named project from the project list. You do not need to add a folder. Use **Codex GPT-6.1 Sol**, **High** reasoning, standard service tier, and **local** environment mode. Local mode keeps T3 and your desktop working in the same registered clone.

| Member | Linux username | T3 project | Registered folder | Branch | Questionnaire |
| --- | --- | --- | --- | --- | --- |
| Task | `task` | Task — Mission Trainer | `/srv/gamedev/projects/task/junior-astronaut-mission-trainer` | `task/design` | [Task](design/task.md) |
| Aaditya | `aditya` | Aaditya — Mission Trainer | `/srv/gamedev/projects/aditya/junior-astronaut-mission-trainer` | `aditya/design` | [Aaditya](design/aditya.md) |
| Ansh | `ansh` | Ansh — Mission Trainer | `/srv/gamedev/projects/ansh/junior-astronaut-mission-trainer` | `ansh/design` | [Ansh](design/ansh.md) |
| Sudarshan | `sudarshan` | Sudarshan — Mission Trainer | `/srv/gamedev/projects/sudarshan/junior-astronaut-mission-trainer` | `sudarshan/design` | [Sudarshan](design/sudarshan.md) |
| Kelvin | `kelvin` | Kelvin — Mission Trainer | `/srv/gamedev/projects/kelvin/junior-astronaut-mission-trainer` | `kelvin/design` | [Kelvin](design/kelvin.md) |

Each desktop has **Mission Trainer Folder**, which opens that member's real folder above, **Mission Trainer — GameMaker**, which opens `game/JuniorAstronautMissionTrainer/JuniorAstronautMissionTrainer.yyp` from that same folder, and the existing **T3 Code - Game Development** shortcut, which opens the shared T3 website. The GameMaker shortcut uses `/usr/local/bin/ftl-gamemaker`; Task distributes the blank project alongside the design documents. Each home directory also has `~/projects/junior-astronaut-mission-trainer`, a symlink to the same registered folder. The original `~/projects/rea-on-ftl` checkouts are preserved separately.

## Member workflow

1. Open your named T3 project and check the model, reasoning, and local environment mode. Keep one active editing thread per member folder. Reuse your design thread; do not run overlapping editing threads against the same files.
2. Answer `docs/design/<your-linux-username>.md` in your own branch. T3 may help clarify the questions and record decisions. Do not ask it to build the game while the design rounds are open.
3. To inspect the same files on the desktop, open **Mission Trainer Folder**. In a terminal, use `cd ~/projects/junior-astronaut-mission-trainer`, then `git branch --show-current` and `git status --short` to confirm your branch and pending edits.
4. Commit only your intended files and push your named branch to `origin` when ready for Task to integrate. For the first push, use `git push -u origin <your-linux-username>/design`. Task coordinates merges, design decisions, and shared GameMaker resource metadata. Do not switch or edit another member's folder.
5. Close GameMaker before updating a project it has open. When gameplay implementation is authorized and a GameMaker project exists, open it from your registered member folder so desktop edits and T3 edits match.

The integration checkout is `/srv/gamedev/projects/rea-on-ftl`, and the common Git remote is `/srv/gamedev/repos/rea-on-ftl.git`. Task controls integration; members do not edit that checkout directly. Existing prototypes remain separate and intact.

## Registration and access record

Provisioned on **2026-11-14**, initially from commit `57765629d1c0e570eaef87b123325fa1f163caee`. Task coordinates subsequent documentation updates from the integration repository.

| T3 project | Project ID |
| --- | --- |
| Task — Mission Trainer | `367da264-22b9-4c7c-9b0f-e0bc36a0065d` |
| Aaditya — Mission Trainer | `ed6fd4b9-655b-4a02-899a-183e91f609f2` |
| Ansh — Mission Trainer | `88bd9ebe-4562-442b-bdb0-8fcc2ef23542` |
| Sudarshan — Mission Trainer | `573c92f5-b055-499d-85cf-57ec4db58852` |
| Kelvin — Mission Trainer | `1a42bc79-eb9e-4a04-8faa-57b2ac282955` |

The clones are owned by `gamedev:gamedev`. Their directories use mode `2770` (group access and inherited group ownership); regular files use `0660`, with executable files using `0770`. Directory default ACLs retain group read/write access for newly created files, including when an application uses a restrictive umask. All five desktop users belong to `gamedev`, so both their desktop applications and the T3 service can edit the member folders. This separates working files by convention; it is not a privacy boundary between teammates. Git is configured for group sharing, and each desktop user trusts only their own exact registered repository path through a `safe.directory` entry.

Verification checks registration and defaults through the live T3 project API, clean named branches, service and member read/write access, home symlink targets, desktop shortcut targets, and preservation of the original checkouts. No member threads or gameplay prompts were created as part of provisioning.
