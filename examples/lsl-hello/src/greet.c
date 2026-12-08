#include <stdio.h>
#include "greet.h"

int greet_format(char *buf, unsigned long len, const char *name) {
    return snprintf(buf, len, "Hello, %s, from libgreet!", name ? name : "world");
}
