import type { TroubleCase } from './types';

/**
 * Diagnose-the-failure cases. Each case teaches a method: first observe, then
 * choose the next step that splits the problem space, and only then fix.
 * Outputs shown in clues are illustrative, not captured from a specific machine.
 */
export const cases: TroubleCase[] = [
  {
    id: 'missing-shared-lib',
    title: 'The program starts but cannot find a shared library',
    topics: ['elf-linking'],
    difficulty: 'beginner',
    symptoms: 'Running ./report-tool prints: “error while loading shared libraries: libreport.so.2: cannot open shared object file: No such file or directory”.',
    environment: 'Fedora workstation. The tool was built by a colleague on another machine and copied over as a single binary.',
    firstAction: { action: 'Read what the binary asks for, without running it.', code: 'readelf -d ./report-tool | grep -E "NEEDED|RUNPATH|RPATH"', reveals: 'NEEDED entries include libreport.so.2; there is no RUNPATH.' },
    stages: [
      {
        prompt: 'The loader cannot find libreport.so.2. What do you do next?',
        options: [
          { label: 'Ask the package database who provides that SONAME', verdict: 'best', why: 'dnf provides "libreport.so.2()(64bit)" (or rpm -q --whatprovides) tells you if a distribution package supplies it — the clean fix if it exists.' },
          { label: 'Search the filesystem for any libreport.so*', verdict: 'useful', why: 'find / -name "libreport.so*" may reveal a different SONAME (libreport.so.3) — evidence of a version mismatch — but does not by itself give a fix.' },
          { label: 'Symlink libreport.so.3 to libreport.so.2', verdict: 'unsafe', why: 'A SONAME bump signals an incompatible ABI. Faking the name can cause crashes or silent corruption.' },
          { label: 'Set LD_LIBRARY_PATH to the colleague’s build directory via a network share', verdict: 'premature', why: 'May work as an experiment, but it hides the missing dependency and breaks as soon as the share or environment changes.' },
        ],
      },
      {
        prompt: 'dnf says no Fedora package provides libreport.so.2 for your release; your system has libreport.so.3 from a newer library version. What now?',
        clue: 'The colleague built against an older library release.',
        options: [
          { label: 'Rebuild the tool against the library on your release (ideally as a package built in Mock)', verdict: 'best', why: 'Building against the ABI you actually have removes the mismatch and makes the dependency explicit.' },
          { label: 'Copy the colleague’s libreport.so.2 into /usr/lib64', verdict: 'unsafe', why: 'Overwrites or pollutes distro-managed paths with untracked files; never do this.' },
          { label: 'Install the old library into a private prefix and set RUNPATH for this tool', verdict: 'useful', why: 'Acceptable as a contained workaround if rebuilding is impossible, with the risk that the old library misses security fixes.' },
        ],
      },
    ],
    solution: 'The binary was linked against libreport.so.2, which is not available on this release. Rebuild the tool from source against the installed library (preferably packaged with an RPM and built in Mock), so its NEEDED entry matches an installed SONAME and RPM records the dependency.',
    verify: 'readelf -d shows NEEDED libreport.so.3; ldd resolves it; the tool runs; rpm -qpR on the package lists libreport.so.3()(64bit).',
    otherCauses: [
      'The library is installed but for the wrong architecture (i686 vs x86_64).',
      'The library lives in a non-standard directory not in ld.so.cache and the binary has no RUNPATH.',
      'A container or chroot lacks the library that the host has.',
      'SELinux denies reading the library (rare; check ausearch for AVCs mentioning the .so).',
    ],
    method: 'Read NEEDED → find who provides the SONAME → fix the dependency or rebuild; never fake SONAMEs.',
  },
  {
    id: 'abi-mismatch',
    title: 'A process fails with a missing symbol or ABI mismatch',
    topics: ['api-abi', 'elf-linking', 'gcc-cpp'],
    difficulty: 'intermediate',
    symptoms: 'A C++ service exits immediately: “symbol lookup error: ./svc: undefined symbol: _ZN6engine5StartERKSt6vectorIiSaIiEE”. On another host it prints “version `GLIBCXX_3.4.33’ not found”.',
    environment: 'The service links against libengine.so.1 (in-house) and was built with a newer GCC than the host’s.',
    firstAction: { action: 'Demangle the symbol and see who should define it.', code: 'echo _ZN6engine5StartERKSt6vectorIiSaIiEE | c++filt\nnm -D --defined-only /usr/lib64/libengine.so.1 | c++filt | grep "engine::Start"', reveals: 'The program wants engine::Start(std::vector<int> const&); the installed library defines engine::Start(std::vector<long> const&).' },
    stages: [
      {
        prompt: 'The function signature differs between headers used at build time and the installed library. What is the most informative next step?',
        options: [
          { label: 'Compare the library version the program was built against with the installed one', verdict: 'best', why: 'rpm -q / the build log shows which libengine headers were used. A changed signature without a SONAME bump is an ABI break in the library.' },
          { label: 'Recompile the service with -std=c++17 instead of c++23', verdict: 'premature', why: 'The language mode does not change this mangled signature; it is a header/library mismatch.' },
          { label: 'Add -Wl,--unresolved-symbols=ignore-all', verdict: 'unsafe', why: 'Hides the error until the call crashes at run time.' },
        ],
      },
      {
        prompt: 'For the GLIBCXX_3.4.33 error on the other host, what is the cause?',
        options: [
          { label: 'The binary needs a newer libstdc++ than the host provides', verdict: 'best', why: 'Symbol versions record the minimum libstdc++. Build for the oldest target (Mock for that release) or ship in a container.' },
          { label: 'The host’s glibc is corrupted', verdict: 'premature', why: 'GLIBCXX is libstdc++, not glibc. Distinguish the two ABIs.' },
          { label: 'Copy a newer libstdc++.so.6 over the system one', verdict: 'unsafe', why: 'Replaces a distro-managed core library; can break every C++ program and is overwritten by updates.' },
        ],
      },
    ],
    solution: 'libengine changed a public function signature without bumping its SONAME — an ABI break. Fix the library’s versioning (bump to libengine.so.2 or keep the old symbol), rebuild the service against the installed headers, and build for each target release so its libstdc++ requirement matches.',
    verify: 'nm -D shows matching demangled signatures; the service starts; objdump -T shows no GLIBCXX version newer than the target provides.',
    otherCauses: [
      'Mixing objects built with _GLIBCXX_USE_CXX11_ABI=0 and =1 (std::__cxx11 symbols).',
      'Symbol visibility: the library was built with -fvisibility=hidden and the function is no longer exported.',
      'An LD_PRELOAD or an older copy of the library earlier in the search path.',
      'Inline functions or templates in headers compiled against a different library version.',
    ],
    method: 'Demangle → find the defining library → compare build-time vs run-time versions → fix versioning, not symptoms.',
  },
  {
    id: 'user-service-login',
    title: 'A systemd user service starts manually but not at login',
    topics: ['systemd'],
    difficulty: 'beginner',
    symptoms: 'systemctl --user start sync-notes.service works, but after reboot and login it is not running.',
    environment: 'Unit in ~/.config/systemd/user/sync-notes.service. The user enabled it last week.',
    firstAction: { action: 'Check enablement and the [Install] section.', code: 'systemctl --user is-enabled sync-notes.service\nsystemctl --user cat sync-notes.service', reveals: 'is-enabled prints “enabled”. [Install] says WantedBy=multi-user.target.' },
    stages: [
      {
        prompt: 'The unit is “enabled” into multi-user.target. Why might that not start it?',
        options: [
          { label: 'Check which target the user manager actually reaches', verdict: 'best', why: 'User managers reach default.target; multi-user.target is a system target that does not exist (or is not started) in the user manager. Enabling created a symlink nothing pulls in.' },
          { label: 'Move the unit to /etc/systemd/system', verdict: 'premature', why: 'That makes it a system service running as root, changing its security context and environment.' },
          { label: 'Add the command to ~/.bashrc', verdict: 'premature', why: 'Bypasses supervision, logging and only runs for interactive shells.' },
        ],
      },
      {
        prompt: 'After switching to WantedBy=default.target and re-enabling, it starts at login but fails with “Could not resolve host”.',
        clue: 'journalctl --user -u sync-notes.service shows the failure a second after login.',
        options: [
          { label: 'Order after a network-online equivalent or make the service retry', verdict: 'best', why: 'User managers cannot depend on system network-online.target directly; use Restart=on-failure with RestartSec=, or have the program wait for connectivity.' },
          { label: 'Add sleep 30 to ExecStartPre', verdict: 'premature', why: 'A fixed delay hides the ordering problem and still fails on slow networks.' },
        ],
      },
    ],
    solution: 'Use WantedBy=default.target for user units and re-enable (systemctl --user reenable). Handle network availability with restart policy or application-level retry. If it must run without a login session, enable lingering (loginctl enable-linger) after considering the security implications.',
    verify: 'After logout/login: systemctl --user status shows active; journalctl --user -u shows a successful start after any retries.',
    otherCauses: [
      'The unit was never re-enabled after editing [Install], so the old symlink remains.',
      'ExecStart uses a path from the interactive shell’s PATH or environment variables not present in the user manager (check systemctl --user show-environment).',
      'The service depends on the graphical session (WAYLAND_DISPLAY) and should be WantedBy=graphical-session.target.',
      'The user manager itself failed (systemctl status user@UID.service).',
    ],
    method: 'Compare manual vs automatic start: which manager, which target, which environment, which ordering.',
  },
  {
    id: 'dbus-not-activated',
    title: 'A D-Bus call fails: service not activated or interface differs',
    topics: ['dbus', 'systemd'],
    difficulty: 'intermediate',
    symptoms: 'A client prints: “org.freedesktop.DBus.Error.ServiceUnknown: The name org.example.Inventory1 was not provided by any .service files”. After that is fixed, it prints “UnknownMethod: No such method “ListItems””.',
    environment: 'A custom system service installed from a local RPM.',
    firstAction: { action: 'Is the name owned or activatable?', code: 'busctl --system list | grep -i inventory\nls /usr/share/dbus-1/system-services/ | grep -i inventory', reveals: 'Not listed; no activation file is installed.' },
    stages: [
      {
        prompt: 'The bus does not know how to start the service. What next?',
        options: [
          { label: 'Check the package installs the D-Bus .service file and the bus policy file', verdict: 'best', why: 'rpm -ql shows whether /usr/share/dbus-1/system-services/*.service (with SystemdService=) and /usr/share/dbus-1/system.d/*.conf are packaged.' },
          { label: 'Start the daemon manually as root in a terminal', verdict: 'useful', why: 'Confirms the program can own the name if policy allows, but does not fix activation.' },
          { label: 'Disable the D-Bus policy to allow any name', verdict: 'unsafe', why: 'Lets any process claim names or send to privileged services.' },
        ],
      },
      {
        prompt: 'The service now activates, but the method is unknown.',
        clue: 'The client was written for version 1 of the API.',
        options: [
          { label: 'Introspect the object and compare interface and method names', verdict: 'best', why: 'busctl introspect shows the real interface (e.g. org.example.Inventory2.ListItemsV2) and the object path. The client targets an old contract.' },
          { label: 'Restart dbus-broker', verdict: 'premature', why: 'The bus routed the call correctly; the service replied “no such method”. Restarting the bus disrupts the whole system.' },
        ],
      },
    ],
    solution: 'Package the activation file (with SystemdService= pointing to the unit) and bus policy, then update the client to the interface the service actually exports — or have the service keep the old interface for compatibility.',
    verify: 'busctl --system list shows the name as activatable; busctl call on the correct path/interface/method returns a reply.',
    otherCauses: [
      'Wrong bus (service on the system bus, client on the session bus).',
      'Wrong object path even though the interface exists.',
      'Bus policy denies the client sending to the name (AccessDenied).',
      'The unit named by SystemdService= fails to start (check its journal).',
    ],
    method: 'Separate routing (is the name owned/activatable?) from contract (does the object implement this interface/member?).',
  },
  {
    id: 'polkit-rejected',
    title: 'A desktop action is rejected by polkit',
    topics: ['polkit', 'graphics-wayland'],
    difficulty: 'intermediate',
    symptoms: 'Clicking “Mount” on an internal disk in a file manager fails with “Not authorized to perform operation”. No password prompt appears.',
    environment: 'Fedora with a minimal Wayland compositor configured by the user.',
    firstAction: { action: 'Find which action was checked.', code: 'journalctl -b -u polkit --since "-10 min"', reveals: 'Messages show no registered authentication agent for the session.' },
    stages: [
      {
        prompt: 'polkit wanted authentication but had no agent to ask. What next?',
        options: [
          { label: 'Check whether a polkit authentication agent runs in your session', verdict: 'best', why: 'Minimal compositors do not include one. Without it, “auth_admin” results become failures.' },
          { label: 'Write a rule returning YES for all actions for your user', verdict: 'unsafe', why: 'Removes authorization for every privileged action, including ones you never meant to grant.' },
          { label: 'Run the file manager with sudo', verdict: 'unsafe', why: 'Runs a large GUI app as root and may not even connect to your Wayland session.' },
        ],
      },
      {
        prompt: 'Which action and default applies?',
        options: [
          { label: 'Read the action with pkaction --verbose', verdict: 'best', why: 'e.g. org.freedesktop.udisks2.filesystem-mount-system defaults to auth_admin_keep for active sessions. That explains the expected prompt.' },
          { label: 'Assume it is a D-Bus policy problem', verdict: 'premature', why: 'The call reached udisks; the rejection is an authorization decision.' },
        ],
      },
    ],
    solution: 'Start a polkit authentication agent as part of the session (for example via the compositor’s autostart or a user unit), then retry. If a permanent rule is justified, write a narrow rule for that specific action and group.',
    verify: 'The password prompt appears; after authentication the mount succeeds; journalctl -u polkit shows the agent registered.',
    otherCauses: [
      'The session is not “active” or “local” (e.g. SSH), so defaults are stricter.',
      'A custom rule in /etc/polkit-1/rules.d returns NO.',
      'The user is not in the admin group (wheel) required by auth_admin.',
      'The mechanism checks a different action than expected for internal vs removable disks.',
    ],
    method: 'Identify the mechanism and action → read defaults and rules → check the subject’s session state and the agent.',
  },
  {
    id: 'usb-no-access',
    title: 'A device appears in USB enumeration but the application cannot access it',
    topics: ['hardware-udev'],
    difficulty: 'intermediate',
    symptoms: 'lsusb lists the device (1234:abcd). The vendor’s tool says “permission denied opening device”.',
    environment: 'A userspace tool that uses libusb. Works with sudo.',
    firstAction: { action: 'Find the device node and its permissions.', code: 'lsusb -d 1234:abcd\nls -l /dev/bus/usb/<BUS>/<DEV>\ngetfacl /dev/bus/usb/<BUS>/<DEV>', reveals: 'crw-rw-r-- root root; no ACL for your user.' },
    stages: [
      {
        prompt: 'The node is root-writable only. What is the right fix?',
        options: [
          { label: 'A udev rule matching this vendor/product that adds TAG+="uaccess" (or a dedicated group)', verdict: 'best', why: 'Grants access to the active local user (or a specific group) for this device only.' },
          { label: 'chmod 666 the node', verdict: 'premature', why: 'Lost on replug/reboot and grants every user and service access.' },
          { label: 'Always run the tool with sudo', verdict: 'unsafe', why: 'Runs vendor code as root indefinitely.' },
        ],
      },
      {
        prompt: 'After adding the rule, the tool can open the device but claiming the interface fails with “resource busy”.',
        options: [
          { label: 'Check which kernel driver is bound to the interface', verdict: 'best', why: 'lsusb -t shows a kernel driver (e.g. usbhid) owning the interface; libusb must detach it or the tool must use the kernel interface instead.' },
          { label: 'Reboot', verdict: 'premature', why: 'The driver will bind again.' },
        ],
      },
    ],
    solution: 'Add a narrow udev rule for the device granting access through uaccess or a group, reload and replug. Resolve interface ownership by letting the tool detach the kernel driver (if appropriate) or by using the kernel-provided interface.',
    verify: 'getfacl shows your user; the tool opens and claims the device without sudo.',
    otherCauses: ['Your session is not the active seat session (uaccess only applies to the active local session).', 'Rule file sorts before a rule that overrides permissions.', 'Flatpak/container sandbox without USB access.', 'SELinux denial for a confined service accessing usb_device_t.'],
    method: 'Enumeration ≠ access: check node → permissions/ACL → rule → driver binding.',
  },
  {
    id: 'udev-rule-no-match',
    title: 'A udev rule does not match the intended device',
    topics: ['hardware-udev'],
    difficulty: 'intermediate',
    symptoms: 'Rule: SUBSYSTEM=="usb", ATTR{idVendor}=="1234", SYMLINK+="mydev". No /dev/mydev appears.',
    environment: 'Rule in /etc/udev/rules.d/99-mydev.rules, reloaded with udevadm control --reload.',
    firstAction: { action: 'Dry-run rule processing for the device.', code: 'sudo udevadm test $(udevadm info -q path -n /dev/bus/usb/<BUS>/<DEV>) 2>&1 | grep -i 99-mydev', reveals: 'The rule file is read, but the rule does not apply to the event being tested.' },
    stages: [
      {
        prompt: 'What is the most likely issue to check first?',
        options: [
          { label: 'Whether the event is for the usb_device or an interface, and ATTR vs ATTRS', verdict: 'best', why: 'idVendor lives on the usb_device. Events for interfaces/children need ATTRS{} to match a parent; add ENV{DEVTYPE}=="usb_device" to target the right event.' },
          { label: 'Rename the file to 00-mydev.rules', verdict: 'premature', why: 'Ordering matters for conflicts, not for whether a rule matches at all.' },
          { label: 'Restart systemd-udevd repeatedly', verdict: 'premature', why: 'Reload is enough; the rule logic is wrong.' },
        ],
      },
      {
        prompt: 'The rule now matches but the symlink disappears after replug.',
        options: [
          { label: 'Trigger correctly and check for later rules removing it', verdict: 'best', why: 'Use udevadm trigger --action=add for existing devices; inspect udevadm test output for later rules that override.' },
          { label: 'Create the symlink manually in /dev', verdict: 'premature', why: '/dev is managed at run time; manual links vanish.' },
        ],
      },
    ],
    solution: 'Match the correct event: SUBSYSTEM=="usb", ENV{DEVTYPE}=="usb_device", ATTRS{idVendor}=="1234", ATTRS{idProduct}=="abcd" and then reload and trigger.',
    verify: 'udevadm test shows the rule applied; /dev/mydev exists after replug; udevadm info shows the symlink.',
    otherCauses: ['Quoting or comma errors (check journalctl -u systemd-udevd).', 'Uppercase vs lowercase hex IDs.', 'Matching on an attribute that only exists after a driver binds.', 'The rule is in a .rules file with the wrong extension.'],
    method: 'Use udevadm info -a to choose keys from the actual device chain; use udevadm test before changing anything.',
  },
  {
    id: 'selinux-dac-ok',
    title: 'File access is denied by SELinux despite permissive DAC',
    topics: ['selinux'],
    difficulty: 'intermediate',
    symptoms: 'A confined service returns “Permission denied” reading /data/reports/today.csv. ls -l shows -rw-r--r--, and the service user owns the file.',
    environment: 'Fedora server, SELinux enforcing. The files were moved (mv) from a home directory.',
    firstAction: { action: 'Look for AVC denials around the failure time.', code: 'sudo ausearch -m AVC -ts recent -i', reveals: 'denied { read } for comm="reportd" scontext=system_u:system_r:reportd_t tcontext=unconfined_u:object_r:user_home_t tclass=file' },
    stages: [
      {
        prompt: 'The file carries user_home_t. What does that tell you?',
        options: [
          { label: 'The file kept its old label when moved; compare it to the policy default for /data/reports', verdict: 'best', why: 'mv preserves labels. matchpathcon or restorecon -n shows the expected type. A wrong label is the most common cause.' },
          { label: 'Run setenforce 0 to confirm SELinux is the cause', verdict: 'premature', why: 'The AVC already proves it, and disabling enforcement affects the whole system. Per-domain permissive is the targeted tool if needed.' },
          { label: 'Generate and install a module with audit2allow -M', verdict: 'unsafe', why: 'Would let the service read all user_home_t files — every user’s home content.' },
        ],
      },
      {
        prompt: 'restorecon -n shows no change: policy has no rule for /data/reports, so default is default_t. What now?',
        options: [
          { label: 'Add a file-context rule assigning the type the service is allowed to read, then restorecon', verdict: 'best', why: 'semanage fcontext -a -t <service_data_t> "/data/reports(/.*)?" describes the data correctly and persists across relabels.' },
          { label: 'chcon the files', verdict: 'useful', why: 'Works immediately for testing, but is lost on a relabel. Use semanage for persistence.' },
        ],
      },
    ],
    solution: 'Label the data directory with a type the service domain is allowed to read (via semanage fcontext + restorecon), instead of widening the domain’s permissions.',
    verify: 'ls -Z shows the new type; the service reads the file in enforcing mode; no new AVC appears.',
    otherCauses: ['A boolean controls the access (getsebool -a | grep <service>).', 'The service legitimately should not read that data — the denial is correct.', 'dontaudit rules hide part of the problem (semodule -DB temporarily).', 'MCS category mismatch (containers, multi-tenant setups).'],
    method: 'Read the AVC (scontext, tcontext, class, perm) → is the label wrong? → is there a boolean? → only then minimal policy.',
  },
  {
    id: 'pam-lockout',
    title: 'A PAM configuration error prevents login (safely, in a VM)',
    topics: ['pam'],
    difficulty: 'advanced',
    symptoms: 'In a lab VM, after enabling a new authselect feature and hand-editing /etc/pam.d/system-auth, nobody can log in at the console or via sudo. An SSH root session opened beforehand is still alive.',
    environment: 'Disposable Fedora VM with a snapshot. Never reproduce this on a machine you depend on.',
    firstAction: { action: 'Use the still-open root session to read PAM logs.', code: 'journalctl -b --since "-15 min" | grep -iE "pam|PAM unable|module"', reveals: '“PAM unable to dlopen(/usr/lib64/security/pam_exampleotp.so): cannot open shared object file”.' },
    stages: [
      {
        prompt: 'A module referenced in the stack is missing. What next?',
        options: [
          { label: 'Check authselect status and whether system-auth was hand-modified', verdict: 'best', why: 'authselect check reports modified files. Restoring the generated configuration is the cleanest rollback.' },
          { label: 'Reboot to see if it fixes itself', verdict: 'unsafe', why: 'You might lose the only working root session.' },
          { label: 'Comment out lines until login works', verdict: 'premature', why: 'Removing auth modules blindly can create a stack that accepts any password.' },
        ],
      },
      {
        prompt: 'How do you restore?',
        options: [
          { label: 'authselect select <profile> with the previous features --force (or apply the backup authselect made), then test login in a second session', verdict: 'best', why: 'Regenerates a consistent stack; testing in a new session while keeping the root session open avoids lockout.' },
          { label: 'Revert the VM snapshot', verdict: 'best', why: 'Equally valid in a lab. In production you would rely on configuration management and console access.' },
        ],
      },
    ],
    solution: 'The stack referenced a module that is not installed. Restore the authselect-managed configuration (or revert the snapshot), install the module package if it is actually wanted, and enable it through authselect rather than manual edits.',
    verify: 'authselect check reports a valid configuration; console and sudo logins succeed in a new session; failed-password attempts are still rejected.',
    otherCauses: ['Wrong control flag (requisite where optional was intended).', 'pam_faillock locked the account after failed attempts (faillock --user NAME).', 'SELinux label wrong on a module or on /etc/shadow.', 'nsswitch/SSSD misconfiguration makes the user unknown.'],
    method: 'Never test PAM without a fallback session and a snapshot; read logs; restore generated config; change one thing; test both success and failure.',
  },
  {
    id: 'mock-fails',
    title: 'An RPM builds on the workstation but fails in Mock',
    topics: ['mock', 'rpm'],
    difficulty: 'intermediate',
    symptoms: 'rpmbuild -ba succeeds locally. mock --rebuild fails in %build with “Program “msgfmt” not found” and later “undefined reference to gzopen”.',
    environment: 'Workstation with many -devel packages installed. Spec BuildRequires: gcc, meson.',
    firstAction: { action: 'Read the right log.', code: 'less /var/lib/mock/fedora-*-x86_64/result/build.log\nless /var/lib/mock/fedora-*-x86_64/result/root.log', reveals: 'root.log shows only gcc, meson and their dependencies installed; build.log fails at meson setup/link.' },
    stages: [
      {
        prompt: 'What does this tell you?',
        options: [
          { label: 'The spec relies on undeclared build dependencies present on the workstation', verdict: 'best', why: 'msgfmt comes from gettext; gzopen from zlib(-ng)-devel. Add BuildRequires: gettext and pkgconfig(zlib).' },
          { label: 'Mock is broken; build with --enable-network', verdict: 'premature', why: 'Network has nothing to do with missing tools in the buildroot.' },
          { label: 'Copy your ~/rpmbuild/BUILD tree into the chroot', verdict: 'unsafe', why: 'Defeats the purpose of a clean build.' },
        ],
      },
      {
        prompt: 'Builds pass for your release but fail for an older one with a compiler error.',
        options: [
          { label: 'Check compiler and library versions in that buildroot and use feature tests or version-conditional code', verdict: 'best', why: 'The older release has an older GCC/libstdc++; target differences are real.' },
          { label: 'Ship the newer-release RPM to the older release', verdict: 'unsafe', why: 'Its libraries and symbol versions will not match.' },
        ],
      },
    ],
    solution: 'Declare every build dependency (prefer pkgconfig(...) names) and rebuild in Mock until clean. For multiple targets, handle toolchain differences explicitly.',
    verify: 'Mock succeeds from a clean root for each target; rpm -qpR of results lists expected runtime deps.',
    otherCauses: ['Tests in %check need network or a display.', 'Hard-coded /usr/lib instead of %{_libdir}.', 'Build uses files from $HOME or absolute paths.', 'Architecture-specific code paths on a different arch.'],
    method: 'Mock is the truth for build dependencies: read root.log for what exists, build.log for what failed.',
  },
  {
    id: 'dnf-picks-distro',
    title: 'DNF selects the distribution package instead of the locally patched build',
    topics: ['dnf', 'rpm'],
    difficulty: 'intermediate',
    symptoms: 'You installed foo-2.4-3.local from your repo. After dnf upgrade, foo-2.4-5.fc44 from Fedora replaced it and your patch is gone.',
    environment: 'Local repo enabled alongside Fedora repos.',
    firstAction: { action: 'Compare the EVRs DNF sees.', code: 'dnf list --showduplicates foo\ndnf history info last', reveals: '2.4-5.fc44 (fedora-updates) and 2.4-3.local (local). The upgrade transaction replaced 2.4-3.local.' },
    stages: [
      {
        prompt: 'Why did DNF choose Fedora’s build?',
        options: [
          { label: 'Release 5 > Release 3 in EVR comparison; DNF picks the highest EVR by default', verdict: 'best', why: 'Your build had a lower Release for the same Version.' },
          { label: 'Fedora’s repo has a signature and yours does not', verdict: 'premature', why: 'Signatures affect verification, not version choice.' },
        ],
      },
      {
        prompt: 'Which approach keeps your patch without silently blocking security updates?',
        options: [
          { label: 'Rebase the patch onto Fedora’s latest spec and rebuild with a higher local Release (e.g. 2.4-5.local1); monitor updates', verdict: 'best', why: 'Your build stays newest until Fedora updates again, which forces you to re-evaluate — visible, not silent.' },
          { label: 'Set priority=1 on your repo', verdict: 'useful', why: 'Works, but will keep your older build even when Fedora ships security fixes. Document it and review regularly.' },
          { label: 'versionlock foo forever', verdict: 'premature', why: 'Blocks all updates of foo indefinitely without a review process.' },
        ],
      },
    ],
    solution: 'Version your local build so it sorts above the distribution build it is based on, keep it rebased on Fedora’s spec, and choose priority/versionlock only with documented review.',
    verify: 'dnf list --showduplicates shows your build as installed and newest; a dry-run upgrade (dnf upgrade --assumeno) does not replace it.',
    otherCauses: ['An Epoch on the distro package outranks yours.', 'Obsoletes: in another package replaced yours.', 'Your repo was disabled or metadata stale (dnf clean metadata).', 'excludepkgs or modular filtering hid your package.'],
    method: 'List candidates with EVRs → read the transaction history → decide policy explicitly.',
  },
  {
    id: 'container-view',
    title: 'A container sees an unexpected process, network or filesystem view',
    topics: ['containers'],
    difficulty: 'intermediate',
    symptoms: 'Inside a container, ps shows host processes, ip addr shows the host’s interfaces, and /home/alice is writable.',
    environment: 'Container started from a script found online.',
    firstAction: { action: 'Read how it was started.', code: "podman inspect --format '{{.HostConfig.PidMode}} {{.HostConfig.NetworkMode}} {{.HostConfig.Privileged}} {{json .Mounts}}' <ctr>", reveals: 'PidMode host, NetworkMode host, Privileged true, a bind mount of /home.' },
    stages: [
      {
        prompt: 'What explains the views?',
        options: [
          { label: '--pid=host and --network=host share the host namespaces; -v /home:/home bind-mounts it; --privileged removes most restrictions', verdict: 'best', why: 'Each observation maps to an explicit flag.' },
          { label: 'Containers always see host processes', verdict: 'premature', why: 'By default each container gets its own PID and network namespace.' },
        ],
      },
      {
        prompt: 'Which change restores isolation while keeping what the app needs?',
        options: [
          { label: 'Remove host namespaces and --privileged; publish only needed ports; mount only the needed directory, read-only if possible, with :Z', verdict: 'best', why: 'Least privilege per need.' },
          { label: 'Keep --privileged but add --read-only', verdict: 'premature', why: 'Privileged mode still grants devices and capabilities.' },
        ],
      },
    ],
    solution: 'The container was started with host PID/network namespaces, privileged mode and a broad bind mount. Start it with defaults and grant only needed ports and mounts.',
    verify: 'lsns -p <container PID> shows its own pid/net namespaces; ps inside shows only its processes; the mount is limited.',
    otherCauses: ['A pod shares namespaces between its containers by design.', 'Rootful container started by root (different user namespace behaviour).', 'Volume relabelling missing causes unexpected denials rather than access.'],
    method: 'Every unexpected view corresponds to a namespace, mount or privilege setting — read the configuration before guessing.',
  },
];

export const caseById = new Map(cases.map((c) => [c.id, c]));
