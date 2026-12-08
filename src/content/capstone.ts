import type { CapstoneStage } from './types';

/** Fedora Systems Integration Lab — capstone workspace content. */
export const capstoneGoal =
  'Build a small native application, integrate it with Fedora userspace, package it, and operate it through a local repository — so that a reviewer can reproduce every step in a fresh Fedora VM.';

export const capstoneDefinitionOfDone =
  'A reviewer can clone the repository, follow the instructions in a fresh Fedora VM, build the software, inspect the package, install it from the local repository, start the service, run tests, inspect logs, and remove the package without manually repairing the system.';

export const capstoneStages: CapstoneStage[] = [
  {
    id: 'app', title: 'Develop a small native C/C++ application',
    goal: 'A program with a clear purpose and tests — e.g. a daemon that records system uptime and load to a file in its state directory and answers queries.',
    tasks: ['Choose C or C++ and a language standard.', 'Keep a small library with a public header and a SONAME.', 'Write unit tests for the library.', 'Handle SIGTERM cleanly.'],
    evidence: 'Source tree and passing tests.', acceptance: ['Tests pass locally.', 'The program exits cleanly on SIGTERM within 1 s.'],
    links: ['#/weeks/2', '#/topics/processes-syscalls'],
  },
  {
    id: 'meson', title: 'Build with Meson/Ninja',
    goal: 'Declarative build with dependencies found through pkg-config.',
    tasks: ['meson.build with library, executable and tests.', 'Declare dependencies with dependency().', 'Support --destdir staging.'],
    evidence: 'Build log and dependency list.', commands: ['meson-setup', 'meson-compile', 'meson-test', 'meson-install'],
    acceptance: ['Out-of-tree build from a clean checkout.', 'meson test passes.'], links: ['#/labs/meson-build', '#/topics/meson-ninja'],
  },
  {
    id: 'elf', title: 'Inspect ELF and dynamic dependencies',
    goal: 'An inspection report explaining what the binary needs and why.',
    tasks: ['file, readelf -h/-l/-d, ldd, nm -D on the executable and library.', 'Explain NEEDED, SONAME, RUNPATH (build vs install).'],
    evidence: 'ELF inspection report.', commands: ['file', 'readelf-l', 'readelf-d', 'nm-D', 'ldd'],
    acceptance: ['Report lists every NEEDED library and the package providing it.'], links: ['#/labs/elf-inspect', '#/topics/elf-linking'],
  },
  {
    id: 'systemd', title: 'Add a systemd service',
    goal: 'A service (system or user) with safe permissions and restart behaviour.',
    tasks: ['Type=exec or notify; Restart=on-failure.', 'Run as a dedicated user (DynamicUser= or a sysusers.d entry) with StateDirectory=.', 'Add sandboxing: ProtectSystem=strict, ProtectHome=yes, PrivateTmp=yes, NoNewPrivileges=yes.', 'Check with systemd-analyze security.'],
    evidence: 'Unit file and systemd-analyze security output.', commands: ['sa-verify', 'sa-security', 'journal-u'],
    acceptance: ['Starts on boot (or login) in the VM.', 'Restarts after kill -KILL; stays stopped after systemctl stop.'], links: ['#/labs/user-service', '#/topics/systemd'],
  },
  {
    id: 'dbus', title: 'Optionally expose a D-Bus API',
    goal: 'A minimal interface a client can call to query or control the service.',
    tasks: ['Choose bus (system vs session) and justify it.', 'Define a well-known name, object path and interface with one method and one property.', 'Ship the bus policy and activation files if on the system bus.', 'Document the interface (introspection XML).'],
    evidence: 'busctl introspect output and a client call.', commands: ['busctl-introspect', 'busctl-call'],
    acceptance: ['busctl call returns the expected reply.', 'Unauthorized callers are rejected (if privileged).'], links: ['#/labs/dbus-introspect', '#/topics/dbus'],
  },
  {
    id: 'selinux', title: 'Apply least privilege and inspect SELinux behaviour',
    goal: 'Know which domain your service runs in and why; add policy only if genuinely needed.',
    tasks: ['ps -eZ for the service process.', 'Check files are labelled correctly after install (restorecon -n).', 'Run in enforcing mode and check for AVCs.', 'Only if needed: a minimal reviewed policy module (stretch).'],
    evidence: 'Context listing and AVC check.', commands: ['ps-Z', 'ls-Z', 'ausearch'],
    acceptance: ['No AVC denials during normal operation in enforcing mode.'], links: ['#/labs/selinux-denial', '#/topics/selinux'],
  },
  {
    id: 'rpm', title: 'Create RPM spec and SRPM',
    goal: 'A clean spec following Fedora conventions.',
    tasks: ['SPDX License, correct %files ownership, %license.', 'Use %meson macros and %{_unitdir}.', 'Use %systemd_post/%systemd_preun/%systemd_postun_with_restart for the unit.', 'Build the SRPM.'],
    evidence: 'Spec and SRPM.', commands: ['rpmbuild-bs', 'rpm-qpi', 'rpm-qlp', 'rpm-qpR'],
    acceptance: ['rpmbuild -ba succeeds as a normal user.', 'rpm -qlp lists only files you intend to own.'], links: ['#/labs/rpm-srpm', '#/topics/rpm'],
  },
  {
    id: 'patch', title: 'Add and document a patch',
    goal: 'One small source change maintained as a patch.',
    tasks: ['Create it with diff -Naur or git format-patch.', 'Add PatchN with a comment: why, upstream status.', 'Bump Release, add %changelog.'],
    evidence: 'Patch file and spec diff.', acceptance: ['%prep applies the patch cleanly; behaviour change is tested.'], links: ['#/labs/rpm-srpm'],
  },
  {
    id: 'mock', title: 'Rebuild with Mock',
    goal: 'Prove the spec is complete for your target release.',
    tasks: ['mock -r fedora-NN-x86_64 --rebuild.', 'Keep root.log and build.log.', 'Stretch: a second release or architecture.'],
    evidence: 'Mock logs and resulting RPMs.', commands: ['mock-rebuild'],
    acceptance: ['Build passes from a clean root.'], links: ['#/labs/mock-rebuild', '#/topics/mock'],
  },
  {
    id: 'repo', title: 'Publish to a local DNF repository',
    goal: 'A repository plus a repeatable maintenance script.',
    tasks: ['createrepo_c on a directory of RPMs.', 'A .repo file for the VM.', 'A script that rebuilds packages and refreshes metadata.', 'Stretch: sign packages and enable gpgcheck.'],
    evidence: 'Repository, .repo file and script.', commands: ['createrepo', 'dnf-repofrompath'],
    acceptance: ['dnf repoquery lists your packages from the repo in the VM.'], links: ['#/labs/local-repo', '#/topics/dnf'],
  },
  {
    id: 'lifecycle', title: 'Test install, upgrade, start, failure, recovery and uninstall',
    goal: 'Operate it like a real package.',
    tasks: ['Install release N; start; check logs.', 'Upgrade to N+1; confirm restart behaviour.', 'Kill the process; confirm recovery.', 'Break a config; confirm a clear error; restore.', 'Uninstall; confirm no leftover files except documented state.'],
    evidence: 'Test log or script output.', commands: ['dnf-install-local', 'sc-status', 'rpm-V', 'dnf-history'],
    acceptance: ['All lifecycle steps succeed in a fresh VM without manual repair.'], links: ['#/labs/local-repo'],
  },
  {
    id: 'docs', title: 'Produce a diagram, README, runbook and demo',
    goal: 'Make it reproducible and explainable.',
    tasks: ['Architecture diagram across layers (app → libs → systemd → D-Bus → SELinux → RPM → repo).', 'README with prerequisites and exact steps.', 'Troubleshooting runbook: symptoms → commands → fixes.', 'A short demo (recording or live).'],
    evidence: 'Docs in the repository.', acceptance: ['A reviewer follows the README in a fresh VM successfully.'], links: ['#/interview/original-question'],
  },
];

export const capstoneLayout = `fedora-systems-lab/
├── README.md                 # prerequisites, build, install, test, remove
├── docs/
│   ├── architecture.svg      # cross-layer diagram
│   ├── elf-report.md
│   └── runbook.md            # troubleshooting
├── meson.build
├── src/
│   ├── lib/                  # libfoo with public header and SONAME
│   └── daemon/               # service main(), signal handling
├── tests/
├── data/
│   ├── foo.service           # systemd unit
│   ├── org.example.Foo1.conf # D-Bus policy (optional)
│   └── org.example.Foo1.service
├── packaging/
│   ├── foo.spec
│   └── 0001-local-change.patch
├── policy/                   # optional SELinux module (stretch)
└── scripts/
    ├── build-srpm.sh
    ├── mock-build.sh
    └── refresh-repo.sh       # rebuild + createrepo_c, repeatable`;

export const capstoneRubric: { criterion: string; levels: [string, string, string] }[] = [
  { criterion: 'Build & tests', levels: ['Builds on author’s machine', 'Clean Meson build with tests', 'Builds in Mock for ≥1 target; tests run in %check'] },
  { criterion: 'Binary understanding', levels: ['Lists dependencies', 'Explains NEEDED/SONAME/RUNPATH', 'Explains ABI risks and versioning choices'] },
  { criterion: 'Service integration', levels: ['Unit starts the program', 'Restart, user and logging configured', 'Sandboxed; systemd-analyze security reviewed and justified'] },
  { criterion: 'Security', levels: ['Runs', 'Least-privilege user and permissions; no AVCs', 'Narrow polkit/SELinux additions justified and tested (stretch)'] },
  { criterion: 'Packaging', levels: ['RPM installs', 'Spec follows guidelines; patch documented', 'Upgrade/removal clean; scriptlets minimal; signed repo (stretch)'] },
  { criterion: 'Operations & docs', levels: ['README exists', 'Runbook covers common failures', 'Reviewer reproduces end to end in a fresh VM'] },
];

export const capstoneStretch = [
  'Write a polkit action for a narrow privileged operation and test allowed/denied paths.',
  'Create a minimal SELinux policy for a confined service and verify in enforcing mode.',
  'Add a udev rule for a non-critical test device and activate a service through a device unit.',
  'Build for a second architecture or Fedora release with Mock.',
  'Add container support and compare host and container namespaces/cgroups.',
  'Use perf or eBPF tools to investigate a measured performance issue.',
  'Automate package install, upgrade, service start and removal tests in a disposable VM.',
];

export const capstoneAcceptanceTests = [
  'dnf install foo from the local repo in a fresh VM succeeds with gpgcheck as configured.',
  'systemctl status foo shows active; journalctl -u foo shows a startup line.',
  'busctl call (if D-Bus) returns the expected value.',
  'kill -KILL $(systemctl show -p MainPID --value foo) → service restarts within RestartSec.',
  'dnf upgrade to N+1 restarts the service and preserves state.',
  'sudo ausearch -m AVC -ts boot shows no denials for the service domain.',
  'dnf remove foo leaves no files outside documented state directories.',
];
