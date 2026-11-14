import type { Topic } from './types';

/** Encyclopedia topics 1–13 (kernel, architecture, userspace, early integration). */
export const topicsA: Topic[] = [
  {
    id: 'distro-boot',
    number: 1,
    title: 'Linux distribution architecture and the boot sequence',
    layer: 'packaging',
    difficulty: 'beginner',
    weeks: [1],
    definition:
      'A Linux distribution is an operating system assembled around the Linux kernel: a configured kernel build plus userspace, an init system, libraries, a package format and manager, repositories, defaults, security policy and a release process. The boot sequence is how that assembly comes to life, from firmware to a login session.',
    why:
      'The kernel alone cannot log you in, configure a network, or install software. Someone has to choose, build, integrate, test, sign and update thousands of components so they work together. That is the distribution’s job, and the boot sequence is the first place you can watch its choices in action.',
    whereItFits:
      'It spans every layer: firmware and bootloader (hardware), the kernel, early userspace (initramfs), PID 1 and services (integration), and the package-managed files on disk (packaging).',
    interactions: [
      { with: 'Firmware / bootloader', how: 'UEFI runs shim and GRUB from the EFI System Partition; GRUB loads the kernel and initramfs chosen from Boot Loader Specification entries.' },
      { with: 'Kernel', how: 'Fedora ships its own kernel build and configuration (the kernel package) and decides which drivers are modules versus built in.' },
      { with: 'systemd', how: 'Fedora chose systemd as PID 1. Units shipped by packages define what starts and in what order.' },
      { with: 'RPM / DNF', how: 'Every file in /usr is owned by a package; updates arrive through signed repositories.' },
      { with: 'SELinux policy', how: 'Fedora ships the targeted policy and labels files at install time; this is a distribution policy decision on top of a kernel feature.' },
    ],
    explanation:
      'Think of the kernel as an engine. A distribution is the whole car: engine tuning (kernel config), chassis (filesystem layout), controls (shell, desktop), maintenance schedule (updates) and safety rules (security policy).\n\n' +
      'On a typical Fedora Workstation boot:\n\n' +
      '1. **Firmware** (UEFI on most modern hardware) initialises the platform and runs the boot entry stored in NVRAM — usually shim, which then runs GRUB.\n' +
      '2. **GRUB** reads its configuration and boot entries, loads the kernel image (vmlinuz) and the initramfs into memory, and passes a kernel command line.\n' +
      '3. **The kernel** decompresses itself, initialises memory management, CPUs and built-in drivers, unpacks the initramfs into a temporary root and runs its /init — on Fedora that is systemd.\n' +
      '4. **Early userspace** (dracut-built initramfs) loads storage drivers, unlocks LUKS if needed, finds and mounts the real root filesystem, then switches root.\n' +
      '5. **systemd** on the real root re-executes and starts units until it reaches the default target (graphical.target on Workstation).\n' +
      '6. **The display manager** (GDM) authenticates you through PAM; logind registers the session; your per-user systemd manager and the graphical session start.',
    deeper:
      'Fedora’s filesystem layout follows the "/usr merge": /bin, /sbin, /lib and /lib64 are symlinks into /usr. Configuration lives in /etc, variable state in /var, runtime state in /run (a tmpfs), and pseudo filesystems /proc, /sys and /dev are provided by the kernel and udev. Fedora Workstation uses Btrfs by default with subvolumes for / and /home; other Fedora editions and other distributions may use XFS, ext4 or LVM. Image-based variants (Fedora Silverblue/Atomic desktops) change how /usr is updated, which is a reminder that "a distribution" is a set of design choices, not a fixed recipe.',
    example: 'Compare what the boot timeline says with what the boot entry says.',
    exampleCode: 'cat /etc/os-release\nuname -r\ncat /proc/cmdline\nsystemd-analyze time\nsystemd-analyze critical-chain',
    diagnostics: ['os-release', 'uname', 'proc-cmdline', 'sa-time', 'sa-chain', 'journal-b', 'lsblk-f', 'findmnt'],
    misconception: {
      myth: '“Linux” is the whole operating system, so every Linux system boots and behaves the same way.',
      reality: 'Linux is the kernel. Bootloader, init system, package manager, filesystem defaults and security policy are distribution choices. Debian, Arch, Alpine, NixOS and Fedora make different ones (for example Alpine uses OpenRC and musl; Ubuntu uses AppArmor rather than SELinux by default).',
    },
    distroNotes: 'Firmware vs loader times are only shown on UEFI systems that report them. Older or BIOS installs boot via GRUB from the MBR instead of an EFI System Partition.',
    glossary: ['kernel', 'distribution', 'uefi', 'bootloader', 'initramfs', 'rootfs', 'pid1'],
    related: ['firmware-bootloader', 'systemd', 'rpm'],
    diagramId: 'boot',
    resources: ['kernel-initramfs', 'systemd-man', 'lfs', 'fedora-pkg-guidelines'],
  },
  {
    id: 'firmware-bootloader',
    number: 2,
    title: 'BIOS/UEFI, GRUB, kernel command line, initramfs, root filesystem and PID 1',
    layer: 'hardware',
    difficulty: 'intermediate',
    weeks: [1],
    definition:
      'The chain of programs that hand control to each other at boot: firmware (BIOS or UEFI) → bootloader (GRUB on Fedora) → kernel with its command line → initramfs early userspace → the real root filesystem → PID 1.',
    why:
      'Each stage knows just enough to start the next. Firmware cannot read Btrfs on LUKS; the kernel cannot know which disk is root without being told; the real root may need drivers or passphrases before it can be mounted. Splitting boot into stages keeps each part small and replaceable.',
    whereItFits: 'Hardware/firmware → kernel → early userspace → integration (systemd).',
    interactions: [
      { with: 'UEFI NVRAM', how: 'Stores boot entries (efibootmgr -v shows them) pointing to EFI executables on the ESP.' },
      { with: 'Secure Boot', how: 'Firmware verifies shim; shim verifies GRUB and the kernel with Fedora’s keys.' },
      { with: 'Kernel command line', how: 'root=, rd.luks.uuid=, rd.* options are read by dracut/systemd in the initramfs; others (e.g. mitigations=, quiet) by the kernel itself.' },
      { with: 'dracut', how: 'Generates the initramfs when a kernel is installed, including drivers and udev rules needed to find root.' },
      { with: 'systemd', how: 'Runs both in the initramfs and on the real root; initrd.target then initrd-switch-root.service performs switch-root.' },
    ],
    explanation:
      '**BIOS vs UEFI.** Legacy BIOS loads 512 bytes from the start of a disk and jumps to it. UEFI understands partitions and FAT filesystems: it loads an EFI executable from the EFI System Partition as directed by boot entries in NVRAM.\n\n' +
      '**GRUB** presents a menu, loads vmlinuz and initramfs into memory and passes the command line. Fedora generates GRUB menu entries from Boot Loader Specification snippets in /boot/loader/entries, one per installed kernel.\n\n' +
      '**The kernel command line** is the kernel’s only input from the bootloader besides the images. Read the real value from /proc/cmdline.\n\n' +
      '**initramfs** is a cpio archive the kernel unpacks into rootfs (a RAM-backed filesystem). It contains a minimal systemd, udev and the drivers needed to reach the real root. When root is mounted, systemd switches root and frees the initramfs.\n\n' +
      '**PID 1** is the first process on the real root. If it exits, the kernel panics. It reaps orphans and starts everything else.',
    deeper:
      'The kernel starts PID 1 by trying the init= parameter (or rdinit= inside the initramfs), then fallbacks such as /sbin/init. On Fedora /sbin/init is a symlink to systemd. Unified kernel images (UKIs) bundle kernel, initramfs and command line into one signed EFI binary; Fedora has been adding support for them, so check your release notes before assuming the classic layout. Changing boot configuration (grubby --update-kernel, kernel arguments, dracut options) can make a system unbootable — practise in a VM with a snapshot.',
    example: 'Find the kernel arguments and inspect what is inside your initramfs.',
    exampleCode: 'cat /proc/cmdline\nsudo lsinitrd | head -40\nls /boot/loader/entries   # needs root on some setups',
    diagnostics: ['proc-cmdline', 'lsinitrd', 'grubby-info', 'efibootmgr', 'bootctl', 'journal-k'],
    misconception: {
      myth: 'The initramfs is just a smaller copy of the root filesystem that stays mounted.',
      reality: 'It is a temporary early-boot environment. After switch-root its contents are freed; the real root filesystem is a different filesystem on disk.',
    },
    distroNotes: 'Some distributions use systemd-boot, rEFInd or Limine instead of GRUB, and mkinitcpio or initramfs-tools instead of dracut. On Fedora 44 the initramfs image is readable only by root.',
    glossary: ['uefi', 'bios', 'esp', 'bootloader', 'kernel-cmdline', 'initramfs', 'rootfs', 'pid1'],
    related: ['distro-boot', 'systemd', 'hardware-udev'],
    diagramId: 'boot',
    resources: ['kernel-initramfs', 'kernel-params', 'systemd-man'],
  },
  {
    id: 'processes-syscalls',
    number: 3,
    title: 'Kernel/user space, system calls, processes, threads, scheduling and signals',
    layer: 'kernel',
    difficulty: 'beginner',
    weeks: [2],
    definition:
      'Programs run in unprivileged user mode and ask the privileged kernel for services through system calls. The kernel represents running programs as processes (resource containers) made of threads (schedulable tasks), decides which task runs where (scheduling), and notifies processes asynchronously with signals.',
    why:
      'Isolation and safety: a buggy program should not crash the machine or read another user’s memory. The CPU’s privilege levels make that enforceable; system calls are the narrow gate through which userspace asks for anything the kernel controls.',
    whereItFits: 'The kernel/userspace boundary — the most important interface on the system.',
    interactions: [
      { with: 'CPU', how: 'A syscall instruction switches to kernel mode at a fixed entry point; the kernel validates arguments and returns a result or -errno.' },
      { with: 'glibc', how: 'Wraps syscalls in functions (open, read, fork) and sets errno; some functions (printf) buffer and make fewer syscalls.' },
      { with: 'systemd', how: 'Starts processes for units and places them in cgroups; sends SIGTERM then SIGKILL on stop.' },
      { with: 'Namespaces', how: 'Give processes different views of PIDs, mounts and network — the basis of containers.' },
    ],
    explanation:
      'When you type ls in a shell:\n\n' +
      '1. The shell calls **fork()** (clone() under the hood). The child is a copy of the shell sharing memory copy-on-write.\n' +
      '2. The child calls **execve("/usr/bin/ls", …)**. The kernel replaces the program: new memory mappings, same PID, inherited file descriptors.\n' +
      '3. The new program runs, making syscalls such as openat, getdents64, write.\n' +
      '4. It calls **exit_group()**. The kernel frees its resources and notifies the parent with SIGCHLD.\n' +
      '5. The shell, blocked in **wait4()**, collects the exit status. Until then the child is a zombie.\n\n' +
      'A **thread** is another task sharing the process’s memory and file descriptors. Linux schedules threads, not processes. The **scheduler** picks runnable tasks per CPU, preempting them to share time fairly (normal tasks use the EEVDF-based fair class in current kernels), with real-time and deadline classes for special cases.\n\n' +
      '**Signals** interrupt a process’s normal flow: SIGTERM asks politely, SIGKILL cannot be caught, SIGSEGV reports an invalid memory access, SIGCHLD reports a child state change.',
    deeper:
      'On x86-64 the syscall number goes in rax and arguments in rdi, rsi, rdx, r10, r8, r9 (note r10 instead of rcx, because the syscall instruction clobbers rcx). Some calls such as clock_gettime are usually served from the vDSO without entering the kernel. Signal handlers run asynchronously, so they may only call async-signal-safe functions; a common pattern is to set a volatile sig_atomic_t flag, or use signalfd. Kernel threads (shown in brackets in ps) have no user address space.',
    example: 'Watch the system calls behind a trivial command.',
    exampleCode: "strace -f -o trace.log sh -c 'printf hello'\ngrep -E 'execve|write|exit' trace.log",
    diagnostics: ['ps-ef', 'pstree', 'proc-status', 'proc-fd', 'strace-f', 'strace-c', 'ps-threads', 'chrt'],
    misconception: {
      myth: 'Every C library function is a system call.',
      reality: 'Many library functions run entirely in userspace (strlen, qsort), some buffer and make occasional syscalls (printf → write), and a few are served by the vDSO. Only kernel entries are system calls.',
    },
    glossary: ['syscall', 'userspace', 'kernel-space', 'process', 'thread', 'pid', 'fork', 'execve', 'wait', 'zombie', 'signal', 'scheduler', 'context-switch'],
    related: ['virtual-memory', 'elf-linking', 'observability', 'containers'],
    diagramId: 'process-exec',
    resources: ['ostep', 'tlpi', 'man-syscalls', 'man-execve', 'man-signal', 'jvns-kernel-hacker'],
  },
  {
    id: 'virtual-memory',
    number: 4,
    title: 'Virtual memory, MMU, page tables, TLB, page faults, mmap, swap, page cache and OOM',
    layer: 'kernel',
    difficulty: 'intermediate',
    weeks: [3],
    definition:
      'Virtual memory gives every process its own address space. The kernel maintains page tables that the CPU’s MMU uses to translate virtual addresses to physical memory, caching translations in the TLB. Missing translations cause page faults that the kernel resolves by allocating, loading or sharing pages — or by delivering SIGSEGV.',
    why:
      'Isolation (one process cannot address another’s memory), convenience (every program can assume the same layout), efficiency (pages are allocated only when touched and shared when possible), and flexibility (files can be mapped as memory; cold pages can be swapped out).',
    whereItFits: 'Hardware (MMU, TLB) and kernel (mm subsystem), visible to userspace through mmap, brk and /proc.',
    interactions: [
      { with: 'MMU / TLB', how: 'Hardware walks the page tables the kernel built; the kernel flushes TLB entries when mappings change.' },
      { with: 'Dynamic loader', how: 'Maps shared libraries with mmap; their code pages are shared between processes via the page cache.' },
      { with: 'Filesystems', how: 'File-backed mappings and ordinary reads share the page cache.' },
      { with: 'cgroups / systemd-oomd', how: 'memory.max and pressure metrics limit and monitor memory per service or container.' },
    ],
    explanation:
      'A virtual address is a number in the process’s private address space. It does not name a RAM location until the kernel says so.\n\n' +
      '- **Page tables** map virtual pages (usually 4 KiB on x86-64) to physical frames with permissions (read, write, execute, user/kernel).\n' +
      '- **The MMU** translates every access. **The TLB** caches recent translations; a context switch to another process changes which page tables are active.\n' +
      '- **Demand paging:** mmap() or malloc() reserves address space, but physical pages are only allocated when first touched. The first touch causes a **minor page fault**. A fault that needs disk I/O (reading a file page or swap) is a **major page fault**.\n' +
      '- **Anonymous memory** (heap, stack) is zero-filled; **file-backed memory** (executables, libraries, mapped files) comes from the page cache.\n' +
      '- **Copy-on-write** lets fork() share pages until one side writes.\n' +
      '- When memory is scarce the kernel **reclaims** page cache, **swaps** anonymous pages (to zram by default on Fedora), and as a last resort the **OOM killer** picks a victim. systemd-oomd may act earlier based on pressure.',
    deeper:
      'Two processes can both use address 0x7f00_0000_1000 because each has its own page tables; the same virtual address maps to different physical frames — or, for a shared library’s read-only code, to the same frame. x86-64 typically uses four or five levels of page tables; huge pages (2 MiB/1 GiB) reduce TLB pressure. Linux overcommits by default (vm.overcommit_memory=0, heuristic), which is why allocation can succeed and a later touch triggers OOM. Kernel memory is managed separately by the page allocator (buddy system) and slab-family allocators (SLUB) for small objects; NUMA systems add per-node policies.',
    example: 'Allocate 64 MiB, then touch it page by page and watch RSS climb while VSZ stays constant.',
    exampleCode: './touchmem 64            # from the Week 3 lab\nps -o pid,vsz,rss,comm -p $(pgrep touchmem)',
    diagnostics: ['free', 'vmstat', 'meminfo', 'proc-maps', 'pmap', 'ps-rss', 'oomd'],
    misconception: {
      myth: '“Used” memory in free -h that is mostly buff/cache means the machine is out of RAM.',
      reality: 'The page cache uses idle RAM to speed up I/O and is reclaimable. Look at “available” and at pressure (PSI) rather than “free”.',
    },
    glossary: ['virtual-memory', 'mmu', 'tlb', 'page-table', 'page-fault', 'demand-paging', 'cow', 'mmap', 'page-cache', 'swap', 'overcommit', 'oom'],
    related: ['processes-syscalls', 'vfs-storage', 'elf-linking', 'containers'],
    diagramId: 'virtual-memory',
    resources: ['ostep', 'kernel-mm', 'man-mmap', 'man-proc', 'csapp'],
  },
  {
    id: 'vfs-storage',
    number: 5,
    title: 'VFS, inodes, filesystems, storage, device nodes, /proc, /sys and /dev',
    layer: 'kernel',
    difficulty: 'intermediate',
    weeks: [4],
    definition:
      'The Virtual Filesystem Switch (VFS) gives every filesystem — disk-based (Btrfs, XFS, ext4), network (NFS), or pseudo (/proc, /sys, tmpfs) — a common set of operations. Files are inodes; names are directory entries; open files are file descriptors. Block devices sit below disk filesystems; device nodes in /dev expose drivers as files.',
    why:
      'Programs should not care whether data lives on NVMe, a USB stick, RAM or the kernel’s own state. VFS lets one set of system calls (open, read, write, stat, mmap) work everywhere, while each filesystem implements the details.',
    whereItFits: 'Kernel, between system calls and the block layer/drivers.',
    interactions: [
      { with: 'Page cache', how: 'Most reads and writes go through cached pages; fsync forces data to storage.' },
      { with: 'Block layer', how: 'Filesystems submit I/O requests that the block layer schedules to device drivers; device-mapper adds LUKS and LVM.' },
      { with: 'udev', how: 'Creates symlinks and sets permissions on device nodes in /dev (a devtmpfs the kernel populates).' },
      { with: 'Mount namespaces', how: 'Different processes can see different mount trees — used by containers and systemd’s PrivateTmp=.' },
      { with: 'SELinux', how: 'File contexts are stored in extended attributes (security.selinux).' },
    ],
    explanation:
      '- An **inode** holds a file’s metadata and where its data is. A **directory** maps names to inodes. A **hard link** is another name for the same inode; a **symlink** is a small file containing a path.\n' +
      '- **Permissions** (owner/group/other bits, ACLs) are checked by the kernel at open() time — that is DAC. SELinux adds MAC checks.\n' +
      '- **Character devices** (terminals, /dev/null, input events) stream bytes; **block devices** (disks) support random access in blocks.\n' +
      '- **/proc** exposes processes and kernel state; **/sys** exposes the device model (buses, devices, drivers); **/dev** holds device nodes.\n' +
      '- Journaling filesystems (ext4, XFS) and copy-on-write filesystems (Btrfs) protect metadata consistency on crashes. Durability of your data still needs fsync().',
    deeper:
      'Kernel objects: a superblock per mounted filesystem, inodes, dentries (cached path components) and struct file (an open file description holding the offset and flags). Two descriptors created by dup() share one open file description and offset; two separate open() calls do not. That distinction matters for SCM_RIGHTS: the receiver gets a new descriptor to the same open file description.',
    example: 'Follow one file from name to inode to filesystem to device.',
    exampleCode: 'stat /etc/hostname\ndf -hT /etc/hostname\nfindmnt -T /etc/hostname\nlsblk -f',
    diagnostics: ['stat', 'ls-i', 'df', 'findmnt', 'lsblk-f', 'getfacl', 'ls-dev'],
    misconception: {
      myth: 'A file name is part of the file.',
      reality: 'Names live in directories and point to inodes. A file can have several names (hard links) or none (an open-but-deleted file still exists until the last descriptor closes).',
    },
    distroNotes: 'Fedora Workstation defaults to Btrfs; Fedora Server defaults to XFS on LVM. Other distributions commonly default to ext4.',
    glossary: ['vfs', 'inode', 'dentry', 'hard-link', 'fd', 'device-node', 'procfs', 'sysfs', 'page-cache'],
    related: ['virtual-memory', 'hardware-udev', 'selinux', 'containers'],
    diagramId: 'read-path',
    resources: ['ostep', 'kernel-vfs', 'man-proc', 'tlpi'],
  },
  {
    id: 'networking-ipc',
    number: 6,
    title: 'Networking, TCP/UDP, sockets, UNIX sockets and IPC',
    layer: 'kernel',
    difficulty: 'intermediate',
    weeks: [4, 7],
    definition:
      'The kernel implements the network stack (interfaces, routing, neighbour discovery, TCP, UDP) and exposes it through sockets. The same socket API also supports local IPC through UNIX domain sockets, alongside pipes, FIFOs, shared memory, message queues and signals.',
    why:
      'Programs need to talk — to other hosts and to each other on the same machine. Sockets give one programming model for both; UNIX sockets add local-only features such as peer credentials and passing open file descriptors.',
    whereItFits: 'Kernel networking and IPC, used by every service, D-Bus, Wayland, systemd and container networking.',
    interactions: [
      { with: 'D-Bus', how: 'Clients connect to the bus over a UNIX socket (e.g. /run/dbus/system_bus_socket).' },
      { with: 'Wayland', how: 'Clients connect to the compositor over $XDG_RUNTIME_DIR/$WAYLAND_DISPLAY and pass buffers as file descriptors.' },
      { with: 'systemd', how: 'Socket activation: systemd owns listening sockets and hands them to services.' },
      { with: 'Network namespaces', how: 'Containers get their own interfaces, routes and ports.' },
      { with: 'NetworkManager / systemd-resolved', how: 'Userspace configures addresses, routes and DNS that the kernel stack uses.' },
    ],
    explanation:
      'Server side: socket() → bind() an address → listen() → accept() a connection (a new socket per client). Client side: socket() → connect(). Then both use read/write or send/recv.\n\n' +
      '- **TCP** is a reliable ordered byte stream with connection setup and congestion control. **UDP** sends independent datagrams with no delivery guarantee.\n' +
      '- **Routing** chooses an interface and next hop per destination (ip route). **ARP/NDP** maps IP addresses to link-layer addresses.\n' +
      '- **DNS** resolution is userspace (glibc NSS, systemd-resolved on Fedora) — the kernel only sees the resulting packets.\n' +
      '- **UNIX domain sockets** use filesystem paths or abstract names, support SOCK_STREAM, SOCK_DGRAM and SOCK_SEQPACKET, can report the peer’s PID/UID/GID (SO_PEERCRED) and can pass file descriptors with **SCM_RIGHTS**.',
    deeper:
      'Passing a descriptor with SCM_RIGHTS transfers a reference to an already-open file description. The receiver can use it even if it lacks permission to open the path itself — the access check happened when the sender opened it. That is why FD passing is powerful for privilege separation (a privileged broker opens a device and hands it to an unprivileged process, as logind does for DRM and input devices) and why services must decide carefully what they hand out.',
    example: 'See which processes listen on which ports, and which UNIX sockets your session uses.',
    exampleCode: 'ss -tulpn\nss -xp | grep -E "bus|wayland" | head',
    diagnostics: ['ip-addr', 'ip-route', 'ss-tulpn', 'ss-x', 'getent', 'resolvectl', 'ip-netns'],
    misconception: {
      myth: 'DNS lookups are done by the kernel.',
      reality: 'Name resolution is a userspace library function (getaddrinfo via NSS). The kernel just carries the DNS packets — or none, if the answer comes from /etc/hosts or a cache.',
    },
    glossary: ['socket', 'unix-socket', 'scm-rights', 'fd', 'namespace'],
    related: ['dbus', 'graphics-wayland', 'systemd', 'containers'],
    diagramId: 'dbus',
    resources: ['tlpi', 'man-unix', 'tlpi-code', 'jvns-blog'],
  },
  {
    id: 'cpu-abi',
    number: 7,
    title: 'CPU architecture, ISA, registers, privilege levels, calling conventions and ABI',
    layer: 'hardware',
    difficulty: 'intermediate',
    weeks: [5],
    definition:
      'The instruction set architecture (ISA) defines what a CPU family executes: instructions, registers, memory model and privilege levels. A platform ABI builds on it, fixing how compiled code calls functions, lays out data, uses registers and the stack, and enters the kernel.',
    why:
      'Separately compiled code — your program, glibc, a plugin — must agree on where arguments go and which registers survive a call. Without a shared ABI, binaries from different compilers or builds could not link or call each other.',
    whereItFits: 'Hardware and build layers; the contract underneath every ELF binary.',
    interactions: [
      { with: 'Kernel', how: 'Uses privileged mode, page tables and interrupt vectors; defines the syscall ABI per architecture.' },
      { with: 'Compiler', how: 'Generates code following the psABI (System V AMD64 on x86-64 Linux, AAPCS64 on AArch64).' },
      { with: 'ELF', how: 'The e_machine field and relocation types are architecture-specific.' },
      { with: 'RPM / Mock', how: 'Packages are built per architecture (x86_64, aarch64, noarch); Mock targets a specific one.' },
    ],
    explanation:
      '- **Registers** are the CPU’s fastest storage. On x86-64: 16 general-purpose 64-bit registers (rax, rbx, …, r15), the instruction pointer rip and the stack pointer rsp.\n' +
      '- **Privilege levels:** user code runs in ring 3 (EL0 on AArch64); the kernel in ring 0 (EL1). Privileged instructions and kernel pages fault in user mode.\n' +
      '- **Calling convention (System V AMD64):** first six integer/pointer arguments in rdi, rsi, rdx, rcx, r8, r9; return value in rax; rbx, rbp, r12–r15 are callee-saved; the stack is 16-byte aligned at calls.\n' +
      '- **Stack frames** hold return addresses, saved registers and locals.\n' +
      '- **Interrupts and exceptions** transfer control to the kernel: hardware interrupts asynchronously, page faults and divide errors synchronously.',
    deeper:
      'Calling conventions are platform-specific: Windows x64 uses rcx, rdx, r8, r9 for the first arguments; AArch64 uses x0–x7. The Linux syscall ABI is also different from the function-call ABI (r10 replaces rcx). Fedora’s x86_64 packages target the x86-64 baseline defined for the release; check the Fedora change pages for any microarchitecture-level decisions before assuming specific CPU features.',
    example: 'Compile a two-argument function and read which registers carry the arguments.',
    exampleCode: 'printf "long add(long a,long b){return a+b;}\\n" > add.c\ngcc -O1 -c add.c && objdump -d --no-show-raw-insn add.o',
    diagnostics: ['objdump-d', 'readelf-h', 'file'],
    misconception: {
      myth: 'If two binaries are for x86-64, they are ABI-compatible.',
      reality: 'The ISA matches, but the OS ABI, C library, C++ library ABI, symbol versions and SONAMEs must also match. A Linux x86-64 binary does not run natively on Windows x86-64.',
    },
    glossary: ['isa', 'privilege-level', 'calling-convention', 'abi', 'interrupt', 'mmu'],
    related: ['elf-linking', 'api-abi', 'processes-syscalls'],
    diagramId: 'build-pipeline',
    resources: ['x86-64-psabi', 'csapp', 'godbolt-cppcon-2017'],
  },
  {
    id: 'elf-linking',
    number: 8,
    title: 'ELF, sections/segments, symbols, relocations, dynamic loader, glibc, shared libraries and SONAME',
    layer: 'userspace',
    difficulty: 'intermediate',
    weeks: [5, 11],
    definition:
      'ELF is the Linux format for executables, object files and shared libraries. Sections organise content for linkers; segments tell the kernel and dynamic loader what to map. The dynamic loader (ld.so) loads needed shared libraries by SONAME, resolves symbols, applies relocations and transfers control to the program.',
    why:
      'Separating build-time linking from run-time loading lets many programs share one copy of a library in memory and lets distributions update a library (say, a security fix in glibc) without rebuilding every program.',
    whereItFits: 'Userspace foundations, between the compiler/linker (build) and execve (kernel).',
    interactions: [
      { with: 'execve()', how: 'The kernel reads program headers, maps PT_LOAD segments and, if PT_INTERP is present, maps the loader and starts it.' },
      { with: 'glibc', how: 'Ships ld-linux-x86-64.so.2 and libc.so.6; its symbol versions (GLIBC_2.34…) set the minimum glibc a binary needs.' },
      { with: 'RPM', how: 'rpmbuild scans ELF files to generate Requires such as libglib-2.0.so.0()(64bit) and Provides for SONAMEs.' },
      { with: 'SELinux', how: 'Executable file types determine domain transitions; text relocations may be denied (execmod).' },
    ],
    explanation:
      '- **ELF header**: class (64-bit), type (EXEC, or DYN for position-independent executables — Fedora builds PIE by default), machine, entry point.\n' +
      '- **Program headers / segments**: PT_LOAD (map these bytes with these permissions), PT_INTERP (path of the loader), PT_DYNAMIC (the dynamic section), PT_GNU_STACK, PT_GNU_RELRO.\n' +
      '- **Sections**: .text (code), .rodata, .data, .bss, .symtab/.dynsym (symbols), .rela.* (relocations), .dynamic.\n' +
      '- **Dynamic section**: NEEDED entries (libraries by SONAME), SONAME (for a library), RUNPATH, flags.\n' +
      '- **Loading**: execve → kernel maps program + loader → loader reads NEEDED → searches RUNPATH, LD_LIBRARY_PATH, /etc/ld.so.cache, default dirs → maps libraries → relocates (eagerly with BIND_NOW, which Fedora uses for hardening) → runs constructors → jumps to _start → __libc_start_main → main.',
    deeper:
      'Symbol resolution follows a global scope in load order, so the first definition wins (interposition, which LD_PRELOAD exploits). Symbol versioning lets glibc export memcpy@GLIBC_2.2.5 and memcpy@@GLIBC_2.14 simultaneously. Static linking copies needed object code into the executable; Fedora discourages static linking of system libraries for security-update reasons, and fully static glibc programs have caveats (NSS, dlopen). ldd may run the loader on the target, so use readelf -d or objdump -p for untrusted binaries.',
    example: 'Inspect the Meson-built lsl-hello: NEEDED libraries, its own SONAME and the build-tree RUNPATH.',
    exampleCode: 'readelf -l build/lsl-hello | grep interpreter\nreadelf -d build/lsl-hello | grep -E "NEEDED|RUNPATH"\nreadelf -d build/libgreet.so.1.0.0 | grep SONAME\nLD_DEBUG=libs ./build/lsl-hello 2>&1 | head',
    diagnostics: ['file', 'readelf-h', 'readelf-l', 'readelf-S', 'readelf-d', 'nm-D', 'ldd', 'ld-debug', 'ldconfig-p'],
    misconception: {
      myth: 'The linker that builds the program also loads libraries when it runs.',
      reality: 'The static linker (ld) runs once at build time. The dynamic loader (ld.so) is a different program that runs at every start of a dynamically linked executable.',
    },
    glossary: ['elf', 'section', 'segment', 'symbol', 'relocation', 'dynamic-loader', 'shared-library', 'soname', 'symbol-versioning', 'runpath', 'libc'],
    related: ['api-abi', 'gcc-cpp', 'processes-syscalls', 'rpm'],
    diagramId: 'process-exec',
    resources: ['elf-gabi', 'man-elf', 'man-ldso', 'drepper-dsohowto', 'linkers-loaders', 'csapp'],
  },
  {
    id: 'runtimes',
    number: 9,
    title: 'Runtime taxonomy: C runtime, JVM, CPython, Node/V8 and container runtimes',
    layer: 'build',
    difficulty: 'intermediate',
    weeks: [5],
    definition:
      '“Runtime” names several different things: the C runtime (startup code plus libc), language runtimes that execute managed code (JVM, CPython, Node.js with V8), and container runtimes (runc, crun) that set up isolation and start a container’s process. All of them are ordinary userspace programs that rely on the kernel.',
    why:
      'Confusing them leads to wrong diagnoses — a “runtime error” in Java, a missing libc symbol and a crun failure have nothing in common except the word.',
    whereItFits: 'Build/runtime layer on top of userspace foundations; container runtimes sit in operations.',
    interactions: [
      { with: 'Kernel', how: 'JVM threads are kernel threads; the GC uses mmap/madvise; JITs need executable memory (which SELinux booleans like deny_execmem can affect).' },
      { with: 'glibc / ld.so', how: 'java, python3 and node are ELF executables loaded like any other; native extensions are shared libraries loaded with dlopen.' },
      { with: 'RPM', how: 'Runtimes and their extensions are packaged; Python extension modules depend on the Python ABI tag.' },
      { with: 'Container runtimes', how: 'runc/crun use namespaces, cgroups, seccomp and LSM labels, then execve the container entrypoint.' },
    ],
    explanation:
      '- **C runtime**: crt1.o/_start sets up the stack and calls __libc_start_main, which initialises libc and calls main. glibc provides syscall wrappers, malloc, stdio and threads (NPTL).\n' +
      '- **JVM**: loads .class bytecode, verifies it, interprets it, JIT-compiles hot methods, and manages a garbage-collected heap. JNI bridges to native libraries.\n' +
      '- **CPython**: compiles .py to bytecode and interprets it in a loop; extension modules are .so files built against the Python C API; the GIL (optional to disable in newer releases) serialises bytecode execution.\n' +
      '- **Node.js**: V8 JIT-compiles JavaScript; libuv provides the event loop over epoll and a thread pool for blocking work; native addons are shared libraries.\n' +
      '- **Container runtime**: an OCI runtime reads config.json, creates namespaces and cgroups, applies capabilities, seccomp and SELinux labels, pivots into the root filesystem and execs the entrypoint.',
    deeper:
      'Responsibilities split cleanly: the kernel schedules threads, manages memory and enforces security; the language runtime manages objects, bytecode and its own heap inside a process. A Java OutOfMemoryError is the JVM refusing to grow its heap; the kernel OOM killer is a different mechanism that kills the whole process.',
    example: 'Show that interpreters are ordinary ELF programs with shared-library dependencies.',
    exampleCode: 'readelf -d "$(readlink -f "$(command -v python3)")" | grep NEEDED\npython3 -c "import time; time.sleep(5)" & sleep 0.5\ngrep -c "\\.so" /proc/$!/maps   # count shared-object mappings',
    diagnostics: ['readelf-d', 'proc-maps', 'ps-threads', 'strace-f', 'podman-info'],
    misconception: {
      myth: 'A container runtime is like the JVM — a virtual machine your code runs inside.',
      reality: 'A container runtime only configures kernel isolation and then executes your process directly on the host kernel. There is no interpreter or separate kernel.',
    },
    glossary: ['runtime', 'libc', 'jit', 'oci-runtime', 'dynamic-loader'],
    related: ['elf-linking', 'containers', 'processes-syscalls'],
    resources: ['tlpi', 'oci-runtime-spec', 'csapp'],
  },
  {
    id: 'systemd',
    number: 10,
    title: 'systemd: PID 1, system/user managers, units, targets, dependencies, sockets, timers, journald, logind and cgroups',
    layer: 'integration',
    difficulty: 'intermediate',
    weeks: [6],
    definition:
      'systemd is Fedora’s init system and service manager. As PID 1 it starts and supervises system services described by unit files; a per-user instance (systemd --user) manages each logged-in user’s services. The project also includes journald (logging), logind (sessions and seats), udevd (devices) and other components. It is userspace software, not part of the kernel.',
    why:
      'Starting services in the right order, restarting them on failure, logging their output, limiting their resources and tracking every process they spawn are hard to do reliably with shell scripts. systemd uses kernel cgroups to track processes precisely and declarative units to express dependencies.',
    whereItFits: 'Integration layer: the first userspace process and the manager of most others.',
    interactions: [
      { with: 'Kernel cgroups v2', how: 'Every unit gets a cgroup; systemd sets CPU, memory, IO and PIDs limits through cgroup files.' },
      { with: 'D-Bus', how: 'systemctl talks to systemd over D-Bus; Type=dbus services and D-Bus activation hand off to units.' },
      { with: 'udev', how: 'Devices tagged “systemd” become .device units that other units can depend on.' },
      { with: 'PAM / logind', how: 'pam_systemd registers sessions with logind, which starts user@UID.service (the user manager).' },
      { with: 'SELinux', how: 'systemd runs as init_t and starts services that transition into their own domains.' },
    ],
    explanation:
      '- **Unit types:** service, socket, target, timer, path, mount, automount, device, swap, slice, scope.\n' +
      '- **Unit files** live in /usr/lib/systemd/system (from packages), /etc/systemd/system (admin overrides) and ~/.config/systemd/user (user units). **Drop-ins** (unit.d/*.conf, created with systemctl edit) override individual settings without copying the file.\n' +
      '- **Requirement dependencies** (Wants=, Requires=, BindsTo=, PartOf=) decide which units start together; **ordering** (After=, Before=) decides sequence. They are independent: you usually need both.\n' +
      '- **Targets** are synchronisation points (multi-user.target, graphical.target, default.target for user managers).\n' +
      '- **Socket activation:** systemd listens and starts the service on first connection. **Timers** replace cron jobs.\n' +
      '- **journald** stores structured logs; journalctl -u UNIT filters by unit.\n' +
      '- **logind** tracks sessions and seats; **slices** and **scopes** organise cgroups (system.slice, user.slice/user-1000.slice/session-N.scope).',
    deeper:
      'Service Type= matters: simple considers the service started immediately after fork; exec waits for execve to succeed; notify waits for sd_notify(READY=1); oneshot waits for exit; dbus waits for the bus name to appear; forking is for legacy daemons. systemd.exec sandboxing options (ProtectSystem=strict, ProtectHome=, PrivateTmp=, NoNewPrivileges=, CapabilityBoundingSet=, SystemCallFilter=) apply namespace, capability and seccomp restrictions per service. User managers do not see system units, and a user service enabled with WantedBy=default.target starts when the user manager starts — at first login, or at boot with lingering enabled.',
    example: 'Read a real unit with its drop-ins and see its dependencies and cgroup.',
    exampleCode: 'systemctl cat NetworkManager\nsystemctl show NetworkManager -p Wants -p After -p ControlGroup\nsystemctl list-dependencies --after NetworkManager | head',
    diagnostics: ['sc-units', 'sc-status', 'sc-cat', 'sc-show', 'sc-deps', 'journal-u', 'sc-user', 'loginctl', 'cgls', 'sa-verify', 'sa-security'],
    misconception: {
      myth: 'Wants=foo.service makes my service start after foo.',
      reality: 'Wants= only pulls foo in. Without After=foo.service both may start in parallel. Ordering and requirement are separate settings.',
    },
    distroNotes: 'Not every distribution uses systemd: Alpine uses OpenRC, Void uses runit, Gentoo supports OpenRC and systemd. Unit options can vary between systemd versions; check `man systemd.service` on your machine.',
    glossary: ['systemd', 'pid1', 'unit', 'target', 'wants-after', 'slice', 'journald', 'logind', 'socket-activation', 'cgroup'],
    related: ['dbus', 'containers', 'graphics-wayland', 'hardware-udev'],
    diagramId: 'desktop-session',
    resources: ['systemd-man', 'systemd-unit', 'systemd-service', 'systemd-exec', 'systemd-socket', 'kernel-cgroup-v2'],
  },
  {
    id: 'dbus',
    number: 11,
    title: 'D-Bus: buses, names, objects, interfaces, methods, properties, signals, activation, policy and FD passing',
    layer: 'integration',
    difficulty: 'intermediate',
    weeks: [7],
    definition:
      'D-Bus is a message-bus IPC system. Processes connect to a bus over a UNIX socket and exchange typed messages — method calls, replies, errors and signals — addressed by bus name, object path, interface and member. Fedora runs dbus-broker as the bus implementation for both the system bus and each user’s session bus.',
    why:
      'Desktop and system services need a common, discoverable, typed way to call each other and broadcast events without every pair inventing a protocol. A bus also enables on-demand activation and gives services the caller’s credentials.',
    whereItFits: 'Integration layer, built on UNIX sockets in the kernel and integrated with systemd.',
    interactions: [
      { with: 'UNIX sockets', how: 'The transport. Credentials come from the kernel (SO_PEERCRED); file descriptors travel as SCM_RIGHTS.' },
      { with: 'systemd', how: 'D-Bus activation starts the systemd unit named in the service’s .service file (SystemdService=).' },
      { with: 'polkit', how: 'Privileged services on the system bus ask polkit whether the calling subject may perform an action.' },
      { with: 'Desktop', how: 'Portals, notifications, NetworkManager applets, fprintd and media players are D-Bus services.' },
    ],
    explanation:
      '- **Buses:** the **system bus** (one per machine) for system services; the **session bus** (one per user session) for desktop apps.\n' +
      '- **Bus names:** every connection gets a **unique name** like :1.42. Services can also own a **well-known name** like org.freedesktop.hostname1.\n' +
      '- **Objects** live at **object paths** like /org/freedesktop/hostname1. Each object implements **interfaces** containing **methods** (call → reply), **properties** (Get/Set via org.freedesktop.DBus.Properties) and **signals** (one-to-many broadcasts).\n' +
      '- **Introspection** (org.freedesktop.DBus.Introspectable) returns XML describing an object.\n' +
      '- **Activation:** sending to an unowned well-known name can start the service.\n' +
      '- **Policy:** bus configuration can restrict who may own names or send messages. That is coarse routing policy, not application authorization.\n' +
      '- **FD passing:** the h (UNIX_FD) type sends an open descriptor in a message, for example a file a portal opened on the app’s behalf.',
    deeper:
      'Messages carry a type signature (e.g. (sa{sv}) for a struct of string and dictionary). A method call is matched by destination, path, interface and member; if interface is omitted the service may guess, so tools usually supply it. Signals are delivered to connections with matching match rules. Because a well-known name can be owned by whoever the bus policy allows, a client should trust the service identity the bus enforces, while the service should authorise the caller by its credentials — often via polkit — rather than by the caller’s claims.',
    example: 'Map hostnamed: name → path → interface → property, and call a method on the bus itself.',
    exampleCode: 'busctl tree org.freedesktop.hostname1\nbusctl introspect org.freedesktop.hostname1 /org/freedesktop/hostname1\nbusctl get-property org.freedesktop.hostname1 /org/freedesktop/hostname1 org.freedesktop.hostname1 Hostname',
    diagnostics: ['busctl-sys', 'busctl-user', 'busctl-tree', 'busctl-introspect', 'busctl-get', 'busctl-call', 'busctl-monitor'],
    misconception: {
      myth: 'D-Bus decides whether a user is allowed to perform a privileged operation.',
      reality: 'D-Bus delivers messages and can restrict who may send to or own names. Whether a specific operation is allowed is decided by the service, typically by asking polkit.',
    },
    glossary: ['dbus', 'system-bus', 'bus-name', 'object-path', 'dbus-interface', 'dbus-activation', 'scm-rights'],
    related: ['polkit', 'systemd', 'networking-ipc', 'graphics-wayland', 'fingerprint'],
    diagramId: 'dbus',
    resources: ['dbus-spec', 'dbus-tutorial', 'busctl-man', 'sdbus-blog', 'man-unix'],
  },
  {
    id: 'polkit',
    number: 12,
    title: 'polkit: authority, subject, mechanism, action, authentication agent and rules',
    layer: 'integration',
    difficulty: 'intermediate',
    weeks: [7, 10],
    definition:
      'polkit is an authorization framework. A privileged mechanism (a system service) asks the polkit authority whether a subject (the calling process or session) may perform a named action. Rules and action defaults decide yes, no, or “authenticate first”, in which case an authentication agent in the user’s session asks for a password.',
    why:
      'Desktop apps run unprivileged but sometimes need a narrowly scoped privileged operation (set the hostname, mount a disk, add a printer). Running the whole app as root is unsafe; polkit lets a small privileged service grant just that operation, under centrally defined policy.',
    whereItFits: 'Integration/security layer, usually invoked over the system bus.',
    interactions: [
      { with: 'D-Bus', how: 'Mechanisms are usually D-Bus services; the subject is identified by its bus connection or PID + start time.' },
      { with: 'PAM', how: 'Authentication agents use PAM (via polkit-agent-helper-1) to verify the password when authentication is required.' },
      { with: 'logind', how: 'Rules often depend on whether the subject is in an active local session.' },
      { with: 'Desktop session', how: 'GNOME Shell includes an agent; minimal compositors need a separate agent such as hyprpolkitagent.' },
    ],
    explanation:
      '- **Action:** a named operation such as org.freedesktop.hostname1.set-static-hostname, declared in an XML .policy file under /usr/share/polkit-1/actions with default results for any, inactive and active sessions.\n' +
      '- **Results:** yes, no, auth_self, auth_admin, and *_keep variants that cache success briefly.\n' +
      '- **Rules:** JavaScript files in /etc/polkit-1/rules.d (admin) and /usr/share/polkit-1/rules.d (packages) can override defaults, e.g. allow members of a group.\n' +
      '- **Flow:** app → D-Bus call → mechanism → CheckAuthorization(subject, action) → authority evaluates rules → if auth needed, the session’s agent prompts → result → mechanism performs or refuses.',
    deeper:
      'The mechanism, not polkit, enforces the decision: polkit only answers. A mechanism that forgets to check, or checks the wrong subject (e.g. by PID without start time, a historical race), is a vulnerability. Write rules narrowly — match a specific action ID and group, and return polkit.Result.YES only when needed. pkcheck lets you ask the authority without performing the action.',
    example: 'See what a hostname change requires and ask polkit for a decision without changing anything.',
    exampleCode: 'pkaction --action-id org.freedesktop.hostname1.set-static-hostname --verbose\npkcheck --action-id org.freedesktop.hostname1.set-static-hostname --process $$; echo "exit status: $?"',
    diagnostics: ['pkaction-list', 'pkaction', 'pkcheck', 'busctl-sys'],
    misconception: {
      myth: 'polkit is an authentication framework like PAM.',
      reality: 'polkit decides authorization. When a decision requires proving identity, the authentication agent relies on PAM to authenticate the user.',
    },
    glossary: ['polkit', 'auth-agent', 'authn-authz', 'pam', 'dbus'],
    related: ['dbus', 'pam', 'graphics-wayland', 'selinux'],
    diagramId: 'authn-authz',
    resources: ['polkit-manual', 'polkit-8'],
  },
  {
    id: 'graphics-wayland',
    number: 13,
    title: 'Wayland, X11, compositors, desktop environments, display managers, XWayland, DRM/KMS, portals and Hyprland',
    layer: 'integration',
    difficulty: 'intermediate',
    weeks: [8],
    definition:
      'Wayland is a protocol between graphical clients and a compositor. The compositor is the display server: it owns outputs and input devices, composites client buffers and drives the display through DRM/KMS. A desktop environment adds an integrated set of services around a compositor; a display manager handles graphical login.',
    why:
      'X11’s architecture separated the X server, window manager and compositor, which added latency and made security isolation between clients hard (any client could read keystrokes or screen contents). Wayland merges display server and compositor and isolates clients by default, pushing privileged features into explicit protocols and portals.',
    whereItFits: 'Integration layer on top of kernel DRM/KMS, evdev and UNIX sockets.',
    interactions: [
      { with: 'Kernel DRM/KMS + Mesa', how: 'The compositor sets display modes and page-flips buffers; clients render with GPU drivers in Mesa.' },
      { with: 'libinput / evdev', how: 'The compositor reads input devices and routes events to the focused client.' },
      { with: 'logind', how: 'Grants the session access to DRM and input devices (via FD passing) and handles VT switching.' },
      { with: 'D-Bus / portals', how: 'Screenshots, screen sharing and file choosers go through xdg-desktop-portal with a compositor-specific backend.' },
      { with: 'systemd --user', how: 'Many session services (PipeWire, portals, notification daemons) run as user units.' },
    ],
    explanation:
      '- **X11:** clients talk to the X server; a separate window manager and compositor cooperate through the server. XWayland runs an X server as a Wayland client for legacy apps.\n' +
      '- **Wayland:** a client connects to $WAYLAND_DISPLAY, binds global objects (wl_compositor, xdg_wm_base, wl_seat), creates surfaces, attaches buffers (shared memory or GPU dmabuf, passed as file descriptors) and commits. The compositor sends events (configure, input, frame callbacks).\n' +
      '- **Compositor vs desktop environment:** Mutter (GNOME) and KWin (KDE) are compositors inside full desktop environments. **Hyprland** is a standalone tiling compositor: you add a bar, launcher, notification daemon, polkit agent, portal backend (xdg-desktop-portal-hyprland), idle daemon and screen locker yourself.\n' +
      '- **Display manager:** GDM or SDDM authenticates via PAM and starts the session; logind tracks it.',
    deeper:
      'Wayland is a protocol family: the core protocol plus extensions (stable, staging, and compositor-specific like wlroots or Hyprland protocols). Feature differences between compositors usually mean different protocol support. Because the compositor sees all input and output, features like global hotkeys, screen capture and input injection require explicit protocols or portals with user consent. Hyprland also exposes its own IPC over UNIX sockets (hyprctl).',
    example: 'Identify your session type and the user services that make up your desktop.',
    exampleCode: 'echo "$XDG_SESSION_TYPE $XDG_CURRENT_DESKTOP $WAYLAND_DISPLAY"\nloginctl session-status\nsystemctl --user list-units --type=service',
    diagnostics: ['loginctl-status', 'sc-user', 'sc-user-files', 'busctl-user', 'ss-x'],
    misconception: {
      myth: 'Every Wayland compositor is a desktop environment.',
      reality: 'A compositor can be minimal. Hyprland, Sway and river provide window management and compositing; the rest of the desktop is assembled from separate components.',
    },
    distroNotes: 'Fedora Workstation ships GNOME on Wayland. Hyprland is not part of the default install; on Fedora it is typically installed from community repositories, so versions and packaging differ from official Fedora packages.',
    glossary: ['wayland', 'compositor', 'desktop-environment', 'display-manager', 'xwayland', 'drm-kms', 'evdev', 'libinput', 'portal'],
    related: ['systemd', 'dbus', 'polkit', 'hardware-udev'],
    diagramId: 'desktop-session',
    resources: ['wayland-protocol', 'wayland-book', 'wayland-explorer', 'hyprland-wiki', 'xdg-portal', 'libinput-docs', 'kernel-drm-intro'],
  },
];
