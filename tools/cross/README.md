# Building the native CLI

These scripts run on Ubuntu 24.04 x86-64 with Bash, build-essential, curl,
xz-utils and Ubuntu's package indexes (including universe and updates). No
system compiler changes are needed. Start in the repo root and use a fresh
directory outside the repo for the SDK.

## Toolchain

The archive digests below are from the [Blood v0.0.19 Linux x86-64 release](https://github.com/anomalyco/blood/releases/tag/v0.0.19)
and [Zig's download index](https://ziglang.org/download/index.json).
Keep Blood's bundled standard library next to the compiler.

```bash
set -e
repo="$PWD"
export MWB_SDK="$HOME/dev/madewithblood/toolchain"
mkdir -p "$MWB_SDK/cross"
cd "$MWB_SDK"
curl -fL https://github.com/anomalyco/blood/releases/download/v0.0.19/blood-0.0.19-linux-x86_64.tar.gz -o blood.tar.gz
echo '1ed9c1a22f26a5de04901a0cd2ac4e5dc86fc74dc1151231d30cc01f88a1b9c8  blood.tar.gz' | sha256sum -c -
tar -xf blood.tar.gz
apt download clang-18 libclang-cpp18 libclang-common-18-dev libllvm18 lld-18 \
             clang-20 libclang-cpp20 libclang-common-20-dev libllvm20 lld-20
for deb in *.deb; do dpkg-deb -x "$deb" clang; done
export PATH="$MWB_SDK/clang/usr/bin:$PATH"
export LD_LIBRARY_PATH="$MWB_SDK/clang/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"

cd cross
mkdir -p llvm
(cd llvm && apt download llvm-20 && dpkg-deb -x llvm-20_*.deb .)
apt download libc6-dev-arm64-cross libc6-arm64-cross libgcc-13-dev-arm64-cross \
             libgcc-s1-arm64-cross linux-libc-dev-arm64-cross
for deb in *.deb; do dpkg-deb -x "$deb" arm; done
curl -fL https://ziglang.org/download/0.15.2/zig-x86_64-linux-0.15.2.tar.xz -o zig.tar.xz
echo '02aa270f183da276e5b5920b1dac44a63f1a49e55050ebde3aecc9eb82f93239  zig.tar.xz' | sha256sum -c -
mkdir -p zig
tar -xf zig.tar.xz --strip-components=1 -C zig
zig/zig dlltool -m i386:x86-64 -d zig/lib/libc/mingw/lib-common/api-ms-win-core-synch-l1-2-0.def -l synch.lib
echo 'int _fltused=0x9875;' | clang-20 --target=x86_64-pc-windows-msvc -x c -c - -o flt.obj
```

## Compile

Blood generates the LLVM IR for each target. Clang compiles it and links
static Linux binaries. Zig supplies the macOS and Windows link environments.
Windows uses Blood's MSVC ABI with MinGW's CRT, a Windows synchronization
import library and the MSVC floating-point ABI marker above.
For Intel Macs the build combines the LLVM modules before compilation to
avoid cross-module relocation errors. Clang uses a macOS 15 target triple.
Zig sets a minimum version of 13.0 in both Mach-O headers.

```bash
cd "$repo/cli"
chmod +x ../tools/cross/{build,cc}.sh
mkdir -p bin
for target in linux-x64 linux-arm64 macos-arm64 macos-x64; do
  ../tools/cross/build.sh "$target" -o "$PWD/bin/mwb-$target"
done
../tools/cross/build.sh windows-x64 -o "$PWD/bin/mwb-windows-x64.exe"
file bin/mwb-*
cat benchmark.blood listing.blood main.blood package.blood preview.blood race.blood transport.blood \
  bin/mwb-{linux-arm64,linux-x64,macos-arm64,macos-x64,windows-x64.exe} \
  | sha256sum | cut -d' ' -f1 > build.sha256
```

Check each binary on its target OS before release. On Linux x86-64 you can
also run the static arm64 binary with `qemu-aarch64 bin/mwb-linux-arm64`
from Ubuntu's `qemu-user` package. Cross-linking alone cannot verify macOS
or Windows runtime behavior.
