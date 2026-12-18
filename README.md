# Codex Quota for Hermes Desktop

The bottom-bar chip shows the percentage remaining in the tightest reported Codex subscription window using a bracketed, segmented terminal-style meter. Click it for individual limits and local reset times. It uses the focused profile on the active gateway; a different or unavailable gateway never supplies substitute numbers.

`plugin.js` is the entire runtime plugin. It requests the existing `model.options` quota data through Hermes; it doesn't handle credentials or call a provider directly. No build step or app modification.

## Install

On Linux or macOS, run `./install.sh` from the checkout. It installs into `${HERMES_HOME:-$HOME/.hermes}/desktop-plugins/codex-quota/` using the desktop app’s Hermes home. No `sudo` or download is needed. To update, pull the latest commit and rerun it. An unchanged plugin is left untouched; an update saves a `plugin.js.bak.*` next to the installed file before replacing it.

Hermes Desktop picks up the plugin automatically. If it doesn’t appear, run **Reload desktop plugins** from the command palette and check that the bottom status bar is visible. To disable it, turn off **Codex Quota** in Plugins, or hide just the chip from the bar’s right-click menu.

## Test

Run `sh test/install.sh` for the installer checks and `node --test` (Node 22.15+) for the plugin tests. No dependencies to install.
