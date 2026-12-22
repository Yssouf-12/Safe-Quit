# 🛡️ Safe Quit – Confirmation avant de quitter VS Code

🇬🇧 [English version](README.md)

Vous avez déjà fermé VS Code par accident en visant **Ctrl+W** et en tapant **Ctrl+Q** (ou **Cmd+Q** sur Mac) ?
Terminaux tués, serveurs de dev arrêtés, débogage perdu… **Safe Quit** demande une confirmation avant de fermer.

<p align="center">
  <img src="images/demo.gif" alt="Démo de Safe Quit : Cmd+Q affiche une confirmation au lieu de fermer VS Code" width="600">
</p>

## Fonctionnalités

| Action protégée                          | Linux          | macOS         | Windows                    | Par défaut     |
| ---------------------------------------- | -------------- | ------------- | -------------------------- | -------------- |
| Quitter VS Code                          | `Ctrl+Q`       | `Cmd+Q`       | — (pas de raccourci natif) | ✅             |
| Fermer la fenêtre                        | `Ctrl+Shift+W` | `Cmd+Shift+W` | `Ctrl+Shift+W`             | ✅             |
| Fermer la fenêtre (aucun éditeur ouvert) | `Ctrl+W`       | `Cmd+W`       | `Ctrl+W`                   | ✅             |
| Fermer le dossier                        | `Ctrl+K F`     | `Cmd+K F`     | `Ctrl+K F`                 | ❌ (optionnel) |

- **Deux modes de confirmation**
  - `dialog` : une boîte de dialogue modale « Quitter / Annuler ».
  - `doublePress` : appuyez deux fois sur le raccourci, comme dans Chrome. Quand VS Code va demander
    lui-même (`"window.confirmBeforeClose"` à `"always"`, ou à `"keyboardOnly"`, la valeur par défaut sur
    macOS), Safe Quit laisse la boîte de dialogue de VS Code gérer « Quitter » et « Fermer la fenêtre » :
    vous n'êtes jamais interrogé deux fois.
- **Alerte fichiers non enregistrés** : la boîte de dialogue indique combien de fichiers sont modifiés.
- **Barre d'état** : l'icône 🛡️ `Safe Quit` indique si la protection est active ; un clic l'active ou la désactive.
- **Safe Terminal** : confirmation avant de fermer un terminal où un processus tourne (serveur de dev, build,
  watch…), que ce soit avec l'icône poubelle, la commande _Kill Terminal_ ou en fermant la fenêtre.
  Safe Quit propose de l'activer en un clic au démarrage ; vous pouvez aussi lancer
  `Safe Quit: Protéger les terminaux`. Cela active les réglages natifs
  `"terminal.integrated.confirmOnKill": "always"` et, s'il était désactivé,
  `"terminal.integrated.confirmOnExit": "hasChildProcesses"`.
- **Français et anglais** : l'extension suit la langue d'affichage de VS Code.

## Paramètres

```jsonc
{
  "safeQuit.enabled": true, // Protection globale
  "safeQuit.mode": "dialog", // "dialog" | "doublePress"
  "safeQuit.doublePressDelay": 1500, // ms, pour le mode doublePress
  "safeQuit.protect.quit": true,
  "safeQuit.protect.closeWindow": true,
  "safeQuit.protect.closeFolder": false,
  "safeQuit.showStatusBar": true,
}
```

### Désactiver la confirmation native de VS Code

Si vous ne voulez que la confirmation de Safe Quit, sans la boîte de dialogue de VS Code, ajoutez ceci
à votre `settings.json` :

```jsonc
"window.confirmBeforeClose": "never"
```

Si Safe Quit vous propose au démarrage d'activer la confirmation de VS Code, cliquez sur
**Ne plus demander**.

> ⚠️ **Contrepartie :** Safe Quit ne protège que les raccourcis clavier. Avec `"never"`, fermer la
> fenêtre à la souris (le bouton de fermeture de la fenêtre, le menu _Quitter_, le Dock ou la barre des
> tâches) ne demande plus de confirmation.

## Commandes (palette `Ctrl/Cmd+Shift+P`)

- `Safe Quit: Quitter (avec confirmation)`
- `Safe Quit: Fermer la fenêtre (avec confirmation)`
- `Safe Quit: Fermer le dossier (avec confirmation)`
- `Safe Quit: Activer / désactiver la protection`
- `Safe Quit: Activer la confirmation pour les fermetures à la souris`
- `Safe Quit: Protéger les terminaux (confirmation avant de tuer un processus)`

## Installation

### Depuis le fichier `.vsix`

```bash
code --install-extension safe-quit-1.0.3.vsix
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
- Sous Windows, `Ctrl+Q` n'est pas « Quitter » (il ouvre _Quick Open View_), il n'est donc pas modifié.
- Quitter alors qu'un terminal exécute un processus peut afficher deux boîtes de dialogue : « Voulez-vous
  vraiment quitter ? » de VS Code, puis son avertissement sur les terminaux. Les deux viennent de VS Code,
  et une extension ne peut pas savoir si un processus tourne dans un terminal : Safe Quit ne peut pas les
  regrouper.
- Dans **Cursor** et **Windsurf**, `Cmd/Ctrl+K` ouvre l'édition par IA : le raccourci `Cmd/Ctrl+K F`
  (« Fermer le dossier ») risque de ne jamais atteindre Safe Quit. Utilisez plutôt la commande
  `Safe Quit: Fermer le dossier (avec confirmation)`, ou associez-la à un autre raccourci :
  1. Ouvrez **Préférences → Raccourcis clavier** depuis le menu (le raccourci habituel
     `Cmd/Ctrl+K Cmd/Ctrl+S` commence lui aussi par `Cmd/Ctrl+K` et risque de ne pas fonctionner).
  2. Recherchez `Safe Quit: Fermer le dossier`.
  3. Double-cliquez dessus et tapez le raccourci de votre choix.

## Contribuer

Les PR sont les bienvenues ! Idées : d'autres traductions, case « Ne plus demander pendant cette session ».

### Ajouter une langue

- Messages de l'interface : copiez `l10n/bundle.l10n.fr.json` en `l10n/bundle.l10n.<langue>.json` et traduisez les valeurs.
- Noms des commandes et des paramètres : copiez `package.nls.fr.json` en `package.nls.<langue>.json`.

### Publier une nouvelle version

La publication est automatique ([.github/workflows/publish.yml](.github/workflows/publish.yml)) :

1. Mettez à jour `version` dans `package.json` et le `CHANGELOG.md`, puis commitez.
2. Créez et poussez le tag correspondant : `git tag vX.Y.Z && git push origin main vX.Y.Z`.

Le workflow vérifie que le tag correspond à la version, publie sur Open VSX si le secret `OVSX_PAT` existe,
et joint le `.vsix` à une Release GitHub. Il publie aussi sur le VS Code Marketplace si le secret `VSCE_PAT`
existe ; sinon, envoyez à la main le `.vsix` de la Release sur la
[page éditeur du Marketplace](https://marketplace.visualstudio.com/manage/publishers/devtools-community).

## Licence

MIT
