#!/bin/sh
set -eu

repo=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
root=$(mktemp -d "${TMPDIR:-$repo}/codex-quota-test.XXXXXXXX")
trap 'rm -rf -- "$root"' EXIT
mkdir -p "$root/home" "$root/bin" "$root/staging"

# Run the real installer with no inherited desktop session and only its file tools.
for cmd in dirname mkdir install cmp mktemp mv rm; do
  ln -s "$(command -v "$cmd")" "$root/bin/$cmd"
done
run_installer() {
  (cd -- "$root/staging" && env -i HOME="$root/home" PATH="$root/bin" "$@" /bin/sh "$repo/install.sh")
}

run_installer
cmp "$repo/plugin.js" "$root/home/.hermes/desktop-plugins/codex-quota/plugin.js"
printf '%s\n' 'PASS: fresh install uses the default plugin folder from any working directory'

custom="$root/custom home"
target="$custom/desktop-plugins/codex-quota/plugin.js"
run_installer HERMES_HOME="$custom"
cmp "$repo/plugin.js" "$target"
printf '%s\n' 'PASS: install honors HERMES_HOME, including spaces'

# A matching file must not be rewritten (hard link checks inode identity).
ln "$target" "$root/original-link"
run_installer HERMES_HOME="$custom"
test "$target" -ef "$root/original-link"
set -- "$target".bak.*
test ! -e "$1"
printf '%s\n' 'PASS: repeat install leaves the existing file and backups alone'

printf 'previous version\n' > "$root/old.js"
cp "$root/old.js" "$target"
run_installer HERMES_HOME="$custom"
cmp "$repo/plugin.js" "$target"
cmp "$root/old.js" "$root/original-link"
set -- "$target".bak.*
test "$#" -eq 1
cmp "$root/old.js" "$1"
printf '%s\n' 'PASS: update backs up the previous file and replaces it atomically'
