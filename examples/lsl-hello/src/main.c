#include <glib.h>
#include <stdio.h>
#include <string.h>
#include "greet.h"

int main(int argc, char **argv) {
    char msg[128];
    greet_format(msg, sizeof msg, argc > 1 ? argv[1] : g_get_user_name());
    printf("%s\n", msg);

    gchar *uptime = NULL;   /* read /proc/uptime via GLib to exercise a pkg-config dependency */
    if (g_file_get_contents("/proc/uptime", &uptime, NULL, NULL)) {
        printf("uptime (s): %.*s\n", (int)strcspn(uptime, " "), uptime);
        g_free(uptime);
    }
    return 0;
}
