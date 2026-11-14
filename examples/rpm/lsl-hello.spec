Name:           lsl-hello
Version:        1.0
Release:        2%{?dist}
Summary:        Tiny greeting program used in the Linux Systems Lab exercises
License:        MIT
URL:            https://example.invalid/lsl-hello
Source0:        %{name}-%{version}.tar.gz
# Change the greeting text; local change, not sent upstream.
Patch0:         lsl-hello-patched-greeting.patch

BuildRequires:  gcc
BuildRequires:  meson
BuildRequires:  pkgconfig(glib-2.0)

%description
A small C program and shared library (libgreet) used to practise
Meson builds, ELF inspection and RPM packaging.

%package        devel
Summary:        Development files for libgreet
Requires:       %{name}%{?_isa} = %{version}-%{release}

%description    devel
Header file and unversioned shared-library symlink for building
programs against libgreet.

%prep
%autosetup -p1

%build
%meson
%meson_build

%install
%meson_install

%check
%meson_test

%files
%license LICENSE
%{_bindir}/lsl-hello
%{_libdir}/libgreet.so.1{,.*}

%files devel
%{_includedir}/greet.h
%{_libdir}/libgreet.so

%changelog
* Fri Nov 13 2026 Linux Systems Lab learner <learner@example.invalid> - 1.0-2
- Apply local patch that changes the greeting text

* Fri Nov 13 2026 Linux Systems Lab learner <learner@example.invalid> - 1.0-1
- Initial package
