#include <string.h>
#include "../src/greet.h"

int main(void) {
    char buf[64];
    greet_format(buf, sizeof buf, "test");
    return strcmp(buf, "Hello, test, from libgreet!") == 0 ? 0 : 1;
}
