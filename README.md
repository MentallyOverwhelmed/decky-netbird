# NetBird VPN for Decky Loader

Manage [NetBird](https://netbird.io) VPN on your Steam Deck directly from the Quick Access Menu.

> NetBird name and logo are trademarks of [NetBird.io](https://netbird.io). This plugin is not affiliated with or endorsed by NetBird.

## Features

- **VPN Toggle** — connect/disconnect with one switch
- **SSO Login** — QR code + Show/Hide URL, auto-closes when connected
- **Management URL** — auto-detected from existing config; editable
- **Setup Key** — optional pre-authentication key for headless setup
- **Status Card** — connection state, management/signal/relay health, NetBird FQDN and IPv6, WireGuard port, kernel/userspace mode, ML-KEM/Rosenpass security state, active SSH/VNC sessions, and session expiry
- **Peer List** — view connected peers with IP, IPv6, latency, P2P/relayed connection type, relay address, RX/TX traffic, and networks
- **Network Resources** — toggle individual networks on/off; dedicated exit-node selector
- **Profiles** — switch, add, and remove profiles with a dropdown picker
- **Expose Port** — expose local ports via NetBird reverse proxy with optional password, PIN, custom domain, listen port, and allowed user groups
- **Forwarding Rules** — view active port forwarding rules (deprecated upstream; kept for compatibility)
- **Settings** — auto-connect, inbound blocking, LAN access, IPv6/DNS/routes, Rosenpass, ML-KEM post-quantum (enabled/strict), force relay, lazy connections, network monitor, notifications, remote SSH (root/SFTP/port forwarding/auth), remote VNC, remote jobs, local metrics address, and daemon log level
- **Events** — recent daemon events with severity and timestamp
- **Diagnostics** — create an anonymized debug bundle
- **Deregister** — remove this peer from the network
- **NetBird GUI installer** — optional GTK4/WebKitGTK desktop app via `netbird.sh`

## Preview

<p align="center">
  <img src="https://github.com/user-attachments/assets/cbf9877a-6aa3-484b-9edc-36fb6a8e6d00" width="230" alt="Status" />
  <img src="https://github.com/user-attachments/assets/416908f7-c1fb-43aa-8466-fa1c38625492" width="230" alt="Peers" />
  <img src="https://github.com/user-attachments/assets/9cba08dc-e688-440e-92ff-aba9b5d68e8f" width="230" alt="Resources" />
</p>
<p align="center">
  <img src="https://github.com/user-attachments/assets/4855a7a7-7df5-4ced-8b00-32ce931ccfd0" width="230" alt="Configuration" />
  <img src="https://github.com/user-attachments/assets/d6fdf376-6ed6-4fa9-ad7e-047a45f4d865" width="230" alt="About" />
</p>

## Prerequisites

- [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) installed on your Steam Deck
- **NetBird agent v0.75 or newer** installed on your system (see **Install NetBird** below)

---

## Install NetBird (one-time, required before using the plugin)

Open **Konsole** (terminal emulator) on your Steam Deck in Gaming Mode, or a terminal in Desktop Mode, and run:

```bash
curl -L -o netbird.sh https://raw.githubusercontent.com/MentallyOverwhelmed/decky-netbird/v1.2.0/netbird.sh
bash netbird.sh
```

Then select option **1) Install NetBird** from the menu. Run the script as your normal user (do **not** prefix it with `sudo`); it will prompt for your sudo password when needed.

> **Note:** NetBird runs as a system service. The script installs it, configures systemd, and starts the daemon automatically. You only need to do this once.

> **Note:** This plugin talks to the NetBird daemon over its JSON socket (`/var/run/netbird-http.sock`). The installer enables it automatically (requires NetBird v0.75+). If you installed NetBird manually, run `sudo netbird service reconfigure --enable-json-socket` to enable it.

### Optional: Install the NetBird Desktop GUI

The same script can install the official NetBird GTK4 desktop app:

1. Run `bash netbird.sh`
2. Select option **4) Install NetBird GUI**

The script downloads the latest `netbird-ui` release for your architecture, verifies its SHA-256 checksum, installs it to `/opt/netbird/bin/netbird-ui`, installs its icon into the standard hicolor theme path (`~/.local/share/icons/hicolor/512x512/apps/netbird.png`), and creates a **NetBird** launcher in the Desktop Mode application menu (`~/.local/share/applications/netbird-ui.desktop`) plus a shortcut on the desktop.

The GUI requires **GTK 4.10+** and **WebKitGTK 6.0** (plus `xdg-utils`). The script attempts to install the missing packages automatically using `pacman` (including SteamOS with `steamos-readonly` handling), `apt`, `dnf`, or `rpm-ostree`. On SteamOS, system packages may be reset after a SteamOS update — simply re-run option **4** if the GUI stops launching. Option **5) Uninstall NetBird GUI** removes the binary, launcher, and icon; updating NetBird (option **2**) also updates the GUI when it is installed.

---

## Install Plugin

### From Dev Mode ZIP (recommended)

1. Go to the [Releases page](https://github.com/MentallyOverwhelmed/decky-netbird/releases)
2. Download the latest `decky-netbird.zip`
3. Open Decky Loader → **Settings** → **Developer Mode** → **Install from ZIP**
4. Select the downloaded `decky-netbird.zip`
5. Restart Decky Loader

### Manual Install

Clone and build directly into Decky's plugins folder:

```bash
git clone https://github.com/MentallyOverwhelmed/decky-netbird.git ~/homebrew/plugins/decky-netbird
cd ~/homebrew/plugins/decky-netbird
pnpm install
pnpm run build
```

Or symlink if already cloned elsewhere:

```bash
ln -sf "$PWD" ~/homebrew/plugins/decky-netbird
```

Restart Decky Loader after installing.

---

## Usage

1. Open the Quick Access Menu (`...` button)
2. Select the **NetBird VPN** plugin tab
3. If prompted, enter your management URL (auto-detected if already configured)
4. Toggle **VPN Toggle** to connect
5. On first connection, scan the QR code or click **Show URL** to authenticate in your browser
6. The modal auto-closes once connected

---

## Building from Source

```bash
pnpm install
pnpm run build      # bundles to dist/
pnpm run typecheck   # TypeScript type check
```

---

## Troubleshooting

- If the plugin keeps loading indefinitely, restart your Steam Deck and verify your management URL and setup key.
- If `netbird` is not found in the terminal after installing, run `source /etc/profile.d/netbird.sh` or open a new terminal.
- If the service fails to start, check `systemctl status netbird` for details.
- If the NetBird GUI does not start, verify GTK4 and WebKitGTK 6.0 are installed (`ldconfig -p | grep -E 'gtk-4|webkitgtk-6.0'`), or re-run option **4** in `netbird.sh`. On SteamOS, packages installed to the read-only root may need reinstalling after a SteamOS update.
- If installing the GUI dependencies fails with pacman keyring/signature errors on SteamOS, run `sudo steamos-readonly disable`, then `sudo pacman-key --init`, `sudo pacman-key --populate`, `sudo pacman -Sy --needed archlinux-keyring`, and `sudo pacman -Sy --needed gtk4 webkitgtk-6.0 xdg-utils`; finish with `sudo steamos-readonly enable`.
- If the NetBird menu entry or desktop shortcut does not appear after installing the GUI, log out and back into Desktop Mode or run `kbuildsycoca6 --noincremental`.
- Local metrics settings are applied via the daemon's `SetConfig`; the current daemon config response does not report their stored state, so re-enter the address after refreshing if needed (enter an empty address and apply to disable it).

## License

BSD 3-Clause
