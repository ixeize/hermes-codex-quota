#!/bin/sh
set -eu

repo=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P)
source_file=$repo/plugin.js
plugin_dir=${HERMES_HOME:-${HOME:?Set HOME or HERMES_HOME}/.hermes}/desktop-plugins/codex-quota
target=$plugin_dir/plugin.js

if [ ! -f "$source_file" ]; then
  printf 'Missing %s. Run this script from a complete checkout.\n' "$source_file" >&2
  exit 1
fi

if [ -L "$plugin_dir" ] || [ -L "$target" ] || { [ -e "$target" ] && [ ! -f "$target" ]; }; then
  printf 'Refusing to overwrite an unexpected plugin path: %s\n' "$target" >&2
  exit 1
fi

if [ -f "$target" ]; then
  if cmp -s -- "$source_file" "$target"; then
    printf 'Codex Quota is already up to date: %s\n' "$target"
    exit 0
  elif [ "$?" -ne 1 ]; then
    printf 'Could not compare the existing plugin: %s\n' "$target" >&2
    exit 1
  fi
fi

mkdir -p -- "$plugin_dir"
staged=$(mktemp "$plugin_dir/.plugin.XXXXXXXX")
backup=
cleanup() {
  rm -f -- "$staged"
  if [ -n "$backup" ]; then rm -f -- "$backup"; fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
install -m 0644 -- "$source_file" "$staged"

if [ -f "$target" ]; then
  backup=$(mktemp "$target.bak.XXXXXXXX")
  install -m 0600 -- "$target" "$backup"
  printf 'Saved previous version: %s\n' "$backup"
  backup=
fi

mv -f -- "$staged" "$target"
printf 'Installed Codex Quota: %s\n' "$target"
