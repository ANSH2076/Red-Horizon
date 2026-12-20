# FTL game development: team access

1. Install Tailscale, sign in using the email that received the invitation, and accept the invitation to **ftl-dev**. Keep Tailscale connected. The invitation shares this VM; it does not add you as an administrator of pvc's tailnet.
2. For T3 Code, open **https://ftl-dev.tailb4d6bd.ts.net/**. First open the personal, one-use pairing link pvc gives you in that same browser. Pairing links expire after seven days if unused. Treat the link as a password.
3. For a desktop, use an RDP client and connect to **ftl-dev.tailb4d6bd.ts.net:3389**. Choose **Xorg** if asked. Use your Linux username and the separate password pvc gives you. There is no common Tailscale passcode. Change your desktop password with `passwd` after signing in. Disconnecting an RDP session leaves your applications running; log out of XFCE to end the session.

Follow the [Windows, macOS and Linux connection guide](REMOTE_DESKTOP.md) for client setup and the expected certificate details. These instructions were also emailed individually to all five members.

| Builder | Desktop username |
| --- | --- |
| Sudarshan | `sudarshan` |
| Aaditya | `aditya` |
| Ansh | `ansh` |
| pvc (owner) | `task` |
| Kelvin (Potterhead) | `kelvin` |

`gamedev` is the service account and is not a desktop login.

## Working together

Use **GPT-6.1 Sol** with **High** reasoning. The shared instance has managed model settings and a provider guard. Ask for one focused task at a time, including a plain-language explanation of the result and how to verify it.

Each person has a named project already registered in T3. Refresh T3 and choose your own **Mission Trainer** project. Its folder is a separate Git checkout on your own design branch. Use one active editing thread per personal project. See [WORKSPACES.md](WORKSPACES.md) for exact folders and project names. The personal projects use local mode so T3 edits and the GameMaker desktop shortcut refer to the same files.

Your desktop's `~/projects/junior-astronaut-mission-trainer` shortcut resolves to your registered folder. The earlier `rea-on-ftl` checkout remains available. Task coordinates merges into the common `main` branch. Close GameMaker before pulling changes to a project it has open. T3 remains a shared team instance: teammates can see team threads, and terminals run as `gamedev`. Personal folders separate edits; they are not private access boundaries.

Game-building prompts are currently stopped at the owner's request. Begin with your questionnaire in [design/](design/README.md). Round one sets the direction, round two refines mechanics, and round three agrees the first build. Task approves the design before gameplay implementation resumes.

Keep changes in the project. Never commit credentials, pairing links, API keys, or authentication files. Do not reset or rotate Codex/T3 accounts, sign the shared provider out, export or replace tokens, attempt quota bypasses, alter token/context limits, or change provider settings. Do not run destructive Git commands such as `git reset --hard` or `git clean -fd` against shared work. Ask pvc to handle authentication or recovery. Normal automatic context management is fine.

## What is ready

Tailscale HTTPS and RDP, XFCE, Firefox, GameMaker LTS 2026, the shared asset repository, desktop accounts, and T3/Codex are installed. Shared Codex is signed in. Team accounts have no sudo access. Firewall rules block their access to private LAN/tailnet addresses and the owner's administration ports; the shared T3 service cannot access `/home/bar`. Member pairing permissions omit provider, settings, access-management, and maintenance administration.

Managed policy exposes the Codex provider and locks the team's defaults. The provider adapter restricts model requests and reasoning, and rejects account/config mutation requests. Automatic continuation after a server restart is disabled. These controls apply to shared T3 and its configured provider command; they are not a malicious-user or whole-VM credential boundary for accounts with shell access.

Use [GAMEMAKER_SETUP.md](GAMEMAKER_SETUP.md) for the tested IDE/runtime versions, build status, and any remaining compatibility requirements. This VM runs Debian 13; GameMaker's officially supported Linux environment is Ubuntu. The owner’s original T3 and Codex state remains separate.

If access fails, confirm Tailscale is connected and the invitation was accepted, then ask pvc for your individual pairing link or desktop credentials. Do not reset services or authentication to troubleshoot.

Reference: [Tailscale machine sharing](https://tailscale.com/docs/features/sharing), [official OpenAI Codex configuration reference](https://developers.openai.com/codex/config-file/config-reference), and [GameMaker's Ubuntu setup guide](https://gamemaker.io/en/help/articles/setting-up-for-ubuntu).
