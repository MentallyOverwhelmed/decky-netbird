#!/bin/bash

DEFAULT_BIN="/opt/netbird/bin/netbird"
GUI_BIN="/opt/netbird/bin/netbird-ui"
GUI_DESKTOP="$HOME/.local/share/applications/netbird-ui.desktop"
GUI_ICON_DIR="$HOME/.local/share/icons/hicolor"
GUI_ICON="$GUI_ICON_DIR/512x512/apps/netbird.png"
GUI_ICON_SMALL="$GUI_ICON_DIR/256x256/apps/netbird.png"
GUI_ICON_LEGACY="$GUI_ICON_DIR/1024x1024/apps/netbird.png"
PROFILE_SCRIPT="/etc/profile.d/netbird.sh"
ATOMIC_CONF="/etc/atomic-update.conf.d/netbird.conf"
CONFIG_DIRS=("/etc/netbird" "/opt/netbird" "/var/lib/netbird" "/var/log/netbird")
NETBIRD_BIN=""
GUI_INSTALLED_VERSION=""

if [ "$(id -u)" -eq 0 ]; then
    echo "Error: run this script as your normal user (bash netbird.sh), not with sudo." >&2
    echo "The script asks for sudo only for the steps that need it." >&2
    exit 1
fi

_desktop_shortcut_path() {
    local dir=""
    if command -v xdg-user-dir &>/dev/null; then
        dir=$(xdg-user-dir DESKTOP 2>/dev/null || true)
    fi
    if [ -z "$dir" ] || [ "$dir" = "$HOME" ]; then
        dir="$HOME/Desktop"
    fi
    echo "$dir/netbird-ui.desktop"
}

_write_gui_desktop_file() {
    local target="$1"
    mkdir -p "$(dirname "$target")"
    cat > "$target" << EOFDESKTOP
[Desktop Entry]
Name=NetBird
Comment=NetBird desktop client
Exec=env WEBKIT_DISABLE_DMABUF_RENDERER=1 $GUI_BIN %u
Icon=netbird
Type=Application
Terminal=false
Categories=Utility;Network;
Keywords=netbird;vpn;
StartupNotify=true
EOFDESKTOP
}

_refresh_desktop_caches() {
    if command -v update-desktop-database &>/dev/null; then
        update-desktop-database "$(dirname "$GUI_DESKTOP")" 2>/dev/null || true
    fi
    local sycoca_cmd
    for sycoca_cmd in kbuildsycoca6 kbuildsycoca5; do
        if command -v "$sycoca_cmd" &>/dev/null; then
            "$sycoca_cmd" --noincremental >/dev/null 2>&1 || true
            break
        fi
    done
    rm -f "$HOME/.cache/icon-cache.kcache"
    if command -v gtk-update-icon-cache &>/dev/null; then
        gtk-update-icon-cache -q -t "$GUI_ICON_DIR" 2>/dev/null || true
    fi
}

_resolve_latest_version() {
    curl -s https://api.github.com/repos/netbirdio/netbird/releases/latest | grep '"tag_name":' | sed -E 's/.*"v([^"]+)".*/\1/'
}

_gui_arch() {
    case "$(uname -m)" in
        x86_64|amd64) echo "amd64" ;;
        aarch64|arm64) echo "arm64" ;;
        *) echo "" ;;
    esac
}

_find_netbird_bin() {
    if [ -x "$DEFAULT_BIN" ]; then
        echo "$DEFAULT_BIN"
    elif command -v netbird &>/dev/null; then
        command -v netbird
    elif [ -x /usr/local/bin/netbird ]; then
        echo /usr/local/bin/netbird
    fi
}

_install_gui_dependencies() {
    local missing=()
    if command -v ldconfig &>/dev/null; then
        ldconfig -p 2>/dev/null | grep -q 'libgtk-4\.so\.1' || missing+=("GTK4")
        ldconfig -p 2>/dev/null | grep -q 'libwebkitgtk-6\.0\.so\.4' || missing+=("WebKitGTK 6.0")
    fi
    command -v xdg-open &>/dev/null || missing+=("xdg-utils")
    if [ ${#missing[@]} -eq 0 ]; then
        return 0
    fi
    echo "Missing GUI dependencies: ${missing[*]}"
    echo "Attempting to install GTK4, WebKitGTK 6.0 and xdg-utils..."
    if command -v pacman &>/dev/null; then
        local was_readonly=0
        if command -v steamos-readonly &>/dev/null; then
            echo "SteamOS detected: temporarily disabling read-only root to install packages."
            sudo steamos-readonly disable && was_readonly=1 || true
        fi
        echo "Initializing pacman keyring (Arch/Holo keys)..."
        sudo pacman-key --init || true
        sudo pacman-key --populate || true
        sudo pacman -Sy --needed --noconfirm archlinux-keyring || \
            echo "Warning: could not update archlinux-keyring, continuing with existing keys." >&2
        sudo pacman -Sy --needed --noconfirm gtk4 webkitgtk-6.0 xdg-utils
        local rc=$?
        if [ "$was_readonly" -eq 1 ]; then
            sudo steamos-readonly enable || true
        fi
        return $rc
    elif command -v apt-get &>/dev/null; then
        sudo apt-get update && sudo apt-get install -y libgtk-4-1 libwebkitgtk-6.0-4 xdg-utils
        return $?
    elif command -v dnf &>/dev/null; then
        sudo dnf install -y gtk4 webkitgtk6.0 xdg-utils
        return $?
    elif command -v rpm-ostree &>/dev/null; then
        sudo rpm-ostree install gtk4 webkitgtk6.0 xdg-utils
        return $?
    else
        echo "Warning: Could not determine your package manager." >&2
        echo "Please install GTK 4.10+ (gtk4), WebKitGTK 6.0 (webkitgtk-6.0) and xdg-utils manually." >&2
        return 1
    fi
}

_install_gui_binary() {
    local version="$1"
    local temp_dir="$2"
    local arch
    arch=$(_gui_arch)
    if [ -z "$arch" ]; then
        echo "Error: Unsupported architecture $(uname -m) for NetBird GUI." >&2
        return 1
    fi
    local archive_name="netbird-ui-linux_${version}_linux_${arch}.tar.gz"
    local url="https://github.com/netbirdio/netbird/releases/download/v${version}/${archive_name}"
    if [ "$arch" = "arm64" ]; then
        local checksum_name="netbird-ui_linux_arm64_checksums.txt"
    else
        local checksum_name="netbird-ui_${version}_checksums.txt"
    fi
    local checksum_url="https://github.com/netbirdio/netbird/releases/download/v${version}/${checksum_name}"
    echo "Downloading NetBird GUI v$version ($arch)..."
    if ! curl -fsSL "$url" -o "$temp_dir/netbird-ui.tar.gz"; then
        echo "Error: Failed to download NetBird GUI." >&2
        return 1
    fi
    if curl -fsSL "$checksum_url" -o "$temp_dir/netbird-ui-checksums.txt" 2>/dev/null; then
        local expected actual
        expected=$(grep -E "[[:space:]]${archive_name}$" "$temp_dir/netbird-ui-checksums.txt" | awk '{print $1}')
        if [ -n "$expected" ] && command -v sha256sum &>/dev/null; then
            actual=$(sha256sum "$temp_dir/netbird-ui.tar.gz" | awk '{print $1}')
            if [ "$expected" != "$actual" ]; then
                echo "Error: Checksum verification failed for NetBird GUI." >&2
                return 1
            fi
            echo "GUI checksum verified."
        fi
    else
        echo "Warning: Could not fetch GUI checksums; skipping verification." >&2
    fi
    tar -xzf "$temp_dir/netbird-ui.tar.gz" -C "$temp_dir" netbird-ui 2>/dev/null || {
        echo "Error: Failed to extract netbird-ui from archive." >&2
        return 1
    }
    if [ ! -f "$temp_dir/netbird-ui" ]; then
        echo "Error: netbird-ui binary not found in archive." >&2
        return 1
    fi
    sudo mkdir -p "$(dirname "$GUI_BIN")"
    sudo install -m 755 "$temp_dir/netbird-ui" "$GUI_BIN" || return 1
    echo "GUI binary installed: $GUI_BIN"
    if command -v restorecon &>/dev/null; then
        sudo restorecon -v "$GUI_BIN" 2>/dev/null || true
    fi
    mkdir -p "$(dirname "$GUI_DESKTOP")" "$(dirname "$GUI_ICON")" "$(dirname "$GUI_ICON_SMALL")"
    if curl -fsSL "https://raw.githubusercontent.com/netbirdio/netbird/v${version}/client/ui/build/appicon.png" -o "$GUI_ICON" 2>/dev/null; then
        cp "$GUI_ICON" "$GUI_ICON_SMALL"
        rm -f "$GUI_ICON_LEGACY"
        echo "Icon installed: $GUI_ICON"
    else
        rm -f "$GUI_ICON" "$GUI_ICON_SMALL"
        echo "Warning: Could not download NetBird icon; using generic icon." >&2
    fi
    _write_gui_desktop_file "$GUI_DESKTOP"
    echo "Desktop entry created: $GUI_DESKTOP"
    local shortcut
    shortcut=$(_desktop_shortcut_path)
    _write_gui_desktop_file "$shortcut"
    chmod +x "$shortcut"
    if command -v gio &>/dev/null; then
        gio set "$shortcut" metadata::trusted true 2>/dev/null || true
    fi
    echo "Desktop shortcut created: $shortcut"
    _refresh_desktop_caches
}

_download_netbird_ui() {
    local temp_dir
    temp_dir=$(mktemp -d)
    local version
    version=$(_resolve_latest_version)
    if [ -z "$version" ]; then
        echo "Error: Failed to resolve the latest NetBird version tag." >&2
        rm -rf "$temp_dir"
        return 1
    fi
    echo "Latest version identified: v$version"
    local rc=0
    _install_gui_binary "$version" "$temp_dir" || rc=$?
    rm -rf "$temp_dir"
    if [ "$rc" -ne 0 ]; then
        return "$rc"
    fi
    _install_gui_dependencies || echo "Warning: GUI installed, but dependency installation failed. Install GTK4, WebKitGTK 6.0 and xdg-utils manually." >&2
    GUI_INSTALLED_VERSION="$version"
    return 0
}

_choose_bin_path() {
    echo ""
    echo "Install options:"
    echo "1) Default path ($DEFAULT_BIN)"
    echo "2) Custom path"
    echo -n "Select [1-2]: "
    read -r path_choice
    echo ""
    if [ "$path_choice" = "2" ]; then
        echo -n "Enter full path to netbird binary (e.g., /opt/netbird/bin/netbird): "
        read -r custom_path
        NETBIRD_BIN="$custom_path"
    else
        NETBIRD_BIN="$DEFAULT_BIN"
    fi
}

_download_netbird() {
    local temp_dir="$1"
    echo "Resolving latest stable NetBird release version..." >&2
    LATEST_VERSION=$(_resolve_latest_version)
    if [ -z "$LATEST_VERSION" ]; then
        echo "Error: Failed to resolve the latest NetBird version tag." >&2
        return 1
    fi
    echo "Latest version identified: v$LATEST_VERSION" >&2
    local url="https://github.com/netbirdio/netbird/releases/download/v${LATEST_VERSION}/netbird_${LATEST_VERSION}_linux_amd64.tar.gz"
    echo "Downloading archive payload..." >&2
    if ! curl -L "$url" -o "$temp_dir/netbird.tar.gz"; then
        echo "Error: Failed to download." >&2
        return 1
    fi
    echo "Extracting binary..." >&2
    tar -xzf "$temp_dir/netbird.tar.gz" -C "$temp_dir"
    if [ ! -f "$temp_dir/netbird" ]; then
        echo "Error: netbird binary not found in archive." >&2
        ls -la "$temp_dir/" >&2
        return 1
    fi
    echo "$LATEST_VERSION"
}

_install_binary() {
    local bin_path="$1"
    local temp_dir="$2"
    local bin_dir
    bin_dir=$(dirname "$bin_path")
    echo "Installing binary to $bin_path ..."
    sudo mkdir -p "$bin_dir"
    sudo install -m 755 "$temp_dir/netbird" "$bin_path"
    if [ ! -x "$bin_path" ]; then
        echo "Error: Binary not installed at $bin_path" >&2
        return 1
    fi
    echo "Binary installed: $(ls -la "$bin_path" 2>/dev/null)"
    file "$bin_path" 2>/dev/null || true
    if command -v restorecon &> /dev/null; then
        echo "Fixing SELinux security contexts..."
        sudo restorecon -v "$bin_path" 2>/dev/null || true
        sudo chcon -t bin_t "$bin_path" 2>/dev/null || true
        echo "SELinux context: $(ls -laZ "$bin_path" 2>/dev/null || echo 'N/A')"
    fi
}

_setup_path_integration() {
    local bin_path="$1"
    local bin_dir
    bin_dir=$(dirname "$bin_path")
    echo "Setting up PATH integration at $PROFILE_SCRIPT..."
    sudo mkdir -p /etc/profile.d
    printf 'case ":${PATH}:" in\n  *:"%s":*) ;;\n  *) export PATH="%s:$PATH" ;;\nesac\n' "$bin_dir" "$bin_dir" | sudo tee "$PROFILE_SCRIPT" > /dev/null
    if [ -d /etc/atomic-update.conf.d ]; then
        echo "Detected SteamOS atomic-update, registering profile script..."
        echo "$PROFILE_SCRIPT" | sudo tee "$ATOMIC_CONF" > /dev/null
    fi
}

_install_service() {
    local bin_path="$1"
    echo "Installing systemd service via netbird service install (JSON socket enabled)..."
    if ! sudo "$bin_path" service install --enable-json-socket; then
        echo "Warning: netbird service install failed, trying direct service setup..." >&2
        local service_path="/etc/systemd/system/netbird.service"
        sudo bash -c "cat << EOFSVC > $service_path
[Unit]
Description=NetBird Client Daemon
After=network.target
Documentation=https://netbird.io/docs

[Service]
ExecStart=$bin_path service run
UMask=0002
Restart=always
RestartSec=5
User=root
Environment=HOME=/root

[Install]
WantedBy=multi-user.target
EOFSVC
"
        sudo systemctl daemon-reload
        sudo systemctl enable netbird
    else
        sudo "$bin_path" service reconfigure --enable-json-socket 2>/dev/null || true
    fi
    sudo "$bin_path" service start 2>/dev/null || sudo systemctl start netbird 2>/dev/null || true
}

install_netbird() {
    _choose_bin_path
    local bin_dir
    bin_dir=$(dirname "$NETBIRD_BIN")
    echo "Target binary path: $NETBIRD_BIN"
    echo ""
    local temp_dir
    temp_dir=$(mktemp -d)
    local version
    version=$(_download_netbird "$temp_dir") || { rm -rf "$temp_dir"; return 1; }
    _install_binary "$NETBIRD_BIN" "$temp_dir" || { rm -rf "$temp_dir"; return 1; }
    rm -rf "$temp_dir"
    echo "Preparing environment directories..."
    sudo mkdir -p /etc/netbird /var/lib/netbird /var/log/netbird
    _setup_path_integration "$NETBIRD_BIN"
    _install_service "$NETBIRD_BIN"
    sleep 2
    echo ""
    echo "Deployment finalized successfully."
    echo "Binary path: $NETBIRD_BIN"
    echo "Service state: $(systemctl is-active netbird 2>/dev/null || echo 'unknown')"
    echo "JSON socket: /var/run/netbird-http.sock"
    echo "To use netbird in this terminal, run:"
    echo "  source $PROFILE_SCRIPT"
}

uninstall_netbird() {
    echo "Stopping and disabling NetBird service..."
    if [ -f "$DEFAULT_BIN" ]; then
        sudo "$DEFAULT_BIN" service stop 2>/dev/null || true
        sudo "$DEFAULT_BIN" service uninstall 2>/dev/null || true
    fi
    sudo systemctl stop netbird 2>/dev/null || true
    sudo systemctl disable netbird 2>/dev/null || true
    if [ -f /etc/systemd/system/netbird.service ]; then
        echo "Removing systemd service file..."
        sudo rm -f /etc/systemd/system/netbird.service
        sudo systemctl daemon-reload
    fi
    if [ -f "$PROFILE_SCRIPT" ]; then
        echo "Removing $PROFILE_SCRIPT..."
        sudo rm -f "$PROFILE_SCRIPT"
    fi
    if [ -f "$ATOMIC_CONF" ]; then
        sudo rm -f "$ATOMIC_CONF"
    fi
    echo "Removing NetBird binary..."
    if [ -f "$DEFAULT_BIN" ]; then
        echo "Removing $DEFAULT_BIN..."
        sudo rm -f "$DEFAULT_BIN"
    elif command -v netbird &>/dev/null; then
        local which_bin
        which_bin=$(command -v netbird)
        echo "Removing $which_bin..."
        sudo rm -f "$which_bin"
    else
        echo "Binary not found at $DEFAULT_BIN or in PATH."
        echo -n "Enter custom binary path to remove (or leave empty to skip): "
        read -r custom_uninstall
        if [ -n "$custom_uninstall" ] && [ -f "$custom_uninstall" ]; then
            echo "Removing $custom_uninstall..."
            sudo rm -f "$custom_uninstall"
        fi
    fi
    echo ""
    echo "Clean up configuration and data directories? (y/N): "
    read -r cleanup
    if [[ "$cleanup" =~ ^[Yy]$ ]]; then
        for dir in "${CONFIG_DIRS[@]}"; do
            if [ -d "$dir" ]; then
                echo "Removing $dir..."
                sudo rm -rf "$dir" 2>/dev/null || true
            fi
        done
    fi
    if [ -x "$GUI_BIN" ] || [ -f "$GUI_DESKTOP" ]; then
        echo ""
        echo -n "Also remove the NetBird GUI? (y/N): "
        read -r remove_gui
        if [[ "$remove_gui" =~ ^[Yy]$ ]]; then
            uninstall_netbird_ui
        fi
    fi
    echo ""
    echo "NetBird has been uninstalled."
}

install_netbird_ui() {
    echo "NetBird GUI install"
    echo "-------------------"
    if [ -x "$GUI_BIN" ]; then
        echo "NetBird GUI is already installed at $GUI_BIN. Reinstalling latest version..."
    fi
    GUI_INSTALLED_VERSION=""
    _download_netbird_ui || return 1
    echo ""
    echo "NetBird GUI v$GUI_INSTALLED_VERSION installed."
    echo "Binary: $GUI_BIN"
    echo "Launcher: $GUI_DESKTOP"
    echo "Desktop shortcut: $(_desktop_shortcut_path)"
    echo "You can launch 'NetBird' from Desktop Mode's application menu or desktop shortcut."
}

uninstall_netbird_ui() {
    echo "Removing NetBird GUI..."
    if [ -f "$GUI_BIN" ]; then
        echo "Removing $GUI_BIN..."
        sudo rm -f "$GUI_BIN"
    fi
    if [ -f "$GUI_DESKTOP" ]; then
        echo "Removing $GUI_DESKTOP..."
        rm -f "$GUI_DESKTOP"
    fi
    local shortcut
    shortcut=$(_desktop_shortcut_path)
    if [ -f "$shortcut" ]; then
        echo "Removing $shortcut..."
        rm -f "$shortcut"
    fi
    if [ -f "$GUI_ICON" ]; then
        echo "Removing $GUI_ICON..."
        rm -f "$GUI_ICON"
    fi
    if [ -f "$GUI_ICON_SMALL" ]; then
        echo "Removing $GUI_ICON_SMALL..."
        rm -f "$GUI_ICON_SMALL"
    fi
    if [ -f "$GUI_ICON_LEGACY" ]; then
        echo "Removing $GUI_ICON_LEGACY..."
        rm -f "$GUI_ICON_LEGACY"
    fi
    _refresh_desktop_caches
    echo "NetBird GUI uninstalled."
}

update_netbird() {
    echo "NetBird update"
    echo "--------------"
    local bin_path=""
    if [ -x "$DEFAULT_BIN" ]; then
        bin_path="$DEFAULT_BIN"
    else
        local which_bin
        which_bin=$(command -v netbird 2>/dev/null || true)
        if [ -n "$which_bin" ] && [ -x "$which_bin" ]; then
            bin_path="$which_bin"
        fi
    fi
    if [ -z "$bin_path" ]; then
        echo "NetBird binary not found at $DEFAULT_BIN or in PATH."
        echo -n "Enter custom binary path to update (or leave empty to cancel): "
        read -r custom_update
        if [ -n "$custom_update" ] && [ -f "$custom_update" ]; then
            bin_path="$custom_update"
        else
            echo "Update cancelled."
            return 1
        fi
    fi
    echo "Existing binary: $bin_path"
    echo ""
    local temp_dir
    temp_dir=$(mktemp -d)
    local version
    version=$(_download_netbird "$temp_dir") || { rm -rf "$temp_dir"; return 1; }
    _install_binary "$bin_path" "$temp_dir" || { rm -rf "$temp_dir"; return 1; }
    rm -rf "$temp_dir"
    _setup_path_integration "$bin_path"
    if [ -x "$bin_path" ]; then
        sudo "$bin_path" service reconfigure --enable-json-socket 2>/dev/null || \
            sudo "$bin_path" service install --enable-json-socket 2>/dev/null || true
        sudo "$bin_path" service restart 2>/dev/null || sudo systemctl restart netbird 2>/dev/null || true
    fi
    if [ -x "$GUI_BIN" ]; then
        echo ""
        echo "Updating NetBird GUI to v$version..."
        local gui_temp_dir
        gui_temp_dir=$(mktemp -d)
        if _install_gui_binary "$version" "$gui_temp_dir"; then
            echo "NetBird GUI updated."
        else
            echo "Warning: Failed to update NetBird GUI." >&2
        fi
        rm -rf "$gui_temp_dir"
    fi
    sleep 2
    echo ""
    echo "NetBird updated to v$version."
    echo "Binary: $bin_path"
    echo "Service: $(systemctl is-active netbird 2>/dev/null || echo 'unknown')"
    echo "JSON socket: /var/run/netbird-http.sock"
    echo "To use netbird in this terminal, run:"
    echo "  source $PROFILE_SCRIPT"
}

show_menu() {
    echo ""
    echo "=== NetBird Manager ==="
    echo "1) Install NetBird"
    echo "2) Update NetBird"
    echo "3) Uninstall NetBird"
    echo "4) Install NetBird GUI"
    echo "5) Uninstall NetBird GUI"
    echo "6) Exit"
    echo ""
    echo -n "Select an option [1-6]: "
}

while true; do
    show_menu
    read -r choice
    case "$choice" in
        1) install_netbird; echo ""; echo "Press Enter to continue..."; read -r ;;
        2) update_netbird; echo ""; echo "Press Enter to continue..."; read -r ;;
        3) uninstall_netbird; echo ""; echo "Press Enter to continue..."; read -r ;;
        4) install_netbird_ui; echo ""; echo "Press Enter to continue..."; read -r ;;
        5) uninstall_netbird_ui; echo ""; echo "Press Enter to continue..."; read -r ;;
        6) echo "Exiting."; exit 0 ;;
        *) echo "Invalid option. Please select 1, 2, 3, 4, 5, or 6." ;;
    esac
done
