/* touchmem.c - allocate memory, then touch it one page at a time so you can
 * watch VSZ (virtual size) and RSS (resident set) diverge.
 * Usage: ./touchmem [MiB]   (default 64 MiB; keep it small on your host) */
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <unistd.h>

int main(int argc, char **argv) {
    size_t mib = argc > 1 ? strtoul(argv[1], NULL, 10) : 64;
    if (mib == 0 || mib > 512) { fprintf(stderr, "choose 1..512 MiB\n"); return 1; }
    size_t len = mib << 20, page = (size_t)sysconf(_SC_PAGESIZE);
    char *p = mmap(NULL, len, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) { perror("mmap"); return 1; }
    printf("pid %d mapped %zu MiB at %p; press Enter to start touching pages\n",
           (int)getpid(), mib, (void *)p);
    getchar();
    for (size_t off = 0; off < len; off += page) {
        p[off] = 1;                         /* first write -> page fault -> page allocated */
        if (off % (16u << 20) == 0) { printf("touched %zu MiB\n", off >> 20); fflush(stdout); sleep(1); }
    }
    printf("all pages touched; press Enter to exit\n");
    getchar();
    munmap(p, len);
    return 0;
}
