/* fdpass.c - pass an open file descriptor between processes with SCM_RIGHTS.
 * The parent opens a file, then sends the *open descriptor* to the child over
 * a UNIX domain socketpair. The child never calls open() on the path. */
#define _GNU_SOURCE
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

static int send_fd(int sock, int fd) {
    char byte = 'F';                          /* must send at least one byte of data */
    struct iovec iov = { .iov_base = &byte, .iov_len = 1 };
    union { char buf[CMSG_SPACE(sizeof(int))]; struct cmsghdr align; } u;
    memset(&u, 0, sizeof u);
    struct msghdr msg = { .msg_iov = &iov, .msg_iovlen = 1,
                          .msg_control = u.buf, .msg_controllen = sizeof u.buf };
    struct cmsghdr *c = CMSG_FIRSTHDR(&msg);
    c->cmsg_level = SOL_SOCKET;
    c->cmsg_type = SCM_RIGHTS;                /* "the payload is file descriptors" */
    c->cmsg_len = CMSG_LEN(sizeof(int));
    memcpy(CMSG_DATA(c), &fd, sizeof(int));
    return sendmsg(sock, &msg, 0) == 1 ? 0 : -1;
}

static int recv_fd(int sock) {
    char byte;
    struct iovec iov = { .iov_base = &byte, .iov_len = 1 };
    union { char buf[CMSG_SPACE(sizeof(int))]; struct cmsghdr align; } u;
    struct msghdr msg = { .msg_iov = &iov, .msg_iovlen = 1,
                          .msg_control = u.buf, .msg_controllen = sizeof u.buf };
    if (recvmsg(sock, &msg, MSG_CMSG_CLOEXEC) <= 0) return -1;
    struct cmsghdr *c = CMSG_FIRSTHDR(&msg);
    if (!c || c->cmsg_level != SOL_SOCKET || c->cmsg_type != SCM_RIGHTS) return -1;
    int fd;
    memcpy(&fd, CMSG_DATA(c), sizeof(int));
    return fd;                                /* a NEW descriptor number in this process */
}

int main(int argc, char **argv) {
    const char *path = argc > 1 ? argv[1] : "/etc/os-release";
    int sv[2];
    if (socketpair(AF_UNIX, SOCK_STREAM, 0, sv) == -1) { perror("socketpair"); return 1; }

    pid_t pid = fork();
    if (pid == 0) {                           /* child: receiver */
        close(sv[0]);
        int fd = recv_fd(sv[1]);
        if (fd < 0) { perror("recv_fd"); _exit(1); }
        char buf[128];
        ssize_t n = read(fd, buf, sizeof buf - 1);
        if (n < 0) { perror("read"); _exit(1); }
        buf[n] = '\0';
        printf("child: got fd %d, first bytes:\n%.60s...\n", fd, buf);
        fflush(stdout);                       /* _exit() does not flush stdio */
        _exit(0);
    }
    close(sv[1]);                             /* parent: sender */
    int fd = open(path, O_RDONLY | O_CLOEXEC);
    if (fd < 0) { perror("open"); return 1; }
    printf("parent: opened %s as fd %d, sending it\n", path, fd);
    if (send_fd(sv[0], fd) == -1) { perror("sendmsg"); return 1; }
    close(fd);                                /* the child's copy stays valid */
    waitpid(pid, NULL, 0);
    return 0;
}
