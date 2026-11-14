import type { Topic } from './types';

/** Encyclopedia topics 14–26 (devices, security, toolchain, packaging, operations). */
export const topicsB: Topic[] = [
  {
    id: 'hardware-udev',
    number: 14,
    title: 'Hardware enumeration: PCI/USB, sysfs, kernel and userspace drivers, libusb, HID, udev and device permissions',
    layer: 'integration',
    difficulty: 'intermediate',
    weeks: [9],
    definition:
      'Buses such as PCI and USB let the kernel discover devices and read their identifiers. The kernel registers each device in sysfs, binds a driver if one matches, and emits a uevent. udev in userspace receives the uevent, applies rules (names, symlinks, permissions, properties, tags), and systemd can start services for the device. Applications then reach the device through a device node, a kernel subsystem interface, or a userspace driver.',
    why:
      'Hardware appears and disappears at run time. Separating detection and driver binding (kernel) from naming, permissions and policy (udev rules shipped by the distribution and admins) keeps the kernel generic and lets userspace decide who may access what.',
    whereItFits: 'Hardware → kernel (bus drivers, device model) → integration (udev, systemd, logind) → applications.',
    interactions: [
      { with: 'Kernel driver core', how: 'Matches device IDs to drivers via modalias; udev loads modules (kmod) for unbound devices.' },
      { with: 'sysfs', how: 'Every device is a directory under /sys/devices with attributes such as idVendor and idProduct.' },
      { with: 'systemd', how: 'TAG+="systemd" creates a .device unit; ENV{SYSTEMD_WANTS} can start a service when the device appears.' },
      { with: 'logind', how: 'The uaccess tag grants the active local session an ACL on the device node.' },
      { with: 'Userspace drivers', how: 'libusb opens /dev/bus/usb/BBB/DDD; hidraw exposes raw HID reports.' },
    ],
    explanation:
      '- **Enumeration:** a USB device reports a device descriptor (vendor ID, product ID, class) and interfaces; PCI devices expose vendor/device IDs in configuration space.\n' +
      '- **Kernel drivers** run in kernel space and expose standard interfaces: a block device, a network interface, an input device. **Userspace drivers** run as processes using generic interfaces (libusb/usbfs, hidraw, UIO, VFIO).\n' +
      '- **Device nodes** in /dev (character or block) are created by the kernel in devtmpfs; udev adjusts permissions and adds symlinks such as /dev/disk/by-uuid/.\n' +
      '- **udev rules** in /usr/lib/udev/rules.d (packages) and /etc/udev/rules.d (admin) are read in lexical order. Match keys (SUBSYSTEM==, ATTRS{idVendor}==, KERNEL==) select devices; assignment keys (MODE=, GROUP=, TAG+=, SYMLINK+=, ENV{}=) act on them.\n' +
      '- **Userspace driver vs kernel driver:** a userspace driver is viable when the device speaks a protocol over a generic transport (USB bulk/interrupt transfers, HID reports) and latency/throughput needs are modest. A kernel driver is required when the device must integrate with a kernel subsystem (storage, network, display, input used at boot), needs DMA/interrupt handling, or must be available before userspace.',
    deeper:
      'Rules match against the device and (with ATTRS/KERNELS/SUBSYSTEMS) its parents, which udevadm info --attribute-walk prints. RUN+= programs must be short-lived; long-running work belongs in a systemd service started via SYSTEMD_WANTS. Prefer TAG+="uaccess" for desktop devices over MODE="0666", which gives every local user and service access. Proprietary protocols and firmware blobs are often the real barrier to supporting new hardware, not the driver framework.',
    example: 'Watch what the kernel and udev report when you plug in a harmless USB device.',
    exampleCode: 'udevadm monitor --kernel --udev --property   # plug in, unplug, then Ctrl+C\nlsusb\nudevadm info --attribute-walk --name=/dev/input/event0 | head -40',
    diagnostics: ['lsusb', 'lspci', 'udev-monitor', 'udev-info', 'udev-test', 'sys-usb', 'lsmod', 'modinfo', 'ls-dev'],
    misconception: {
      myth: 'udev is the driver for my device.',
      reality: 'udev does not drive hardware. It reacts to kernel events and applies policy (names, permissions, properties). The driver is either a kernel module or a userspace program.',
    },
    glossary: ['udev', 'uevent', 'sysfs', 'device-node', 'ioctl', 'libusb', 'userspace-driver', 'hid'],
    related: ['fingerprint', 'systemd', 'vfs-storage', 'graphics-wayland'],
    diagramId: 'hardware-discovery',
    resources: ['udev-man', 'kernel-docs', 'libinput-docs'],
  },
  {
    id: 'fingerprint',
    number: 15,
    title: 'Fingerprint stack: fprintd, libfprint, drivers, TOD concepts and PAM consumers',
    layer: 'integration',
    difficulty: 'advanced',
    weeks: [9, 10],
    definition:
      'On Fedora, fingerprint authentication is a userspace stack: libfprint contains device drivers that talk to readers (mostly over USB), fprintd is a system D-Bus service that manages enrollment and verification using libfprint, and pam_fprintd lets PAM-aware programs (login, sudo, lock screens) use it as an authentication method.',
    why:
      'Readers use vendor-specific protocols over generic USB, so drivers can live in userspace where they are easier to develop and sandbox. A single service owns the device and stored templates, and PAM integration lets every login path use it without each app knowing about fingerprints.',
    whereItFits: 'Hardware (USB reader) → kernel (USB core, usbfs) → integration (libfprint, fprintd, D-Bus, polkit, PAM) → login and desktop.',
    interactions: [
      { with: 'USB / udev', how: 'libfprint ships udev rules/hwdb entries listing supported IDs; it accesses the device via libusb (through GUsb).' },
      { with: 'D-Bus', how: 'fprintd exposes net.reactivated.Fprint on the system bus.' },
      { with: 'polkit', how: 'fprintd checks polkit actions (e.g. net.reactivated.fprint.device.enroll) before enrolling or verifying for a user.' },
      { with: 'PAM / authselect', how: 'authselect’s with-fingerprint feature adds pam_fprintd to the generated stacks.' },
      { with: 'systemd', how: 'fprintd is D-Bus-activated and stopped when idle.' },
    ],
    explanation:
      '1. The reader is enumerated on USB; the kernel does not need a fingerprint-specific driver.\n' +
      '2. When a client calls fprintd, fprintd uses libfprint to find a supported device and claims it.\n' +
      '3. **Enrollment** captures several scans and stores a template (on the host or, for match-on-chip readers, on the sensor).\n' +
      '4. **Verification**: PAM’s pam_fprintd asks fprintd to verify; fprintd reports match or no-match; PAM continues according to the stack’s control flags (typically fingerprint is sufficient, with password as fallback).\n\n' +
      '**TOD (“Touch OEM Drivers”)** refers to a variant of libfprint that can load separately distributed, often proprietary, driver modules. It exists in some vendor/Ubuntu contexts; Fedora’s official packages ship upstream libfprint. Treat TOD as a concept for plugin-style driver loading, and verify any specific vendor’s support yourself.',
    deeper:
      'Supporting a new reader typically requires reverse-engineering or vendor documentation of its USB protocol, possibly firmware handling, image processing or match-on-chip commands, and a libfprint driver that implements the device class. Whether a particular sensor works depends on whether such a driver exists — device integration is a general architecture, not a promise about any specific vendor’s hardware. Never test PAM changes for fingerprint login on your only machine: keep a root shell open and use a VM where possible (USB passthrough lets a VM see the reader).',
    example: 'Inspect the stack without changing it.',
    exampleCode: 'fprintd-list "$USER"\nbusctl --system tree net.reactivated.Fprint\nauthselect current\ngrep -l pam_fprintd /etc/pam.d/*',
    diagnostics: ['fprintd-list', 'lsusb', 'authselect-current', 'busctl-sys', 'udev-info'],
    misconception: {
      myth: 'The kernel handles fingerprint matching.',
      reality: 'The kernel only provides USB access. Device protocol, matching (or match-on-chip coordination) and storage are handled in userspace by libfprint and fprintd.',
    },
    distroNotes: 'Supported-device lists change between libfprint releases; check the project’s list for the version in your Fedora release.',
    glossary: ['fprintd', 'libfprint', 'userspace-driver', 'pam', 'polkit', 'libusb'],
    related: ['hardware-udev', 'pam', 'dbus', 'polkit'],
    diagramId: 'hardware-discovery',
    resources: ['fprint-project', 'libfprint-manual', 'libfprint-src', 'man-pam'],
  },
  {
    id: 'pam',
    number: 16,
    title: 'PAM: management groups, stacks and control flags, authselect and session handling',
    layer: 'integration',
    difficulty: 'intermediate',
    weeks: [10],
    definition:
      'Pluggable Authentication Modules (PAM) is a library and configuration scheme that lets applications delegate authentication, account checks, password changes and session setup to stacks of modules defined per service in /etc/pam.d.',
    why:
      'Without PAM, every program that logs users in (login, sshd, sudo, GDM, screen lockers) would implement passwords, fingerprints, smart cards, LDAP/SSSD, lockouts and session setup independently. PAM centralises this so administrators change policy in one place.',
    whereItFits: 'Integration/security layer, inside PAM-aware applications.',
    interactions: [
      { with: 'Applications', how: 'A program calls pam_start("sudo", …), then pam_authenticate, pam_acct_mgmt, pam_open_session.' },
      { with: 'systemd / logind', how: 'pam_systemd in the session stack registers the session and starts the user manager.' },
      { with: 'fprintd / SSSD', how: 'pam_fprintd and pam_sss are modules that delegate to services.' },
      { with: 'authselect', how: 'Generates system-auth, password-auth and related files on Fedora from profiles.' },
      { with: 'polkit', how: 'polkit’s authentication helper uses PAM to verify a password for authorization prompts.' },
    ],
    explanation:
      '- **Management groups:** auth (prove identity, establish credentials), account (is this account allowed now — expired, time restrictions), password (update credentials), session (set up/tear down: limits, keyrings, logind registration).\n' +
      '- **Stacks** are evaluated top to bottom. **Control flags:** required (must succeed, continue anyway), requisite (must succeed, stop immediately on failure), sufficient (success ends the stack if no earlier required failed), optional, plus include/substack and the bracket syntax [success=1 default=ignore].\n' +
      '- On Fedora most service files include system-auth or password-auth, which **authselect** generates. Run authselect current to see the profile and features such as with-fingerprint.',
    deeper:
      'Authentication (auth) is different from account authorization (account): a correct password for an expired account passes auth and fails account. Session modules run even for non-interactive logins and can affect performance. Editing generated files by hand is overwritten by authselect; use authselect features or a custom profile instead. A broken stack can lock everyone out — always keep a root shell open while testing, test in a VM with a snapshot, and verify both success and failure paths.',
    example: 'Read, never edit, the stack sudo uses.',
    exampleCode: 'cat /etc/pam.d/sudo\nauthselect current\nls -l /etc/pam.d/system-auth',
    diagnostics: ['cat-pam-sudo', 'authselect-current', 'loginctl-status', 'journal-b'],
    misconception: {
      myth: 'PAM and polkit are two names for Linux’s permission system.',
      reality: 'PAM authenticates users and sets up sessions inside applications that log people in. polkit authorizes specific privileged actions requested from unprivileged sessions. polkit uses PAM only when it needs to authenticate someone.',
    },
    distroNotes: 'authselect is Fedora/RHEL-specific. Debian uses pam-auth-update; Arch edits /etc/pam.d directly.',
    glossary: ['pam', 'pam-groups', 'authselect', 'authn-authz', 'logind'],
    related: ['polkit', 'fingerprint', 'selinux', 'systemd'],
    diagramId: 'authn-authz',
    resources: ['man-pam', 'man-pamconf', 'linux-pam-sag'],
  },
  {
    id: 'selinux',
    number: 17,
    title: 'SELinux: DAC/MAC, contexts, types and domains, transitions, AVC, policy modules, booleans and file contexts',
    layer: 'integration',
    difficulty: 'advanced',
    weeks: [10],
    definition:
      'SELinux is a Linux Security Module that enforces mandatory access control. Every process and object carries a security context; the kernel consults a policy (loaded from userspace) to decide whether a source domain may perform a permission on a target type of an object class. Denials are logged as AVC messages.',
    why:
      'DAC lets an owner (or root) grant access freely, so a compromised service running as root can touch anything. MAC confines each service to what policy allows regardless of UID, limiting the damage of a compromise.',
    whereItFits: 'Kernel enforcement (LSM hooks) with userspace policy tooling and labels set by packages and restorecon.',
    interactions: [
      { with: 'Kernel LSM hooks', how: 'Every relevant operation (open, connect, execve…) calls SELinux after DAC checks pass.' },
      { with: 'Filesystems', how: 'File labels are stored in the security.selinux extended attribute; file-context rules define the defaults.' },
      { with: 'systemd', how: 'Starts services that transition into their domains on execve of labelled executables.' },
      { with: 'RPM', how: 'Packages install files with the right labels; policy packages ship modules.' },
      { with: 'Containers', how: 'Podman runs containers as container_t with unique MCS categories so containers cannot access each other’s files.' },
    ],
    explanation:
      '- **Context:** user:role:type:level, e.g. system_u:system_r:httpd_t:s0 for a process and system_u:object_r:httpd_sys_content_t:s0 for a file. In Fedora’s targeted policy, the **type** field drives most decisions (type enforcement).\n' +
      '- **Domain:** the type of a process. **Domain transition:** when a process in domain A executes a file of an entrypoint type, it can move to domain B (init_t → httpd_t).\n' +
      '- **Decision:** allow source_type target_type:class { permissions }. No allow rule → denied (and logged) in enforcing mode.\n' +
      '- **Modes:** enforcing (deny + log), permissive (log only), disabled. Per-domain permissive exists for policy development.\n' +
      '- **Fixes, in order of preference:** correct the label (semanage fcontext + restorecon), enable a documented boolean, use a standard port type, and only then write a minimal local policy module after reviewing every rule.',
    deeper:
      'audit2allow turns denials into allow rules mechanically. That can grant a confined domain access to something that should have been labelled differently, or allow far more than needed (e.g. access to all files of a broad type). Always ask: is the object mislabelled? Is there a boolean? Is the program doing something unexpected (a bug or compromise)? Develop custom policy in a VM, with sepolicy generate or a hand-written .te file, iterate in permissive domain mode, then verify in enforcing mode. Some denials are silenced by dontaudit rules; semodule -DB temporarily disables them for debugging (re-enable with semodule -B).',
    example: 'Read contexts and see where denials would appear.',
    exampleCode: 'sestatus\nid -Z\nps -eZ | grep -E "systemd|NetworkManager" | head -3\nls -Z /etc/passwd\nsudo ausearch -m AVC -ts recent',
    diagnostics: ['sestatus', 'getenforce', 'ps-Z', 'ls-Z', 'id-Z', 'ausearch', 'setroubleshoot', 'getsebool', 'semanage-fcontext', 'semodule-l', 'restorecon', 'audit2allow'],
    misconception: {
      myth: 'If permissions are 777 and the process runs as root, access cannot be denied.',
      reality: 'DAC only decides the first check. SELinux runs afterwards and can deny root processes that lack an allow rule for that type and permission.',
    },
    distroNotes: 'Fedora and RHEL enable SELinux by default. Ubuntu and SUSE (historically) use AppArmor; some distributions enable no MAC at all.',
    glossary: ['selinux', 'dac', 'mac', 'context', 'domain', 'domain-transition', 'avc', 'audit2allow', 'boolean', 'lsm'],
    related: ['pam', 'polkit', 'containers', 'systemd'],
    diagramId: 'selinux-decision',
    resources: ['fedora-selinux-quick', 'rhel-selinux-guide', 'rhel-selinux-custom', 'rh-selinux-quickstart', 'selinux-notebook', 'selinux-coloring'],
  },
  {
    id: 'gcc-cpp',
    number: 18,
    title: 'GCC/G++, C and C++ standard support, libstdc++, feature-test macros and the compilation pipeline',
    layer: 'build',
    difficulty: 'intermediate',
    weeks: [11],
    definition:
      'gcc and g++ are compiler drivers that run the preprocessor, the compiler proper, the assembler and the linker. Language-standard support (what syntax and semantics the compiler implements) and standard-library support (what libstdc++ implements) are tracked separately; feature-test macros let code check both.',
    why:
      'Knowing which stage fails tells you where to look: a missing header is preprocessing, a type error is compilation, an undefined reference is linking, a missing .so is loading, and a crash is run time.',
    whereItFits: 'Build layer, producing ELF objects for the userspace layer.',
    interactions: [
      { with: 'glibc headers', how: 'Feature macros such as _GNU_SOURCE or _POSIX_C_SOURCE control which declarations headers expose.' },
      { with: 'binutils', how: 'as and ld (or gold/lld/mold) are separate programs that gcc invokes.' },
      { with: 'Meson / pkg-config', how: 'Supply -I, -L, -l and -std flags.' },
      { with: 'RPM', how: 'Fedora’s redhat-rpm-config injects hardening flags (%{optflags}, %{build_ldflags}).' },
    ],
    explanation:
      '1. **Preprocess** (cpp): expand #include and macros → translation unit.\n' +
      '2. **Compile** (cc1/cc1plus): parse, type-check, optimise → assembly.\n' +
      '3. **Assemble** (as): → relocatable object file (.o, ELF REL).\n' +
      '4. **Link** (collect2 → ld): resolve symbols across objects and libraries → executable or shared object.\n\n' +
      '- **-std=c17, -std=c++23, -std=gnu++23** choose the language mode. Defaults change across GCC releases.\n' +
      '- **Language features** (concepts, modules, deducing this) depend on the compiler; **library features** (std::format, std::print, std::expected) depend on libstdc++. A new compiler with an old library — or vice versa — gives surprising results.\n' +
      '- **Feature-test macros:** __cpp_concepts (language) is predefined; __cpp_lib_format (library) comes from <version>. Test them instead of comparing __GNUC__ numbers.\n' +
      '- Useful flags: -Wall -Wextra, -O0/-O2, -g, -fsanitize=address,undefined, -v (show subcommands), -save-temps (keep intermediates).',
    deeper:
      'GCC’s C++ status page and the libstdc++ status page are the two primary sources; a feature may be implemented in one release but behind a flag, experimental, or only partially. Some C++ library features also need runtime support in libstdc++.so, which affects deployment: a binary built with a newer GCC may need a newer libstdc++ than the target system has (GLIBCXX_3.4.x symbol versions).',
    example: 'Ask the compiler and library what they support instead of guessing from version numbers.',
    exampleCode: 'g++ -std=c++23 -dM -E -x c++ /dev/null | grep -E "__cpp_(concepts|modules|explicit_this)"\nprintf "#include <version>\\n" | g++ -std=c++23 -dM -E -x c++ - | grep -E "__cpp_lib_(format|print|expected) "',
    diagnostics: ['gcc-hello', 'gcc-v', 'cpp-macros', 'objdump-d', 'nm-D'],
    misconception: {
      myth: 'If GCC supports C++23, every C++23 library feature is available.',
      reality: 'Compiler language support and libstdc++ library support are separate, can lag each other, and are documented on different status pages.',
    },
    glossary: ['preprocessor', 'compiler', 'linker', 'feature-test-macro', 'libstdcxx', 'abi'],
    related: ['api-abi', 'meson-ninja', 'elf-linking', 'cpu-abi'],
    diagramId: 'build-pipeline',
    resources: ['gcc-cxx-status', 'libstdcxx-status', 'libstdcxx-docs', 'gcc-manual', 'godbolt-cppcon-2017'],
  },
  {
    id: 'api-abi',
    number: 19,
    title: 'API vs ABI, C++ ABI, symbol mangling, versioning, SONAME and compatibility failures',
    layer: 'build',
    difficulty: 'advanced',
    weeks: [5, 11],
    definition:
      'An API is the source-level contract a programmer writes against. An ABI is the binary contract compiled code depends on: calling convention, data layout, symbol names and versions, SONAMEs, exception and RTTI layout. Changes can preserve one and break the other.',
    why:
      'Distributions update libraries without rebuilding everything. That only works if the library keeps its ABI, or changes its SONAME so old and new binaries can coexist.',
    whereItFits: 'Build and userspace layers; enforced in practice by packaging (RPM auto-dependencies on SONAMEs and symbol versions).',
    interactions: [
      { with: 'Dynamic loader', how: 'Finds libraries by SONAME and checks required symbol versions; fails with "version `GLIBC_2.xx` not found".' },
      { with: 'RPM', how: 'Auto-generated Requires include SONAMEs and symbol versions, so DNF refuses incompatible installs.' },
      { with: 'C++ (Itanium ABI)', how: 'Mangled names encode namespaces and parameter types; class layout and vtables are part of the ABI.' },
    ],
    explanation:
      '- **API break, ABI break:** renaming a function. Old source fails to compile; old binaries fail to load (undefined symbol).\n' +
      '- **API-compatible, ABI break:** adding a field in the middle of a public struct, changing an enum’s underlying size, adding a virtual function to a C++ class, changing a default argument’s inline behaviour. Old source recompiles fine; old binaries silently misbehave or crash.\n' +
      '- **ABI-compatible, API break:** rarer, e.g. renaming a parameter’s type alias or removing a header-only macro — existing binaries are unaffected.\n' +
      '- **SONAME:** libfoo.so.1 vs libfoo.so.2 — bump on incompatible ABI changes so both can be installed.\n' +
      '- **Symbol versioning:** one library exports several versions of a symbol for old and new binaries.\n' +
      '- **Failure stages:** compile error (API) → link error "undefined reference" (missing library or mangling mismatch) → load error "cannot open shared object file" (SONAME not found) or "symbol lookup error"/"version not found" (ABI) → runtime corruption (silent ABI mismatch).',
    deeper:
      'glibc’s ABI and libstdc++’s ABI are different problems: glibc uses symbol versioning to stay backward compatible for decades; libstdc++ does too, but had a dual ABI transition for std::string and std::list in GCC 5 (_GLIBCXX_USE_CXX11_ABI), which still explains some "undefined reference to std::__cxx11::basic_string" errors when mixing old and new objects. Mixing objects compiled with different -std modes is usually fine within one GCC, but mixing different standard libraries (libstdc++ vs libc++) in one program is not. Tools such as libabigail (abidiff) compare ABIs between library builds.',
    example: 'Mangled C++ symbols and versioned C symbols in real binaries.',
    exampleCode: 'nm -D /usr/lib64/libstdc++.so.6 | grep push_back | head -3 | c++filt\nobjdump -T /usr/bin/bash | grep GLIBC_ | awk "{print \\$(NF-1)}" | sort -uV | tail -3',
    diagnostics: ['nm-D', 'cxxfilt', 'readelf-d', 'ld-debug', 'rpm-qpR'],
    misconception: {
      myth: 'If my code still compiles against the new library version, my old binaries will keep working.',
      reality: 'Source compatibility (API) says nothing about binary compatibility (ABI). A struct layout change can compile cleanly and still crash old binaries.',
    },
    glossary: ['api', 'abi', 'soname', 'symbol-versioning', 'mangling', 'libstdcxx'],
    related: ['elf-linking', 'gcc-cpp', 'rpm', 'dnf'],
    diagramId: 'build-pipeline',
    resources: ['itanium-cxx-abi', 'libstdcxx-abi', 'drepper-dsohowto', 'man-ldso'],
  },
  {
    id: 'meson-ninja',
    number: 20,
    title: 'Meson, Ninja, pkg-config, dependency discovery, build directories, prefixes and cross builds',
    layer: 'build',
    difficulty: 'beginner',
    weeks: [11],
    definition:
      'Meson is a build configuration system: it reads meson.build, discovers compilers and dependencies (often via pkg-config), applies options and generates a build graph. Ninja is a minimal, fast executor that runs that graph, rebuilding only what changed.',
    why:
      'Separating configuration from execution keeps build definitions readable and portable while keeping incremental builds fast. Out-of-tree build directories let you keep several configurations (debug, release, cross) side by side.',
    whereItFits: 'Build layer, invoked by developers and by RPM spec macros (%meson, %meson_build, %meson_install, %meson_test).',
    interactions: [
      { with: 'pkg-config / pkgconf', how: 'dependency(\'glib-2.0\') reads glib-2.0.pc for flags and versions.' },
      { with: 'GCC', how: 'Meson passes -std, warning and optimisation flags from options.' },
      { with: 'RPM', how: 'Fedora macros configure with --prefix=/usr, --libdir=/usr/lib64 and install into %{buildroot} via DESTDIR.' },
      { with: 'Cross files', how: 'Describe a target toolchain and sysroot for cross builds.' },
    ],
    explanation:
      '- meson setup build — configure into build/ (never in the source tree).\n' +
      '- meson configure build -Dbuildtype=release — change options.\n' +
      '- meson compile -C build — runs ninja.\n' +
      '- meson test -C build — runs registered tests.\n' +
      '- meson install -C build --destdir stage — stage files under a prefix for packaging without touching the system.\n' +
      '- **prefix** is where files will live at run time (/usr/local by default, /usr for packages); **DESTDIR** is a temporary root prepended only at install time.\n\n' +
      'Compared with others: **Make** is both language and executor; **CMake** is a configuration system that can generate Make or Ninja; **Meson** is a configuration system that targets Ninja (or IDE backends); **Ninja** only executes.',
    deeper:
      'Subprojects and wraps let Meson fetch or vendor a dependency when it is not installed; distribution builds typically disable downloads (Fedora’s %meson uses --wrap-mode=nodownload) so that every dependency is declared as a BuildRequires. In the build tree, Meson sets RUNPATH=$ORIGIN so uninstalled binaries find their libraries; meson install strips it. Check the generated commands in build/compile_commands.json or with ninja -C build -t commands.',
    example: 'The lsl-hello example shows a shared library with a SONAME, a pkg-config dependency and a test.',
    exampleCode: "shared_library('greet', 'src/greet.c', version : '1.0.0', soversion : '1', install : true)\nglib_dep = dependency('glib-2.0', version : '>= 2.70')\nexecutable('lsl-hello', 'src/main.c', link_with : greet_lib, dependencies : glib_dep, install : true)",
    diagnostics: ['meson-setup', 'meson-compile', 'meson-test', 'meson-install', 'pkgconfig', 'readelf-d'],
    misconception: {
      myth: 'Meson and Ninja are competing build systems.',
      reality: 'They are layers: Meson configures and generates; Ninja executes. Meson normally uses Ninja as its backend.',
    },
    glossary: ['meson', 'ninja', 'pkg-config', 'destdir'],
    related: ['gcc-cpp', 'rpm', 'elf-linking'],
    diagramId: 'build-pipeline',
    resources: ['meson-quick', 'meson-docs', 'meson-deps', 'ninja-manual'],
  },
  {
    id: 'rpm',
    number: 21,
    title: 'RPM: spec files, metadata, macros, SRPMs, patches, dependencies, scriptlets and subpackages',
    layer: 'packaging',
    difficulty: 'intermediate',
    weeks: [12],
    definition:
      'RPM is Fedora’s package format and low-level package tool. A spec file describes how to turn upstream sources and patches into binary packages: metadata, build and runtime dependencies, build steps, file lists, scriptlets and subpackages. A source RPM (SRPM) bundles the spec with its sources and patches.',
    why:
      'Packages make installation repeatable, record which package owns every file, declare dependencies, carry signatures and allow clean upgrades and removal. The SRPM makes the build itself reproducible by others.',
    whereItFits: 'Packaging layer, consuming the build layer and installing into the integration layer (units, users, SELinux labels).',
    interactions: [
      { with: 'Meson / GCC', how: '%build and %install call the build system through macros with Fedora’s compiler flags.' },
      { with: 'ELF', how: 'Dependency generators scan binaries to create Requires/Provides for SONAMEs and symbol versions.' },
      { with: 'systemd', how: 'Packages ship units in %{_unitdir} and use %systemd_post/%systemd_preun macros.' },
      { with: 'DNF', how: 'DNF resolves dependencies between RPMs and asks rpm to execute the transaction.' },
    ],
    explanation:
      '- **Preamble:** Name, Version, Release (with %{?dist}), Summary, License (SPDX expression in Fedora), URL, Source0, Patch0, BuildRequires, Requires.\n' +
      '- **%prep** unpacks and patches (%autosetup -p1 applies all PatchN in order). **%build** compiles. **%install** installs into %{buildroot}. **%check** runs tests. **%files** lists every installed file (with %license, %doc, %config(noreplace)). **%changelog** records changes.\n' +
      '- **BuildRequires** are needed to build (gcc, meson, pkgconfig(glib-2.0)); **Requires** are needed to run, and many are generated automatically.\n' +
      '- **Subpackages** (%package devel) split headers and unversioned .so symlinks from runtime libraries. debuginfo/debugsource subpackages are generated automatically.\n' +
      '- **Scriptlets** (%pre, %post, %preun, %postun) run during transactions; keep them minimal and idempotent. On upgrade, the new package’s %post runs before the old package’s %postun.\n' +
      '- **Macros** (%{_bindir}, %{_libdir}, %meson) make specs portable; rpm --eval shows their values.',
    deeper:
      'A patch should be minimal, have a comment explaining why it exists and whether it was sent upstream, and be rebased when upstream changes. Release must increase for every rebuild of the same Version; Epoch exists only to recover from version-ordering mistakes and should be avoided. Never build packages as root, and never install files outside %{buildroot} in %install.',
    example: 'Query package files and dependencies without installing them.',
    exampleCode: 'rpm -qpi lsl-hello-1.0-2.fc44.x86_64.rpm\nrpm -qpR lsl-hello-1.0-2.fc44.x86_64.rpm\nrpm -qpl lsl-hello-1.0-2.fc44.src.rpm',
    diagnostics: ['rpmdev-setuptree', 'rpmbuild-ba', 'rpmbuild-bs', 'rpm-qpi', 'rpm-qlp', 'rpm-qpR', 'rpm-qf', 'rpm-V', 'rpm-eval'],
    misconception: {
      myth: 'An SRPM is a binary package that also contains the source.',
      reality: 'An SRPM contains the spec, source archives and patches — the recipe. Building it produces separate binary RPMs per architecture (or noarch).',
    },
    distroNotes: 'Debian-family distributions use .deb packages and dpkg/apt; Arch uses PKGBUILDs and pacman. The concepts (metadata, dependencies, maintainer scripts) carry over; the syntax does not.',
    glossary: ['rpm', 'srpm', 'spec', 'buildrequires', 'scriptlet', 'subpackage', 'macro', 'nevra'],
    related: ['mock', 'dnf', 'fedora-ecosystem', 'meson-ninja'],
    diagramId: 'rpm-lifecycle',
    resources: ['fedora-rpm-tutorial', 'rpm-packaging-guide', 'rpm-spec', 'rpm-docs', 'fedora-pkg-guidelines', 'fedora-rpm-portal'],
  },
  {
    id: 'mock',
    number: 22,
    title: 'Mock: clean build roots, target releases and architectures, and reproducible builds',
    layer: 'packaging',
    difficulty: 'intermediate',
    weeks: [13],
    definition:
      'Mock builds an SRPM inside a fresh chroot (prepared with the help of a bootstrap container image) for a chosen Fedora release and architecture, installing only the declared BuildRequires plus a minimal base. Koji uses Mock-based buildroots for official builds.',
    why:
      'Your workstation has hundreds of packages installed that the spec never declared. A clean buildroot proves the spec is complete and lets you build for a release other than the one you run.',
    whereItFits: 'Packaging layer, between the SRPM and the binary RPM.',
    interactions: [
      { with: 'DNF', how: 'Mock uses DNF inside the chroot to install the buildroot and BuildRequires.' },
      { with: 'rpmbuild', how: 'Runs inside the chroot as an unprivileged mockbuild user.' },
      { with: 'Containers / namespaces', how: 'Recent Mock versions use a bootstrap image and systemd-nspawn or namespaces for isolation.' },
      { with: 'Koji', how: 'Official Fedora builds use the same idea at scale, with tagged buildroots.' },
    ],
    explanation:
      '- **Configs** in /etc/mock (fedora-44-x86_64, fedora-rawhide-aarch64…) choose release, architecture and repositories.\n' +
      '- mock -r CONFIG --rebuild pkg.src.rpm → results and logs in /var/lib/mock/CONFIG/result (build.log, root.log, state.log).\n' +
      '- **root.log** shows buildroot installation (missing BuildRequires show up here); **build.log** shows %prep → %check.\n' +
      '- Building for another architecture uses emulation (qemu-user) if available — slow, and not identical to native hardware.\n' +
      '- **Reproducible vs repeatable:** Mock makes builds repeatable (clean, declared environment). Bit-for-bit reproducibility additionally needs fixed timestamps (SOURCE_DATE_EPOCH), stable ordering and no embedded build paths or randomness.',
    deeper:
      'Mock does not guarantee: the same results on a different date (repositories change), network isolation unless configured (Koji disables network), security against a malicious spec (members of the mock group are effectively trusted with root-equivalent capabilities), or correctness of runtime dependencies. Use --enable-network only when the build legitimately needs it, which official builds do not allow.',
    example: 'Rebuild the lsl-hello SRPM for your current release in a clean chroot.',
    exampleCode: 'mock -r fedora-$(rpm -E %fedora)-x86_64 --rebuild ~/rpmbuild/SRPMS/lsl-hello-1.0-2.fc*.src.rpm\nls /var/lib/mock/fedora-*-x86_64/result/',
    diagnostics: ['mock-rebuild', 'rpm-qpR', 'rpm-eval'],
    misconception: {
      myth: 'If rpmbuild works on my machine, the package is correct.',
      reality: 'Local builds silently use whatever is installed. Missing BuildRequires, a different compiler or a different target only show up in a clean buildroot.',
    },
    glossary: ['mock', 'reproducible-build', 'srpm', 'buildrequires', 'koji'],
    related: ['rpm', 'dnf', 'fedora-ecosystem'],
    diagramId: 'rpm-lifecycle',
    resources: ['mock-docs', 'reproducible-def', 'fedora-rpm-portal', 'koji-docs'],
  },
  {
    id: 'dnf',
    number: 23,
    title: 'DNF5, libdnf5, repository metadata, EVR/NEVRA, dependency resolution, signatures, local repositories and version pinning',
    layer: 'packaging',
    difficulty: 'intermediate',
    weeks: [14],
    definition:
      'DNF5 is Fedora’s high-level package manager (the dnf command since Fedora 41). Built on libdnf5 and the libsolv solver, it downloads and verifies repository metadata, resolves dependencies, chooses package versions, verifies package signatures and asks RPM to execute the transaction.',
    why:
      'rpm can install a package file but does not fetch dependencies or choose between thousands of versions in many repositories. DNF adds discovery, solving, policy (priorities, excludes, locks) and history.',
    whereItFits: 'Packaging layer, between repositories and the RPM database.',
    interactions: [
      { with: 'RPM', how: 'The RPM database (/usr/lib/sysimage/rpm) records installed packages; rpm executes transactions and scriptlets.' },
      { with: 'Repositories', how: '.repo files in /etc/yum.repos.d define baseurl or metalink, gpgcheck and gpgkey.' },
      { with: 'createrepo_c', how: 'Generates repodata that DNF downloads and caches.' },
      { with: 'Koji / Bodhi / mirrors', how: 'Official packages are built in Koji, released through Bodhi and mirrored worldwide.' },
    ],
    explanation:
      '- **NEVRA:** name-epoch:version-release.arch, e.g. glibc-0:2.43-9.fc44.x86_64. **EVR** comparison decides which is newer: epoch first, then version, then release, using RPM’s segment-wise comparison.\n' +
      '- **Metadata:** repomd.xml points to primary (names, EVRs, provides/requires), filelists and other, each with checksums.\n' +
      '- **Resolution:** libsolv considers all candidates and dependency types — Requires, Provides, Conflicts, Obsoletes, weak dependencies (Recommends/Suggests) — and repository priority/cost to produce a transaction.\n' +
      '- **Verification:** with gpgcheck=1 each package’s signature is checked against imported keys; repo_gpgcheck can verify metadata signatures.\n' +
      '- **Local repository:** a directory of RPMs + createrepo_c + a .repo file with baseurl=file:///path.\n' +
      '- **Keeping a patched build:** give it a higher Release (and a distinguishing suffix), use repository priority, or use versionlock/excludepkgs — and document an exit plan, because pinning forever blocks security updates.',
    deeper:
      'If your local package has the same Version as Fedora’s and a lower Release, DNF will "upgrade" to Fedora’s package. Bumping Release (e.g. 2.local1) beats the same-version distro build but loses as soon as Fedora ships a newer Version — which is often what you want, provided you notice. priority= makes DNF prefer your repo regardless of EVR among same-name packages, which can hold back security fixes. dnf history and dnf history undo help with recovery, within limits (scriptlets are not reversed).',
    example: 'Query a local repository without creating a .repo file.',
    exampleCode: 'createrepo_c ~/local-repo\ndnf repoquery --repofrompath=lsl-local,file://$HOME/local-repo --repo=lsl-local\nrpm -q --qf "%{NAME} %{EPOCH} %{VERSION} %{RELEASE} %{ARCH}\\n" bash',
    diagnostics: ['dnf-repolist', 'dnf-info', 'dnf-repoquery', 'dnf-history', 'createrepo', 'dnf-repofrompath', 'rpm-nevra', 'rpm-qf'],
    misconception: {
      myth: 'RPM and DNF are interchangeable names for the same tool.',
      reality: 'rpm handles individual package files and the local database; DNF finds packages in repositories, solves dependencies and drives rpm.',
    },
    distroNotes: 'Configuration keys and plugins changed between DNF4 and DNF5; check the DNF5 docs for your release before copying older examples.',
    glossary: ['dnf', 'rpm', 'nevra', 'repodata', 'createrepo', 'gpg-signature'],
    related: ['rpm', 'mock', 'fedora-ecosystem'],
    diagramId: 'rpm-lifecycle',
    resources: ['dnf5-docs', 'dnf5-conf', 'createrepo-src', 'rpm-docs'],
  },
  {
    id: 'fedora-ecosystem',
    number: 24,
    title: 'Fedora packaging ecosystem: Packaging Guidelines, dist-git, Koji, Bodhi, Copr and maintainer responsibilities',
    layer: 'packaging',
    difficulty: 'intermediate',
    weeks: [14],
    definition:
      'Official Fedora packages are specs and patches in dist-git, built in Koji, released as updates through Bodhi, and governed by the Packaging Guidelines and review process. Copr is a separate community service for personal repositories.',
    why:
      'A distribution is a shared promise: packages follow common rules, build from declared sources, get reviewed, receive security updates and are tested before reaching users. Knowing the pipeline helps you understand where a bug or fix lives and what “being a maintainer” means.',
    whereItFits: 'Packaging layer, at distribution scale.',
    interactions: [
      { with: 'dist-git', how: 'One Git repository per package with branches per release (rawhide, f44…). Source tarballs live in a lookaside cache.' },
      { with: 'Koji', how: 'Builds from a dist-git commit in clean buildroots for all architectures and tags the results.' },
      { with: 'Bodhi', how: 'Turns builds into updates; testing → stable based on karma and time.' },
      { with: 'Copr', how: 'Builds SRPMs or Git sources into personal repos; enable with dnf copr enable.' },
    ],
    explanation:
      '- **Packaging Guidelines** define naming, licensing (SPDX), file locations, shared libraries, systemd units, bundling and security expectations.\n' +
      '- **New packages** go through a **review**; packagers need sponsorship to join the packager group.\n' +
      '- **Maintainer responsibilities:** follow upstream, fix bugs, ship security updates, handle mass rebuilds and Fedora changes, respond to FTBFS (fails to build from source) reports.\n' +
      '- **Rebuilding a community package locally** (or in your Copr) is a personal action with no review or support guarantees; **maintaining an official package** is an ongoing public responsibility.',
    deeper:
      'Packit and Fedora CI automate parts of the workflow (upstream releases to dist-git PRs, gating tests). Rawhide is the development branch; releases branch from it. Changes affecting many packages go through the Fedora Change process. Use these terms precisely when describing your experience — local rebuilding and Copr publishing are valuable skills but not the same as being a Fedora packager.',
    example: 'Recognise where a package came from.',
    exampleCode: 'dnf info bash | grep -E "Repository|Release"\nrpm -qi bash | grep -E "Build Host|Signature|Vendor|Packager"',
    diagnostics: ['dnf-info', 'rpm-qf', 'dnf-repolist'],
    misconception: {
      myth: 'Publishing a package in Copr makes it part of Fedora.',
      reality: 'Copr packages are built on Fedora infrastructure but are not reviewed, gated, or maintained under Fedora’s guidelines. Users enable them at their own risk.',
    },
    glossary: ['koji', 'dist-git', 'bodhi', 'copr', 'rpm'],
    related: ['rpm', 'mock', 'dnf'],
    diagramId: 'rpm-lifecycle',
    resources: ['fedora-pkg-guidelines', 'fedora-maintainer-docs', 'fedora-review-guidelines', 'koji-docs', 'bodhi-docs', 'copr-docs'],
  },
  {
    id: 'containers',
    number: 25,
    title: 'Containers: namespaces, cgroups v2, capabilities, seccomp, LSM, OCI, Podman, Docker, runc, crun and rootless containers',
    layer: 'operations',
    difficulty: 'intermediate',
    weeks: [15],
    definition:
      'A container is a set of ordinary host processes that the kernel isolates with namespaces (what they can see), cgroups (what they can use), capabilities and seccomp (what they can do) and an LSM label such as SELinux’s container_t (what they can touch). Images (OCI format) supply the root filesystem; an engine (Podman, Docker) manages images and lifecycle; a runtime (crun, runc) creates the isolated process.',
    why:
      'Containers package an application with its userspace dependencies and run it with isolation, while sharing the host kernel — far lighter than a virtual machine.',
    whereItFits: 'Operations layer, built entirely on kernel features from lower layers.',
    interactions: [
      { with: 'Kernel', how: 'clone/unshare create namespaces; cgroupfs applies limits; seccomp filters syscalls; SELinux labels processes and files.' },
      { with: 'systemd', how: 'Podman places containers in systemd scopes; Quadlet turns container definitions into systemd units.' },
      { with: 'Rootless mode', how: 'User namespaces map container UIDs to the user’s subordinate IDs in /etc/subuid.' },
      { with: 'Kubernetes / cloud', how: 'Nodes run a container runtime (CRI-O or containerd) on the host kernel; the same primitives apply.' },
    ],
    explanation:
      '- **Namespaces:** PID (own PID 1), mount (own mount tree), network (own interfaces/ports), IPC, UTS (hostname), user (UID mapping), cgroup, time.\n' +
      '- **cgroups v2:** memory.max, cpu.max, pids.max limits per container.\n' +
      '- **Capabilities:** containers get a reduced set even as "root"; rootless containers’ root is unprivileged on the host.\n' +
      '- **seccomp:** a default profile blocks dangerous syscalls.\n' +
      '- **SELinux:** container processes run as container_t with unique MCS categories (e.g. s0:c123,c456); volume mounts need :Z or :z relabelling.\n' +
      '- **Engine vs runtime:** Podman (daemonless) pulls images, sets up storage and networking (netavark/pasta), generates config.json and calls crun (Fedora’s default). Docker uses dockerd → containerd → runc.\n' +
      '- **VM vs container:** a VM has its own kernel on virtual hardware; a container shares the host kernel, so a kernel vulnerability or misconfiguration affects all containers.',
    deeper:
      'A container cannot load a different kernel or kernel modules; uname -r inside a container shows the host kernel. “Privileged” containers (--privileged) disable most of these protections and should be treated as root on the host. Rootless Podman uses a user namespace, slirp4netns/pasta networking and fuse-overlayfs or native overlay on recent kernels.',
    example: 'Compare the process view inside and outside a rootless container.',
    exampleCode: 'podman run --rm -it --name lsl-box registry.fedoraproject.org/fedora-minimal:latest sh\n# inside:  ps -ef ; cat /proc/self/uid_map ; uname -r\n# host:    podman top lsl-box user huser pid hpid ; lsns -p "$(podman inspect --format \'{{.State.Pid}}\' lsl-box)"',
    diagnostics: ['podman-info', 'podman-ps', 'podman-inspect', 'podman-top', 'podman-unshare', 'lsns', 'proc-cgroup', 'ls-ns', 'cgls'],
    misconception: {
      myth: 'A container is a lightweight virtual machine with its own kernel.',
      reality: 'A container is a group of host processes with restricted views and limits. There is exactly one kernel — the host’s.',
    },
    glossary: ['container', 'namespace', 'cgroup', 'capability', 'seccomp', 'oci-runtime', 'container-engine', 'oci-image', 'rootless'],
    related: ['processes-syscalls', 'systemd', 'selinux', 'runtimes'],
    diagramId: 'containers',
    resources: ['podman-docs', 'podman-rootless', 'oci-runtime-spec', 'oci-config-linux', 'oci-image-spec', 'man-namespaces', 'kernel-cgroup-v2', 'crun-src', 'runc-src'],
  },
  {
    id: 'observability',
    number: 26,
    title: 'Troubleshooting and observability: journalctl, strace, ltrace, gdb, readelf, objdump, nm, perf, ftrace and eBPF/bpftrace',
    layer: 'operations',
    difficulty: 'intermediate',
    weeks: [16],
    definition:
      'Observability is the ability to explain what a system is doing from its outputs: logs (discrete events), traces (sequences of operations such as syscalls or function calls), metrics (numbers over time) and profiles (where time is spent). Linux offers tools at every layer, from journald to eBPF.',
    why:
      'Cross-layer problems rarely announce which layer is at fault. A method — reproduce, narrow down, observe the boundary, form a hypothesis, test it — plus the right tool per boundary turns guessing into diagnosis.',
    whereItFits: 'Operations layer, touching all others.',
    interactions: [
      { with: 'Kernel', how: 'ptrace (strace, gdb), perf_events (perf), tracefs (ftrace), BPF (bpftrace) are kernel interfaces.' },
      { with: 'journald', how: 'Collects logs from services, the kernel and audit with structured fields.' },
      { with: 'ELF / debuginfo', how: 'Symbols and DWARF debug info turn addresses into function names; Fedora provides debuginfod.' },
      { with: 'systemd', how: 'Unit state, cgroup resource accounting and coredumpctl for crashes.' },
    ],
    explanation:
      '- **journalctl** — what happened, when, from which unit: -u, -b, -p, --since, -f.\n' +
      '- **strace** — which syscalls a process makes (failing open → missing file/permission). **ltrace** — which library calls.\n' +
      '- **gdb** — stop, step, inspect state, read core dumps (coredumpctl gdb).\n' +
      '- **readelf / objdump / nm** — static inspection of binaries (NEEDED, symbols, disassembly).\n' +
      '- **perf** — counters and sampling profiles; flame graphs show hot code paths.\n' +
      '- **ftrace** — kernel function and event tracing via tracefs.\n' +
      '- **eBPF / bpftrace** — safe, programmable kernel and user probes with low overhead.\n\n' +
      '**Method:** state the symptom precisely → reproduce → identify the boundary (app ↔ library ↔ syscall ↔ service ↔ policy ↔ package) → observe at that boundary with the cheapest tool → change one variable → verify → write down what you learned.',
    deeper:
      'Use the USE method (Utilization, Saturation, Errors per resource) for performance triage and the RED method for services. Prefer the least invasive tool: logs before tracing, sampling before tracing every event, user-level tools before kernel-wide ones. strace slows the traced process substantially; bpftrace needs root and sees all users’ activity. Record versions (kernel, package NEVRAs) in incident notes so regressions can be bisected.',
    example: 'From symptom to failing syscall in one command.',
    exampleCode: "strace -f -e trace=openat,execve -o t.log ./program\ngrep -E 'ENOENT|EACCES' t.log | head",
    diagnostics: ['journal-b', 'strace-f', 'strace-c', 'ltrace', 'gdb-run', 'readelf-d', 'objdump-d', 'nm-D', 'perf-stat', 'perf-record', 'bpftrace-open'],
    misconception: {
      myth: 'Tracing tools are only for kernel developers.',
      reality: 'strace, journalctl and perf are everyday tools for application and service debugging; they show the boundary between your code and the system.',
    },
    glossary: ['strace', 'ltrace', 'gdb', 'perf', 'flame-graph', 'ftrace', 'ebpf', 'journald'],
    related: ['processes-syscalls', 'elf-linking', 'systemd', 'containers'],
    resources: ['wizard-debugging', 'jvns-blog', 'gregg-linuxperf', 'gregg-flamegraphs', 'gregg-perf-examples', 'perf-wiki', 'kernel-ftrace', 'bpftrace-src', 'gregg-linuxcon-2014'],
  },
];
