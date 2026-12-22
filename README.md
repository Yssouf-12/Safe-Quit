# 🛡️ Safe Quit – Confirm Before Quitting VS Code

🇫🇷 [Version française](README.fr.md)

Ever closed VS Code by accident, aiming for **Ctrl+W** and hitting **Ctrl+Q** (or **Cmd+Q** on Mac)?
Terminals killed, dev servers stopped, debug session lost… **Safe Quit** asks for confirmation before closing.

<p align="center">
  <img src="images/demo.gif" alt="Safe Quit demo: pressing Cmd+Q shows a confirmation dialog instead of closing VS Code" width="600">
</p>

## Features

| Protected action | Linux | macOS | Windows | Default |
|---|---|---|---|---|
| Quit VS Code | `Ctrl+Q` | `Cmd+Q` | — (no native shortcut) | ✅ |
| Close window | `Ctrl+Shift+W` | `Cmd+Shift+W` | `Ctrl+Shift+W` | ✅ |
| Close window (no editor open) | `Ctrl+W` | `Cmd+W` | `Ctrl+W` | ✅ |
| Close folder | `Ctrl+K F` | `Cmd+K F` | `Ctrl+K F` | ❌ (optional) |

- **Two confirmation modes**
  - `dialog`: a modal "Quit / Cancel" dialog.
  - `doublePress`: press the shortcut twice, like in Chrome. When VS Code is going to ask by itself
    (`"window.confirmBeforeClose"` set to `"always"`, or `"keyboardOnly"`, the macOS default), Safe Quit
    lets VS Code's dialog handle "Quit" and "Close Window" so you are never asked twice.
- **Unsaved files warning**: the dialog tells you how many files have unsaved changes.
- **Status bar**: the 🛡️ `Safe Quit` icon shows whether protection is on; click it to turn it on or off.
- **Safe Terminal**: asks for confirmation before closing a terminal with a running process (dev server,
  build, watch…), whether from the trash icon, the *Kill Terminal* command or by closing the window.
  Safe Quit offers to turn it on in one click at startup; you can also run `Safe Quit: Protect Terminals`.
  It relies on VS Code's built-in settings `"terminal.integrated.confirmOnKill": "always"` and, if it was
  turned off, `"terminal.integrated.confirmOnExit": "hasChildProcesses"`.
- **English and French**: the extension follows your VS Code display language.

## Settings

```jsonc
{
  "safeQuit.enabled": true,             // Global protection
  "safeQuit.mode": "dialog",            // "dialog" | "doublePress"
  "safeQuit.doublePressDelay": 1500,    // ms, for doublePress mode
  "safeQuit.protect.quit": true,
  "safeQuit.protect.closeWindow": true,
  "safeQuit.protect.closeFolder": false,
  "safeQuit.showStatusBar": true
}
```

### Turning off VS Code's built-in confirmation

If you only want Safe Quit's confirmation, without VS Code's dialog, add this to your `settings.json`:

```jsonc
"window.confirmBeforeClose": "never"
```

If Safe Quit offers at startup to turn VS Code's confirmation on, click **Don't Ask Again**.

> ⚠️ **Trade-off:** Safe Quit only protects the keyboard shortcuts. With `"never"`, closing the window
> with the mouse (the window's close button, the *Quit* menu, the Dock or the taskbar) no longer asks
> for confirmation.

## Commands (Command Palette `Ctrl/Cmd+Shift+P`)

- `Safe Quit: Quit (with confirmation)`
- `Safe Quit: Close Window (with confirmation)`
- `Safe Quit: Close Folder (with confirmation)`
- `Safe Quit: Turn Protection On / Off`
- `Safe Quit: Turn On Confirmation for Mouse Closes`
- `Safe Quit: Protect Terminals (confirm before killing a process)`

## Installation

- **VS Code**: search for "Safe Quit" in the Extensions view, or install it from the
  [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=devtools-community.safe-quit).
- **Cursor, VSCodium, Windsurf**: install it from
  [Open VSX](https://open-vsx.org/extension/devtools-community/safe-quit).

### From source
```bash
git clone https://github.com/Yssouf-12/Safe-Quit.git safe-quit && cd safe-quit
npm install
npm run compile
npx @vscode/vsce package
```
To try it without installing: open the folder in VS Code and press **F5**.

## Known limitations

- The extension intercepts **keyboard shortcuts** and Command Palette commands. Closing **with the mouse**
  (File → Quit menu, window ✕ button, macOS Dock) or from the OS (**Alt+F4** on Windows/Linux) doesn't go
  through VS Code shortcuts: for those, the built-in setting `"window.confirmBeforeClose": "always"` is
  needed. **On first launch, Safe Quit offers to turn it on in one click** ("Turn On" button). You can also
  do it later with `Safe Quit: Turn On Confirmation for Mouse Closes`.
  Once this setting is on, Safe Quit lets the built-in dialog handle "Quit" and "Close Window", to avoid
  asking twice.
- On Windows, `Ctrl+Q` is not "Quit" (it opens *Quick Open View*), so it is left unchanged.
- Quitting while a terminal is running a process can show two dialogs: VS Code's "Are you sure you want
  to quit?" and then its terminal warning. Both come from VS Code itself, and an extension cannot tell
  whether a terminal is running a process, so Safe Quit cannot merge them.
- In **Cursor** and **Windsurf**, `Cmd/Ctrl+K` opens the AI inline edit, so the `Cmd/Ctrl+K F` shortcut
  ("Close folder") may never reach Safe Quit. Use the `Safe Quit: Close Folder (with confirmation)`
  command instead, or bind it to another shortcut:
  1. Open **Preferences → Keyboard Shortcuts** from the menu (the usual `Cmd/Ctrl+K Cmd/Ctrl+S` shortcut
     also starts with `Cmd/Ctrl+K`, so it may not work there).
  2. Search for `Safe Quit: Close Folder`.
  3. Double-click it and press the shortcut you want.

## Contributing

Pull requests are welcome! Ideas: more translations, a "Don't ask again this session" option.

### Adding a language
- Interface messages: copy `l10n/bundle.l10n.fr.json` to `l10n/bundle.l10n.<lang>.json` and translate the values.
- Command and setting names: copy `package.nls.fr.json` to `package.nls.<lang>.json`.

### Releasing a new version

Publishing is automated ([.github/workflows/publish.yml](.github/workflows/publish.yml)):
1. Update `version` in `package.json` and `CHANGELOG.md`, then commit.
2. Create and push the matching tag: `git tag vX.Y.Z && git push origin main vX.Y.Z`.

The workflow checks that the tag matches the version, publishes to Open VSX if the `OVSX_PAT` secret
exists, and attaches the `.vsix` to a GitHub Release. It also publishes to the VS Code Marketplace if the
`VSCE_PAT` secret exists; otherwise, upload the `.vsix` from the Release manually on the
[Marketplace publisher page](https://marketplace.visualstudio.com/manage/publishers/devtools-community).

## License

MIT
