const manifest = {"name":"NetBird VPN"};
const API_VERSION = 2;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const useQuickAccessVisible = api.useQuickAccessVisible;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

const getSystemInfo = callable("get_system_info");
const getStatus = callable("get_status");
const getPeers = callable("get_peers");
const getNetworks = callable("get_networks");
const getForwardingRules = callable("get_forwarding_rules");
const getProfiles = callable("get_profiles");
const selectProfile = callable("select_profile");
const addProfile = callable("add_profile");
const removeProfile = callable("remove_profile");
const networkUp = callable("network_up");
const networkDown = callable("network_down");
const getManagementUrl = callable("get_management_url");
const exposePort = callable("expose_port");
const connect = callable("connect");
const disconnect = callable("disconnect");
const deregister = callable("deregister");
const saveManagementUrl = callable("set_management_url");
const getSettings = callable("get_settings");
const applySettings = callable("set_settings");
const renameProfile = callable("rename_profile");
const requestSessionRenewal = callable("request_session_renewal");
const waitSessionRenewal = callable("wait_session_renewal");
const dismissSessionWarning = callable("dismiss_session_warning");
const getEvents = callable("get_events");
const getLogLevel = callable("get_log_level");
const setLogLevel = callable("set_log_level");
const createDebugBundle = callable("create_debug_bundle");
function StatusPill({ label, color }) {
    return (SP_JSX.jsx("span", { style: {
            flexShrink: 0, display: "inline-block", padding: "1px 6px", borderRadius: "8px",
            fontSize: "9px", fontWeight: "bold", textTransform: "capitalize", lineHeight: 1.5,
            color, backgroundColor: `${color}22`, border: `1px solid ${color}55`,
        }, children: label }));
}
function MetaChip({ children, color }) {
    return (SP_JSX.jsx("span", { style: {
            display: "inline-flex", alignItems: "center", padding: "1px 6px", borderRadius: "4px",
            fontSize: "10px", lineHeight: 1.5, color: color || "#b8c7d5",
            backgroundColor: "rgba(255,255,255,0.06)",
        }, children: children }));
}
function HealthItem({ label, color, detail }) {
    return (SP_JSX.jsxs("span", { style: { display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", color: "#8ba6bc", whiteSpace: "nowrap" }, children: [SP_JSX.jsx("span", { style: { width: "6px", height: "6px", borderRadius: "50%", backgroundColor: color, flexShrink: 0 } }), SP_JSX.jsx("span", { children: label }), detail && SP_JSX.jsx("span", { style: { color: "#c6d4df" }, children: detail })] }));
}
function isErrorNotice(message) {
    return /^(Failed|Error|HTTP|Cannot)/.test(message);
}
function NoticeBanner({ message }) {
    return (SP_JSX.jsx("div", { style: { fontSize: "11px", lineHeight: 1.35, color: isErrorNotice(message) ? "#f44336" : "#8bc34a", overflowWrap: "anywhere" }, children: message }));
}
function ModalSectionTitle({ title, first }) {
    return (SP_JSX.jsx("div", { style: {
            marginTop: first ? 0 : 10, marginBottom: 2, paddingTop: first ? 0 : 8,
            borderTop: first ? "none" : "1px solid rgba(255,255,255,0.08)",
            fontSize: "10px", fontWeight: "bold", letterSpacing: "0.6px",
            textTransform: "uppercase", color: "#7f97ad",
        }, children: title }));
}
function LoadingSpinner() {
    return (SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "center", padding: "20px 0" }, children: SP_JSX.jsx(DFL.Spinner, { width: 32, height: 32 }) }));
}
const INSTALL_INSTRUCTIONS = `# Install NetBird on SteamOS
Run this in Konsole (Terminal):
# 1. Run installer (select "Install NetBird" from the menu)
bash netbird.sh
# 2. After installation completes, restart Decky Loader:
#    - Open Decky Loader settings
#    - Click "Restart Decky Loader"`;
function SetupGuide() {
    return (SP_JSX.jsx(DFL.PanelSection, { title: "Setup Required", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { focusable: true, label: SP_JSX.jsx("span", { style: { color: "#ff9800", fontWeight: "bold" }, children: "NetBird is not installed" }), description: "Run the installer script from the plugin directory:", childrenLayout: "below", childrenContainerWidth: "max", children: SP_JSX.jsx("pre", { style: { whiteSpace: "pre-wrap", wordBreak: "break-all", backgroundColor: "rgba(0,0,0,0.3)", padding: "12px", borderRadius: "4px", fontSize: "12px", color: "#4FC3F7", margin: 0, fontFamily: "monospace" }, children: INSTALL_INSTRUCTIONS }) }) }) }));
}
function AuthModal({ url, onClose }) {
    const [showUrl, setShowUrl] = SP_REACT.useState(false);
    SP_REACT.useEffect(() => {
        const interval = setInterval(async () => {
            try {
                const status = await getStatus();
                if (status.connected) {
                    clearInterval(interval);
                    onClose();
                }
            }
            catch { }
        }, 2000);
        return () => clearInterval(interval);
    }, [onClose]);
    return (SP_JSX.jsxs(DFL.ModalRoot, { closeModal: onClose, onEscKeypress: onClose, children: [SP_JSX.jsxs("div", { style: { textAlign: "center" }, children: [SP_JSX.jsx("p", { style: { margin: "0 0 12px 0", fontSize: "18px", fontWeight: "bold" }, children: "Authenticate with NetBird" }), SP_JSX.jsx("p", { style: { margin: "0 0 12px 0", color: "#ccc" }, children: "Scan the QR code to authenticate. This window closes automatically once connected." }), SP_JSX.jsx("img", { src: `https://api.qrserver.com/v1/create-qr-code/?size=192x192&data=${encodeURIComponent(url)}`, alt: "QR Code", style: { width: "192px", height: "192px", margin: "0 auto 12px auto", display: "block" } }), showUrl && (SP_JSX.jsx("div", { style: { backgroundColor: "rgba(0,0,0,0.6)", padding: "12px", borderRadius: "4px", wordBreak: "break-all", fontSize: "12px", color: "#4FC3F7", fontFamily: "monospace", textAlign: "left" }, children: url }))] }), SP_JSX.jsxs("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }, children: [SP_JSX.jsx(DFL.DialogButton, { onClick: () => setShowUrl((v) => !v), children: showUrl ? "Hide URL" : "Show URL" }), SP_JSX.jsx(DFL.DialogButtonPrimary, { onClick: onClose, children: "Close" })] })] }));
}
function formatDuration(ms) {
    const mins = Math.max(0, Math.floor(ms / 60000));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function formatBytes(bytes) {
    if (!bytes || bytes <= 0)
        return "0 B";
    const units = ["B", "KiB", "MiB", "GiB", "TiB"];
    const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const value = bytes / Math.pow(1024, idx);
    return `${value >= 100 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}
function severityColor(severity) {
    switch ((severity || "").toUpperCase()) {
        case "CRITICAL":
        case "ERROR":
            return "#f44336";
        case "WARNING":
        case "WARN":
            return "#ff9800";
        default:
            return "#4FC3F7";
    }
}
function RenewSessionModal({ url, userCode, deviceCode, onClose, onRenewed }) {
    const [result, setResult] = SP_REACT.useState(null);
    const [showUrl, setShowUrl] = SP_REACT.useState(false);
    SP_REACT.useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const r = await waitSessionRenewal(userCode, deviceCode);
                if (!cancelled)
                    setResult(r.success ? "Session renewed!" : (r.stderr || "Error renewing session"));
            }
            catch {
                if (!cancelled)
                    setResult("Error renewing session");
            }
        })();
        return () => { cancelled = true; };
    }, [userCode, deviceCode]);
    const handleClose = () => {
        onClose();
        onRenewed();
    };
    return (SP_JSX.jsxs(DFL.ModalRoot, { closeModal: handleClose, onEscKeypress: handleClose, children: [SP_JSX.jsxs("div", { style: { textAlign: "center" }, children: [SP_JSX.jsx("p", { style: { margin: "0 0 12px 0", fontSize: "18px", fontWeight: "bold" }, children: "Extend Session" }), result ? (SP_JSX.jsx("p", { style: { color: result.startsWith("Error") || result.startsWith("HTTP") ? "#f44336" : "#4CAF50", fontWeight: "bold" }, children: result })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { margin: "0 0 8px 0", color: "#ccc" }, children: "Scan the QR code to extend your session." }), SP_JSX.jsx("img", { src: `https://api.qrserver.com/v1/create-qr-code/?size=192x192&data=${encodeURIComponent(url)}`, alt: "QR Code", style: { width: "192px", height: "192px", margin: "0 auto 8px auto", display: "block" } }), showUrl && (SP_JSX.jsx("div", { style: { backgroundColor: "rgba(0,0,0,0.6)", padding: "12px", borderRadius: "4px", wordBreak: "break-all", fontSize: "12px", color: "#4FC3F7", fontFamily: "monospace", textAlign: "left" }, children: url }))] }))] }), SP_JSX.jsxs("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }, children: [!result && (SP_JSX.jsx(DFL.DialogButton, { onClick: () => setShowUrl((v) => !v), children: showUrl ? "Hide URL" : "Show URL" })), SP_JSX.jsx(DFL.DialogButtonPrimary, { onClick: handleClose, children: "Close" })] })] }));
}
const PROTOCOLS = [
    { data: 0, label: "tcp" },
    { data: 1, label: "udp" },
    { data: 2, label: "http" },
    { data: 3, label: "https" },
    { data: 4, label: "tls" },
];
function ExposeModal({ onClose }) {
    const [port, setPort] = SP_REACT.useState("8080");
    const [protocol, setProtocol] = SP_REACT.useState(0);
    const [password, setPassword] = SP_REACT.useState("");
    const [pin, setPin] = SP_REACT.useState("");
    const [namePrefix, setNamePrefix] = SP_REACT.useState("");
    const [domain, setDomain] = SP_REACT.useState("");
    const [listenPort, setListenPort] = SP_REACT.useState("");
    const [userGroups, setUserGroups] = SP_REACT.useState("");
    const [working, setWorking] = SP_REACT.useState(false);
    const [result, setResult] = SP_REACT.useState(null);
    return (SP_JSX.jsx(DFL.ConfirmModal, { closeModal: working ? undefined : onClose, strTitle: "Expose Local Port", strDescription: SP_JSX.jsx("div", { children: result ? (SP_JSX.jsx("p", { style: { color: result.success ? "#4CAF50" : "#f44336", fontWeight: "bold" }, children: result.success ? (result.stdout || "Port exposed!") : (result.stderr || "Failed") })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("p", { style: { color: "#aaa", fontSize: "12px", marginBottom: "8px" }, children: "Expose a local port via NetBird's reverse proxy. Requires \"Enable Peer Expose\" and the peer's group on the service." }), SP_JSX.jsxs("div", { style: { maxHeight: "48vh", overflowY: "auto", paddingRight: "4px", display: "flex", flexDirection: "column", gap: "4px" }, children: [SP_JSX.jsx(ModalSectionTitle, { title: "Basic", first: true }), SP_JSX.jsx(DFL.TextField, { label: "Port", value: port, disabled: working, onChange: (e) => setPort(e.target.value) }), SP_JSX.jsx(DFL.DropdownItem, { label: "Protocol", menuLabel: "Protocol", selectedOption: protocol, rgOptions: PROTOCOLS, onChange: (opt) => setProtocol(Number(opt.data)) }), SP_JSX.jsx(ModalSectionTitle, { title: "Access" }), SP_JSX.jsx(DFL.TextField, { label: "Password (optional)", value: password, disabled: working, onChange: (e) => setPassword(e.target.value) }), SP_JSX.jsx(DFL.TextField, { label: "PIN (optional)", value: pin, disabled: working, onChange: (e) => setPin(e.target.value) }), SP_JSX.jsx(ModalSectionTitle, { title: "Routing" }), SP_JSX.jsx(DFL.TextField, { label: "Name Prefix (optional)", value: namePrefix, disabled: working, onChange: (e) => setNamePrefix(e.target.value) }), SP_JSX.jsx(DFL.TextField, { label: "Custom Domain (optional)", value: domain, disabled: working, onChange: (e) => setDomain(e.target.value) }), SP_JSX.jsx(DFL.TextField, { label: "Listen Port (optional)", value: listenPort, disabled: working, onChange: (e) => setListenPort(e.target.value) }), SP_JSX.jsx(DFL.TextField, { label: "Allowed User Groups", description: "Comma-separated group names", value: userGroups, disabled: working, onChange: (e) => setUserGroups(e.target.value) })] })] })) }), strOKButtonText: result ? "Close" : "Expose", onOK: async () => {
            if (result) {
                onClose();
                return;
            }
            setWorking(true);
            try {
                const listenPortNum = parseInt(listenPort, 10);
                const r = await exposePort(parseInt(port, 10) || 8080, PROTOCOLS[protocol].label, password || undefined, namePrefix || undefined, pin || undefined, domain || undefined, Number.isFinite(listenPortNum) && listenPortNum > 0 ? listenPortNum : undefined, userGroups || undefined);
                setResult(r);
            }
            catch {
                setResult({ success: false, stderr: "Failed to expose port" });
            }
            setWorking(false);
        } }));
}
function ProfilesModal({ profiles, current, onClose, onChanged }) {
    const [list, setList] = SP_REACT.useState(profiles);
    const [active, setActive] = SP_REACT.useState(current || "");
    const [newName, setNewName] = SP_REACT.useState("");
    const [renameTo, setRenameTo] = SP_REACT.useState(current || "");
    const [selectedRemove, setSelectedRemove] = SP_REACT.useState(0);
    const [working, setWorking] = SP_REACT.useState(false);
    const [notice, setNotice] = SP_REACT.useState("");
    const removable = list.filter((p) => p !== active);
    const removeOptions = removable.map((p, i) => ({ data: i, label: p }));
    const run = async (action, onSuccess, fallbackError) => {
        setWorking(true);
        setNotice("");
        try {
            const r = await action();
            if (r.success) {
                onSuccess(r);
                setNotice(r.stdout || "Done");
                onChanged();
            }
            else {
                setNotice(r.stderr || fallbackError);
            }
        }
        catch {
            setNotice(fallbackError);
        }
        setWorking(false);
    };
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: working ? undefined : onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsx("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: "Manage Profiles" }), notice && SP_JSX.jsx(NoticeBanner, { message: notice }), SP_JSX.jsxs("div", { style: { maxHeight: "58vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingRight: "4px" }, children: [SP_JSX.jsx(DFL.Field, { focusable: true, label: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", minWidth: 0 }, children: [SP_JSX.jsx("span", { style: { minWidth: 0, fontSize: "13px", fontWeight: 600, color: "#e6edf3", overflowWrap: "anywhere" }, children: active || "None" }), SP_JSX.jsx(MetaChip, { color: "#8bd6a0", children: "Active" })] }), description: "Active profile" }), SP_JSX.jsxs("div", { children: [SP_JSX.jsx(DFL.TextField, { label: "Add profile", description: "Create a new NetBird profile", value: newName, disabled: working, onChange: (e) => setNewName(e.target.value) }), SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%", marginTop: "6px" }, disabled: working || !newName.trim(), onClick: () => run(() => addProfile(newName.trim()), () => { setList((prev) => [...prev, newName.trim()]); setNewName(""); }, "Error adding profile"), children: "Add Profile" })] }), SP_JSX.jsxs("div", { children: [SP_JSX.jsx(DFL.TextField, { label: "Rename active profile", description: "Change the name of the active profile", value: renameTo, disabled: working || !active, onChange: (e) => setRenameTo(e.target.value) }), SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%", marginTop: "6px" }, disabled: working || !active || !renameTo.trim() || renameTo.trim() === active, onClick: () => run(() => renameProfile(renameTo.trim()), () => {
                                        const next = renameTo.trim();
                                        setList((prev) => prev.map((p) => (p === active ? next : p)));
                                        setActive(next);
                                        setRenameTo(next);
                                    }, "Error renaming profile"), children: "Rename Profile" })] }), SP_JSX.jsx("div", { children: removable.length === 0 ? (SP_JSX.jsx(DFL.Field, { label: "Remove profile", description: "No other profiles to remove" })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.DropdownItem, { label: "Remove profile", description: "Select a non-active profile", menuLabel: "Profile to remove", selectedOption: Math.min(selectedRemove, removable.length - 1), disabled: working, rgOptions: removeOptions, onChange: (opt) => setSelectedRemove(Number(opt.data)) }), SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%", marginTop: "6px" }, disabled: working, onClick: () => {
                                            const name = removable[Math.min(selectedRemove, removable.length - 1)];
                                            run(() => removeProfile(name), () => { setList((prev) => prev.filter((p) => p !== name)); setSelectedRemove(0); }, "Error removing profile");
                                        }, children: "Remove Profile" })] })) })] }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: "2px" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { disabled: working, onClick: onClose, children: "Close" }) })] }) }));
}
function ConfigurationModal({ managementUrl, setupKey, onManagementUrlChange, onSetupKeyChange, onClose }) {
    const [url, setUrl] = SP_REACT.useState(managementUrl);
    const [working, setWorking] = SP_REACT.useState(false);
    const [notice, setNotice] = SP_REACT.useState("");
    const handleSave = async () => {
        setWorking(true);
        setNotice("");
        try {
            const r = await saveManagementUrl(url);
            if (r.success) {
                localStorage.setItem("netbird_mgmt_url", url);
                onManagementUrlChange(url);
            }
            setNotice(r.success ? (r.stdout || "Management URL saved") : (r.stderr || "Failed to save management URL"));
        }
        catch {
            setNotice("Failed to save management URL");
        }
        setWorking(false);
    };
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: working ? undefined : onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsx("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: "Connection Settings" }), notice && SP_JSX.jsx(NoticeBanner, { message: notice }), SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "12px", maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }, children: [SP_JSX.jsxs("div", { children: [SP_JSX.jsx(DFL.TextField, { label: "Management URL", description: "NetBird management server address", value: url, disabled: working, onChange: (e) => setUrl(e.target.value) }), SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%", marginTop: "6px" }, disabled: working || !url.trim(), onClick: handleSave, children: working ? "Saving…" : "Save URL" })] }), SP_JSX.jsx(DFL.TextField, { label: "Setup Key", description: "Optional pre-auth key (saved as you type)", value: setupKey, disabled: working, onChange: (e) => onSetupKeyChange(e.target.value) })] }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: "2px" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { disabled: working, onClick: onClose, children: "Close" }) })] }) }));
}
function PeerField({ peer, detailed }) {
    const peerColor = peer.status === "connected" ? "#4CAF50" : peer.status === "idle" ? "#ff9800" : peer.status === "connecting" ? "#4FC3F7" : "#f44336";
    const addresses = detailed
        ? [peer.ip, peer.ipv6].filter(Boolean).join(" · ")
        : (peer.ip || peer.ipv6 || "");
    return (SP_JSX.jsx(DFL.Field, { focusable: true, label: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "6px", minWidth: 0 }, children: [SP_JSX.jsx("span", { style: { minWidth: 0, flex: 1, fontSize: detailed ? "13px" : "12px", fontWeight: 600, color: "#e6edf3", lineHeight: 1.25, overflowWrap: "anywhere" }, children: peer.fqdn || peer.ip || "Unknown peer" }), SP_JSX.jsx(StatusPill, { label: peer.status || "unknown", color: peerColor })] }), description: SP_JSX.jsxs("div", { style: { minWidth: 0, lineHeight: 1.35 }, children: [addresses && (SP_JSX.jsx("div", { style: { fontSize: "9px", color: "#7f97ad", fontFamily: "monospace", overflowWrap: "anywhere", wordBreak: "break-all" }, children: addresses })), SP_JSX.jsxs("div", { style: { marginTop: "4px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3px 8px", fontSize: "10px", color: "#8ba6bc" }, children: [peer.connection_type && (SP_JSX.jsx("span", { style: { color: peer.connection_type === "P2P" ? "#4FC3F7" : "#ff9800" }, children: peer.connection_type })), peer.latency && SP_JSX.jsx("span", { children: peer.latency }), (peer.bytes_rx > 0 || peer.bytes_tx > 0) && (SP_JSX.jsxs("span", { children: ["\u2193 ", formatBytes(peer.bytes_rx), " \u00B7 \u2191 ", formatBytes(peer.bytes_tx)] })), peer.rosenpass_enabled && SP_JSX.jsx("span", { style: { color: "#8bd6a0" }, children: "Rosenpass" })] }), detailed && peer.networks && peer.networks.length > 0 && (SP_JSX.jsxs("div", { style: { marginTop: "3px", fontSize: "10px", color: "#7f97ad", overflowWrap: "anywhere" }, children: ["Networks: ", peer.networks.join(", ")] })), detailed && peer.relay_address && (SP_JSX.jsxs("div", { style: { marginTop: "2px", fontSize: "10px", color: "#7f97ad", overflowWrap: "anywhere" }, children: ["Relay: ", peer.relay_address] }))] }) }));
}
function PeersModal({ peers, onClose }) {
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsxs("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: ["Peers (", peers.length, ")"] }), SP_JSX.jsx("div", { style: { maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }, children: peers.map((peer, i) => (SP_JSX.jsx("div", { style: { marginBottom: "6px" }, children: SP_JSX.jsx(PeerField, { peer: peer, detailed: true }) }, i))) }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { onClick: onClose, children: "Close" }) })] }) }));
}
function EventsModal({ events, onClose }) {
    const ordered = events.slice().reverse();
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsxs("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: ["Events (", events.length, ")"] }), SP_JSX.jsx("div", { style: { maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }, children: ordered.length === 0 ? (SP_JSX.jsx("p", { style: { margin: 0, fontSize: "12px", color: "#8ba6bc" }, children: "No recent events" })) : ordered.map((ev, i) => (SP_JSX.jsx("div", { style: { marginBottom: "6px" }, children: SP_JSX.jsx(DFL.Field, { label: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "flex-start", gap: "6px", minWidth: 0 }, children: [SP_JSX.jsx("span", { style: { width: "6px", height: "6px", borderRadius: "50%", backgroundColor: severityColor(ev.severity), flexShrink: 0, marginTop: "4px" } }), SP_JSX.jsx("span", { style: { minWidth: 0, fontSize: "12px", color: "#ddd", lineHeight: 1.35, overflowWrap: "anywhere" }, children: ev.user_message || ev.message })] }), description: SP_JSX.jsxs("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "2px 8px", fontSize: "9px", color: "#66798c" }, children: [SP_JSX.jsxs("span", { children: [ev.severity, ev.category ? ` · ${ev.category}` : ""] }), SP_JSX.jsx("span", { style: { minWidth: 0, overflowWrap: "anywhere" }, children: ev.timestamp && !Number.isNaN(new Date(ev.timestamp).getTime()) ? new Date(ev.timestamp).toLocaleString() : ev.timestamp })] }) }) }, ev.id || i))) }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { onClick: onClose, children: "Close" }) })] }) }));
}
function ForwardingRulesModal({ rules, onClose }) {
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsxs("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: ["Port Forwarding (", rules.length, ")"] }), SP_JSX.jsx("div", { style: { maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }, children: rules.map((rule, i) => (SP_JSX.jsx("div", { style: { marginBottom: "6px" }, children: SP_JSX.jsx(DFL.Field, { label: SP_JSX.jsx("pre", { style: { margin: 0, fontSize: "11px", color: "#ccc", fontFamily: "monospace", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }, children: rule.raw }) }) }, i))) }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { onClick: onClose, children: "Close" }) })] }) }));
}
function ActionsModal({ onClose, onChanged }) {
    const [working, setWorking] = SP_REACT.useState(null);
    const [notice, setNotice] = SP_REACT.useState("");
    const run = async (kind) => {
        setWorking(kind);
        setNotice(kind === "bundle" ? "Creating debug bundle…" : "Deregistering peer…");
        try {
            if (kind === "bundle") {
                const r = await createDebugBundle(true, true);
                setNotice(r.success ? `Debug bundle: ${r.stdout || "created"}` : (r.stderr || "Failed to create debug bundle"));
            }
            else {
                const r = await deregister();
                if (r.success) {
                    onChanged();
                    setNotice(r.stdout || "Peer deregistered");
                }
                else {
                    setNotice(r.stderr || "Failed to deregister peer");
                }
            }
        }
        catch {
            setNotice(kind === "bundle" ? "Failed to create debug bundle" : "Failed to deregister peer");
        }
        setWorking(null);
    };
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: working ? undefined : onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "10px" }, children: [SP_JSX.jsx("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: "More Actions" }), notice && SP_JSX.jsx(NoticeBanner, { message: notice }), SP_JSX.jsx(DFL.Field, { label: "Diagnostics", description: "Create an anonymized diagnostic bundle.", childrenLayout: "below", childrenContainerWidth: "max", children: SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%" }, disabled: Boolean(working), onClick: () => run("bundle"), children: working === "bundle" ? "Creating Bundle…" : "Create Debug Bundle" }) }), SP_JSX.jsx(DFL.Field, { label: "Device", description: "Remove this device from the NetBird network.", childrenLayout: "below", childrenContainerWidth: "max", children: SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%" }, disabled: Boolean(working), onClick: () => run("deregister"), children: working === "deregister" ? "Deregistering…" : "Deregister Peer" }) }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: "4px" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { disabled: Boolean(working), onClick: onClose, children: "Close" }) })] }) }));
}
const CONNECTION_SETTINGS = [
    { key: "disableAutoConnect", sendKey: "disableAutoConnect", mdm: "disableAutoConnect", label: "Disable Auto-Connect", desc: "Do not auto-connect when the daemon starts" },
    { key: "lazyConnectionEnabled", sendKey: "lazyConnectionEnabled", mdm: "lazyConnection", label: "Lazy Connections", desc: "Keep idle tunnels disconnected until traffic needs them" },
    { key: "networkMonitor", sendKey: "networkMonitor", mdm: "networkMonitor", label: "Network Monitor", desc: "Detect network changes and reconnect automatically" },
    { key: "forceRelay", sendKey: "forceRelay", mdm: "forceRelay", label: "Force Relay", desc: "Always use a relay instead of direct P2P connections" },
    { key: "disableClientRoutes", sendKey: "disableClientRoutes", mdm: "disableClientRoutes", label: "Disable Client Routes", desc: "Ignore routes pushed by the management server" },
    { key: "disableServerRoutes", sendKey: "disableServerRoutes", mdm: "disableServerRoutes", label: "Disable Server Routes", desc: "Do not advertise routes to other peers" },
];
const SECURITY_SETTINGS = [
    { key: "blockInbound", sendKey: "blockInbound", mdm: "blockInbound", label: "Block Inbound", desc: "Block all inbound connections for extra security" },
    { key: "blockLanAccess", sendKey: "blockLanAccess", mdm: "blockLANAccess", label: "Block LAN Access", desc: "Block access to LAN devices" },
    { key: "disableFirewall", sendKey: "disableFirewall", mdm: "disableFirewall", label: "Disable Firewall", desc: "Do not manage firewall rules for inbound traffic" },
    { key: "disableNotifications", sendKey: "disableNotifications", mdm: "disableNotifications", label: "Disable Notifications", desc: "Do not show NetBird notifications" },
    { key: "disableIpv6", sendKey: "disableIpv6", mdm: "disableIPv6", label: "Disable IPv6", desc: "Disable IPv6 on the WireGuard interface" },
    { key: "disableDns", sendKey: "disableDns", mdm: "disableDNS", label: "Disable DNS", desc: "Do not manage DNS resolution" },
];
const POST_QUANTUM_SETTINGS = [
    { key: "pqMlkemEnabled", sendKey: "pqMlkemEnabled", mdm: "mlkemEnabled", label: "Post-Quantum ML-KEM", desc: "Enable ML-KEM post-quantum key exchange (replaces Rosenpass)" },
    { key: "pqMlkemStrict", sendKey: "pqMlkemStrict", mdm: "mlkemStrict", label: "ML-KEM Strict", desc: "Block traffic until the post-quantum key is established", requiresKey: "pqMlkemEnabled", indent: 1 },
    { key: "rosenpassEnabled", sendKey: "rosenpassEnabled", mdm: "rosenpassEnabled", label: "Rosenpass (legacy)", desc: "Enable post-quantum handshake encryption (legacy)" },
    { key: "rosenpassPermissive", sendKey: "rosenpassPermissive", mdm: "rosenpassPermissive", label: "Rosenpass Permissive", desc: "Allow peers without Rosenpass support", requiresKey: "rosenpassEnabled", indent: 1 },
];
const REMOTE_SSH_SETTINGS = [
    { key: "serverSSHAllowed", sendKey: "serverSSHAllowed", mdm: "allowServerSSH", label: "SSH Server", desc: "Allow SSH access to this peer through NetBird" },
    { key: "enableSSHRoot", sendKey: "enableSSHRoot", mdm: "enableSSHRoot", label: "SSH Root Login", desc: "Allow root login over NetBird SSH", requiresKey: "serverSSHAllowed", indent: 1 },
    { key: "enableSSHSFTP", sendKey: "enableSSHSFTP", mdm: "enableSSHSFTP", label: "SSH SFTP", desc: "Enable SFTP subsystem over NetBird SSH", requiresKey: "serverSSHAllowed", indent: 1 },
    { key: "enableSSHLocalPortForwarding", sendKey: "enableSSHLocalPortForwarding", mdm: "enableSSHLocalPortForwarding", label: "SSH Local Forwarding", desc: "Allow local port forwarding over SSH", requiresKey: "serverSSHAllowed", indent: 1 },
    { key: "enableSSHRemotePortForwarding", sendKey: "enableSSHRemotePortForwarding", mdm: "enableSSHRemotePortForwarding", label: "SSH Remote Forwarding", desc: "Allow remote port forwarding over SSH", requiresKey: "serverSSHAllowed", indent: 1 },
    { key: "disableSSHAuth", sendKey: "disableSSHAuth", mdm: "disableSSHAuth", label: "Disable SSH Auth", desc: "Disable NetBird SSH authentication (not recommended)", requiresKey: "serverSSHAllowed", indent: 1 },
];
const REMOTE_VNC_SETTINGS = [
    { key: "serverVNCAllowed", sendKey: "serverVNCAllowed", mdm: "allowServerVNC", label: "VNC Server", desc: "Allow remote VNC access to this peer through NetBird" },
    { key: "disableVNCApproval", sendKey: "disableVNCApproval", mdm: "disableVNCApproval", label: "Disable VNC Approval", desc: "Do not require local approval for inbound VNC sessions", requiresKey: "serverVNCAllowed", indent: 1 },
];
const ADVANCED_SETTINGS = [
    { key: "remoteJobsAllowed", sendKey: "remoteJobsAllowed", mdm: "allowRemoteJobs", label: "Allow Remote Jobs", desc: "Allow management-requested jobs such as debug bundles" },
];
const ALL_SETTING_DEFS = new Map([...CONNECTION_SETTINGS, ...SECURITY_SETTINGS, ...POST_QUANTUM_SETTINGS, ...REMOTE_SSH_SETTINGS, ...REMOTE_VNC_SETTINGS, ...ADVANCED_SETTINGS].map((s) => [s.key, s]));
const pickSettings = (...keys) => keys.map((key) => ALL_SETTING_DEFS.get(key)).filter((s) => Boolean(s));
const QUICK_ACCESS_SETTINGS = pickSettings("blockInbound", "lazyConnectionEnabled", "forceRelay");
const SETTINGS_CATEGORIES = [
    { data: "connection", label: "Connection" },
    { data: "security", label: "Security" },
    { data: "post-quantum", label: "Post-Quantum" },
    { data: "remote", label: "Remote Access" },
    { data: "advanced", label: "Advanced" },
];
const LOG_LEVEL_OPTIONS = ["PANIC", "FATAL", "ERROR", "WARN", "INFO", "DEBUG", "TRACE"].map((level) => ({ data: level, label: level }));
function SettingsModal({ initialConfig, features, onClose }) {
    const [cfg, setCfg] = SP_REACT.useState(initialConfig);
    const [category, setCategory] = SP_REACT.useState("connection");
    const [working, setWorking] = SP_REACT.useState(false);
    const [notice, setNotice] = SP_REACT.useState("");
    const [metricsAddress, setMetricsAddress] = SP_REACT.useState("");
    const [logLevel, setLogLevelState] = SP_REACT.useState("");
    const [logWorking, setLogWorking] = SP_REACT.useState(false);
    SP_REACT.useEffect(() => {
        let cancelled = false;
        getLogLevel().then((r) => { if (!cancelled && r?.level)
            setLogLevelState(r.level); }).catch(() => { });
        return () => { cancelled = true; };
    }, []);
    const advancedHidden = Boolean(features?.disable_advanced_view);
    const categoryOptions = SETTINGS_CATEGORIES.filter((c) => c.data !== "advanced" || !advancedHidden);
    const activeCategory = categoryOptions.some((c) => c.data === category) ? category : "connection";
    const activeCategoryIndex = Math.max(0, categoryOptions.findIndex((c) => c.data === activeCategory));
    const categoryRgOptions = categoryOptions.map((c, i) => ({ data: i, label: c.label }));
    const logLevelIndex = LOG_LEVEL_OPTIONS.findIndex((o) => o.data === logLevel);
    const logLevelSelected = logLevelIndex >= 0 ? logLevelIndex : LOG_LEVEL_OPTIONS.findIndex((o) => o.data === "INFO");
    const handleToggle = async (s, value) => {
        setCfg((prev) => ({ ...prev, [s.key]: value }));
        setWorking(true);
        setNotice("");
        try {
            const r = await applySettings({ [s.sendKey]: value });
            setNotice(r.success ? (r.stdout || "Settings applied") : (r.stderr || "Failed to apply setting"));
        }
        catch {
            setNotice("Failed to apply setting");
        }
        const fresh = await getSettings().catch(() => null);
        if (fresh?.config)
            setCfg(fresh.config);
        setWorking(false);
    };
    const handleSaveMetrics = async () => {
        setWorking(true);
        setNotice("");
        try {
            const trimmed = metricsAddress.trim();
            const r = await applySettings({ enableLocalMetrics: Boolean(trimmed), localMetricsAddress: trimmed });
            setNotice(r.success ? (r.stdout || "Local metrics settings applied") : (r.stderr || "Failed to apply local metrics settings"));
        }
        catch {
            setNotice("Failed to apply local metrics settings");
        }
        setWorking(false);
    };
    const handleLogLevel = async (level) => {
        setLogWorking(true);
        setNotice("");
        try {
            const r = await setLogLevel(level);
            if (r.success)
                setLogLevelState(level);
            setNotice(r.success ? (r.stdout || `Log level set to ${level}`) : (r.stderr || "Failed to set log level"));
        }
        catch {
            setNotice("Failed to set log level");
        }
        setLogWorking(false);
    };
    const renderSetting = (s) => {
        const managedByMdm = s.mdm ? ((cfg?.mDMManagedFields || []).includes(s.mdm)) : false;
        const missingRequirement = s.requiresKey ? !Boolean(cfg?.[s.requiresKey]) : false;
        return (SP_JSX.jsx("div", { children: SP_JSX.jsx(DFL.ToggleField, { label: s.label, description: managedByMdm ? `${s.desc} — Managed by MDM` : s.desc, checked: Boolean(cfg?.[s.key]), disabled: working || managedByMdm || missingRequirement, indentLevel: s.indent, onChange: (v) => handleToggle(s, v) }) }, s.key));
    };
    return (SP_JSX.jsx(DFL.ModalRoot, { closeModal: working ? undefined : onClose, onEscKeypress: onClose, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "8px" }, children: [SP_JSX.jsx("p", { style: { margin: 0, fontSize: "18px", fontWeight: "bold" }, children: "Settings" }), SP_JSX.jsx(DFL.DropdownItem, { label: "Category", menuLabel: "Settings Category", selectedOption: activeCategoryIndex, disabled: working, rgOptions: categoryRgOptions, onChange: (opt) => {
                        const next = categoryOptions[Number(opt.data)];
                        if (next)
                            setCategory(next.data);
                    } }), notice && SP_JSX.jsx(NoticeBanner, { message: notice }), SP_JSX.jsxs("div", { style: { maxHeight: "56vh", overflowY: "auto", paddingRight: "4px" }, children: [activeCategory === "connection" && CONNECTION_SETTINGS.map(renderSetting), activeCategory === "security" && SECURITY_SETTINGS.map(renderSetting), activeCategory === "post-quantum" && POST_QUANTUM_SETTINGS.map(renderSetting), activeCategory === "remote" && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(ModalSectionTitle, { title: "SSH", first: true }), REMOTE_SSH_SETTINGS.map(renderSetting), SP_JSX.jsx(ModalSectionTitle, { title: "VNC" }), REMOTE_VNC_SETTINGS.map(renderSetting)] })), activeCategory === "advanced" && !advancedHidden && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [ADVANCED_SETTINGS.map(renderSetting), SP_JSX.jsx(ModalSectionTitle, { title: "Local Metrics" }), SP_JSX.jsx(DFL.TextField, { label: "Listen Address", description: "Empty disables the local metrics endpoint", value: metricsAddress, disabled: working, onChange: (e) => setMetricsAddress(e.target.value) }), SP_JSX.jsx(DFL.DialogButton, { style: { width: "100%", marginTop: "6px" }, disabled: working, onClick: handleSaveMetrics, children: "Apply Metrics" }), SP_JSX.jsx(ModalSectionTitle, { title: "Daemon" }), SP_JSX.jsx(DFL.DropdownItem, { label: "Log Level", menuLabel: "Log Level", selectedOption: logLevelSelected, disabled: logWorking, rgOptions: LOG_LEVEL_OPTIONS, onChange: (opt) => handleLogLevel(String(opt.data)) })] }))] }), SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: "4px" }, children: SP_JSX.jsx(DFL.DialogButtonPrimary, { disabled: working, onClick: onClose, children: "Close" }) })] }) }));
}
function Content() {
    const [systemInfo, setSystemInfo] = SP_REACT.useState(null);
    const [statusInfo, setStatusInfo] = SP_REACT.useState(null);
    const [peers, setPeers] = SP_REACT.useState([]);
    const [networks, setNetworks] = SP_REACT.useState([]);
    const [forwardingRules, setForwardingRules] = SP_REACT.useState([]);
    const [profiles, setProfiles] = SP_REACT.useState({ profiles: [], current: "" });
    const [loading, setLoading] = SP_REACT.useState(true);
    const [actionLoading, setActionLoading] = SP_REACT.useState(false);
    const [managementUrl, setManagementUrl] = SP_REACT.useState("");
    const [setupKey, setSetupKey] = SP_REACT.useState(() => {
        if (typeof window !== "undefined")
            return localStorage.getItem("netbird_setup_key") || "";
        return "";
    });
    const [settings, setSettings] = SP_REACT.useState(null);
    const [cfg, setCfg] = SP_REACT.useState(null);
    const [events, setEvents] = SP_REACT.useState([]);
    const [notice, setNotice] = SP_REACT.useState("");
    const [noticeScope, setNoticeScope] = SP_REACT.useState("status");
    const [refreshing, setRefreshing] = SP_REACT.useState(false);
    const pollRef = SP_REACT.useRef(null);
    const quickAccessVisible = useQuickAccessVisible();
    const showNotice = SP_REACT.useCallback((message, scope) => {
        setNotice(message);
        setNoticeScope(scope);
    }, []);
    const fetchSystemInfo = SP_REACT.useCallback(async () => {
        setLoading(true);
        try {
            setSystemInfo(await getSystemInfo());
        }
        catch (err) {
            console.error("Failed to get system info:", err);
        }
        finally {
            setLoading(false);
        }
    }, []);
    const fetchStatus = SP_REACT.useCallback(async () => {
        try {
            const [statusResult, peersResult, networksResult, fwd, prof, eventsResult] = await Promise.all([
                getStatus(), getPeers(), getNetworks(), getForwardingRules(), getProfiles(), getEvents(),
            ]);
            setStatusInfo(statusResult);
            setPeers(peersResult);
            setNetworks(networksResult);
            setForwardingRules(fwd);
            if (prof)
                setProfiles(prof);
            setEvents(eventsResult.length > 0 ? eventsResult : (statusResult.events || []));
        }
        catch (err) {
            console.error("Failed to fetch status:", err);
        }
    }, []);
    const fetchManagementUrl = SP_REACT.useCallback(async () => {
        try {
            const [url, s] = await Promise.all([getManagementUrl(), getSettings()]);
            if (url)
                setManagementUrl(url);
            if (s) {
                setSettings(s);
                setCfg(s.config || {});
            }
        }
        catch (err) {
            console.error("Failed to get management URL:", err);
        }
    }, []);
    SP_REACT.useEffect(() => { fetchSystemInfo(); }, [fetchSystemInfo]);
    SP_REACT.useEffect(() => {
        if (systemInfo?.netbird_installed) {
            fetchStatus();
            fetchManagementUrl();
        }
    }, [systemInfo, fetchStatus, fetchManagementUrl]);
    SP_REACT.useEffect(() => {
        if (pollRef.current)
            clearInterval(pollRef.current);
        if (systemInfo?.netbird_installed && quickAccessVisible)
            pollRef.current = setInterval(fetchStatus, 5000);
        return () => { if (pollRef.current)
            clearInterval(pollRef.current); };
    }, [systemInfo?.netbird_installed, fetchStatus, quickAccessVisible]);
    SP_REACT.useEffect(() => {
        if (quickAccessVisible && systemInfo?.netbird_installed)
            fetchStatus();
    }, [quickAccessVisible, systemInfo?.netbird_installed, fetchStatus]);
    const showAuthModal = (url) => {
        let closeModal = () => { };
        const C = () => SP_JSX.jsx(AuthModal, { url: url, onClose: closeModal });
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Authenticate", popupWidth: 420, popupHeight: 520 });
        closeModal = modal.Close;
    };
    const handleToggleConnection = SP_REACT.useCallback(async (value) => {
        setActionLoading(true);
        try {
            if (value) {
                const result = await connect(managementUrl, setupKey || undefined);
                if (result.auth_url)
                    showAuthModal(result.auth_url);
                else if (result.success === false)
                    showNotice(result.stderr || "Failed to connect", "login");
            }
            else {
                const result = await disconnect();
                if (result.success === false)
                    showNotice(result.stderr || "Failed to disconnect", "status");
            }
            await new Promise(r => setTimeout(r, 1500));
            await fetchStatus();
        }
        catch (err) {
            console.error("Toggle failed:", err);
            showNotice("Failed to update connection", "status");
        }
        finally {
            setActionLoading(false);
        }
    }, [managementUrl, setupKey, fetchStatus, showNotice]);
    const handleNetworkToggle = SP_REACT.useCallback(async (name, value) => {
        setActionLoading(true);
        try {
            if (value) {
                const isExitNode = (n) => Boolean(n.is_exit_node) || Boolean(n.network?.includes("0.0.0.0/0")) || Boolean(n.network?.includes("::/0"));
                const exiting = networks.filter(n => n.name !== name && isExitNode(n) && n.status === "Connected");
                for (const n of exiting)
                    await networkDown(n.name);
                await networkUp(name);
            }
            else {
                await networkDown(name);
            }
            await new Promise(r => setTimeout(r, 500));
            await fetchStatus();
        }
        catch (err) {
            console.error("Network toggle failed:", err);
        }
        finally {
            setActionLoading(false);
        }
    }, [fetchStatus, networks]);
    const handleExitNodeChange = SP_REACT.useCallback(async (choice) => {
        setActionLoading(true);
        try {
            const exitNodes = networks.filter(n => n.is_exit_node || n.network?.includes("0.0.0.0/0") || n.network?.includes("::/0"));
            for (const n of exitNodes) {
                if (n.status === "Connected")
                    await networkDown(n.name);
            }
            if (choice > 0 && exitNodes[choice - 1]) {
                await networkUp(exitNodes[choice - 1].name);
            }
            await new Promise(r => setTimeout(r, 500));
            await fetchStatus();
        }
        catch (err) {
            console.error("Exit node change failed:", err);
        }
        finally {
            setActionLoading(false);
        }
    }, [fetchStatus, networks]);
    const handleProfileSwitch = SP_REACT.useCallback(async (name) => {
        setActionLoading(true);
        try {
            await selectProfile(name);
            await new Promise(r => setTimeout(r, 1000));
            await fetchStatus();
        }
        catch (err) {
            console.error("Profile switch failed:", err);
        }
        finally {
            setActionLoading(false);
        }
    }, [fetchStatus]);
    const handleSettingToggle = SP_REACT.useCallback(async (s, value) => {
        setCfg((prev) => ({ ...(prev || {}), [s.key]: value }));
        try {
            const r = await applySettings({ [s.sendKey]: value });
            showNotice(r.success ? (r.stdout || "Settings applied") : (r.stderr || "Failed to apply setting"), "settings");
        }
        catch (err) {
            console.error("Apply setting failed:", err);
            showNotice("Failed to apply setting", "settings");
        }
        const fresh = await getSettings().catch(() => null);
        if (fresh)
            setCfg(fresh.config || {});
    }, [showNotice]);
    const handleDismissWarning = SP_REACT.useCallback(async () => {
        try {
            const r = await dismissSessionWarning();
            showNotice(r.success ? (r.stdout || "Session warning dismissed") : (r.stderr || "Failed to dismiss warning"), "status");
        }
        catch (err) {
            console.error("Dismiss warning failed:", err);
            showNotice("Failed to dismiss warning", "status");
        }
    }, [showNotice]);
    const handleRenewSession = SP_REACT.useCallback(async () => {
        setActionLoading(true);
        try {
            const r = await requestSessionRenewal();
            if (!r.success || !r.auth_url) {
                showNotice(r.stderr || "Cannot start session renewal", "status");
                return;
            }
            let closeModal = () => { };
            const C = () => (SP_JSX.jsx(RenewSessionModal, { url: r.auth_url || "", userCode: r.user_code || "", deviceCode: r.device_code || "", onClose: closeModal, onRenewed: fetchStatus }));
            const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Extend Session", popupWidth: 420, popupHeight: 520 });
            closeModal = modal.Close;
        }
        catch (err) {
            console.error("Renew failed:", err);
            showNotice("Failed to start session renewal", "status");
        }
        finally {
            setActionLoading(false);
        }
    }, [fetchStatus, showNotice]);
    const handleSaveSetupKey = SP_REACT.useCallback((key) => {
        setSetupKey(key);
        localStorage.setItem("netbird_setup_key", key);
    }, []);
    const handleRefresh = SP_REACT.useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([fetchStatus(), fetchManagementUrl()]);
        }
        catch (err) {
            console.error("Refresh failed:", err);
        }
        finally {
            setRefreshing(false);
        }
    }, [fetchStatus, fetchManagementUrl]);
    const showExposeModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => SP_JSX.jsx(ExposeModal, { onClose: closeModal });
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Expose", popupWidth: 460, popupHeight: 760 });
        closeModal = modal.Close;
    }, []);
    const showProfilesModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => (SP_JSX.jsx(ProfilesModal, { profiles: profiles.profiles, current: profiles.current, onClose: closeModal, onChanged: fetchStatus }));
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Profiles", popupWidth: 420, popupHeight: 620 });
        closeModal = modal.Close;
    }, [profiles, fetchStatus]);
    const showConfigurationModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => (SP_JSX.jsx(ConfigurationModal, { managementUrl: managementUrl, setupKey: setupKey, onManagementUrlChange: setManagementUrl, onSetupKeyChange: handleSaveSetupKey, onClose: closeModal }));
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Connection Settings", popupWidth: 420, popupHeight: 420 });
        closeModal = modal.Close;
    }, [managementUrl, setupKey, handleSaveSetupKey]);
    const showSettingsModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => (SP_JSX.jsx(SettingsModal, { initialConfig: cfg || {}, features: settings?.features || {}, onClose: () => { closeModal(); fetchManagementUrl(); } }));
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Settings", popupWidth: 460, popupHeight: 760 });
        closeModal = modal.Close;
    }, [cfg, settings, fetchManagementUrl]);
    const showPeersModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => SP_JSX.jsx(PeersModal, { peers: peers, onClose: closeModal });
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Peers", popupWidth: 460, popupHeight: 700 });
        closeModal = modal.Close;
    }, [peers]);
    const showEventsModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => SP_JSX.jsx(EventsModal, { events: events, onClose: closeModal });
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Events", popupWidth: 460, popupHeight: 700 });
        closeModal = modal.Close;
    }, [events]);
    const showForwardingRulesModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => SP_JSX.jsx(ForwardingRulesModal, { rules: forwardingRules, onClose: closeModal });
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "Port Forwarding", popupWidth: 460, popupHeight: 650 });
        closeModal = modal.Close;
    }, [forwardingRules]);
    const showActionsModal = SP_REACT.useCallback(() => {
        let closeModal = () => { };
        const C = () => SP_JSX.jsx(ActionsModal, { onClose: closeModal, onChanged: fetchStatus });
        const modal = DFL.showModal(SP_JSX.jsx(C, {}), window, { strTitle: "More Actions", popupWidth: 420, popupHeight: 440 });
        closeModal = modal.Close;
    }, [fetchStatus]);
    if (loading) {
        return SP_JSX.jsx(DFL.PanelSection, { title: "Status", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(LoadingSpinner, {}) }) });
    }
    if (!systemInfo?.netbird_installed) {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSection, { title: "Status", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("p", { style: { margin: 0, color: "#ff9800" }, children: "NetBird is not installed on this system." }) }) }), SP_JSX.jsx(SetupGuide, {})] }));
    }
    const needsLogin = statusInfo?.daemon_status === "NeedsLogin";
    const isConnected = statusInfo?.connected || false;
    const authFailed = statusInfo?.daemon_status === "LoginFailed";
    const connecting = statusInfo?.daemon_status === "Connecting";
    const displayLabel = isConnected ? "Connected" : needsLogin ? "Needs Login" : authFailed ? "Auth Failed" : connecting ? "Connecting" : "Disconnected";
    const displayColor = isConnected ? "#4CAF50" : needsLogin ? "#ff9800" : authFailed ? "#f44336" : connecting ? "#4FC3F7" : "#f44336";
    const profileOptions = profiles.profiles.map((p, i) => ({ data: i, label: p }));
    const sessionMs = statusInfo?.session_expires_at ? new Date(statusInfo.session_expires_at).getTime() - Date.now() : 0;
    const sessionValid = isConnected && sessionMs > 0;
    const sessionWarning = sessionValid && sessionMs < 5 * 60 * 1000;
    const localPeer = statusInfo?.local_peer;
    const mgmtState = statusInfo?.management_state;
    const signalState = statusInfo?.signal_state;
    const relays = statusInfo?.relays || [];
    const activeRelay = relays.find(r => r.available) || relays[0];
    const mgmtColor = mgmtState ? (mgmtState.connected ? "#4CAF50" : "#f44336") : "#666";
    const mgmtDetail = mgmtState ? (mgmtState.connected ? "OK" : "Offline") : "Unknown";
    const signalColor = signalState ? (signalState.connected ? "#4CAF50" : "#f44336") : "#666";
    const signalDetail = signalState ? (signalState.connected ? "OK" : "Offline") : "Unknown";
    const relayColor = relays.length === 0 ? "#666" : activeRelay?.available ? "#4CAF50" : "#ff9800";
    const relayDetail = relays.length === 0 ? "None" : activeRelay?.available ? (activeRelay.transport || "OK") : "Offline";
    const isExitNode = (n) => Boolean(n.is_exit_node) || Boolean(n.network?.includes("0.0.0.0/0")) || Boolean(n.network?.includes("::/0"));
    const exitNodes = networks.filter(isExitNode);
    const regularNetworks = exitNodes.length > 0 ? networks.filter(n => !isExitNode(n)) : networks;
    const activeExitNode = exitNodes.find(n => n.status === "Connected");
    const exitOptions = [{ data: 0, label: "None" }, ...exitNodes.map((n, i) => ({ data: i + 1, label: n.name || n.network || `Exit ${i + 1}` }))];
    const selectedExitOption = activeExitNode ? exitNodes.indexOf(activeExitNode) + 1 : 0;
    const sshSessions = statusInfo?.ssh_server_state?.sessions || [];
    const vncSessions = statusInfo?.vnc_server_state?.sessions || [];
    const securityLabel = localPeer?.mlkem_enabled
        ? (localPeer.mlkem_strict ? "ML-KEM Strict" : "ML-KEM")
        : localPeer?.rosenpass_enabled ? "Rosenpass" : "Standard";
    const settingsReady = Boolean(settings && !settings.error && cfg && Object.keys(cfg).length > 0);
    const visiblePeers = peers.slice(0, 3);
    const renderSetting = (s) => {
        const managedByMdm = s.mdm ? ((cfg?.mDMManagedFields || []).includes(s.mdm)) : false;
        const missingRequirement = s.requiresKey ? !Boolean(cfg?.[s.requiresKey]) : false;
        return (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: s.label, description: managedByMdm ? `${s.desc} — Managed by MDM` : s.desc, checked: Boolean(cfg?.[s.key]), disabled: actionLoading || managedByMdm || missingRequirement, indentLevel: s.indent, onChange: (v) => handleSettingToggle(s, v) }) }, s.key));
    };
    if (!isConnected && (needsLogin || authFailed)) {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSection, { title: "Status", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { focusable: true, label: SP_JSX.jsx("span", { style: { fontSize: "16px", fontWeight: "bold", color: displayColor }, children: displayLabel }), description: authFailed ? "Authentication failed. Check your credentials and try again." : "Log in to connect to your NetBird network." }) }) }), SP_JSX.jsxs(DFL.PanelSection, { title: "Login", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.TextField, { label: "Management URL", description: "NetBird management server address", value: managementUrl, disabled: actionLoading, onChange: (e) => setManagementUrl(e.target.value) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.TextField, { label: "Setup Key", description: "Optional: pre-authentication key", value: setupKey, disabled: actionLoading, onChange: (e) => handleSaveSetupKey(e.target.value) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading, onClick: () => handleToggleConnection(true), children: "Authenticate & Connect" }) }), notice && noticeScope === "login" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(NoticeBanner, { message: notice }) }))] })] }));
    }
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(DFL.PanelSection, { title: "Status", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.Field, { focusable: true, label: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }, children: [SP_JSX.jsx("span", { style: { width: "8px", height: "8px", borderRadius: "50%", backgroundColor: displayColor, flexShrink: 0 } }), SP_JSX.jsx("span", { style: { fontSize: "16px", fontWeight: "bold", color: displayColor }, children: displayLabel })] }), description: localPeer?.fqdn ? SP_JSX.jsx("span", { style: { overflowWrap: "anywhere" }, children: localPeer.fqdn }) : undefined, childrenLayout: "below", childrenContainerWidth: "max", children: [(statusInfo?.netbird_ip || localPeer?.ipv6) && (SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }, children: [statusInfo?.netbird_ip && (SP_JSX.jsxs("div", { style: { display: "flex", gap: "6px", fontSize: "10px", lineHeight: 1.35 }, children: [SP_JSX.jsx("span", { style: { color: "#7f97ad", width: "30px", flexShrink: 0 }, children: "IPv4" }), SP_JSX.jsx("span", { style: { color: "#c6d4df", fontFamily: "monospace", overflowWrap: "anywhere", wordBreak: "break-all", minWidth: 0 }, children: statusInfo.netbird_ip })] })), localPeer?.ipv6 && (SP_JSX.jsxs("div", { style: { display: "flex", gap: "6px", fontSize: "10px", lineHeight: 1.35 }, children: [SP_JSX.jsx("span", { style: { color: "#7f97ad", width: "30px", flexShrink: 0 }, children: "IPv6" }), SP_JSX.jsx("span", { style: { color: "#c6d4df", fontFamily: "monospace", overflowWrap: "anywhere", wordBreak: "break-all", minWidth: 0 }, children: localPeer.ipv6 })] }))] })), SP_JSX.jsxs("div", { style: { marginTop: "7px", display: "flex", flexWrap: "wrap", gap: "4px" }, children: [statusInfo?.peers && SP_JSX.jsxs(MetaChip, { children: ["Peers ", statusInfo.peers.connected, "/", statusInfo.peers.total] }), SP_JSX.jsx(MetaChip, { color: securityLabel === "Standard" ? "#9fb3c8" : "#8bd6a0", children: securityLabel }), localPeer && SP_JSX.jsx(MetaChip, { children: localPeer.kernel_interface ? "Kernel" : "Userspace" }), Boolean(localPeer?.wg_port) && SP_JSX.jsxs(MetaChip, { children: ["WG ", localPeer?.wg_port] })] }), SP_JSX.jsxs("div", { style: { marginTop: "7px", paddingTop: "7px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", flexWrap: "wrap", gap: "4px 10px" }, children: [SP_JSX.jsx(HealthItem, { label: "Management", color: mgmtColor, detail: mgmtDetail }), SP_JSX.jsx(HealthItem, { label: "Signal", color: signalColor, detail: signalDetail }), SP_JSX.jsx(HealthItem, { label: "Relay", color: relayColor, detail: relayDetail })] }), (sshSessions.length > 0 || vncSessions.length > 0) && (SP_JSX.jsxs("div", { style: { marginTop: "7px", paddingTop: "7px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", gap: "3px", fontSize: "10px", color: "#8ba6bc", overflowWrap: "anywhere" }, children: [sshSessions.length > 0 && (SP_JSX.jsxs("div", { children: [SP_JSX.jsx("strong", { style: { color: "#c6d4df" }, children: "SSH" }), " ", sshSessions.map((session) => `${session.username || session.jwt_username || "unknown"}@${session.remote_address || "peer"}`).join(", ")] })), vncSessions.length > 0 && (SP_JSX.jsxs("div", { children: [SP_JSX.jsx("strong", { style: { color: "#c6d4df" }, children: "VNC" }), " ", vncSessions.map((session) => `${session.username || session.user_id || "unknown"}@${session.remote_address || "peer"}${session.mode ? ` (${session.mode})` : ""}`).join(", ")] }))] })), sessionValid && (SP_JSX.jsxs("div", { style: { marginTop: "7px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", fontSize: "11px", color: sessionWarning ? "#ff9800" : "#8ba6bc" }, children: [SP_JSX.jsx("span", { children: sessionWarning ? "Session expires soon" : "Session expires in" }), SP_JSX.jsx("strong", { style: { color: sessionWarning ? "#ff9800" : "#c6d4df" }, children: formatDuration(sessionMs) })] })), notice && noticeScope === "status" && (SP_JSX.jsx("div", { style: { marginTop: "7px", paddingTop: "7px", borderTop: "1px solid rgba(255,255,255,0.08)" }, children: SP_JSX.jsx(NoticeBanner, { message: notice }) }))] }) }), sessionWarning && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading, onClick: handleRenewSession, children: "Extend Session" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading, onClick: handleDismissWarning, children: "Dismiss Warning" }) })] }))] }), SP_JSX.jsx(DFL.PanelSection, { title: "Connection", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Enable VPN", description: isConnected ? "NetBird is active" : needsLogin ? "Authentication required" : authFailed ? "Authentication failed - retry" : "NetBird is off", checked: isConnected, disabled: actionLoading, onChange: handleToggleConnection }) }) }), SP_JSX.jsxs(DFL.PanelSection, { title: "Profile", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Active Profile", menuLabel: "Switch Profile", selectedOption: profileOptions.find((o) => o.label === profiles.current)?.data ?? 0, disabled: actionLoading || profileOptions.length === 0, rgOptions: profileOptions, onChange: (opt) => handleProfileSwitch(String(opt.label)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading, onClick: showProfilesModal, children: "Manage Profiles" }) })] }), SP_JSX.jsx(DFL.PanelSection, { title: `Peers (${peers.length})`, children: peers.length === 0 ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("p", { style: { margin: 0, fontSize: "12px", color: "#888", fontStyle: "italic" }, children: "No peers connected" }) })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [visiblePeers.map((peer, i) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(PeerField, { peer: peer }) }, i))), peers.length > visiblePeers.length && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: showPeersModal, children: ["All Peers (", peers.length, ")"] }) }))] })) }), networks.length > 0 && (SP_JSX.jsxs(DFL.PanelSection, { title: "Network Resources", children: [exitNodes.length > 0 && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Exit Node", menuLabel: "Exit Node", selectedOption: selectedExitOption, disabled: actionLoading, rgOptions: exitOptions, onChange: (opt) => handleExitNodeChange(Number(opt.data)) }) })), regularNetworks.map((net, i) => {
                        const netConnected = net.status === "Connected";
                        const details = [
                            net.network,
                            net.domains && net.domains.length > 0 ? net.domains.join(", ") : "",
                        ].filter(Boolean).join(" · ");
                        return (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: net.name, description: details, checked: netConnected, disabled: actionLoading, onChange: (val) => handleNetworkToggle(net.name, val) }) }, net.name || i));
                    })] })), forwardingRules.length > 0 && (SP_JSX.jsx(DFL.PanelSection, { title: "Port Forwarding", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: showForwardingRulesModal, children: ["View Rules (", forwardingRules.length, ")"] }) }) })), SP_JSX.jsx(DFL.PanelSection, { title: "Expose", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading || !isConnected, onClick: showExposeModal, children: "Expose Port" }) }) }), SP_JSX.jsx(DFL.PanelSection, { title: "Configuration", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading, onClick: showConfigurationModal, children: "Connection Settings" }) }) }), settings && (SP_JSX.jsx(DFL.PanelSection, { title: "Settings", children: !settingsReady ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("p", { style: { margin: 0, fontSize: "12px", color: "#ff9800" }, children: "Log in first to manage settings." }) })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [notice && noticeScope === "settings" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(NoticeBanner, { message: notice }) })), QUICK_ACCESS_SETTINGS.map(renderSetting), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: actionLoading, onClick: showSettingsModal, children: "All Settings" }) })] })) })), SP_JSX.jsxs(DFL.PanelSection, { title: "Actions", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: refreshing, onClick: handleRefresh, children: refreshing ? "Refreshing…" : "Refresh" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: showActionsModal, children: "More Actions" }) })] }), SP_JSX.jsx(DFL.PanelSection, { title: "About", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", minWidth: 0 }, children: [SP_JSX.jsxs("span", { style: { fontSize: "12px", fontWeight: 600, color: "#e6edf3" }, children: ["NetBird v", statusInfo?.version || "?"] }), systemInfo?.gui_installed && SP_JSX.jsx(MetaChip, { color: "#8bd6a0", children: "GUI installed" })] }), description: "NetBird is a trademark of NetBird.io." }) }) }), SP_JSX.jsx(DFL.PanelSection, { title: "Events", children: events.length === 0 ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("p", { style: { margin: 0, fontSize: "12px", color: "#888", fontStyle: "italic" }, children: "No recent events" }) })) : (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: showEventsModal, children: ["Recent Events (", events.length, ")"] }) })) })] }));
}
var index = definePlugin(() => {
    console.log("NetBird VPN plugin initializing");
    return {
        name: "NetBird VPN",
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "NetBird VPN" }),
        content: SP_JSX.jsx(Content, {}),
        icon: (SP_JSX.jsx("svg", { viewBox: "0 0 24 24", width: "24", height: "24", fill: "currentColor", children: SP_JSX.jsx("path", { d: "M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" }) })),
        onDismount() { console.log("NetBird VPN plugin unloading"); },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
