import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  ToggleField,
  TextField,
  Spinner,
  staticClasses,
  ConfirmModal,
  showModal,
  DropdownItem,
  ModalRoot,
  DialogButton,
  DialogButtonPrimary,
  Field,
} from "@decky/ui";
import { callable, definePlugin, useQuickAccessVisible } from "@decky/api";
import { FC, useState, useEffect, useCallback, useRef, ReactNode } from "react";

interface SystemInfo {
  netbird_installed: boolean;
  connected: boolean;
  gui_installed: boolean;
  gui_path: string;
}

interface PeerDetail {
  ip: string;
  ipv6?: string;
  fqdn: string;
  status: string;
  latency: string;
  connection_type: string;
  bytes_rx: number;
  bytes_tx: number;
  relay_address?: string;
  networks?: string[];
  rosenpass_enabled?: boolean;
  last_handshake?: string;
}

interface NetworkResource {
  name: string;
  network?: string;
  status: string;
  domains?: string[];
  resolved_ips?: string[];
  is_exit_node?: boolean;
}

interface ForwardingRule {
  raw: string;
}

interface ProfilesInfo {
  profiles: string[];
  current: string;
}

interface ServiceState {
  url?: string;
  connected?: boolean;
  error?: string;
}

interface RelayInfo {
  uri?: string;
  available?: boolean;
  error?: string;
  transport?: string;
}

interface DnsServerInfo {
  servers?: string[];
  domains?: string[];
  enabled?: boolean;
  error?: string;
}

interface LocalPeerInfo {
  ip?: string;
  ipv6?: string;
  public_key?: string;
  fqdn?: string;
  kernel_interface?: boolean;
  rosenpass_enabled?: boolean;
  rosenpass_permissive?: boolean;
  mlkem_enabled?: boolean;
  mlkem_strict?: boolean;
  networks?: string[];
  wg_port?: number;
}

interface SshSessionInfo {
  username?: string;
  remote_address?: string;
  command?: string;
  jwt_username?: string;
  port_forwards?: string[];
}

interface SshServerState {
  enabled?: boolean;
  sessions?: SshSessionInfo[];
}

interface VncSessionInfo {
  remote_address?: string;
  mode?: string;
  username?: string;
  user_id?: string;
  initiator?: string;
}

interface VncServerState {
  enabled?: boolean;
  sessions?: VncSessionInfo[];
}

interface SystemEventInfo {
  id: string;
  severity: string;
  category: string;
  message: string;
  user_message: string;
  timestamp: string;
  metadata?: Record<string, string>;
}

interface StatusInfo {
  connected: boolean;
  daemon_status?: string;
  netbird_ip?: string;
  peers?: { total: number; connected: number };
  status: { raw?: string; error?: string };
  version: string;
  session_expires_at?: string;
  management_state?: ServiceState;
  signal_state?: ServiceState;
  relays?: RelayInfo[];
  dns_servers?: DnsServerInfo[];
  local_peer?: LocalPeerInfo;
  lazy_connection_enabled?: boolean;
  ssh_server_state?: SshServerState;
  vnc_server_state?: VncServerState;
  events?: SystemEventInfo[];
}

interface ActionResult {
  success: boolean;
  stdout?: string;
  stderr?: string;
  auth_url?: string;
}

interface RenewalInfo extends ActionResult {
  user_code?: string;
  device_code?: string;
}

interface DaemonConfig {
  [key: string]: unknown;
  mDMManagedFields?: string[];
}

interface FeaturesInfo {
  disable_profiles?: boolean;
  disable_update_settings?: boolean;
  disable_networks?: boolean;
  disable_advanced_view?: boolean;
}

interface SettingsInfo {
  config: DaemonConfig;
  features: FeaturesInfo;
  error?: string;
}

interface LogLevelInfo {
  level: string;
  error?: string;
}

const getSystemInfo = callable<[], SystemInfo>("get_system_info");
const getStatus = callable<[], StatusInfo>("get_status");
const getPeers = callable<[], PeerDetail[]>("get_peers");
const getNetworks = callable<[], NetworkResource[]>("get_networks");
const getForwardingRules = callable<[], ForwardingRule[]>("get_forwarding_rules");
const getProfiles = callable<[], ProfilesInfo>("get_profiles");
const selectProfile = callable<[name: string], ActionResult>("select_profile");
const addProfile = callable<[name: string], ActionResult>("add_profile");
const removeProfile = callable<[name: string], ActionResult>("remove_profile");
const networkUp = callable<[name: string], ActionResult>("network_up");
const networkDown = callable<[name: string], ActionResult>("network_down");
const getManagementUrl = callable<[], string>("get_management_url");
const exposePort = callable<[port: number, protocol: string, password?: string, name_prefix?: string, pin?: string, domain?: string, listen_port?: number, user_groups?: string], ActionResult>("expose_port");
const connect = callable<[mgmt_url: string, setup_key?: string, block_inbound?: boolean], ActionResult>("connect");
const disconnect = callable<[], ActionResult>("disconnect");
const deregister = callable<[], ActionResult>("deregister");
const saveManagementUrl = callable<[url: string], ActionResult>("set_management_url");
const getSettings = callable<[], SettingsInfo>("get_settings");
const applySettings = callable<[updates: Record<string, unknown>], ActionResult>("set_settings");
const renameProfile = callable<[newName: string], ActionResult>("rename_profile");
const requestSessionRenewal = callable<[], RenewalInfo>("request_session_renewal");
const waitSessionRenewal = callable<[userCode: string, deviceCode: string], ActionResult>("wait_session_renewal");
const dismissSessionWarning = callable<[], ActionResult>("dismiss_session_warning");
const getEvents = callable<[], SystemEventInfo[]>("get_events");
const getLogLevel = callable<[], LogLevelInfo>("get_log_level");
const setLogLevel = callable<[level: string], ActionResult>("set_log_level");
const createDebugBundle = callable<[anonymize?: boolean, system_info?: boolean], ActionResult>("create_debug_bundle");

function StatusPill({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      flexShrink: 0, display: "inline-block", padding: "1px 6px", borderRadius: "8px",
      fontSize: "9px", fontWeight: "bold", textTransform: "capitalize", lineHeight: 1.5,
      color, backgroundColor: `${color}22`, border: `1px solid ${color}55`,
    }}>{label}</span>
  );
}

function MetaChip({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", padding: "1px 6px", borderRadius: "4px",
      fontSize: "10px", lineHeight: 1.5, color: color || "#b8c7d5",
      backgroundColor: "rgba(255,255,255,0.06)",
    }}>{children}</span>
  );
}

function HealthItem({ label, color, detail }: { label: string; color: string; detail?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", color: "#8ba6bc", whiteSpace: "nowrap" }}>
      <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: color, flexShrink: 0 }} />
      <span>{label}</span>
      {detail && <span style={{ color: "#c6d4df" }}>{detail}</span>}
    </span>
  );
}

function isErrorNotice(message: string): boolean {
  return /^(Failed|Error|HTTP|Cannot)/.test(message);
}

function NoticeBanner({ message }: { message: string }) {
  return (
    <div style={{ fontSize: "11px", lineHeight: 1.35, color: isErrorNotice(message) ? "#f44336" : "#8bc34a", overflowWrap: "anywhere" }}>
      {message}
    </div>
  );
}

function ModalSectionTitle({ title, first }: { title: string; first?: boolean }) {
  return (
    <div style={{
      marginTop: first ? 0 : 10, marginBottom: 2, paddingTop: first ? 0 : 8,
      borderTop: first ? "none" : "1px solid rgba(255,255,255,0.08)",
      fontSize: "10px", fontWeight: "bold", letterSpacing: "0.6px",
      textTransform: "uppercase", color: "#7f97ad",
    }}>{title}</div>
  );
}

function LoadingSpinner() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "20px 0" }}>
      <Spinner width={32} height={32} />
    </div>
  );
}

const INSTALL_INSTRUCTIONS = `# Install NetBird on SteamOS
Run this in Konsole (Terminal):
# 1. Run installer (select "Install NetBird" from the menu)
bash netbird.sh
# 2. After installation completes, restart Decky Loader:
#    - Open Decky Loader settings
#    - Click "Restart Decky Loader"`;

function SetupGuide() {
  return (
    <PanelSection title="Setup Required">
      <PanelSectionRow>
        <Field
          focusable
          label={<span style={{ color: "#ff9800", fontWeight: "bold" }}>NetBird is not installed</span>}
          description="Run the installer script from the plugin directory:"
          childrenLayout="below"
          childrenContainerWidth="max"
        >
          <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", backgroundColor: "rgba(0,0,0,0.3)", padding: "12px", borderRadius: "4px", fontSize: "12px", color: "#4FC3F7", margin: 0, fontFamily: "monospace" }}>{INSTALL_INSTRUCTIONS}</pre>
        </Field>
      </PanelSectionRow>
    </PanelSection>
  );
}

function AuthModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [showUrl, setShowUrl] = useState(false);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const status = await getStatus();
        if (status.connected) { clearInterval(interval); onClose(); }
      } catch {}
    }, 2000);
    return () => clearInterval(interval);
  }, [onClose]);

  return (
    <ModalRoot closeModal={onClose} onEscKeypress={onClose}>
      <div style={{ textAlign: "center" }}>
        <p style={{ margin: "0 0 12px 0", fontSize: "18px", fontWeight: "bold" }}>Authenticate with NetBird</p>
        <p style={{ margin: "0 0 12px 0", color: "#ccc" }}>Scan the QR code to authenticate. This window closes automatically once connected.</p>
        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=192x192&data=${encodeURIComponent(url)}`} alt="QR Code" style={{ width: "192px", height: "192px", margin: "0 auto 12px auto", display: "block" }} />
        {showUrl && (
          <div style={{ backgroundColor: "rgba(0,0,0,0.6)", padding: "12px", borderRadius: "4px", wordBreak: "break-all", fontSize: "12px", color: "#4FC3F7", fontFamily: "monospace", textAlign: "left" }}>{url}</div>
        )}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
        <DialogButton onClick={() => setShowUrl((v) => !v)}>{showUrl ? "Hide URL" : "Show URL"}</DialogButton>
        <DialogButtonPrimary onClick={onClose}>Close</DialogButtonPrimary>
      </div>
    </ModalRoot>
  );
}

function formatDuration(ms: number): string {
  const mins = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 100 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

function severityColor(severity: string): string {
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

function RenewSessionModal({ url, userCode, deviceCode, onClose, onRenewed }: {
  url: string; userCode: string; deviceCode: string; onClose: () => void; onRenewed: () => void;
}) {
  const [result, setResult] = useState<string | null>(null);
  const [showUrl, setShowUrl] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await waitSessionRenewal(userCode, deviceCode);
        if (!cancelled) setResult(r.success ? "Session renewed!" : (r.stderr || "Error renewing session"));
      } catch {
        if (!cancelled) setResult("Error renewing session");
      }
    })();
    return () => { cancelled = true; };
  }, [userCode, deviceCode]);

  const handleClose = () => {
    onClose();
    onRenewed();
  };

  return (
    <ModalRoot closeModal={handleClose} onEscKeypress={handleClose}>
      <div style={{ textAlign: "center" }}>
        <p style={{ margin: "0 0 12px 0", fontSize: "18px", fontWeight: "bold" }}>Extend Session</p>
        {result ? (
          <p style={{ color: result.startsWith("Error") || result.startsWith("HTTP") ? "#f44336" : "#4CAF50", fontWeight: "bold" }}>{result}</p>
        ) : (
          <>
            <p style={{ margin: "0 0 8px 0", color: "#ccc" }}>Scan the QR code to extend your session.</p>
            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=192x192&data=${encodeURIComponent(url)}`} alt="QR Code" style={{ width: "192px", height: "192px", margin: "0 auto 8px auto", display: "block" }} />
            {showUrl && (
              <div style={{ backgroundColor: "rgba(0,0,0,0.6)", padding: "12px", borderRadius: "4px", wordBreak: "break-all", fontSize: "12px", color: "#4FC3F7", fontFamily: "monospace", textAlign: "left" }}>{url}</div>
            )}
          </>
        )}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
        {!result && (
          <DialogButton onClick={() => setShowUrl((v) => !v)}>{showUrl ? "Hide URL" : "Show URL"}</DialogButton>
        )}
        <DialogButtonPrimary onClick={handleClose}>Close</DialogButtonPrimary>
      </div>
    </ModalRoot>
  );
}

const PROTOCOLS = [
  { data: 0, label: "tcp" },
  { data: 1, label: "udp" },
  { data: 2, label: "http" },
  { data: 3, label: "https" },
  { data: 4, label: "tls" },
];

function ExposeModal({ onClose }: { onClose: () => void }) {
  const [port, setPort] = useState("8080");
  const [protocol, setProtocol] = useState(0);
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [namePrefix, setNamePrefix] = useState("");
  const [domain, setDomain] = useState("");
  const [listenPort, setListenPort] = useState("");
  const [userGroups, setUserGroups] = useState("");
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);

  return (
    <ConfirmModal
      closeModal={working ? undefined : onClose}
      strTitle="Expose Local Port"
      strDescription={
        <div>
          {result ? (
            <p style={{ color: result.success ? "#4CAF50" : "#f44336", fontWeight: "bold" }}>
              {result.success ? (result.stdout || "Port exposed!") : (result.stderr || "Failed")}
            </p>
          ) : (
            <>
              <p style={{ color: "#aaa", fontSize: "12px", marginBottom: "8px" }}>
                Expose a local port via NetBird&apos;s reverse proxy. Requires &quot;Enable Peer Expose&quot; and the peer&apos;s group on the service.
              </p>
              <div style={{ maxHeight: "48vh", overflowY: "auto", paddingRight: "4px", display: "flex", flexDirection: "column", gap: "4px" }}>
                <ModalSectionTitle title="Basic" first />
                <TextField label="Port" value={port} disabled={working} onChange={(e) => setPort(e.target.value)} />
                <DropdownItem label="Protocol" menuLabel="Protocol" selectedOption={protocol} rgOptions={PROTOCOLS} onChange={(opt) => setProtocol(Number(opt.data))} />
                <ModalSectionTitle title="Access" />
                <TextField label="Password (optional)" value={password} disabled={working} onChange={(e) => setPassword(e.target.value)} />
                <TextField label="PIN (optional)" value={pin} disabled={working} onChange={(e) => setPin(e.target.value)} />
                <ModalSectionTitle title="Routing" />
                <TextField label="Name Prefix (optional)" value={namePrefix} disabled={working} onChange={(e) => setNamePrefix(e.target.value)} />
                <TextField label="Custom Domain (optional)" value={domain} disabled={working} onChange={(e) => setDomain(e.target.value)} />
                <TextField label="Listen Port (optional)" value={listenPort} disabled={working} onChange={(e) => setListenPort(e.target.value)} />
                <TextField label="Allowed User Groups" description="Comma-separated group names" value={userGroups} disabled={working} onChange={(e) => setUserGroups(e.target.value)} />
              </div>
            </>
          )}
        </div>
      }
      strOKButtonText={result ? "Close" : "Expose"}
      onOK={async () => {
        if (result) { onClose(); return; }
        setWorking(true);
        try {
          const listenPortNum = parseInt(listenPort, 10);
          const r = await exposePort(
            parseInt(port, 10) || 8080,
            PROTOCOLS[protocol].label,
            password || undefined,
            namePrefix || undefined,
            pin || undefined,
            domain || undefined,
            Number.isFinite(listenPortNum) && listenPortNum > 0 ? listenPortNum : undefined,
            userGroups || undefined,
          );
          setResult(r);
        } catch {
          setResult({ success: false, stderr: "Failed to expose port" });
        }
        setWorking(false);
      }}
    />
  );
}

function ProfilesModal({ profiles, current, onClose, onChanged }: {
  profiles: string[]; current: string; onClose: () => void; onChanged: () => void;
}) {
  const [list, setList] = useState<string[]>(profiles);
  const [active, setActive] = useState(current || "");
  const [newName, setNewName] = useState("");
  const [renameTo, setRenameTo] = useState(current || "");
  const [selectedRemove, setSelectedRemove] = useState(0);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");

  const removable = list.filter((p) => p !== active);
  const removeOptions = removable.map((p, i) => ({ data: i, label: p }));

  const run = async (action: () => Promise<ActionResult>, onSuccess: (r: ActionResult) => void, fallbackError: string) => {
    setWorking(true);
    setNotice("");
    try {
      const r = await action();
      if (r.success) {
        onSuccess(r);
        setNotice(r.stdout || "Done");
        onChanged();
      } else {
        setNotice(r.stderr || fallbackError);
      }
    } catch {
      setNotice(fallbackError);
    }
    setWorking(false);
  };

  return (
    <ModalRoot closeModal={working ? undefined : onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>Manage Profiles</p>
        {notice && <NoticeBanner message={notice} />}
        <div style={{ maxHeight: "58vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingRight: "4px" }}>
          <Field
            focusable
            label={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", minWidth: 0 }}>
                <span style={{ minWidth: 0, fontSize: "13px", fontWeight: 600, color: "#e6edf3", overflowWrap: "anywhere" }}>{active || "None"}</span>
                <MetaChip color="#8bd6a0">Active</MetaChip>
              </div>
            }
            description="Active profile"
          />
          <div>
            <TextField
              label="Add profile"
              description="Create a new NetBird profile"
              value={newName}
              disabled={working}
              onChange={(e) => setNewName(e.target.value)}
            />
            <DialogButton
              style={{ width: "100%", marginTop: "6px" }}
              disabled={working || !newName.trim()}
              onClick={() => run(
                () => addProfile(newName.trim()),
                () => { setList((prev) => [...prev, newName.trim()]); setNewName(""); },
                "Error adding profile",
              )}
            >Add Profile</DialogButton>
          </div>
          <div>
            <TextField
              label="Rename active profile"
              description="Change the name of the active profile"
              value={renameTo}
              disabled={working || !active}
              onChange={(e) => setRenameTo(e.target.value)}
            />
            <DialogButton
              style={{ width: "100%", marginTop: "6px" }}
              disabled={working || !active || !renameTo.trim() || renameTo.trim() === active}
              onClick={() => run(
                () => renameProfile(renameTo.trim()),
                () => {
                  const next = renameTo.trim();
                  setList((prev) => prev.map((p) => (p === active ? next : p)));
                  setActive(next);
                  setRenameTo(next);
                },
                "Error renaming profile",
              )}
            >Rename Profile</DialogButton>
          </div>
          <div>
            {removable.length === 0 ? (
              <Field label="Remove profile" description="No other profiles to remove" />
            ) : (
              <>
                <DropdownItem
                  label="Remove profile"
                  description="Select a non-active profile"
                  menuLabel="Profile to remove"
                  selectedOption={Math.min(selectedRemove, removable.length - 1)}
                  disabled={working}
                  rgOptions={removeOptions}
                  onChange={(opt) => setSelectedRemove(Number(opt.data))}
                />
                <DialogButton
                  style={{ width: "100%", marginTop: "6px" }}
                  disabled={working}
                  onClick={() => {
                    const name = removable[Math.min(selectedRemove, removable.length - 1)];
                    run(
                      () => removeProfile(name),
                      () => { setList((prev) => prev.filter((p) => p !== name)); setSelectedRemove(0); },
                      "Error removing profile",
                    );
                  }}
                >Remove Profile</DialogButton>
              </>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "2px" }}>
          <DialogButtonPrimary disabled={working} onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

function ConfigurationModal({ managementUrl, setupKey, onManagementUrlChange, onSetupKeyChange, onClose }: {
  managementUrl: string;
  setupKey: string;
  onManagementUrlChange: (url: string) => void;
  onSetupKeyChange: (key: string) => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState(managementUrl);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");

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
    } catch {
      setNotice("Failed to save management URL");
    }
    setWorking(false);
  };

  return (
    <ModalRoot closeModal={working ? undefined : onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>Connection Settings</p>
        {notice && <NoticeBanner message={notice} />}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }}>
          <div>
            <TextField
              label="Management URL"
              description="NetBird management server address"
              value={url}
              disabled={working}
              onChange={(e) => setUrl(e.target.value)}
            />
            <DialogButton style={{ width: "100%", marginTop: "6px" }} disabled={working || !url.trim()} onClick={handleSave}>{working ? "Saving…" : "Save URL"}</DialogButton>
          </div>
          <TextField
            label="Setup Key"
            description="Optional pre-auth key (saved as you type)"
            value={setupKey}
            disabled={working}
            onChange={(e) => onSetupKeyChange(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "2px" }}>
          <DialogButtonPrimary disabled={working} onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

function PeerField({ peer, detailed }: { peer: PeerDetail; detailed?: boolean }) {
  const peerColor = peer.status === "connected" ? "#4CAF50" : peer.status === "idle" ? "#ff9800" : peer.status === "connecting" ? "#4FC3F7" : "#f44336";
  const addresses = detailed
    ? [peer.ip, peer.ipv6].filter(Boolean).join(" · ")
    : (peer.ip || peer.ipv6 || "");
  return (
    <Field
      focusable
      label={
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "6px", minWidth: 0 }}>
          <span style={{ minWidth: 0, flex: 1, fontSize: detailed ? "13px" : "12px", fontWeight: 600, color: "#e6edf3", lineHeight: 1.25, overflowWrap: "anywhere" }}>
            {peer.fqdn || peer.ip || "Unknown peer"}
          </span>
          <StatusPill label={peer.status || "unknown"} color={peerColor} />
        </div>
      }
      description={
        <div style={{ minWidth: 0, lineHeight: 1.35 }}>
          {addresses && (
            <div style={{ fontSize: "9px", color: "#7f97ad", fontFamily: "monospace", overflowWrap: "anywhere", wordBreak: "break-all" }}>{addresses}</div>
          )}
          <div style={{ marginTop: "4px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3px 8px", fontSize: "10px", color: "#8ba6bc" }}>
            {peer.connection_type && (
              <span style={{ color: peer.connection_type === "P2P" ? "#4FC3F7" : "#ff9800" }}>{peer.connection_type}</span>
            )}
            {peer.latency && <span>{peer.latency}</span>}
            {(peer.bytes_rx > 0 || peer.bytes_tx > 0) && (
              <span>↓ {formatBytes(peer.bytes_rx)} · ↑ {formatBytes(peer.bytes_tx)}</span>
            )}
            {peer.rosenpass_enabled && <span style={{ color: "#8bd6a0" }}>Rosenpass</span>}
          </div>
          {detailed && peer.networks && peer.networks.length > 0 && (
            <div style={{ marginTop: "3px", fontSize: "10px", color: "#7f97ad", overflowWrap: "anywhere" }}>
              Networks: {peer.networks.join(", ")}
            </div>
          )}
          {detailed && peer.relay_address && (
            <div style={{ marginTop: "2px", fontSize: "10px", color: "#7f97ad", overflowWrap: "anywhere" }}>
              Relay: {peer.relay_address}
            </div>
          )}
        </div>
      }
    />
  );
}

function PeersModal({ peers, onClose }: { peers: PeerDetail[]; onClose: () => void }) {
  return (
    <ModalRoot closeModal={onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>Peers ({peers.length})</p>
        <div style={{ maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }}>
          {peers.map((peer, i) => (
            <div key={i} style={{ marginBottom: "6px" }}>
              <PeerField peer={peer} detailed />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <DialogButtonPrimary onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

function EventsModal({ events, onClose }: { events: SystemEventInfo[]; onClose: () => void }) {
  const ordered = events.slice().reverse();
  return (
    <ModalRoot closeModal={onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>Events ({events.length})</p>
        <div style={{ maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }}>
          {ordered.length === 0 ? (
            <p style={{ margin: 0, fontSize: "12px", color: "#8ba6bc" }}>No recent events</p>
          ) : ordered.map((ev, i) => (
            <div key={ev.id || i} style={{ marginBottom: "6px" }}>
              <Field
                label={
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "6px", minWidth: 0 }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: severityColor(ev.severity), flexShrink: 0, marginTop: "4px" }} />
                    <span style={{ minWidth: 0, fontSize: "12px", color: "#ddd", lineHeight: 1.35, overflowWrap: "anywhere" }}>
                      {ev.user_message || ev.message}
                    </span>
                  </div>
                }
                description={
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "2px 8px", fontSize: "9px", color: "#66798c" }}>
                    <span>{ev.severity}{ev.category ? ` · ${ev.category}` : ""}</span>
                    <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{ev.timestamp && !Number.isNaN(new Date(ev.timestamp).getTime()) ? new Date(ev.timestamp).toLocaleString() : ev.timestamp}</span>
                  </div>
                }
              />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <DialogButtonPrimary onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

function ForwardingRulesModal({ rules, onClose }: { rules: ForwardingRule[]; onClose: () => void }) {
  return (
    <ModalRoot closeModal={onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>Port Forwarding ({rules.length})</p>
        <div style={{ maxHeight: "58vh", overflowY: "auto", paddingRight: "4px" }}>
          {rules.map((rule, i) => (
            <div key={i} style={{ marginBottom: "6px" }}>
              <Field
                label={
                  <pre style={{ margin: 0, fontSize: "11px", color: "#ccc", fontFamily: "monospace", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{rule.raw}</pre>
                }
              />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <DialogButtonPrimary onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

function ActionsModal({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const [working, setWorking] = useState<"bundle" | "deregister" | null>(null);
  const [notice, setNotice] = useState("");

  const run = async (kind: "bundle" | "deregister") => {
    setWorking(kind);
    setNotice(kind === "bundle" ? "Creating debug bundle…" : "Deregistering peer…");
    try {
      if (kind === "bundle") {
        const r = await createDebugBundle(true, true);
        setNotice(r.success ? `Debug bundle: ${r.stdout || "created"}` : (r.stderr || "Failed to create debug bundle"));
      } else {
        const r = await deregister();
        if (r.success) {
          onChanged();
          setNotice(r.stdout || "Peer deregistered");
        } else {
          setNotice(r.stderr || "Failed to deregister peer");
        }
      }
    } catch {
      setNotice(kind === "bundle" ? "Failed to create debug bundle" : "Failed to deregister peer");
    }
    setWorking(null);
  };

  return (
    <ModalRoot closeModal={working ? undefined : onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>More Actions</p>
        {notice && <NoticeBanner message={notice} />}
        <Field
          label="Diagnostics"
          description="Create an anonymized diagnostic bundle."
          childrenLayout="below"
          childrenContainerWidth="max"
        >
          <DialogButton style={{ width: "100%" }} disabled={Boolean(working)} onClick={() => run("bundle")}>
            {working === "bundle" ? "Creating Bundle…" : "Create Debug Bundle"}
          </DialogButton>
        </Field>
        <Field
          label="Device"
          description="Remove this device from the NetBird network."
          childrenLayout="below"
          childrenContainerWidth="max"
        >
          <DialogButton style={{ width: "100%" }} disabled={Boolean(working)} onClick={() => run("deregister")}>
            {working === "deregister" ? "Deregistering…" : "Deregister Peer"}
          </DialogButton>
        </Field>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <DialogButtonPrimary disabled={Boolean(working)} onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

interface SettingDef {
  key: string;
  sendKey: string;
  label: string;
  desc: string;
  mdm?: string;
  requiresKey?: string;
  indent?: number;
}

const CONNECTION_SETTINGS: SettingDef[] = [
  { key: "disableAutoConnect", sendKey: "disableAutoConnect", mdm: "disableAutoConnect", label: "Disable Auto-Connect", desc: "Do not auto-connect when the daemon starts" },
  { key: "lazyConnectionEnabled", sendKey: "lazyConnectionEnabled", mdm: "lazyConnection", label: "Lazy Connections", desc: "Keep idle tunnels disconnected until traffic needs them" },
  { key: "networkMonitor", sendKey: "networkMonitor", mdm: "networkMonitor", label: "Network Monitor", desc: "Detect network changes and reconnect automatically" },
  { key: "forceRelay", sendKey: "forceRelay", mdm: "forceRelay", label: "Force Relay", desc: "Always use a relay instead of direct P2P connections" },
  { key: "disableClientRoutes", sendKey: "disableClientRoutes", mdm: "disableClientRoutes", label: "Disable Client Routes", desc: "Ignore routes pushed by the management server" },
  { key: "disableServerRoutes", sendKey: "disableServerRoutes", mdm: "disableServerRoutes", label: "Disable Server Routes", desc: "Do not advertise routes to other peers" },
];

const SECURITY_SETTINGS: SettingDef[] = [
  { key: "blockInbound", sendKey: "blockInbound", mdm: "blockInbound", label: "Block Inbound", desc: "Block all inbound connections for extra security" },
  { key: "blockLanAccess", sendKey: "blockLanAccess", mdm: "blockLANAccess", label: "Block LAN Access", desc: "Block access to LAN devices" },
  { key: "disableFirewall", sendKey: "disableFirewall", mdm: "disableFirewall", label: "Disable Firewall", desc: "Do not manage firewall rules for inbound traffic" },
  { key: "disableNotifications", sendKey: "disableNotifications", mdm: "disableNotifications", label: "Disable Notifications", desc: "Do not show NetBird notifications" },
  { key: "disableIpv6", sendKey: "disableIpv6", mdm: "disableIPv6", label: "Disable IPv6", desc: "Disable IPv6 on the WireGuard interface" },
  { key: "disableDns", sendKey: "disableDns", mdm: "disableDNS", label: "Disable DNS", desc: "Do not manage DNS resolution" },
];

const POST_QUANTUM_SETTINGS: SettingDef[] = [
  { key: "pqMlkemEnabled", sendKey: "pqMlkemEnabled", mdm: "mlkemEnabled", label: "Post-Quantum ML-KEM", desc: "Enable ML-KEM post-quantum key exchange (replaces Rosenpass)" },
  { key: "pqMlkemStrict", sendKey: "pqMlkemStrict", mdm: "mlkemStrict", label: "ML-KEM Strict", desc: "Block traffic until the post-quantum key is established", requiresKey: "pqMlkemEnabled", indent: 1 },
  { key: "rosenpassEnabled", sendKey: "rosenpassEnabled", mdm: "rosenpassEnabled", label: "Rosenpass (legacy)", desc: "Enable post-quantum handshake encryption (legacy)" },
  { key: "rosenpassPermissive", sendKey: "rosenpassPermissive", mdm: "rosenpassPermissive", label: "Rosenpass Permissive", desc: "Allow peers without Rosenpass support", requiresKey: "rosenpassEnabled", indent: 1 },
];

const REMOTE_SSH_SETTINGS: SettingDef[] = [
  { key: "serverSSHAllowed", sendKey: "serverSSHAllowed", mdm: "allowServerSSH", label: "SSH Server", desc: "Allow SSH access to this peer through NetBird" },
  { key: "enableSSHRoot", sendKey: "enableSSHRoot", mdm: "enableSSHRoot", label: "SSH Root Login", desc: "Allow root login over NetBird SSH", requiresKey: "serverSSHAllowed", indent: 1 },
  { key: "enableSSHSFTP", sendKey: "enableSSHSFTP", mdm: "enableSSHSFTP", label: "SSH SFTP", desc: "Enable SFTP subsystem over NetBird SSH", requiresKey: "serverSSHAllowed", indent: 1 },
  { key: "enableSSHLocalPortForwarding", sendKey: "enableSSHLocalPortForwarding", mdm: "enableSSHLocalPortForwarding", label: "SSH Local Forwarding", desc: "Allow local port forwarding over SSH", requiresKey: "serverSSHAllowed", indent: 1 },
  { key: "enableSSHRemotePortForwarding", sendKey: "enableSSHRemotePortForwarding", mdm: "enableSSHRemotePortForwarding", label: "SSH Remote Forwarding", desc: "Allow remote port forwarding over SSH", requiresKey: "serverSSHAllowed", indent: 1 },
  { key: "disableSSHAuth", sendKey: "disableSSHAuth", mdm: "disableSSHAuth", label: "Disable SSH Auth", desc: "Disable NetBird SSH authentication (not recommended)", requiresKey: "serverSSHAllowed", indent: 1 },
];

const REMOTE_VNC_SETTINGS: SettingDef[] = [
  { key: "serverVNCAllowed", sendKey: "serverVNCAllowed", mdm: "allowServerVNC", label: "VNC Server", desc: "Allow remote VNC access to this peer through NetBird" },
  { key: "disableVNCApproval", sendKey: "disableVNCApproval", mdm: "disableVNCApproval", label: "Disable VNC Approval", desc: "Do not require local approval for inbound VNC sessions", requiresKey: "serverVNCAllowed", indent: 1 },
];

const ADVANCED_SETTINGS: SettingDef[] = [
  { key: "remoteJobsAllowed", sendKey: "remoteJobsAllowed", mdm: "allowRemoteJobs", label: "Allow Remote Jobs", desc: "Allow management-requested jobs such as debug bundles" },
];

const ALL_SETTING_DEFS = new Map(
  [...CONNECTION_SETTINGS, ...SECURITY_SETTINGS, ...POST_QUANTUM_SETTINGS, ...REMOTE_SSH_SETTINGS, ...REMOTE_VNC_SETTINGS, ...ADVANCED_SETTINGS].map((s) => [s.key, s]),
);

const pickSettings = (...keys: string[]): SettingDef[] =>
  keys.map((key) => ALL_SETTING_DEFS.get(key)).filter((s): s is SettingDef => Boolean(s));

const QUICK_ACCESS_SETTINGS: SettingDef[] = pickSettings(
  "blockInbound",
  "lazyConnectionEnabled",
  "forceRelay",
);

type SettingsCategory = "connection" | "security" | "post-quantum" | "remote" | "advanced";

const SETTINGS_CATEGORIES: { data: SettingsCategory; label: string }[] = [
  { data: "connection", label: "Connection" },
  { data: "security", label: "Security" },
  { data: "post-quantum", label: "Post-Quantum" },
  { data: "remote", label: "Remote Access" },
  { data: "advanced", label: "Advanced" },
];

const LOG_LEVEL_OPTIONS = ["PANIC", "FATAL", "ERROR", "WARN", "INFO", "DEBUG", "TRACE"].map((level) => ({ data: level, label: level }));

function SettingsModal({ initialConfig, features, onClose }: {
  initialConfig: DaemonConfig;
  features: FeaturesInfo;
  onClose: () => void;
}) {
  const [cfg, setCfg] = useState<DaemonConfig>(initialConfig);
  const [category, setCategory] = useState<SettingsCategory>("connection");
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [metricsAddress, setMetricsAddress] = useState("");
  const [logLevel, setLogLevelState] = useState("");
  const [logWorking, setLogWorking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getLogLevel().then((r) => { if (!cancelled && r?.level) setLogLevelState(r.level); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const advancedHidden = Boolean(features?.disable_advanced_view);
  const categoryOptions = SETTINGS_CATEGORIES.filter((c) => c.data !== "advanced" || !advancedHidden);
  const activeCategory = categoryOptions.some((c) => c.data === category) ? category : "connection";
  const activeCategoryIndex = Math.max(0, categoryOptions.findIndex((c) => c.data === activeCategory));
  const categoryRgOptions = categoryOptions.map((c, i) => ({ data: i, label: c.label }));
  const logLevelIndex = LOG_LEVEL_OPTIONS.findIndex((o) => o.data === logLevel);
  const logLevelSelected = logLevelIndex >= 0 ? logLevelIndex : LOG_LEVEL_OPTIONS.findIndex((o) => o.data === "INFO");

  const handleToggle = async (s: SettingDef, value: boolean) => {
    setCfg((prev) => ({ ...prev, [s.key]: value }));
    setWorking(true);
    setNotice("");
    try {
      const r = await applySettings({ [s.sendKey]: value });
      setNotice(r.success ? (r.stdout || "Settings applied") : (r.stderr || "Failed to apply setting"));
    } catch {
      setNotice("Failed to apply setting");
    }
    const fresh = await getSettings().catch(() => null);
    if (fresh?.config) setCfg(fresh.config);
    setWorking(false);
  };

  const handleSaveMetrics = async () => {
    setWorking(true);
    setNotice("");
    try {
      const trimmed = metricsAddress.trim();
      const r = await applySettings({ enableLocalMetrics: Boolean(trimmed), localMetricsAddress: trimmed });
      setNotice(r.success ? (r.stdout || "Local metrics settings applied") : (r.stderr || "Failed to apply local metrics settings"));
    } catch {
      setNotice("Failed to apply local metrics settings");
    }
    setWorking(false);
  };

  const handleLogLevel = async (level: string) => {
    setLogWorking(true);
    setNotice("");
    try {
      const r = await setLogLevel(level);
      if (r.success) setLogLevelState(level);
      setNotice(r.success ? (r.stdout || `Log level set to ${level}`) : (r.stderr || "Failed to set log level"));
    } catch {
      setNotice("Failed to set log level");
    }
    setLogWorking(false);
  };

  const renderSetting = (s: SettingDef) => {
    const managedByMdm = s.mdm ? ((cfg?.mDMManagedFields || []).includes(s.mdm)) : false;
    const missingRequirement = s.requiresKey ? !Boolean(cfg?.[s.requiresKey]) : false;
    return (
      <div key={s.key}>
        <ToggleField
          label={s.label}
          description={managedByMdm ? `${s.desc} — Managed by MDM` : s.desc}
          checked={Boolean(cfg?.[s.key])}
          disabled={working || managedByMdm || missingRequirement}
          indentLevel={s.indent}
          onChange={(v) => handleToggle(s, v)}
        />
      </div>
    );
  };

  return (
    <ModalRoot closeModal={working ? undefined : onClose} onEscKeypress={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <p style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>Settings</p>
        <DropdownItem
          label="Category"
          menuLabel="Settings Category"
          selectedOption={activeCategoryIndex}
          disabled={working}
          rgOptions={categoryRgOptions}
          onChange={(opt) => {
            const next = categoryOptions[Number(opt.data)];
            if (next) setCategory(next.data);
          }}
        />
        {notice && <NoticeBanner message={notice} />}
        <div style={{ maxHeight: "56vh", overflowY: "auto", paddingRight: "4px" }}>
          {activeCategory === "connection" && CONNECTION_SETTINGS.map(renderSetting)}
          {activeCategory === "security" && SECURITY_SETTINGS.map(renderSetting)}
          {activeCategory === "post-quantum" && POST_QUANTUM_SETTINGS.map(renderSetting)}
          {activeCategory === "remote" && (
            <>
              <ModalSectionTitle title="SSH" first />
              {REMOTE_SSH_SETTINGS.map(renderSetting)}
              <ModalSectionTitle title="VNC" />
              {REMOTE_VNC_SETTINGS.map(renderSetting)}
            </>
          )}
          {activeCategory === "advanced" && !advancedHidden && (
            <>
              {ADVANCED_SETTINGS.map(renderSetting)}
              <ModalSectionTitle title="Local Metrics" />
              <TextField
                label="Listen Address"
                description="Empty disables the local metrics endpoint"
                value={metricsAddress}
                disabled={working}
                onChange={(e) => setMetricsAddress(e.target.value)}
              />
              <DialogButton style={{ width: "100%", marginTop: "6px" }} disabled={working} onClick={handleSaveMetrics}>Apply Metrics</DialogButton>
              <ModalSectionTitle title="Daemon" />
              <DropdownItem
                label="Log Level"
                menuLabel="Log Level"
                selectedOption={logLevelSelected}
                disabled={logWorking}
                rgOptions={LOG_LEVEL_OPTIONS}
                onChange={(opt) => handleLogLevel(String(opt.data))}
              />
            </>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
          <DialogButtonPrimary disabled={working} onClick={onClose}>Close</DialogButtonPrimary>
        </div>
      </div>
    </ModalRoot>
  );
}

type NoticeScope = "status" | "login" | "settings";

function Content() {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [statusInfo, setStatusInfo] = useState<StatusInfo | null>(null);
  const [peers, setPeers] = useState<PeerDetail[]>([]);
  const [networks, setNetworks] = useState<NetworkResource[]>([]);
  const [forwardingRules, setForwardingRules] = useState<ForwardingRule[]>([]);
  const [profiles, setProfiles] = useState<ProfilesInfo>({ profiles: [], current: "" });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [managementUrl, setManagementUrl] = useState("");
  const [setupKey, setSetupKey] = useState(() => {
    if (typeof window !== "undefined") return localStorage.getItem("netbird_setup_key") || "";
    return "";
  });
  const [settings, setSettings] = useState<SettingsInfo | null>(null);
  const [cfg, setCfg] = useState<DaemonConfig | null>(null);
  const [events, setEvents] = useState<SystemEventInfo[]>([]);
  const [notice, setNotice] = useState("");
  const [noticeScope, setNoticeScope] = useState<NoticeScope>("status");
  const [refreshing, setRefreshing] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const quickAccessVisible = useQuickAccessVisible();

  const showNotice = useCallback((message: string, scope: NoticeScope) => {
    setNotice(message);
    setNoticeScope(scope);
  }, []);

  const fetchSystemInfo = useCallback(async () => {
    setLoading(true);
    try { setSystemInfo(await getSystemInfo()); }
    catch (err) { console.error("Failed to get system info:", err); }
    finally { setLoading(false); }
  }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const [statusResult, peersResult, networksResult, fwd, prof, eventsResult] = await Promise.all([
        getStatus(), getPeers(), getNetworks(), getForwardingRules(), getProfiles(), getEvents(),
      ]);
      setStatusInfo(statusResult);
      setPeers(peersResult);
      setNetworks(networksResult);
      setForwardingRules(fwd);
      if (prof) setProfiles(prof);
      setEvents(eventsResult.length > 0 ? eventsResult : (statusResult.events || []));
    } catch (err) { console.error("Failed to fetch status:", err); }
  }, []);

  const fetchManagementUrl = useCallback(async () => {
    try {
      const [url, s] = await Promise.all([getManagementUrl(), getSettings()]);
      if (url) setManagementUrl(url);
      if (s) { setSettings(s); setCfg(s.config || {}); }
    } catch (err) { console.error("Failed to get management URL:", err); }
  }, []);

  useEffect(() => { fetchSystemInfo(); }, [fetchSystemInfo]);
  useEffect(() => {
    if (systemInfo?.netbird_installed) { fetchStatus(); fetchManagementUrl(); }
  }, [systemInfo, fetchStatus, fetchManagementUrl]);
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (systemInfo?.netbird_installed && quickAccessVisible) pollRef.current = setInterval(fetchStatus, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [systemInfo?.netbird_installed, fetchStatus, quickAccessVisible]);
  useEffect(() => {
    if (quickAccessVisible && systemInfo?.netbird_installed) fetchStatus();
  }, [quickAccessVisible, systemInfo?.netbird_installed, fetchStatus]);

  const showAuthModal = (url: string) => {
    let closeModal = () => {};
    const C: FC = () => <AuthModal url={url} onClose={closeModal} />;
    const modal = showModal(<C />, window, { strTitle: "Authenticate", popupWidth: 420, popupHeight: 520 });
    closeModal = modal.Close;
  };

  const handleToggleConnection = useCallback(async (value: boolean) => {
    setActionLoading(true);
    try {
      if (value) {
        const result = await connect(managementUrl, setupKey || undefined);
        if (result.auth_url) showAuthModal(result.auth_url);
        else if (result.success === false) showNotice(result.stderr || "Failed to connect", "login");
      } else {
        const result = await disconnect();
        if (result.success === false) showNotice(result.stderr || "Failed to disconnect", "status");
      }
      await new Promise(r => setTimeout(r, 1500));
      await fetchStatus();
    } catch (err) { console.error("Toggle failed:", err); showNotice("Failed to update connection", "status"); }
    finally { setActionLoading(false); }
  }, [managementUrl, setupKey, fetchStatus, showNotice]);

  const handleNetworkToggle = useCallback(async (name: string, value: boolean) => {
    setActionLoading(true);
    try {
      if (value) {
        const isExitNode = (n: NetworkResource) => Boolean(n.is_exit_node) || Boolean(n.network?.includes("0.0.0.0/0")) || Boolean(n.network?.includes("::/0"));
        const exiting = networks.filter(n => n.name !== name && isExitNode(n) && n.status === "Connected");
        for (const n of exiting) await networkDown(n.name);
        await networkUp(name);
      } else { await networkDown(name); }
      await new Promise(r => setTimeout(r, 500));
      await fetchStatus();
    } catch (err) { console.error("Network toggle failed:", err); }
    finally { setActionLoading(false); }
  }, [fetchStatus, networks]);

  const handleExitNodeChange = useCallback(async (choice: number) => {
    setActionLoading(true);
    try {
      const exitNodes = networks.filter(n => n.is_exit_node || n.network?.includes("0.0.0.0/0") || n.network?.includes("::/0"));
      for (const n of exitNodes) {
        if (n.status === "Connected") await networkDown(n.name);
      }
      if (choice > 0 && exitNodes[choice - 1]) {
        await networkUp(exitNodes[choice - 1].name);
      }
      await new Promise(r => setTimeout(r, 500));
      await fetchStatus();
    } catch (err) { console.error("Exit node change failed:", err); }
    finally { setActionLoading(false); }
  }, [fetchStatus, networks]);

  const handleProfileSwitch = useCallback(async (name: string) => {
    setActionLoading(true);
    try {
      await selectProfile(name);
      await new Promise(r => setTimeout(r, 1000));
      await fetchStatus();
    } catch (err) { console.error("Profile switch failed:", err); }
    finally { setActionLoading(false); }
  }, [fetchStatus]);

  const handleSettingToggle = useCallback(async (s: SettingDef, value: boolean) => {
    setCfg((prev) => ({ ...(prev || {}), [s.key]: value }));
    try {
      const r = await applySettings({ [s.sendKey]: value });
      showNotice(r.success ? (r.stdout || "Settings applied") : (r.stderr || "Failed to apply setting"), "settings");
    } catch (err) { console.error("Apply setting failed:", err); showNotice("Failed to apply setting", "settings"); }
    const fresh = await getSettings().catch(() => null);
    if (fresh) setCfg(fresh.config || {});
  }, [showNotice]);

  const handleDismissWarning = useCallback(async () => {
    try {
      const r = await dismissSessionWarning();
      showNotice(r.success ? (r.stdout || "Session warning dismissed") : (r.stderr || "Failed to dismiss warning"), "status");
    } catch (err) { console.error("Dismiss warning failed:", err); showNotice("Failed to dismiss warning", "status"); }
  }, [showNotice]);

  const handleRenewSession = useCallback(async () => {
    setActionLoading(true);
    try {
      const r = await requestSessionRenewal();
      if (!r.success || !r.auth_url) {
        showNotice(r.stderr || "Cannot start session renewal", "status");
        return;
      }
      let closeModal = () => {};
      const C: FC = () => (
        <RenewSessionModal url={r.auth_url || ""} userCode={r.user_code || ""} deviceCode={r.device_code || ""} onClose={closeModal} onRenewed={fetchStatus} />
      );
      const modal = showModal(<C />, window, { strTitle: "Extend Session", popupWidth: 420, popupHeight: 520 });
      closeModal = modal.Close;
    } catch (err) { console.error("Renew failed:", err); showNotice("Failed to start session renewal", "status"); }
    finally { setActionLoading(false); }
  }, [fetchStatus, showNotice]);

  const handleSaveSetupKey = useCallback((key: string) => {
    setSetupKey(key); localStorage.setItem("netbird_setup_key", key);
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchStatus(), fetchManagementUrl()]);
    } catch (err) { console.error("Refresh failed:", err); }
    finally { setRefreshing(false); }
  }, [fetchStatus, fetchManagementUrl]);

  const showExposeModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => <ExposeModal onClose={closeModal} />;
    const modal = showModal(<C />, window, { strTitle: "Expose", popupWidth: 460, popupHeight: 760 });
    closeModal = modal.Close;
  }, []);

  const showProfilesModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => (
      <ProfilesModal profiles={profiles.profiles} current={profiles.current} onClose={closeModal} onChanged={fetchStatus} />
    );
    const modal = showModal(<C />, window, { strTitle: "Profiles", popupWidth: 420, popupHeight: 620 });
    closeModal = modal.Close;
  }, [profiles, fetchStatus]);

  const showConfigurationModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => (
      <ConfigurationModal
        managementUrl={managementUrl}
        setupKey={setupKey}
        onManagementUrlChange={setManagementUrl}
        onSetupKeyChange={handleSaveSetupKey}
        onClose={closeModal}
      />
    );
    const modal = showModal(<C />, window, { strTitle: "Connection Settings", popupWidth: 420, popupHeight: 420 });
    closeModal = modal.Close;
  }, [managementUrl, setupKey, handleSaveSetupKey]);

  const showSettingsModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => (
      <SettingsModal
        initialConfig={cfg || {}}
        features={settings?.features || {}}
        onClose={() => { closeModal(); fetchManagementUrl(); }}
      />
    );
    const modal = showModal(<C />, window, { strTitle: "Settings", popupWidth: 460, popupHeight: 760 });
    closeModal = modal.Close;
  }, [cfg, settings, fetchManagementUrl]);

  const showPeersModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => <PeersModal peers={peers} onClose={closeModal} />;
    const modal = showModal(<C />, window, { strTitle: "Peers", popupWidth: 460, popupHeight: 700 });
    closeModal = modal.Close;
  }, [peers]);

  const showEventsModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => <EventsModal events={events} onClose={closeModal} />;
    const modal = showModal(<C />, window, { strTitle: "Events", popupWidth: 460, popupHeight: 700 });
    closeModal = modal.Close;
  }, [events]);

  const showForwardingRulesModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => <ForwardingRulesModal rules={forwardingRules} onClose={closeModal} />;
    const modal = showModal(<C />, window, { strTitle: "Port Forwarding", popupWidth: 460, popupHeight: 650 });
    closeModal = modal.Close;
  }, [forwardingRules]);

  const showActionsModal = useCallback(() => {
    let closeModal = () => {};
    const C: FC = () => <ActionsModal onClose={closeModal} onChanged={fetchStatus} />;
    const modal = showModal(<C />, window, { strTitle: "More Actions", popupWidth: 420, popupHeight: 440 });
    closeModal = modal.Close;
  }, [fetchStatus]);

  if (loading) {
    return <PanelSection title="Status"><PanelSectionRow><LoadingSpinner /></PanelSectionRow></PanelSection>;
  }

  if (!systemInfo?.netbird_installed) {
    return (
      <>
        <PanelSection title="Status"><PanelSectionRow><p style={{ margin: 0, color: "#ff9800" }}>NetBird is not installed on this system.</p></PanelSectionRow></PanelSection>
        <SetupGuide />
      </>
    );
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
  const isExitNode = (n: NetworkResource) => Boolean(n.is_exit_node) || Boolean(n.network?.includes("0.0.0.0/0")) || Boolean(n.network?.includes("::/0"));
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
  const renderSetting = (s: SettingDef) => {
    const managedByMdm = s.mdm ? ((cfg?.mDMManagedFields || []).includes(s.mdm)) : false;
    const missingRequirement = s.requiresKey ? !Boolean(cfg?.[s.requiresKey]) : false;
    return (
      <PanelSectionRow key={s.key}>
        <ToggleField
          label={s.label}
          description={managedByMdm ? `${s.desc} — Managed by MDM` : s.desc}
          checked={Boolean(cfg?.[s.key])}
          disabled={actionLoading || managedByMdm || missingRequirement}
          indentLevel={s.indent}
          onChange={(v) => handleSettingToggle(s, v)}
        />
      </PanelSectionRow>
    );
  };

  if (!isConnected && (needsLogin || authFailed)) {
    return (
      <>
        <PanelSection title="Status">
          <PanelSectionRow>
            <Field
              focusable
              label={<span style={{ fontSize: "16px", fontWeight: "bold", color: displayColor }}>{displayLabel}</span>}
              description={authFailed ? "Authentication failed. Check your credentials and try again." : "Log in to connect to your NetBird network."}
            />
          </PanelSectionRow>
        </PanelSection>
        <PanelSection title="Login">
          <PanelSectionRow>
            <TextField label="Management URL" description="NetBird management server address" value={managementUrl} disabled={actionLoading} onChange={(e) => setManagementUrl(e.target.value)} />
          </PanelSectionRow>
          <PanelSectionRow>
            <TextField label="Setup Key" description="Optional: pre-authentication key" value={setupKey} disabled={actionLoading} onChange={(e) => handleSaveSetupKey(e.target.value)} />
          </PanelSectionRow>
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={actionLoading} onClick={() => handleToggleConnection(true)}>Authenticate & Connect</ButtonItem>
          </PanelSectionRow>
          {notice && noticeScope === "login" && (
            <PanelSectionRow>
              <NoticeBanner message={notice} />
            </PanelSectionRow>
          )}
        </PanelSection>
      </>
    );
  }

  return (
    <>
      {/* ── Status Card ── */}
      <PanelSection title="Status">
        <PanelSectionRow>
          <Field
            focusable
            label={
              <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: displayColor, flexShrink: 0 }} />
                <span style={{ fontSize: "16px", fontWeight: "bold", color: displayColor }}>{displayLabel}</span>
              </div>
            }
            description={localPeer?.fqdn ? <span style={{ overflowWrap: "anywhere" }}>{localPeer.fqdn}</span> : undefined}
            childrenLayout="below"
            childrenContainerWidth="max"
          >
              {(statusInfo?.netbird_ip || localPeer?.ipv6) && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
                  {statusInfo?.netbird_ip && (
                    <div style={{ display: "flex", gap: "6px", fontSize: "10px", lineHeight: 1.35 }}>
                      <span style={{ color: "#7f97ad", width: "30px", flexShrink: 0 }}>IPv4</span>
                      <span style={{ color: "#c6d4df", fontFamily: "monospace", overflowWrap: "anywhere", wordBreak: "break-all", minWidth: 0 }}>{statusInfo.netbird_ip}</span>
                    </div>
                  )}
                  {localPeer?.ipv6 && (
                    <div style={{ display: "flex", gap: "6px", fontSize: "10px", lineHeight: 1.35 }}>
                      <span style={{ color: "#7f97ad", width: "30px", flexShrink: 0 }}>IPv6</span>
                      <span style={{ color: "#c6d4df", fontFamily: "monospace", overflowWrap: "anywhere", wordBreak: "break-all", minWidth: 0 }}>{localPeer.ipv6}</span>
                    </div>
                  )}
                </div>
              )}
              <div style={{ marginTop: "7px", display: "flex", flexWrap: "wrap", gap: "4px" }}>
                {statusInfo?.peers && <MetaChip>Peers {statusInfo.peers.connected}/{statusInfo.peers.total}</MetaChip>}
                <MetaChip color={securityLabel === "Standard" ? "#9fb3c8" : "#8bd6a0"}>{securityLabel}</MetaChip>
                {localPeer && <MetaChip>{localPeer.kernel_interface ? "Kernel" : "Userspace"}</MetaChip>}
                {Boolean(localPeer?.wg_port) && <MetaChip>WG {localPeer?.wg_port}</MetaChip>}
              </div>
              <div style={{ marginTop: "7px", paddingTop: "7px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
                <HealthItem label="Management" color={mgmtColor} detail={mgmtDetail} />
                <HealthItem label="Signal" color={signalColor} detail={signalDetail} />
                <HealthItem label="Relay" color={relayColor} detail={relayDetail} />
              </div>
              {(sshSessions.length > 0 || vncSessions.length > 0) && (
                <div style={{ marginTop: "7px", paddingTop: "7px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", gap: "3px", fontSize: "10px", color: "#8ba6bc", overflowWrap: "anywhere" }}>
                  {sshSessions.length > 0 && (
                    <div>
                      <strong style={{ color: "#c6d4df" }}>SSH</strong>{" "}
                      {sshSessions.map((session) => `${session.username || session.jwt_username || "unknown"}@${session.remote_address || "peer"}`).join(", ")}
                    </div>
                  )}
                  {vncSessions.length > 0 && (
                    <div>
                      <strong style={{ color: "#c6d4df" }}>VNC</strong>{" "}
                      {vncSessions.map((session) => `${session.username || session.user_id || "unknown"}@${session.remote_address || "peer"}${session.mode ? ` (${session.mode})` : ""}`).join(", ")}
                    </div>
                  )}
                </div>
              )}
              {sessionValid && (
                <div style={{ marginTop: "7px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", fontSize: "11px", color: sessionWarning ? "#ff9800" : "#8ba6bc" }}>
                  <span>{sessionWarning ? "Session expires soon" : "Session expires in"}</span>
                  <strong style={{ color: sessionWarning ? "#ff9800" : "#c6d4df" }}>{formatDuration(sessionMs)}</strong>
                </div>
              )}
              {notice && noticeScope === "status" && (
                <div style={{ marginTop: "7px", paddingTop: "7px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                  <NoticeBanner message={notice} />
                </div>
              )}
          </Field>
        </PanelSectionRow>
        {sessionWarning && (
          <>
            <PanelSectionRow>
              <ButtonItem layout="below" disabled={actionLoading} onClick={handleRenewSession}>Extend Session</ButtonItem>
            </PanelSectionRow>
            <PanelSectionRow>
              <ButtonItem layout="below" disabled={actionLoading} onClick={handleDismissWarning}>Dismiss Warning</ButtonItem>
            </PanelSectionRow>
          </>
        )}
      </PanelSection>

      {/* ── Connection Toggle ── */}
      <PanelSection title="Connection">
        <PanelSectionRow>
          <ToggleField
            label="Enable VPN"
            description={isConnected ? "NetBird is active" : needsLogin ? "Authentication required" : authFailed ? "Authentication failed - retry" : "NetBird is off"}
            checked={isConnected}
            disabled={actionLoading}
            onChange={handleToggleConnection}
          />
        </PanelSectionRow>
      </PanelSection>

      {/* ── Profiles ── */}
      <PanelSection title="Profile">
        <PanelSectionRow>
          <DropdownItem
            label="Active Profile"
            menuLabel="Switch Profile"
            selectedOption={profileOptions.find((o) => o.label === profiles.current)?.data ?? 0}
            disabled={actionLoading || profileOptions.length === 0}
            rgOptions={profileOptions}
            onChange={(opt) => handleProfileSwitch(String(opt.label))}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={actionLoading} onClick={showProfilesModal}>Manage Profiles</ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ── Peers ── */}
      <PanelSection title={`Peers (${peers.length})`}>
        {peers.length === 0 ? (
          <PanelSectionRow><p style={{ margin: 0, fontSize: "12px", color: "#888", fontStyle: "italic" }}>No peers connected</p></PanelSectionRow>
        ) : (
          <>
            {visiblePeers.map((peer, i) => (
              <PanelSectionRow key={i}>
                <PeerField peer={peer} />
              </PanelSectionRow>
            ))}
            {peers.length > visiblePeers.length && (
              <PanelSectionRow>
                <ButtonItem layout="below" onClick={showPeersModal}>All Peers ({peers.length})</ButtonItem>
              </PanelSectionRow>
            )}
          </>
        )}
      </PanelSection>

      {/* ── Network Resources ── */}
      {networks.length > 0 && (
        <PanelSection title="Network Resources">
          {exitNodes.length > 0 && (
            <PanelSectionRow>
              <DropdownItem
                label="Exit Node"
                menuLabel="Exit Node"
                selectedOption={selectedExitOption}
                disabled={actionLoading}
                rgOptions={exitOptions}
                onChange={(opt) => handleExitNodeChange(Number(opt.data))}
              />
            </PanelSectionRow>
          )}
          {regularNetworks.map((net, i) => {
            const netConnected = net.status === "Connected";
            const details = [
              net.network,
              net.domains && net.domains.length > 0 ? net.domains.join(", ") : "",
            ].filter(Boolean).join(" · ");
            return (
              <PanelSectionRow key={net.name || i}>
                <ToggleField
                  label={net.name}
                  description={details}
                  checked={netConnected}
                  disabled={actionLoading}
                  onChange={(val) => handleNetworkToggle(net.name, val)}
                />
              </PanelSectionRow>
            );
          })}
        </PanelSection>
      )}

      {/* ── Port Forwarding ── */}
      {forwardingRules.length > 0 && (
        <PanelSection title="Port Forwarding">
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={showForwardingRulesModal}>View Rules ({forwardingRules.length})</ButtonItem>
          </PanelSectionRow>
        </PanelSection>
      )}

      {/* ── Expose ── */}
      <PanelSection title="Expose">
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={actionLoading || !isConnected} onClick={showExposeModal}>Expose Port</ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ── Configuration ── */}
      <PanelSection title="Configuration">
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={actionLoading} onClick={showConfigurationModal}>Connection Settings</ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ── Settings ── */}
      {settings && (
        <PanelSection title="Settings">
          {!settingsReady ? (
            <PanelSectionRow>
              <p style={{ margin: 0, fontSize: "12px", color: "#ff9800" }}>Log in first to manage settings.</p>
            </PanelSectionRow>
          ) : (
            <>
              {notice && noticeScope === "settings" && (
                <PanelSectionRow>
                  <NoticeBanner message={notice} />
                </PanelSectionRow>
              )}
              {QUICK_ACCESS_SETTINGS.map(renderSetting)}
              <PanelSectionRow>
                <ButtonItem layout="below" disabled={actionLoading} onClick={showSettingsModal}>All Settings</ButtonItem>
              </PanelSectionRow>
            </>
          )}
        </PanelSection>
      )}

      {/* ── Actions ── */}
      <PanelSection title="Actions">
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={refreshing} onClick={handleRefresh}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={showActionsModal}>More Actions</ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ── About ── */}
      <PanelSection title="About">
        <PanelSectionRow>
          <Field
            label={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", minWidth: 0 }}>
                <span style={{ fontSize: "12px", fontWeight: 600, color: "#e6edf3" }}>NetBird v{statusInfo?.version || "?"}</span>
                {systemInfo?.gui_installed && <MetaChip color="#8bd6a0">GUI installed</MetaChip>}
              </div>
            }
            description="NetBird is a trademark of NetBird.io."
          />
        </PanelSectionRow>
      </PanelSection>

      {/* ── Events ── */}
      <PanelSection title="Events">
        {events.length === 0 ? (
          <PanelSectionRow>
            <p style={{ margin: 0, fontSize: "12px", color: "#888", fontStyle: "italic" }}>No recent events</p>
          </PanelSectionRow>
        ) : (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={showEventsModal}>Recent Events ({events.length})</ButtonItem>
          </PanelSectionRow>
        )}
      </PanelSection>
    </>
  );
}

export default definePlugin(() => {
  console.log("NetBird VPN plugin initializing");
  return {
    name: "NetBird VPN",
    titleView: <div className={staticClasses.Title}>NetBird VPN</div>,
    content: <Content />,
    icon: (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
        <path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
      </svg>
    ),
    onDismount() { console.log("NetBird VPN plugin unloading"); },
  };
});
