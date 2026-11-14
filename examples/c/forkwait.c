#define _POSIX_C_SOURCE 200809L
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <unistd.h>

static volatile sig_atomic_t got_usr1 = 0;

static void on_usr1(int sig) { (void)sig; got_usr1 = 1; }

int main(void) {
    setvbuf(stdout, NULL, _IOLBF, 0);  /* line-buffer even when piped */
    struct sigaction sa = {0};
    sa.sa_handler = on_usr1;
    sigemptyset(&sa.sa_mask);
    if (sigaction(SIGUSR1, &sa, NULL) == -1) { perror("sigaction"); return 1; }

    printf("parent: pid=%d\n", (int)getpid());
    fflush(stdout);                 /* avoid duplicating buffered output in the child */

    pid_t child = fork();
    if (child == -1) { perror("fork"); return 1; }

    if (child == 0) {               /* child */
        printf("child: pid=%d parent=%d\n", (int)getpid(), (int)getppid());
        while (!got_usr1) pause();  /* wait until the parent signals us */
        printf("child: received SIGUSR1, exiting with status 7\n");
        _exit(7);
    }

    sleep(1);                       /* crude: give the child time to reach pause() */
    kill(child, SIGUSR1);
    int status;
    if (waitpid(child, &status, 0) == -1) { perror("waitpid"); return 1; }
    if (WIFEXITED(status))
        printf("parent: child %d exited with %d\n", (int)child, WEXITSTATUS(status));
    return 0;
}
