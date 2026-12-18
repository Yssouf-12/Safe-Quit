# Changelog

## Non publié
- README : animation de démonstration (`images/demo.gif`)
- Workflow de publication : l'envoi sur le Marketplace devient facultatif (secret `VSCE_PAT`)

## 1.0.4
- Mode « double appui » : plus de double confirmation quand VS Code demande déjà lui-même
  (`window.confirmBeforeClose` à `"keyboardOnly"`, valeur par défaut sur macOS)
- README : limites documentées (deux boîtes de dialogue en quittant avec un terminal actif,
  raccourci `Cmd/Ctrl+K F` dans Cursor et Windsurf)
- README : comment désactiver la confirmation native de VS Code (`"window.confirmBeforeClose": "never"`)
  et ce que l'on perd

## 1.0.3
- L'extension est disponible en anglais (langue par défaut) et en français : elle suit la langue
  d'affichage de VS Code
- README en anglais pour le Marketplace et Open VSX, version française dans `README.fr.md`
- Mots-clés du Marketplace enrichis (accidental, prevent, terminal, kill terminal…)

## 1.0.2
- **Safe Terminal** : confirmation avant de fermer un terminal où un processus tourne (serveur de dev,
  build…), proposée en un clic au démarrage (`terminal.integrated.confirmOnKill: "always"`)
- Nouvelle commande `Safe Quit: Protéger les terminaux`
- Les protections natives encore inactives sont proposées dans une seule notification
- Publication automatique sur le Marketplace (et Open VSX) à chaque tag de version

## 1.0.1
- Ajout de l'icône de l'extension

## 1.0.0
- Confirmation avant « Quitter » (Ctrl+Q Linux / Cmd+Q macOS)
- Confirmation avant « Fermer la fenêtre » (Ctrl/Cmd+Shift+W, Ctrl/Cmd+W sans éditeur ouvert)
- Confirmation optionnelle avant « Fermer le dossier » (Ctrl/Cmd+K F)
- Deux modes : boîte de dialogue ou double appui
- Avertissement si des fichiers ne sont pas enregistrés
- Indicateur dans la barre d'état, activable/désactivable en un clic
- Au premier lancement, proposition d'activer `window.confirmBeforeClose: "always"` (bouton « Activer »)
  pour couvrir aussi les fermetures à la souris et par l'OS
- Commande `Safe Quit: Activer la confirmation pour les fermetures à la souris`
- Pas de double confirmation quand le réglage natif est actif
