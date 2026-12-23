# Made with Blood CLI

[MIT license](https://github.com/Versatly/madewithblood-cli/blob/main/LICENSE) · [Submit in your browser](https://madewithblood.com/account) · [Releases](https://github.com/Versatly/madewithblood-cli/releases)

The MIT license covers this CLI and its build scripts, including the [v2.3.1 source](https://github.com/Versatly/madewithblood-cli/tree/v2.3.1). The web service is separate. You can publish and edit listings or submit benchmark results directly from your browser without installing the CLI.

Publish projects and race on [Made with Blood](https://madewithblood.com), an independent community directory. The CLI is written in Blood and uses system curl for HTTPS. The native binaries run without Node, npm or a Blood toolchain.

[Read the Blood source](https://github.com/Versatly/madewithblood-cli/tree/v2.3.1/cli) · [Review the build scripts](https://github.com/Versatly/madewithblood-cli/tree/v2.3.1/tools/cross) · [See the tests](https://github.com/Versatly/madewithblood-cli/blob/v2.3.1/cli/test.mjs)

## Download and verify

Choose one binary from [GitHub Releases v2.3.1](https://github.com/Versatly/madewithblood-cli/releases/tag/v2.3.1). Keep its original name until you verify it. No installer or administrator access is needed.

| Platform | File |
| --- | --- |
| macOS 15+ Apple silicon | mwb-macos-arm64 |
| macOS 15+ Intel | mwb-macos-x64 |
| Linux x86-64 | mwb-linux-x64 |
| Linux ARM64 | mwb-linux-arm64 |
| Windows x64 | mwb-windows-x64.exe |

Compare the full SHA-256 of your file with its entry in [SHA256SUMS at the release tag](https://github.com/Versatly/madewithblood-cli/blob/v2.3.1/SHA256SUMS). Stop if they differ. Run `sha256sum mwb-linux-x64` on Linux, `shasum -a 256 mwb-macos-arm64` on macOS or `Get-FileHash .\mwb-windows-x64.exe -Algorithm SHA256` in PowerShell, substituting the file you chose.

With a recent GitHub CLI, you can also check GitHub’s release attestation before installing. For example, on Linux x64 in a fresh directory:

```sh
gh release download v2.3.1 -R Versatly/madewithblood-cli -p mwb-linux-x64
gh release verify-asset v2.3.1 mwb-linux-x64 -R Versatly/madewithblood-cli
```

After verification, install the file as `mwb` in a directory on your PATH. On Linux or macOS, substitute the filename for your machine.

```sh
mkdir -p "$HOME/.local/bin"
install -m 755 mwb-linux-x64 "$HOME/.local/bin/mwb"
export PATH="$HOME/.local/bin:$PATH"
```

On Windows, rename the verified file to `mwb.exe` and move it into a folder on your user PATH. These downloads have no Apple notarization or Windows code signature. If your OS blocks a binary, you can review and compile the source instead.

## Build from source

With Blood 0.0.19 and a compatible C toolchain, build the tagged source for your host. See the [cross-compilation guide](https://github.com/Versatly/madewithblood-cli/blob/v2.3.1/tools/cross/README.md) for the release toolchains.

```sh
git clone --branch v2.3.1 --depth 1 https://github.com/Versatly/madewithblood-cli.git
cd madewithblood-cli/cli
blood check && blood test && blood build --release -o mwb-dev
./mwb-dev --help
```

Blood renders the preview document locally. The generated `cli/preview.blood` contains static assets. Run `node tools/embed-preview.mjs` at the repository root after changing styles, fonts, dialog controls or license notices. Building the checked-in Blood source requires no Node installation.

## Publish a listing

Run these commands inside your project directory.

```sh
mwb --help
mwb login
mwb init
mwb preview
mwb publish
```

Login opens [your account](https://madewithblood.com/account). Sign in with GitHub and generate a **Made with Blood CLI token**. Paste that token at the hidden prompt. Never paste a GitHub access token or password. The CLI checks the token before saving it in a plain text file under `~/.madewithblood` with mode 0600 on Unix. Windows relies on your user profile permissions.

`mwb init` prompts for project details and creates `mwb.json` without overwriting an existing file. To skip the prompts, pass the fields as options.

```sh
mwb init --name "Red Ink" --description "A formatter for Blood" --repo https://github.com/yourname/red-ink --tags cli,tools --readme README.md
```

## Updating your listing

Edit `mwb.json` and run `mwb publish` again. Keep the slug unchanged to replace the existing listing. A different slug registers a separate project.

```json
{
  "slug": "red-ink",
  "name": "Red Ink",
  "description": "A formatter for Blood",
  "repo": "https://github.com/yourname/red-ink",
  "demo": "https://example.org/",
  "tags": ["cli", "tools"],
  "readme": "README.md",
  "cover": "workspace.webp",
  "screenshots": ["before.png", "after.png"]
}
```

Review everything before publishing. The fields and referenced README contents become public. Demo, tags and README are optional. Use HTTPS URLs. The README must be a regular Markdown or text file in the current directory with up to 64,000 characters. No source archive or Git history is sent.

## Images and offline preview

Place the images beside `mwb.json`. Choose a cover that shows the project in use. The gallery follows the order of `screenshots`. To configure a new project in one command, use the following example with your own files.

```sh
mwb init --name "Red Ink" --description "A formatter for Blood" --repo https://github.com/yourname/red-ink --cover workspace.webp --screenshots before.png,after.png --readme README.md
mwb preview
```

Open `mwb-preview.html` in a browser. Blood has already rendered the page, including the Markdown and icon. JavaScript adds the interactive image viewer. It works offline without a token. It contains the original images, including any metadata, so keep it out of version control. To compare another revision, run `mwb preview --output revision.html`. Choose a new filename each time. Review the files before running `mwb publish`.

- Use PNG, JPEG or WebP stills. One cover and up to six screenshots can share 3,000,000 bytes total. A file used in both places counts once. Each image can be up to 8,192 pixels per side and 16,777,216 pixels in total.
- Use regular files in the current directory. Keep filenames to 120 ASCII letters, digits, dots, underscores or hyphens and avoid a leading dot. Subdirectories and symlinks are unsupported.
- The site applies orientation, removes metadata and converts uploads to WebP up to 2,048 pixels per side. The preview uses original files. Publication performs the full image checks.
- Blood supports a Markdown subset including headings, inline HTTPS links, flat lists, tables and fenced code. Reference-style links and some nested formatting appear as text. Reference a selected file with `![Before formatting](before.png)`. Other images show their alternative text. Raw HTML is displayed as text. Use a `.txt` file for a plain-text README.
- Since version 2.3.0, the CLI sends the full selection on each publish. To remove all images, remove both fields or set `"cover": ""` and `"screenshots": []`. Browser edits and older CLI versions preserve the current selection.

## Custom icons

Create `orbit.mwb` in the project directory. Add `--icon orbit.mwb` to init or set `"icon": "orbit.mwb"` in mwb.json. Run `mwb publish`. Your icon and drawing instructions become public. Omit the field to restore generated artwork.

```text
circle 48 40 32 red
circle 48 40 24 red
circle 48 40 16 red
dot 48 40 7 white
line 48 40 72 20 white
dot 72 20 4 white
```

Blood renders this small drawing language as SVG on the server. Each line ends with `red` or `white`. Use whole numbers, with (0,0) at the upper left and (96,80) at the lower right. Keep shapes inside the canvas. There are four commands.

- `circle x y radius color` draws a ring.
- `dot x y radius color` fills a circle.
- `line x1 y1 x2 y2 color` connects two points.
- `rect x y width height color` outlines a rectangle.

Limit drawings to 32 shapes and 1,024 ASCII bytes. Executable Blood, raw SVG, scripts and external URLs are unsupported. Check the drawing with `mwb preview` or paste its commands under **README and custom icon** in the web editor to see it update as you type.

## Benchmarks

Reinstall to get version 2.3.1. Choose a task with `mwb bench list` or [browse the boards](https://madewithblood.com/benchmarks). To compete, compile a standalone Blood function that accepts an input and returns its answer. In a fresh folder with Blood 0.0.19, clang-20 and wasm-ld-20 installed, try this example. Substitute `sum-squares` or `fibonacci` for `prime-count` to try the other tasks.

```sh
curl -fsS https://madewithblood.com/solvers/package.blood -o package.blood
curl -fsS https://madewithblood.com/solvers/prime-count.blood -o lib.blood
# Edit lib.blood to implement your solver
BLOOD_CC=clang-20 BLOOD_WASM_LD=wasm-ld-20 blood build . --target wasm32-unknown-unknown --emit cdylib --opt 3 -o solver.wasm
```

Copy solver.wasm to the directory containing your published project's mwb.json. The first command checks the file size and header locally. Only the second uploads the entire module for verification.

```sh
mwb bench prime-count --verify solver.wasm
mwb bench prime-count --verify solver.wasm --publish
mwb race prime-count --replay
```

Export `solve(i64) -> i64` with no imports or start section. Limits are 128 KiB for the module, 32 MiB linear memory and 12 seconds total. The runner checks 16 answers, including fresh inputs, and ranks the median elapsed time for five pairs of calls. Only your best verified result counts. Verification covers the answers and timing of the uploaded module. Its SHA-256 digest is public. Optional flags include `--commit`, `--notes` and `--proof`.

`mwb race BOARD` shows the top ten verified results and their gaps to first place. Add `--replay` for animated bars in a color terminal at least 84 columns by 14 rows. The animation scales speeds relative to the winner. Piped output stays static.

### Local reports

Run a trusted local executable after `--`. It runs with your user permissions.

```sh
mwb bench list
mwb bench prime-count -- ./sieve
mwb bench prime-count --publish --machine "Ryzen 7950X, Linux x64" --notes "Release, one thread" -- ./sieve
```

Without `--publish`, the run stays local and needs no login. To enter, run from the directory with your published project's `mwb.json` after `mwb login`. The CLI prints a share link. A later improvement keeps that link. Your project page lists the result automatically.

The CLI runs one warm-up and five measured processes, including startup. Each invocation has a 60-second limit. Exit successfully and print just the expected number for the largest input on starter boards. A failed run or wrong answer stops publication. All local times appear under Unverified and cannot win a rank.

### Bring your own workload

Choose a short slug with lowercase letters, digits and single hyphens. Give others an exact input, operation and expected output. The first published entry creates the board and fixes its task. Later entrants omit `--task`. On custom challenges, participants check correctness themselves.

```sh
mwb bench sort-1m --task "Sort integers 1000000 down to 1 into ascending order in memory. Print the first 10." --publish -- ./sort
mwb bench sort-1m --publish -- ./faster-sort
# Share a time from a separate benchmark harness, outside the rankings
mwb bench sort-1m --ms 12.34 --publish
```

Replace 12.34 with your actual measurement. Each project's latest manual report is separate from its ranked entry. An account can create 10 boards. A project can have 50 entries across boards, counting timed and manual entries separately.

Published local reports include the listing, board, samples and machine (defaults to OS and architecture). Optional public flags include `--machine` (120 characters), `--notes` (300), `--commit` (7–64 hex digits) and `--proof` (HTTPS link up to 500 characters). Local reports omit the command, arguments, raw output and executable. Run `mwb bench --help` for usage.

## Automation and logout

Supply `MWB_TOKEN` through your CI secret manager to publish without saving a credential. Alternatively pipe a site token into `mwb login --stdin` to save it locally. Avoid command-line token arguments and keep credentials out of your manifest. Run `mwb logout` to remove the local file. Unset any environment token separately and revoke unused credentials on your account page.

For local development run `blood check && blood test && blood build --release -o mwb-dev` with Blood v0.0.19. Set `TEST_MWB_BIN` to its absolute path and run `npm test` from this package. The tests start a temporary loopback API. Set `MWB_URL` to an HTTP loopback origin to target a local server. Local and production credentials are stored separately. Use only test tokens locally.
