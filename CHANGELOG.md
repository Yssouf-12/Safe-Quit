# Changelog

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
