# 🛡️ Safe Quit – Confirmation avant de quitter VS Code

Vous avez déjà fermé VS Code par accident en visant **Ctrl+W** et en tapant **Ctrl+Q** (ou **Cmd+Q** sur Mac) ?
Terminaux tués, serveurs de dev arrêtés, débogage perdu… **Safe Quit** demande une confirmation avant de fermer.

## Fonctionnalités

| Action protégée | Linux | macOS | Windows | Par défaut |
|---|---|---|---|---|
| Quitter VS Code | `Ctrl+Q` | `Cmd+Q` | — (pas de raccourci natif) | ✅ |
| Fermer la fenêtre | `Ctrl+Shift+W` | `Cmd+Shift+W` | `Ctrl+Shift+W` | ✅ |
| Fermer la fenêtre (aucun éditeur ouvert) | `Ctrl+W` | `Cmd+W` | `Ctrl+W` | ✅ |
| Fermer le dossier | `Ctrl+K F` | `Cmd+K F` | `Ctrl+K F` | ❌ (optionnel) |

- **Deux modes de confirmation**
  - `dialog` : une boîte de dialogue modale « Quitter / Annuler ».
  - `doublePress` : appuyez deux fois sur le raccourci, comme dans Chrome.
- **Alerte fichiers non enregistrés** : la boîte de dialogue indique combien de fichiers sont modifiés.
- **Barre d'état** : l'icône 🛡️ `Safe Quit` indique si la protection est active ; un clic l'active ou la désactive.

## Paramètres

```jsonc
{
  "safeQuit.enabled": true,             // Protection globale
  "safeQuit.mode": "dialog",            // "dialog" | "doublePress"
  "safeQuit.doublePressDelay": 1500,    // ms, pour le mode doublePress
  "safeQuit.protect.quit": true,
  "safeQuit.protect.closeWindow": true,
  "safeQuit.protect.closeFolder": false,
  "safeQuit.showStatusBar": true
}
```

## Commandes (palette `Ctrl/Cmd+Shift+P`)

- `Safe Quit: Quitter (avec confirmation)`
- `Safe Quit: Fermer la fenêtre (avec confirmation)`
- `Safe Quit: Fermer le dossier (avec confirmation)`
- `Safe Quit: Activer / désactiver la protection`
- `Safe Quit: Activer la confirmation pour les fermetures à la souris`

## Installation

### Depuis le fichier `.vsix`
```bash
code --install-extension safe-quit-1.0.1.vsix
```
Ou dans VS Code : panneau Extensions → `…` → **Install from VSIX…**

### Depuis les sources
```bash
git clone https://github.com/Yssouf-12/Safe-Quit.git safe-quit && cd safe-quit
npm install
npm run compile
npx @vscode/vsce package
```
Pour tester sans installer : ouvrez le dossier dans VS Code et appuyez sur **F5**.

## Limites connues

- L'extension intercepte les **raccourcis clavier** et les commandes de la palette. Les fermetures faites
  **à la souris** (menu Fichier → Quitter, bouton ✕ de la fenêtre, Dock macOS) ou par l'OS (**Alt+F4** sous
  Windows/Linux) ne passent pas par les raccourcis de VS Code : pour celles-là, il faut le paramètre natif
  `"window.confirmBeforeClose": "always"`. **Au premier lancement, Safe Quit propose de l'activer en un clic**
  (bouton « Activer »). Vous pouvez aussi le faire plus tard avec la commande
  `Safe Quit: Activer la confirmation pour les fermetures à la souris`.
  Une fois ce réglage actif, Safe Quit laisse la boîte de dialogue native gérer « Quitter » et
  « Fermer la fenêtre », pour éviter une double confirmation.
- Sous Windows, `Ctrl+Q` n'est pas « Quitter » (il ouvre *Quick Open View*), il n'est donc pas modifié.

## Contribuer

Les PR sont les bienvenues ! Idées : traductions (l10n), case « Ne plus demander pendant cette session »,
protection du terminal intégré (`workbench.action.terminal.kill`).

## Licence

MIT
