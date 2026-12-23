#!/usr/bin/env bash
# Blood feeds LLVM IR to Clang, then invokes this wrapper again to link.
set -euo pipefail
d="$MWB_SDK/cross"
if [[ $MWB_TARGET == linux-x64 ]]; then
  exec clang-18 -static "-fuse-ld=$MWB_SDK/clang/usr/bin/ld.lld-18" "$@"
fi
case " $* " in
  *' -c '*|*' --version '*|*' -v '*) exec clang-20 "$@" ;;
esac
if [[ $MWB_TARGET == linux-arm64 ]]; then
  sysroot="$d/arm"
  libc="$sysroot/usr/aarch64-linux-gnu/lib"
  gcc="$sysroot/usr/lib/gcc-cross/aarch64-linux-gnu/13"
  exec clang-20 "-fuse-ld=$MWB_SDK/clang/usr/bin/ld.lld-20" --sysroot="$sysroot" \
    --gcc-toolchain="$sysroot/usr" -L"$libc" -B"$libc" -B"$gcc" -L"$gcc" -static "$@"
fi
# Keep Blood's response file and output path. Zig selects its own target
# linker, CRT and platform flags rather than accepting Clang's MSVC switches.
args=()
for arg in "$@"; do
  case "$arg" in
    -Wl,*|--target=*|-fuse-ld=*|-fms-runtime-lib=*) ;;
    -lsynchronization|-llegacy_stdio_definitions|-lmsvcrt|-lucrt|-lvcruntime) ;;
    *) args+=("$arg") ;;
  esac
done
export ZIG_GLOBAL_CACHE_DIR="$d/cache" ZIG_LOCAL_CACHE_DIR="$d/local-cache"
case "$MWB_TARGET" in
  macos-arm64) exec "$d/zig/zig" cc -target aarch64-macos "${args[@]}" ;;
  windows-x64) exec "$d/zig/zig" cc -target x86_64-windows-gnu "${args[@]}" "$d/synch.lib" "$d/flt.obj" ;;
esac
