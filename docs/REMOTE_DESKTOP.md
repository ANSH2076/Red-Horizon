# Connect to the team desktop

These instructions use the existing **RDP/XRDP** service to open the Linux XFCE desktop on `dev-t3`. No VNC server is configured. Keep Tailscale connected on your own computer throughout the session. Your existing T3 browser pairing is separate from desktop sign-in.

## Connection details

| Setting | Value |
| --- | --- |
| Computer / PC name / server | `ftl-dev.tailb4d6bd.ts.net:3389` |
| Fallback server if hostname lookup fails | `100.85.98.79:3389` |
| Protocol | RDP |
| Domain | Leave blank |
| Gateway | None; connect directly over Tailscale |
| XRDP session | Xorg |
| Password | Your Linux desktop password from the earlier login email, or the password you changed it to |

Use your Linux username, rather than your email address:

| Member | Username |
| --- | --- |
| Task | `task` |
| Aaditya | `aditya` |
| Ansh | `ansh` |
| Sudarshan | `sudarshan` |
| Kelvin | `kelvin` |

## Windows

1. Connect Tailscale on your Windows computer.
2. Press **Win+R**, type `mstsc`, and press Enter to open **Remote Desktop Connection**. You can also search for that app in Start.
3. In **Computer**, enter `ftl-dev.tailb4d6bd.ts.net:3389` and select **Connect**.
4. If a credentials dialog appears, choose **More choices → Use a different account** when necessary. Enter your Linux username and your existing desktop password. Leave the domain blank.
5. Check any certificate warning using the certificate instructions below. At the XRDP login screen, select **Xorg**, enter the same Linux credentials if asked, and select **OK**.
6. Wait for your XFCE desktop. You do not need to enable Remote Desktop hosting on your own computer.

Microsoft documents the client connection flow in [How to use Remote Desktop](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/how-to-use-remote-desktop). The team server is already configured; follow the client steps above.

## macOS

1. Connect Tailscale on your Mac.
2. Install Microsoft's **Windows App** from the Mac App Store, then open it. The [official Microsoft download link](https://aka.ms/macOSWindowsApp) opens the app listing.
3. Skip the introductory tour if desired. In **Devices**, select **+ → Add PC**. Add a remote PC connection, rather than a work/school workspace subscription.
4. Set **PC Name** to `ftl-dev.tailb4d6bd.ts.net:3389`. You may set the friendly name to `FTL team desktop`. Keep gateway unset. You can leave the user account set to ask when required.
5. Select **Add**, then double-click the saved PC. Enter your Linux username and existing desktop password when prompted; leave the domain blank.
6. Check the certificate as described below. At the XRDP screen choose **Xorg**, supply the same Linux credentials if asked, and select **OK**.

Microsoft's [Windows App remote-PC instructions](https://learn.microsoft.com/en-us/windows-app/get-started-connect-devices-desktops-apps?pivots=remote-pc&tabs=macos-pc) describe the macOS **Add PC** flow.

## Linux

1. Connect Tailscale on your own Linux computer.
2. Open **Remmina**. If it is missing, install it through your computer's software manager. On your own Debian/Ubuntu computer, you can use `sudo apt update`, then `sudo apt install remmina remmina-plugin-rdp`. These install the client locally; do not run them in the shared team desktop.
3. Select **+ / New connection profile**. Name the connection `FTL team desktop` and choose **RDP — Remote Desktop Protocol**.
4. Set **Server** to `ftl-dev.tailb4d6bd.ts.net:3389`, enter your Linux username, and leave **Domain** blank. Leave any gateway setting empty. You may leave the password empty so Remmina asks for it when connecting.
5. Select **Save and Connect**, enter your existing desktop password if asked, and compare the certificate details below.
6. At the XRDP login screen select **Xorg**, enter the same Linux credentials if asked, and select **OK**.

The Remmina project provides [installation instructions for Linux distributions](https://remmina.org/how-to-install-remmina/) and lists [RDP support](https://remmina.org/).

## Check the server certificate

The current XRDP certificate is **self-signed**, with subject **CN=dev-t3**. A warning about an untrusted certificate or a server-name mismatch is therefore expected. Before accepting it, open the client's **View certificate / Show certificate / Details** and compare its **SHA-256** fingerprint with this value:

```text
80:4F:64:28:7A:80:BD:76:53:FE:77:83:1A:2F:81:DF:17:50:7D:38:17:B3:16:C9:FA:76:4C:C0:42:05:4B:78
```

Accept or remember this specific certificate only after the fingerprint matches. Ignore differences in letter case or separators, but compare every byte. If the client displays another hash type, look for SHA-256 in its certificate details. If you cannot verify it, or a previously trusted certificate changes, stop and ask the VM administrator before accepting it. Do not disable certificate checks globally. This fingerprint was checked against the configured XRDP certificate on **2026-11-14**.

## Once connected

Your personal **Task / Aaditya / Ansh / Sudarshan / Kelvin — Mission Trainer** project is already registered in [T3](https://ftl-dev.tailb4d6bd.ts.net/). Use **Codex GPT-6.1 Sol** with **High** reasoning and **local** environment mode. Continue the named design thread linked in your individual email and answer `docs/design/<your-linux-username>.md`. The team remains in design; gameplay implementation needs Task's authorization.

Use **Mission Trainer Folder** on your desktop to open the same folder that T3 edits. See [WORKSPACES.md](WORKSPACES.md) for branches, file locations, and GameMaker launchers.

Closing or disconnecting the remote desktop window leaves your applications running. To end the desktop session, save your work and choose **Log Out** from the XFCE applications menu. If connection fails, first confirm Tailscale is connected, then try the fallback address. For login errors, check your Linux username, current desktop password, blank domain, and **Xorg** selection. Ask the VM administrator for help rather than changing shared services or authentication.

Client instructions were checked against the official sources linked above on **2026-11-14**. The server-specific settings were checked separately on the VM.
