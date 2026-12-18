# Codex Quota for Hermes Desktop

The bottom-bar chip shows the percentage remaining in the tightest reported Codex subscription window using a bracketed, segmented terminal-style meter. Click it for individual limits and local reset times. It uses the focused profile on the active gateway; a different or unavailable gateway never supplies substitute numbers.

`plugin.js` is the entire runtime plugin. It requests the existing `model.options` quota data through Hermes; it doesn't handle credentials or call a provider directly. No build step or app modification.

## Install

Copy `plugin.js` into the `codex-quota` folder under the Hermes Desktop plugin directory. On a default Linux install, run these commands from the repository root:

```sh
mkdir -p ~/.hermes/desktop-plugins/codex-quota
cp plugin.js ~/.hermes/desktop-plugins/codex-quota/plugin.js
```

Hermes Desktop picks up the plugin automatically. If it doesn’t appear, run **Reload desktop plugins** from the command palette and check that the bottom status bar is visible. To disable it, turn off **Codex Quota** in Plugins, or hide just the chip from the bar’s right-click menu.

## Test

Run `node --test` (Node 22.15+). No dependencies to install.
