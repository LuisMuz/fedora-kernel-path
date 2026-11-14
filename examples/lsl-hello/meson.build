project('lsl-hello', 'c',
  version : '1.0',
  license : 'MIT',
  default_options : ['warning_level=3', 'c_std=c17'])

# A small shared library with an explicit SONAME version (libgreet.so.1)
greet_lib = shared_library('greet', 'src/greet.c',
  version : '1.0.0',        # file name: libgreet.so.1.0.0
  soversion : '1',          # SONAME:    libgreet.so.1
  install : true)

glib_dep = dependency('glib-2.0', version : '>= 2.70')  # discovered via pkg-config

install_headers('src/greet.h')

exe = executable('lsl-hello', 'src/main.c',
  link_with : greet_lib,
  dependencies : glib_dep,
  install : true)

test('greeting', executable('test-greet', 'tests/test_greet.c', link_with : greet_lib))
