import type { Diagram, DiagramNode, LayerId } from './types';

function n(id: string, label: string, layer: LayerId, detail: string, extra: Partial<DiagramNode> = {}): DiagramNode {
  return { id, label, layer, detail, ...extra };
}

/**
 * Twelve interactive diagrams. Each is a sequence of lanes with focusable
 * nodes; the UI renders a step-through mode, a detail panel and the
 * `textAlternative` for screen readers and readers who prefer prose.
 */
export const diagrams: Diagram[] = [
  {
    id: 'boot',
    title: 'Boot sequence',
    summary: 'From power-on to a desktop session on a UEFI Fedora system.',
    topics: ['distro-boot', 'firmware-bootloader', 'systemd'],
    lanes: [
      { title: 'Firmware', nodes: [n('fw', 'UEFI firmware', 'hardware', 'Initialises CPU, memory and devices, then runs the boot entry from NVRAM — usually shimx64.efi on the EFI System Partition.', { inspect: 'efibootmgr -v' })] },
      { title: 'Bootloader', nodes: [n('shim', 'shim → GRUB', 'hardware', 'shim is signed for Secure Boot and verifies GRUB. GRUB shows the menu and loads vmlinuz + initramfs with the kernel command line from a Boot Loader Specification entry.', { inspect: 'sudo grubby --info=DEFAULT' })] },
      { title: 'Kernel', nodes: [n('kernel', 'Kernel init', 'kernel', 'Decompresses, sets up memory management, CPUs, interrupts and built-in drivers, mounts rootfs and unpacks the initramfs into it.', { inspect: 'journalctl -k -b' })] },
      { title: 'Early userspace', nodes: [n('initrd', 'initramfs (systemd + dracut modules)', 'kernel', 'Runs systemd in the initrd: udev loads storage drivers, LUKS is unlocked, the real root is found by UUID and mounted on /sysroot.', { inspect: 'sudo lsinitrd', caveat: 'Systems without an initramfs can mount root directly if the drivers are built into the kernel.' })] },
      { title: 'Switch root', nodes: [n('switchroot', 'switch-root to real /', 'integration', 'initrd-switch-root.service moves to the real root filesystem, frees the initramfs and re-executes systemd from the real root as PID 1.')] },
      { title: 'PID 1', nodes: [n('systemd', 'systemd (PID 1)', 'integration', 'Starts units in dependency order until default.target (graphical.target on Workstation) is reached: udev coldplug, mounts, journald, NetworkManager, dbus-broker, logind…', { inspect: 'systemd-analyze critical-chain' })] },
      { title: 'Login', nodes: [n('dm', 'Display manager (GDM)', 'integration', 'Shows the greeter, authenticates through PAM, and asks logind to create a session.', { inspect: 'loginctl list-sessions' })] },
      { title: 'Session', nodes: [n('session', 'User manager + desktop', 'integration', 'logind starts user@UID.service (systemd --user), which starts the compositor/shell and session services such as PipeWire, portals and the polkit agent.', { inspect: 'systemctl --user list-units' })] },
    ],
    textAlternative:
      'UEFI firmware runs shim, which verifies and runs GRUB. GRUB loads the kernel and initramfs and passes the kernel command line. The kernel initialises hardware and memory, unpacks the initramfs and starts systemd inside it. Early userspace loads drivers, unlocks and mounts the real root filesystem, then switches root. systemd on the real root runs as PID 1 and starts services until the graphical target. The display manager authenticates the user with PAM, logind creates a session, and the per-user systemd manager starts the desktop session.',
    caveats: 'Legacy BIOS systems skip shim/ESP and boot GRUB from the disk. Other distributions may use different bootloaders, initramfs generators or init systems.',
  },
  {
    id: 'process-exec',
    title: 'Process creation and execution',
    summary: 'What happens between typing a command and the new program running — and finishing.',
    topics: ['processes-syscalls', 'elf-linking'],
    lanes: [
      { title: 'Shell', nodes: [n('shell', 'Shell reads "ls"', 'userspace', 'bash parses the command line, searches $PATH and finds /usr/bin/ls.')] },
      { title: 'fork/clone', nodes: [n('fork', 'clone() child', 'kernel', 'The kernel creates a new task with a copy of the parent’s descriptors and a copy-on-write view of its memory. The child gets a new PID.', { inspect: 'strace -f -e trace=clone,clone3,execve,wait4 bash -c ls' })] },
      { title: 'execve', nodes: [n('exec', 'execve("/usr/bin/ls")', 'kernel', 'The kernel checks permissions (DAC and SELinux), reads the ELF headers, discards the old mappings, maps PT_LOAD segments and — because PT_INTERP is present — maps the dynamic loader. The PID does not change.')] },
      { title: 'Loader', nodes: [n('ldso', 'ld-linux-x86-64.so.2', 'userspace', 'Reads DT_NEEDED, finds libraries (cache, default paths), maps them with mmap, applies relocations and runs constructors.', { inspect: 'LD_DEBUG=libs ls' })] },
      { title: 'Running', nodes: [n('main', '_start → main()', 'userspace', 'libc initialises (__libc_start_main) and calls main. The program makes syscalls such as openat, getdents64 and write. The scheduler runs it on a CPU.')] },
      { title: 'Exit', nodes: [n('exit', 'exit_group()', 'kernel', 'The kernel closes descriptors, frees memory, keeps a zombie entry with the exit status and sends SIGCHLD to the parent.')] },
      { title: 'Reap', nodes: [n('wait', 'Parent wait4()', 'kernel', 'The shell collects the exit status, the zombie disappears and the shell prints the next prompt. Orphans are reaped by PID 1 or a subreaper.')] },
    ],
    textAlternative:
      'The shell finds the program in PATH and calls clone (fork) to create a child process. The child calls execve, so the kernel replaces its program: it maps the ELF segments and the dynamic loader named in PT_INTERP. The loader maps shared libraries, applies relocations and calls the program entry, which initialises libc and runs main. When the program exits, the kernel frees its resources, keeps a zombie with the exit status and signals the parent, which collects it with wait.',
    caveats: 'Statically linked programs skip the loader step. Modern shells and libc may use clone3, vfork or posix_spawn for efficiency; the concept is the same.',
  },
  {
    id: 'virtual-memory',
    title: 'Virtual memory translation and page faults',
    summary: 'How a virtual address becomes a physical one — and what happens when it cannot.',
    topics: ['virtual-memory'],
    lanes: [
      { title: 'Process', nodes: [n('va', 'Virtual address', 'userspace', 'The program loads from an address such as 0x7ffd… on its stack or 0x55… in its heap. It only knows virtual addresses.')] },
      { title: 'TLB', nodes: [n('tlb', 'TLB lookup', 'hardware', 'The CPU checks the TLB cache of recent translations. A hit gives the physical frame immediately.')] },
      { title: 'Page walk', nodes: [n('walk', 'Page-table walk', 'hardware', 'On a TLB miss the MMU walks the multi-level page tables the kernel built for this process (pointed to by CR3 on x86-64).')] },
      {
        title: 'Outcome',
        nodes: [
          n('hit', 'Valid entry → physical page', 'hardware', 'Permissions allow the access: the translation is cached in the TLB and the load completes from RAM (via CPU caches).'),
          n('fault', 'No entry / not allowed → page fault', 'kernel', 'The MMU raises an exception and the kernel’s fault handler inspects the process’s mappings (VMAs).'),
        ],
      },
      {
        title: 'Kernel resolves',
        nodes: [
          n('minor', 'Minor fault', 'kernel', 'Valid mapping but no page yet (first touch of anonymous memory, or page already in page cache): allocate or link a page, update the page table, retry.'),
          n('major', 'Major fault', 'kernel', 'Data must be read from storage (file page not cached, or swapped out): start I/O, sleep, then map and retry.'),
          n('segv', 'Invalid → SIGSEGV', 'kernel', 'No mapping covers the address or the permission is wrong (write to read-only): the kernel sends SIGSEGV.'),
        ],
      },
    ],
    sequence: ['va', 'tlb', 'walk', 'hit', 'fault', 'minor', 'major', 'segv'],
    textAlternative:
      'A process uses only virtual addresses. On each access the CPU checks the TLB; on a miss, the MMU walks the process’s page tables. If a valid entry with suitable permissions exists, the physical page is used and the translation cached. Otherwise the MMU raises a page fault. The kernel checks whether the address belongs to a valid mapping: if the page simply has not been allocated or is already cached, it maps it (minor fault); if data must come from disk or swap, it performs I/O first (major fault); if the access is invalid, it sends SIGSEGV.',
    caveats: 'Simplified: real CPUs also have caches, huge pages, PCID/ASIDs and speculative behaviour.',
  },
  {
    id: 'read-path',
    title: 'The read() path',
    summary: 'From an application’s read() call to storage and back (conceptual).',
    topics: ['vfs-storage', 'virtual-memory'],
    lanes: [
      { title: 'Application', nodes: [n('app', 'read(fd, buf, n)', 'userspace', 'glibc’s read wrapper places the syscall number and arguments in registers and executes syscall.')] },
      { title: 'Syscall boundary', nodes: [n('sys', 'sys_read', 'kernel', 'The kernel validates the descriptor and buffer, looks up the struct file and calls the VFS.', { inspect: 'strace -e trace=read cat /etc/hostname' })] },
      { title: 'VFS', nodes: [n('vfs', 'VFS → file operations', 'kernel', 'VFS dispatches to the filesystem’s read_iter implementation (ext4, XFS, Btrfs, procfs…). Permission checks happened earlier at open().')] },
      {
        title: 'Page cache',
        nodes: [
          n('cachehit', 'Cache hit', 'kernel', 'The pages are already in the page cache: data is copied to the user buffer. No device I/O.'),
          n('cachemiss', 'Cache miss', 'kernel', 'The filesystem maps file offsets to disk blocks and submits I/O, possibly with readahead for the next pages.'),
        ],
      },
      { title: 'Block layer', nodes: [n('block', 'Block layer + device-mapper', 'kernel', 'Requests pass through I/O schedulers and stacked devices such as LUKS (dm-crypt) or LVM.', { caveat: 'Btrfs and others may add checksumming, compression and multi-device logic here.' })] },
      { title: 'Driver/device', nodes: [n('dev', 'NVMe/SATA driver → device', 'hardware', 'The driver programs the controller (DMA). Completion raises an interrupt; the data lands in the page cache, the waiting task wakes and the copy completes.')] },
    ],
    sequence: ['app', 'sys', 'vfs', 'cachehit', 'cachemiss', 'block', 'dev'],
    textAlternative:
      'The application calls read through glibc, which enters the kernel. The kernel looks up the open file and hands the request to the VFS, which calls the filesystem’s read function. If the data is in the page cache it is copied to the user buffer immediately. Otherwise the filesystem translates file offsets to blocks and submits I/O through the block layer and any device-mapper layers to the storage driver. When the device completes the transfer, the page cache is filled, the task wakes and the data is copied out.',
    caveats: 'Conceptual. O_DIRECT bypasses the page cache, network filesystems replace the block layer with network I/O, and pseudo filesystems like /proc generate data on the fly.',
  },
  {
    id: 'dbus',
    title: 'D-Bus method call and FD passing',
    summary: 'A client calls a method on a service through the bus; separately, an open descriptor travels with SCM_RIGHTS.',
    topics: ['dbus', 'networking-ipc', 'polkit'],
    lanes: [
      { title: 'Client', nodes: [n('client', 'Client connects', 'userspace', 'The client opens a UNIX socket to the bus (system: /run/dbus/system_bus_socket; session: $DBUS_SESSION_BUS_ADDRESS), authenticates and gets a unique name like :1.87.')] },
      { title: 'Message', nodes: [n('msg', 'METHOD_CALL', 'integration', 'Destination org.freedesktop.hostname1, path /org/freedesktop/hostname1, interface org.freedesktop.hostname1, member SetStaticHostname, signature sb.', { inspect: 'busctl introspect org.freedesktop.hostname1 /org/freedesktop/hostname1' })] },
      { title: 'Bus', nodes: [n('bus', 'dbus-broker', 'integration', 'Checks bus policy (may this connection send to that name?), activates the service through systemd if the name is not owned yet, and forwards the message with the sender’s unique name.')] },
      { title: 'Service', nodes: [n('svc', 'systemd-hostnamed', 'integration', 'Receives the call, looks up the sender’s credentials from the bus, and — because this is privileged — asks polkit for authorization before acting.')] },
      { title: 'Reply', nodes: [n('reply', 'METHOD_RETURN or ERROR', 'integration', 'The service replies; the bus routes it back to :1.87. Interested clients may also receive a PropertiesChanged signal.')] },
      {
        title: 'FD passing (separate path)',
        nodes: [
          n('open', 'Sender opens file', 'kernel', 'A process with permission calls open() and gets descriptor 4. The access check happens now.'),
          n('scm', 'sendmsg + SCM_RIGHTS', 'kernel', 'The descriptor is placed in ancillary data on a UNIX socket. The kernel attaches a reference to the open file description to the message.'),
          n('recv', 'recvmsg → new fd', 'kernel', 'The receiver gets a new descriptor number (e.g. 3) referring to the same open file description. It can read without having permission to open the path itself.'),
        ],
      },
    ],
    textAlternative:
      'A client connects to the bus socket and receives a unique name. It sends a method-call message addressed to a well-known bus name, object path, interface and method. The bus daemon checks its policy, activates the service if needed and forwards the message. The service identifies the caller, asks polkit if the operation is privileged, performs it and replies; the bus routes the reply back. Separately, file-descriptor passing works over any UNIX socket (including the bus): the sender opens a file, sends the descriptor as SCM_RIGHTS ancillary data, and the receiver gets a new descriptor number referring to the same open file. Access rights travel with the open descriptor; the receiver never re-opens the path.',
    caveats: 'D-Bus bus policy is coarse routing control. Authorization of the actual operation is the service’s responsibility.',
  },
  {
    id: 'desktop-session',
    title: 'Desktop session',
    summary: 'Which processes provide which parts of a Wayland desktop.',
    topics: ['graphics-wayland', 'systemd', 'polkit'],
    lanes: [
      { title: 'Login', nodes: [n('gdm', 'Display manager + PAM', 'integration', 'GDM (or SDDM, or a TTY login) authenticates through PAM. pam_systemd registers the session with logind.')] },
      { title: 'logind', nodes: [n('logind', 'systemd-logind', 'integration', 'Creates session-N.scope, assigns the seat, and grants the session access to GPU (DRM) and input devices by passing descriptors to the compositor.')] },
      { title: 'User manager', nodes: [n('usermgr', 'user@UID.service', 'integration', 'systemd --user runs per user, owns the session D-Bus bus and starts user units.', { inspect: 'systemctl --user list-units' })] },
      { title: 'Compositor', nodes: [n('comp', 'Compositor', 'integration', 'GNOME Shell/Mutter, KWin or Hyprland. Owns outputs (KMS), input (libinput) and the Wayland socket; XWayland runs on demand for X11 apps.')] },
      {
        title: 'Session services',
        nodes: [
          n('portal', 'xdg-desktop-portal + backend', 'integration', 'Screenshots, screen casting and file choosers via D-Bus; the backend matches the compositor (-gnome, -kde, -hyprland, -wlr).'),
          n('notify', 'Notification daemon', 'integration', 'Implements org.freedesktop.Notifications on the session bus (built into GNOME Shell; mako, dunst or swaync on minimal compositors).'),
          n('agent', 'polkit authentication agent', 'integration', 'Shows the password prompt when polkit needs authentication (built into GNOME Shell; hyprpolkitagent, polkit-kde-agent etc. elsewhere).'),
          n('lock', 'Idle + lock', 'integration', 'Idle daemon and screen locker (GNOME Shell built-in; hypridle + hyprlock, swayidle + swaylock elsewhere). The locker authenticates through PAM.'),
          n('audio', 'PipeWire + WirePlumber', 'integration', 'Audio and video streams, including screen-cast streams from the portal.'),
        ],
      },
      { title: 'Apps', nodes: [n('apps', 'Applications', 'userspace', 'Wayland clients connect to $WAYLAND_DISPLAY; they use the session bus for portals and notifications.')] },
    ],
    textAlternative:
      'A display manager authenticates the user through PAM, and pam_systemd registers a session with logind. logind gives the session access to graphics and input devices and starts the user’s systemd manager, which owns the session bus. The compositor owns the screen and input and accepts Wayland clients. Around it, separate services provide portals, notifications, the polkit authentication agent, idle handling and screen locking, and audio through PipeWire. Applications talk to the compositor over Wayland and to these services over D-Bus. In GNOME several of these roles are built into GNOME Shell; with a minimal compositor like Hyprland each is a separate program you choose.',
    caveats: 'Component names vary by desktop and configuration. Inspect your own session rather than assuming this layout.',
  },
  {
    id: 'hardware-discovery',
    title: 'Hardware discovery',
    summary: 'From a USB plug-in event to an application using the device.',
    topics: ['hardware-udev', 'fingerprint'],
    lanes: [
      { title: 'Bus', nodes: [n('plug', 'USB enumeration', 'hardware', 'The host controller detects the device; the kernel reads its descriptors (vendor/product ID, class, interfaces).', { inspect: 'lsusb -t' })] },
      { title: 'Kernel', nodes: [n('kdev', 'Device model + driver match', 'kernel', 'The kernel registers the device under /sys/devices, tries to bind a matching driver (e.g. usbhid) and creates a device node in devtmpfs if a subsystem provides one.')] },
      { title: 'uevent', nodes: [n('uevent', 'uevent (netlink)', 'kernel', 'ACTION=add with DEVPATH, SUBSYSTEM, MODALIAS and other properties is broadcast to userspace.', { inspect: 'udevadm monitor --kernel --udev --property' })] },
      { title: 'udev', nodes: [n('udev', 'systemd-udevd rules', 'integration', 'Rules match on properties and sysfs attributes, load modules via modalias, set GROUP/MODE or uaccess ACLs, add symlinks and properties, and tag devices for systemd.')] },
      { title: 'Node + props', nodes: [n('node', '/dev node + udev DB', 'integration', 'Final permissions and symlinks on the device node; properties stored in the udev database for other programs (libinput, libfprint) to query.', { inspect: 'udevadm info --name=/dev/…' })] },
      { title: 'Service / driver', nodes: [n('svc', 'Userspace service or driver', 'integration', 'A systemd .device unit may pull in a service; a userspace driver (libfprint via libusb, a HID tool via hidraw) or a kernel-subsystem consumer (libinput via evdev) opens the device.')] },
      { title: 'Application', nodes: [n('app', 'Application', 'userspace', 'Apps usually go through a service API (D-Bus to fprintd, Wayland input from the compositor) rather than opening raw devices.')] },
    ],
    textAlternative:
      'When a USB device is plugged in, the kernel enumerates it, registers it in sysfs, binds a kernel driver if one matches and may create a device node. It broadcasts a uevent. udev applies rules: it may load a module, set permissions or ACLs, create symlinks, add properties and tag the device for systemd. A device unit may start a service. Then either a userspace driver (for example libfprint through libusb) or a consumer of a kernel subsystem (for example libinput reading evdev) opens the device, and applications reach it through that service.',
  },
  {
    id: 'authn-authz',
    title: 'Authentication vs authorization',
    summary: 'PAM proves identity and sets up sessions; polkit decides whether a privileged action is allowed.',
    topics: ['pam', 'polkit'],
    lanes: [
      {
        title: 'Login (PAM)',
        nodes: [
          n('app', 'login / sudo / GDM', 'integration', 'A PAM-aware application calls pam_start with its service name (e.g. "sudo"), which selects /etc/pam.d/sudo.'),
          n('auth', 'auth stack', 'integration', 'Modules verify identity: pam_unix (password), pam_fprintd (fingerprint), pam_sss (SSSD). Control flags decide how results combine.'),
          n('account', 'account stack', 'integration', 'Is this account allowed now? Expiry, access rules, time restrictions.'),
          n('session', 'session stack', 'integration', 'Set up the session: limits, keyring, pam_systemd registers with logind.'),
        ],
      },
      {
        title: 'Privileged action (polkit)',
        nodes: [
          n('ui', 'Unprivileged app', 'userspace', 'Settings app asks to change the hostname via D-Bus.'),
          n('mech', 'Mechanism (hostnamed)', 'integration', 'Privileged service receives the request and identifies the subject (caller).'),
          n('authority', 'polkit authority', 'integration', 'Evaluates JavaScript rules and action defaults for the subject: yes, no, or authentication required.'),
          n('agent', 'Auth agent → PAM', 'integration', 'If needed, the session’s agent prompts; polkit-agent-helper-1 verifies the password through PAM. Here PAM is used for authentication inside an authorization decision.'),
          n('decision', 'Decision', 'integration', 'The mechanism performs the action only if polkit authorized it. The mechanism enforces; polkit only decides.'),
        ],
      },
    ],
    textAlternative:
      'Authentication: a login application such as sudo or GDM runs its PAM stack. The auth modules prove who the user is, account modules check whether the account may be used now, and session modules set up the session. Authorization: an unprivileged application asks a privileged mechanism over D-Bus to do something. The mechanism asks the polkit authority whether this subject may perform the named action. Rules decide yes, no, or authenticate; if authentication is needed the session’s agent prompts and uses PAM to verify the password. The mechanism acts only if authorized.',
  },
  {
    id: 'selinux-decision',
    title: 'SELinux access decision',
    summary: 'A toy model of how type enforcement decides an access.',
    topics: ['selinux'],
    lanes: [
      { title: 'Request', nodes: [n('req', 'Process calls open()', 'kernel', 'A process in domain httpd_t tries to read a file. DAC (owner/mode/ACL) is checked first; if DAC denies, SELinux is never consulted.')] },
      {
        title: 'Inputs',
        nodes: [
          n('src', 'Source context', 'integration', 'system_u:system_r:httpd_t:s0 — the process domain.'),
          n('tgt', 'Target context', 'integration', 'e.g. unconfined_u:object_r:user_home_t:s0 — the file’s label from its xattr.'),
          n('cls', 'Class + permission', 'integration', 'file { read open }.'),
        ],
      },
      { title: 'Policy', nodes: [n('avc', 'AVC / policy lookup', 'kernel', 'The kernel checks the access vector cache, falling back to the loaded policy: is there an allow httpd_t user_home_t:file { read open } rule (possibly enabled by a boolean)?')] },
      {
        title: 'Result',
        nodes: [
          n('allow', 'Allowed', 'kernel', 'The operation continues.'),
          n('deny', 'Denied → AVC record', 'kernel', 'Enforcing: EACCES returned and an AVC denial logged (unless dontaudit). Permissive: logged but allowed.', { inspect: 'sudo ausearch -m AVC -ts recent' }),
        ],
      },
      { title: 'Fix', nodes: [n('fix', 'Correct the cause', 'integration', 'Prefer: fix the label (semanage fcontext + restorecon) → enable a boolean → use the right port/type → minimal reviewed policy module. Never disable SELinux as the fix.')] },
    ],
    textAlternative:
      'When a process opens a file, the kernel first applies DAC permissions. If they allow it, the SELinux module compares the source context (the process domain), the target context (the file’s type) and the object class and permission against the loaded policy, using the access vector cache. If an allow rule exists the access proceeds; otherwise, in enforcing mode, it is denied with EACCES and an AVC record is logged. The right fix is usually to correct a label or enable a documented boolean, and only rarely a minimal reviewed policy module.',
    caveats: 'Toy model: real decisions also involve roles, users, MLS/MCS levels, constraints and type transitions.',
  },
  {
    id: 'build-pipeline',
    title: 'Build pipeline',
    summary: 'From C/C++ source to a running process.',
    topics: ['gcc-cpp', 'elf-linking', 'api-abi', 'meson-ninja'],
    lanes: [
      { title: 'Source', nodes: [n('src', 'main.c + headers', 'build', 'Your code plus headers (glibc, glib-2.0) found via -I flags from pkg-config/Meson.')] },
      { title: 'Preprocess', nodes: [n('cpp', 'Preprocessor', 'build', 'Expands #include and macros, evaluates #if — feature-test macros decide which declarations exist. Errors: “No such file or directory” for headers.', { inspect: 'gcc -E main.c | less' })] },
      { title: 'Compile', nodes: [n('cc1', 'Compiler (cc1/cc1plus)', 'build', 'Parses, type-checks and optimises one translation unit into assembly. Errors: syntax and type errors — API problems.', { inspect: 'gcc -S main.c' })] },
      { title: 'Assemble', nodes: [n('as', 'Assembler', 'build', 'Turns assembly into a relocatable ELF object (.o) with symbols and relocations.', { inspect: 'readelf -s main.o' })] },
      { title: 'Link', nodes: [n('ld', 'Linker', 'build', 'Combines objects and libraries, resolves symbols, writes an executable with NEEDED entries for shared libraries. Errors: “undefined reference”.', { inspect: 'readelf -d ./prog' })] },
      { title: 'ELF on disk', nodes: [n('elf', 'ELF executable', 'userspace', 'Program headers, PT_INTERP, dynamic section, symbol versions.')] },
      { title: 'Load', nodes: [n('load', 'execve + ld.so', 'userspace', 'Kernel maps the program and loader; ld.so finds libraries by SONAME and binds symbols. Errors: “cannot open shared object file”, “symbol lookup error”, “version `GLIBC_2.xx` not found”.')] },
      { title: 'Run', nodes: [n('run', 'Runtime', 'userspace', 'The program runs. Errors now are logic bugs, crashes or silent ABI mismatches.')] },
    ],
    textAlternative:
      'Source files and headers are preprocessed (includes and macros), compiled into assembly, assembled into relocatable object files, and linked with libraries into an ELF executable that records its shared-library dependencies. At run time the kernel maps the executable and the dynamic loader, which loads libraries by SONAME and resolves symbols before the program runs. Each stage has its own class of errors, which tells you where to look.',
  },
  {
    id: 'rpm-lifecycle',
    title: 'RPM lifecycle',
    summary: 'Upstream source to installed files, through SRPM, Mock, repository and DNF.',
    topics: ['rpm', 'mock', 'dnf', 'fedora-ecosystem'],
    lanes: [
      {
        title: 'Inputs',
        nodes: [
          n('upstream', 'Upstream tarball', 'packaging', 'Released source from the project, referenced as Source0 and verified by checksum (and signature when available).'),
          n('patches', 'Patches', 'packaging', 'Minimal, documented changes applied in %prep by %autosetup -p1.'),
          n('spec', 'Spec file', 'packaging', 'Metadata, BuildRequires, build steps, %files, %changelog.'),
        ],
      },
      { title: 'SRPM', nodes: [n('srpm', 'Source RPM', 'packaging', 'rpmbuild -bs (or fedpkg srpm) packs spec + sources + patches.', { inspect: 'rpm -qpl pkg.src.rpm' })] },
      { title: 'Clean build', nodes: [n('mock', 'Mock / Koji buildroot', 'packaging', 'Fresh chroot for the target release/arch with only declared BuildRequires; runs %prep %build %install %check.')] },
      { title: 'Binary RPMs', nodes: [n('rpms', 'Binary RPMs', 'packaging', 'Per-arch packages plus -devel, -debuginfo and -debugsource; auto-generated Requires/Provides.', { inspect: 'rpm -qpR pkg.rpm' })] },
      { title: 'Repository', nodes: [n('repo', 'Signing + createrepo_c', 'packaging', 'Packages are signed; repodata (repomd.xml, primary, filelists) is generated and published to mirrors or a local directory.')] },
      { title: 'DNF', nodes: [n('dnf', 'DNF5 transaction', 'packaging', 'Downloads metadata, resolves dependencies, picks the best EVR, verifies signatures and runs the RPM transaction with scriptlets.')] },
      { title: 'Installed', nodes: [n('installed', 'Files + RPM database', 'integration', 'Files land in /usr, /etc etc., owned by the package; units and labels are applied.', { inspect: 'rpm -qf /usr/bin/lsl-hello' })] },
    ],
    textAlternative:
      'An upstream source tarball, any patches and a spec file are packed into a source RPM. The SRPM is rebuilt in a clean Mock (or Koji) buildroot for the target release and architecture, producing binary RPMs with generated dependencies. Packages are signed and indexed with createrepo_c into repository metadata. DNF downloads that metadata, resolves dependencies, verifies signatures and asks RPM to install the files, which are then recorded in the RPM database.',
  },
  {
    id: 'containers',
    title: 'Container architecture',
    summary: 'Image → engine → runtime → kernel isolation features → one shared host kernel.',
    topics: ['containers', 'runtimes'],
    lanes: [
      { title: 'Image', nodes: [n('image', 'OCI image', 'operations', 'Layers + config + manifest pulled from a registry.', { inspect: 'podman image inspect fedora-minimal' })] },
      { title: 'Engine', nodes: [n('engine', 'Podman (or Docker)', 'operations', 'Prepares storage (overlay), networking (netavark/pasta), user namespace mappings, generates the OCI config.json and calls the runtime.')] },
      { title: 'Runtime', nodes: [n('runtime', 'crun / runc', 'operations', 'Creates namespaces and cgroups, applies capabilities, seccomp and SELinux label, pivots into the rootfs and execs the entrypoint.')] },
      {
        title: 'Kernel features',
        nodes: [
          n('ns', 'Namespaces', 'kernel', 'PID, mount, network, IPC, UTS, user, cgroup: what the process can see.'),
          n('cg', 'cgroups v2', 'kernel', 'memory.max, cpu.max, pids.max: how much it can use.'),
          n('caps', 'Capabilities + seccomp', 'kernel', 'Which privileged operations and syscalls are allowed.'),
          n('lsm', 'SELinux (container_t + MCS)', 'kernel', 'Which files and resources it may touch; MCS categories separate containers.'),
        ],
      },
      { title: 'Host kernel', nodes: [n('kernel', 'One shared kernel', 'kernel', 'Container processes are host processes. uname -r inside shows the host kernel.', { inspect: 'podman top lsl-box pid hpid' })] },
    ],
    textAlternative:
      'An OCI image provides layered files and configuration. The engine, such as Podman, prepares storage and networking and writes an OCI runtime configuration. The runtime, such as crun, creates namespaces and cgroups, applies capabilities, a seccomp filter and an SELinux label, switches into the container root filesystem and starts the process. That process runs directly on the single host kernel.',
  },
];

export const diagramById = new Map(diagrams.map((d) => [d.id, d]));
