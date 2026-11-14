#ifndef GREET_H
#define GREET_H
/* Public API of libgreet. Changing this signature is an API change;
 * changing the layout of types passed across it is an ABI change. */
int greet_format(char *buf, unsigned long len, const char *name);
#endif
