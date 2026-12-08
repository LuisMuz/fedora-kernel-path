import type { Comparison } from './types';

/** Commonly confused pairs, rendered as comparison tables. */
export const comparisons: Comparison[] = [
  {
    id: 'kernel-vs-distro', a: 'Kernel', b: 'Distribution',
    rows: [
      { aspect: 'What it is', a: 'One privileged program', b: 'A complete OS assembled around a kernel' },
      { aspect: 'Provides', a: 'Scheduling, memory, syscalls, drivers, filesystems, networking, isolation mechanisms', b: 'Kernel build, userspace, init, libraries, package manager, repositories, defaults, policy, updates' },
      { aspect: 'Example', a: 'Linux 7.2', b: 'Fedora 44, Debian, Alpine' },
      { aspect: 'Who updates it', a: 'Kernel community; packaged by the distro', b: 'Distribution maintainers and release engineering' },
    ],
    takeaway: 'Linux is the kernel. Fedora is one of many complete systems built on it.',
  },
  {
    id: 'process-vs-thread', a: 'Process', b: 'Thread',
    rows: [
      { aspect: 'Owns', a: 'Address space, descriptor table, credentials, signal handlers', b: 'Registers, stack, TID, signal mask' },
      { aspect: 'Created by', a: 'fork/clone without CLONE_VM', b: 'clone with CLONE_VM | CLONE_THREAD (pthread_create)' },
      { aspect: 'Identifier', a: 'PID (thread-group ID)', b: 'TID' },
      { aspect: 'Failure impact', a: 'Isolated from other processes', b: 'A crash (e.g. SIGSEGV) kills the whole process' },
    ],
    takeaway: 'Processes isolate; threads share. The kernel schedules threads.',
  },
  {
    id: 'system-vs-session-bus', a: 'System bus', b: 'Session bus',
    rows: [
      { aspect: 'Scope', a: 'One per machine', b: 'One per user session/user manager' },
      { aspect: 'Typical services', a: 'logind, NetworkManager, udisks, hostnamed, fprintd', b: 'Notifications, portals, media players, keyring' },
      { aspect: 'Socket', a: '/run/dbus/system_bus_socket', b: '$DBUS_SESSION_BUS_ADDRESS (under /run/user/UID)' },
      { aspect: 'Policy', a: 'Strict; privileged services check polkit', b: 'Same-user trust within the session' },
    ],
    takeaway: 'Desktop apps live on the session bus and reach system services through the system bus, where authorization matters.',
  },
  {
    id: 'dbus-vs-polkit', a: 'D-Bus', b: 'polkit',
    rows: [
      { aspect: 'Purpose', a: 'Deliver typed messages between processes', b: 'Decide whether a subject may perform an action' },
      { aspect: 'Policy kind', a: 'Who may own names / send to whom', b: 'Per-action authorization with rules and authentication' },
      { aspect: 'Who enforces', a: 'The bus broker (routing)', b: 'The mechanism (service) that asked' },
      { aspect: 'Relationship', a: 'Transport for polkit queries', b: 'Usually queried over D-Bus' },
    ],
    takeaway: 'D-Bus moves the request; polkit answers “may they?”; the service enforces.',
  },
  {
    id: 'pam-vs-polkit', a: 'PAM', b: 'polkit',
    rows: [
      { aspect: 'Question answered', a: 'Who is this, may they log in, set up their session', b: 'May this subject perform this privileged action' },
      { aspect: 'Called by', a: 'Login programs: GDM, sudo, sshd, lock screens', b: 'Privileged mechanisms: hostnamed, udisks, NetworkManager' },
      { aspect: 'Configuration', a: '/etc/pam.d stacks (authselect on Fedora)', b: 'Action .policy files and JavaScript rules' },
      { aspect: 'Interaction', a: 'Used by polkit agents to verify passwords', b: 'Uses PAM when authentication is required' },
    ],
    takeaway: 'PAM authenticates; polkit authorizes.',
  },
  {
    id: 'compiler-vs-linker', a: 'Compiler', b: 'Linker',
    rows: [
      { aspect: 'Input', a: 'One preprocessed source file', b: 'Object files and libraries' },
      { aspect: 'Output', a: 'Assembly / object file', b: 'Executable or shared library' },
      { aspect: 'Typical errors', a: 'Syntax, types, missing declarations', b: 'undefined reference, multiple definition' },
      { aspect: 'Knows about other files?', a: 'Only through headers', b: 'Yes: resolves symbols across all inputs' },
    ],
    takeaway: 'Compile errors are about declarations; link errors are about definitions.',
  },
  {
    id: 'api-vs-abi', a: 'API', b: 'ABI',
    rows: [
      { aspect: 'Level', a: 'Source', b: 'Binary' },
      { aspect: 'Includes', a: 'Function names, parameters, types, semantics', b: 'Calling convention, layout, symbol names/versions, SONAME' },
      { aspect: 'Break shows up as', a: 'Compile errors', b: 'Load errors or silent runtime corruption' },
      { aspect: 'Managed by', a: 'Headers, deprecation', b: 'SONAME bumps, symbol versioning, careful layout' },
    ],
    takeaway: 'Old code compiling is not the same as old binaries running.',
  },
  {
    id: 'rpm-vs-dnf', a: 'rpm', b: 'DNF5',
    rows: [
      { aspect: 'Works on', a: 'Package files and the RPM database', b: 'Repositories, metadata and the installed system' },
      { aspect: 'Dependencies', a: 'Checks them, does not fetch them', b: 'Resolves and fetches them (libsolv)' },
      { aspect: 'Chooses versions', a: 'No', b: 'Yes, best EVR within policy' },
      { aspect: 'Transactions', a: 'Executes them, runs scriptlets', b: 'Plans them, verifies signatures, records history' },
    ],
    takeaway: 'DNF decides; RPM executes.',
  },
  {
    id: 'rpm-vs-srpm', a: 'Binary RPM', b: 'SRPM',
    rows: [
      { aspect: 'Contains', a: 'Built files + metadata + scriptlets', b: 'Spec + source archives + patches' },
      { aspect: 'Architecture', a: 'x86_64, aarch64… or noarch', b: 'src' },
      { aspect: 'Used for', a: 'Installing', b: 'Rebuilding (rpmbuild, Mock, Koji)' },
    ],
    takeaway: 'An SRPM is the recipe; binary RPMs are the dishes.',
  },
  {
    id: 'meson-vs-ninja', a: 'Meson', b: 'Ninja',
    rows: [
      { aspect: 'Role', a: 'Configure: find compilers and dependencies, apply options', b: 'Execute: run build commands in dependency order' },
      { aspect: 'Input', a: 'meson.build (human-written)', b: 'build.ninja (generated)' },
      { aspect: 'Speed focus', a: 'Fast configuration, correct defaults', b: 'Minimal overhead for incremental builds' },
    ],
    takeaway: 'Meson writes the plan; Ninja carries it out.',
  },
  {
    id: 'engine-vs-runtime', a: 'Container engine', b: 'Container runtime',
    rows: [
      { aspect: 'Examples', a: 'Podman, Docker (dockerd/containerd), CRI-O', b: 'crun, runc' },
      { aspect: 'Responsibilities', a: 'Images, storage, networking, lifecycle, API/CLI', b: 'Create namespaces/cgroups, apply security, exec the process' },
      { aspect: 'Input', a: 'Image name and options', b: 'OCI bundle (rootfs + config.json)' },
    ],
    takeaway: 'The engine prepares; the runtime starts one isolated process.',
  },
];

export const comparisonById = new Map(comparisons.map((c) => [c.id, c]));
