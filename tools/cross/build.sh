#!/usr/bin/env bash
# Run from a Blood package directory with the target name and -o output.
set -euo pipefail
: "${MWB_SDK:?Set MWB_SDK to the toolchain directory described in tools/cross/README.md}"
MWB_SDK="$(cd "$MWB_SDK" && pwd)"
export MWB_SDK
export MWB_TARGET=${1:?Expected linux-x64, linux-arm64, macos-x64, macos-arm64 or windows-x64}
shift
case "$MWB_TARGET" in
  linux-x64)   triple=x86_64-unknown-linux-gnu ;;
  linux-arm64) triple=aarch64-unknown-linux-gnu ;;
  macos-arm64) triple=aarch64-apple-darwin ;;
  macos-x64)   triple=x86_64-apple-darwin ;;
  windows-x64) triple=x86_64-pc-windows-msvc ;;
  *) echo "Unknown target: $MWB_TARGET" >&2; exit 64 ;;
esac
export PATH="$MWB_SDK/clang/usr/bin:$PATH"
export LD_LIBRARY_PATH="$MWB_SDK/clang/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export BLOOD_CC="$(cd "$(dirname "$0")" && pwd)/cc.sh"
export TMPDIR="$MWB_SDK/cross/tmp"
mkdir -p "$TMPDIR"
if [[ $MWB_TARGET == macos-x64 ]]; then
  # Separate stdlib shards contain cross-module symbol differences that
  # Clang cannot express as Mach-O x86-64 relocations. Combine the IR first.
  if [[ $# != 2 || $1 != -o ]]; then echo 'Expected -o output' >&2; exit 64; fi
  d="$MWB_SDK/cross"
  work="$(mktemp -d)"
  trap 'rm -rf -- "$work"' EXIT
  export BLOOD_CC="$MWB_SDK/clang/usr/bin/clang-20"
  export ZIG_GLOBAL_CACHE_DIR="$d/cache" ZIG_LOCAL_CACHE_DIR="$d/local-cache"
  "$MWB_SDK/blood" build --target "$triple" --release --emit ir -o "$work/ir.ll"
  "$d/llvm/usr/bin/llvm-link-20" "$work/ir.ll/"*.ll -o "$work/cli.bc"
  clang-20 -O2 --target=x86_64-apple-macosx15.0 -c "$work/cli.bc" -o "$work/cli.o"
  "$d/zig/zig" cc -target x86_64-macos "$work/cli.o" -o "$2"
  exit 0
fi
exec "$MWB_SDK/blood" build --release --target "$triple" "$@"
