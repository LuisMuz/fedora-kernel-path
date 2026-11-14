import type { LayerId } from './types';

/** Data for the interactive tools. All toy models are labelled as such in the UI. */

// ───────────────────────── "Who owns this?" explorer

export interface OwnStage {
  component: string;
  layer: LayerId;
  does: string;
  inspect?: string;
}
export interface Operation {
  id: string;
  label: string;
  intro: string;
  stages: OwnStage[];
  topics: string[];
}

export const operations: Operation[] = [
  {
    id: 'open-file',
    label: 'Open and read a file',
    intro: 'cat /etc/hostname',
    topics: ['vfs-storage', 'selinux', 'processes-syscalls'],
    stages: [
      { component: 'cat (application)', layer: 'userspace', does: 'Calls open() then read() through glibc.', inspect: 'strace -e trace=openat,read cat /etc/hostname' },
      { component: 'glibc', layer: 'userspace', does: 'Issues the openat and read system calls.' },
      { component: 'Kernel syscall layer', layer: 'kernel', does: 'Validates arguments, resolves the path through VFS (dentries, mounts).' },
      { component: 'DAC check', layer: 'kernel', does: 'Compares UID/GID with owner, group, mode bits and ACLs.', inspect: 'stat /etc/hostname; getfacl /etc/hostname' },
      { component: 'SELinux (LSM hook)', layer: 'kernel', does: 'Checks the process domain against the file type for file { open read }.', inspect: 'ls -Z /etc/hostname; id -Z' },
      { component: 'Filesystem + page cache', layer: 'kernel', does: 'Serves data from cache or reads from disk via the block layer.' },
      { component: 'Storage driver / device', layer: 'hardware', does: 'Only involved on a cache miss.' },
    ],
  },
  {
    id: 'launch',
    label: 'Launch a program',
    intro: 'Typing a command such as ls in a terminal',
    topics: ['processes-syscalls', 'elf-linking', 'selinux'],
    stages: [
      { component: 'Shell', layer: 'userspace', does: 'Parses the line, searches PATH, forks a child.', inspect: 'strace -f -e trace=clone,execve bash -c ls' },
      { component: 'Kernel: clone', layer: 'kernel', does: 'Creates the child task with copy-on-write memory and copied descriptors.' },
      { component: 'Kernel: execve', layer: 'kernel', does: 'Checks execute permission (DAC + SELinux), maps ELF segments and the loader, may transition the SELinux domain.' },
      { component: 'ld.so', layer: 'userspace', does: 'Loads NEEDED libraries, relocates, runs constructors.', inspect: 'LD_DEBUG=libs ls' },
      { component: 'Scheduler', layer: 'kernel', does: 'Runs the new task on a CPU; preempts it to share time.' },
      { component: 'systemd (indirectly)', layer: 'integration', does: 'The process inherits the terminal’s cgroup (e.g. the app scope), so its resources are accounted there.', inspect: 'cat /proc/self/cgroup' },
    ],
  },
  {
    id: 'usb-device',
    label: 'Access a USB device',
    intro: 'A desktop tool talks to a USB gadget',
    topics: ['hardware-udev'],
    stages: [
      { component: 'USB host controller', layer: 'hardware', does: 'Detects the device and enumerates it.' },
      { component: 'Kernel USB core', layer: 'kernel', does: 'Reads descriptors, registers the device in sysfs, binds a driver if one matches, emits a uevent.', inspect: 'lsusb -t; journalctl -k -b | tail' },
      { component: 'systemd-udevd', layer: 'integration', does: 'Applies rules: permissions or uaccess ACL, symlinks, properties, systemd tags.', inspect: 'udevadm info -a -n /dev/bus/usb/<BUS>/<DEV>' },
      { component: 'logind', layer: 'integration', does: 'Applies uaccess ACLs for the active local session.' },
      { component: 'Userspace driver / library', layer: 'integration', does: 'libusb opens /dev/bus/usb/BBB/DDD and speaks the device protocol.' },
      { component: 'Application', layer: 'userspace', does: 'Uses the library or a service API (often over D-Bus).' },
    ],
  },
  {
    id: 'privileged',
    label: 'Perform a privileged desktop action',
    intro: 'Changing the hostname from a settings app',
    topics: ['dbus', 'polkit', 'pam'],
    stages: [
      { component: 'Settings app', layer: 'userspace', does: 'Sends SetStaticHostname over the system bus.' },
      { component: 'dbus-broker', layer: 'integration', does: 'Routes the call; activates systemd-hostnamed if needed.', inspect: 'busctl status org.freedesktop.hostname1' },
      { component: 'systemd-hostnamed (mechanism)', layer: 'integration', does: 'Identifies the caller and asks polkit about org.freedesktop.hostname1.set-static-hostname.' },
      { component: 'polkit authority', layer: 'integration', does: 'Evaluates rules and defaults; may require admin authentication.', inspect: 'pkaction --action-id org.freedesktop.hostname1.set-static-hostname --verbose' },
      { component: 'Authentication agent + PAM', layer: 'integration', does: 'Prompts in the session; verifies the password through PAM.' },
      { component: 'Kernel', layer: 'kernel', does: 'hostnamed writes /etc/hostname and calls sethostname(); DAC and SELinux apply to it as well.' },
    ],
  },
  {
    id: 'fingerprint-login',
    label: 'Unlock with a fingerprint',
    intro: 'A lock screen or sudo uses fingerprint authentication',
    topics: ['fingerprint', 'pam', 'dbus'],
    stages: [
      { component: 'Lock screen / sudo', layer: 'integration', does: 'Runs its PAM stack.' },
      { component: 'pam_fprintd', layer: 'integration', does: 'Asks fprintd to verify the user over D-Bus.', inspect: 'grep -l pam_fprintd /etc/pam.d/*' },
      { component: 'fprintd', layer: 'integration', does: 'Checks polkit, claims the device and asks libfprint to verify.', inspect: 'busctl --system tree net.reactivated.Fprint' },
      { component: 'libfprint driver', layer: 'integration', does: 'Speaks the reader’s protocol over USB; performs or coordinates matching.' },
      { component: 'Kernel USB + udev', layer: 'kernel', does: 'Provides the USB device node; udev sets permissions.' },
      { component: 'Reader', layer: 'hardware', does: 'Captures the finger; match-on-chip sensors compare on the device.' },
    ],
  },
  {
    id: 'install-package',
    label: 'Install a package',
    intro: 'sudo dnf install htop',
    topics: ['dnf', 'rpm', 'selinux', 'systemd'],
    stages: [
      { component: 'sudo + PAM', layer: 'integration', does: 'Authenticates you and checks sudoers policy.' },
      { component: 'DNF5 / libdnf5', layer: 'packaging', does: 'Loads repo metadata, resolves dependencies, downloads and verifies signatures.', inspect: 'dnf repoquery --requires htop' },
      { component: 'RPM', layer: 'packaging', does: 'Runs the transaction: scriptlets, installs files, updates the database.', inspect: 'rpm -ql htop' },
      { component: 'SELinux labelling', layer: 'integration', does: 'Files are labelled according to file contexts as they are installed.' },
      { component: 'systemd triggers', layer: 'integration', does: 'Packaged units, sysusers and tmpfiles are processed by RPM file triggers.' },
      { component: 'Kernel', layer: 'kernel', does: 'Performs every file write, rename and permission change.' },
    ],
  },
  {
    id: 'container',
    label: 'Start a rootless container',
    intro: 'podman run --rm -it fedora-minimal sh',
    topics: ['containers'],
    stages: [
      { component: 'Podman (engine)', layer: 'operations', does: 'Pulls the image, prepares overlay storage and pasta networking, writes config.json.', inspect: 'podman info' },
      { component: 'crun (runtime)', layer: 'operations', does: 'Creates namespaces and cgroup, sets capabilities, seccomp and SELinux label, execs the entrypoint.' },
      { component: 'systemd', layer: 'integration', does: 'Places the container in a scope under your user slice.', inspect: 'systemd-cgls --user' },
      { component: 'Kernel', layer: 'kernel', does: 'Implements namespaces, cgroups, seccomp, SELinux and overlayfs — the container is just a host process.', inspect: 'lsns -p <PID>' },
    ],
  },
];

// ───────────────────────── SELinux toy model

export const seDomains = [
  { id: 'httpd_t', label: 'httpd_t (Apache web server)' },
  { id: 'sshd_t', label: 'sshd_t (SSH daemon)' },
  { id: 'container_t', label: 'container_t (container process)' },
  { id: 'unconfined_t', label: 'unconfined_t (your login shell)' },
] as const;

export const seTypes = [
  { id: 'httpd_sys_content_t', label: 'httpd_sys_content_t (web content, /var/www/html)' },
  { id: 'user_home_t', label: 'user_home_t (files in home directories)' },
  { id: 'default_t', label: 'default_t (unlabelled top-level directory)' },
  { id: 'shadow_t', label: 'shadow_t (/etc/shadow)' },
  { id: 'container_file_t', label: 'container_file_t (container storage / :Z volumes)' },
  { id: 'var_log_t', label: 'var_log_t (/var/log)' },
] as const;

export const sePerms = ['read', 'write', 'getattr'] as const;

/**
 * A tiny, illustrative rule set. It is NOT Fedora's policy — real decisions
 * involve thousands of rules, attributes, booleans, constraints and MCS.
 */
export const seRules: { src: string; tgt: string; perms: string[]; boolean?: string }[] = [
  { src: 'httpd_t', tgt: 'httpd_sys_content_t', perms: ['read', 'getattr'] },
  { src: 'httpd_t', tgt: 'var_log_t', perms: ['getattr'] },
  { src: 'httpd_t', tgt: 'user_home_t', perms: ['read', 'getattr'], boolean: 'httpd_read_user_content' },
  { src: 'sshd_t', tgt: 'shadow_t', perms: ['read', 'getattr'] },
  { src: 'sshd_t', tgt: 'user_home_t', perms: ['read', 'getattr'] },
  { src: 'container_t', tgt: 'container_file_t', perms: ['read', 'write', 'getattr'] },
  { src: 'unconfined_t', tgt: '*', perms: ['read', 'write', 'getattr'] },
];

export const seFixHints: Record<string, string> = {
  default_t: 'The object is unlabelled for its purpose. Add a file-context rule (semanage fcontext) for its path and run restorecon, instead of granting access to every default_t file.',
  user_home_t: 'Check whether a boolean exists for this access (e.g. httpd_read_user_content, httpd_enable_homedirs) or whether the data should live elsewhere with a dedicated type.',
  shadow_t: 'Access to password hashes is deliberately restricted. A denial here may be correct and may indicate a compromised or misbehaving process.',
  container_file_t: 'Containers write only their own files. For host volumes, relabel with :Z (private) or :z (shared) rather than disabling separation.',
  var_log_t: 'Logs are normally written through journald or a dedicated log type; consider the domain’s documented log types.',
  httpd_sys_content_t: 'Web content type. Writes are normally denied; use httpd_sys_rw_content_t only for directories that really must be writable.',
};

// ───────────────────────── D-Bus message explorer

export interface DbusScenario {
  id: string;
  label: string;
  bus: 'system' | 'session';
  destination: string;
  path: string;
  iface: string;
  member: string;
  signature: string;
  args: string;
  reply: string;
  steps: string[];
  fd?: string;
  polkit?: string;
  tryIt?: string;
}

export const dbusScenarios: DbusScenario[] = [
  {
    id: 'get-hostname',
    label: 'Read a property: Hostname',
    bus: 'system',
    destination: 'org.freedesktop.hostname1',
    path: '/org/freedesktop/hostname1',
    iface: 'org.freedesktop.DBus.Properties',
    member: 'Get',
    signature: 'ss',
    args: '"org.freedesktop.hostname1", "Hostname"',
    reply: 'METHOD_RETURN v → s "myhost"',
    steps: ['Client connects to /run/dbus/system_bus_socket and gets a unique name.', 'Bus sees hostname1 is activatable but not running and starts systemd-hostnamed.service.', 'hostnamed claims the name; the bus delivers the queued call.', 'hostnamed replies with a variant containing the string.'],
    tryIt: 'busctl get-property org.freedesktop.hostname1 /org/freedesktop/hostname1 org.freedesktop.hostname1 Hostname',
  },
  {
    id: 'set-hostname',
    label: 'Privileged method: SetStaticHostname',
    bus: 'system',
    destination: 'org.freedesktop.hostname1',
    path: '/org/freedesktop/hostname1',
    iface: 'org.freedesktop.hostname1',
    member: 'SetStaticHostname',
    signature: 'sb',
    args: '"newname", true /* interactive: allow a password prompt */',
    reply: 'METHOD_RETURN (empty) — or ERROR org.freedesktop.DBus.Error.InteractiveAuthorizationRequired / AccessDenied',
    steps: ['Client sends the call on the system bus.', 'Bus policy allows sending to hostname1; the call is delivered.', 'hostnamed asks polkit about org.freedesktop.hostname1.set-static-hostname for the caller.', 'polkit consults rules; if auth_admin, the caller’s session agent prompts.', 'On success hostnamed updates /etc/hostname and emits PropertiesChanged.'],
    polkit: 'org.freedesktop.hostname1.set-static-hostname',
    tryIt: 'pkaction --action-id org.freedesktop.hostname1.set-static-hostname --verbose',
  },
  {
    id: 'notify',
    label: 'Session bus: show a notification',
    bus: 'session',
    destination: 'org.freedesktop.Notifications',
    path: '/org/freedesktop/Notifications',
    iface: 'org.freedesktop.Notifications',
    member: 'Notify',
    signature: 'susssasa{sv}i',
    args: '"demo", 0, "", "Hello", "From busctl", [], {}, 5000',
    reply: 'METHOD_RETURN u → notification id',
    steps: ['Client connects to the session bus at $DBUS_SESSION_BUS_ADDRESS.', 'The bus routes to whichever process owns org.freedesktop.Notifications (GNOME Shell, mako, dunst, swaync…).', 'The daemon shows the notification and returns an id; later it may emit NotificationClosed.'],
    tryIt: 'busctl --user call org.freedesktop.Notifications /org/freedesktop/Notifications org.freedesktop.Notifications Notify susssasa{sv}i demo 0 "" Hello "From busctl" 0 0 5000',
  },
  {
    id: 'portal-open',
    label: 'Portal file chooser with FD passing',
    bus: 'session',
    destination: 'org.freedesktop.portal.Desktop',
    path: '/org/freedesktop/portal/desktop',
    iface: 'org.freedesktop.portal.FileChooser',
    member: 'OpenFile',
    signature: 'ssa{sv}',
    args: '"", "Choose a file", {}',
    reply: 'METHOD_RETURN o → request handle; later a Response signal with the chosen file (as a document-portal path or URI)',
    steps: ['A (possibly sandboxed) app calls the portal on the session bus.', 'xdg-desktop-portal forwards to the desktop’s backend, which shows a native dialog.', 'The user picks a file; the portal grants access to just that file.', 'Related portal APIs (e.g. OpenURI.OpenFile, Documents) take or return file descriptors using the h type, which travels as SCM_RIGHTS on the UNIX socket.'],
    fd: 'Messages with type h carry an index into the UNIX file descriptors attached via SCM_RIGHTS. The receiver gets a new descriptor for the same open file — access was checked when the sender opened it.',
  },
  {
    id: 'logind-takedevice',
    label: 'logind hands a device to the compositor',
    bus: 'system',
    destination: 'org.freedesktop.login1',
    path: '/org/freedesktop/login1/session/self',
    iface: 'org.freedesktop.login1.Session',
    member: 'TakeDevice',
    signature: 'uu',
    args: 'major, minor (e.g. of /dev/dri/card1 or /dev/input/event3)',
    reply: 'METHOD_RETURN hb → file descriptor + "inactive" flag',
    steps: ['The compositor, as session controller, asks logind for a device by major/minor number.', 'logind opens the device node with its privileges.', 'logind replies with the open descriptor (type h) via SCM_RIGHTS.', 'On VT switch logind can revoke access, so an inactive session cannot read input.'],
    fd: 'This is privilege separation by FD passing: the compositor never needs permission to open /dev/input/* itself.',
  },
];

// ───────────────────────── Environment matrix

export const envFields: { id: string; label: string; command: string; reference: string }[] = [
  { id: 'fedora', label: 'Fedora release', command: 'grep -E "^(VERSION_ID|VARIANT)=" /etc/os-release', reference: '44 (Workstation Edition)' },
  { id: 'kernel', label: 'Kernel', command: 'uname -r', reference: '7.2.14-200.fc44.x86_64' },
  { id: 'arch', label: 'Architecture', command: 'uname -m', reference: 'x86_64' },
  { id: 'gcc', label: 'GCC', command: 'gcc -dumpfullversion', reference: '16.2.1' },
  { id: 'libstdcxx', label: 'libstdc++', command: 'rpm -q libstdc++', reference: 'libstdc++-16.2.1-3.fc44' },
  { id: 'glibc', label: 'glibc', command: 'rpm -q glibc', reference: 'glibc-2.43-9.fc44' },
  { id: 'binutils', label: 'binutils', command: 'rpm -q binutils', reference: 'binutils-2.46.1-1.fc44' },
  { id: 'systemd', label: 'systemd', command: 'systemctl --version | head -1', reference: 'systemd 259 (259.10-1.fc44)' },
  { id: 'dnf', label: 'DNF', command: 'dnf --version | head -1', reference: 'dnf5 version 5.4.6.0' },
  { id: 'rpm', label: 'RPM', command: 'rpm --version', reference: 'rpm-6.0.2-1.fc44' },
  { id: 'mock', label: 'Mock', command: 'mock --version', reference: '6.9' },
  { id: 'meson', label: 'Meson / Ninja', command: 'meson --version; ninja --version', reference: '1.11.2 / 1.13.2' },
  { id: 'podman', label: 'Podman / OCI runtime', command: "podman --version; podman info --format '{{.Host.OCIRuntime.Name}}'", reference: 'podman 5.8.9 / crun 1.28' },
  { id: 'selinux', label: 'SELinux policy', command: 'rpm -q selinux-policy-targeted', reference: 'selinux-policy-targeted-44.11-1.fc44' },
  { id: 'session', label: 'Session type / desktop', command: 'echo "$XDG_SESSION_TYPE / $XDG_CURRENT_DESKTOP"', reference: 'wayland / (varies)' },
];
