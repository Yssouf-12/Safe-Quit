import * as vscode from 'vscode';

// Tous les textes affichés passent par vscode.l10n.t : la chaîne anglaise sert de clé
// et de texte par défaut ; les traductions sont dans l10n/bundle.l10n.<langue>.json.
const t = vscode.l10n.t;

type Action = 'quit' | 'closeWindow' | 'closeFolder';

interface ActionInfo {
  /** Commande native de VS Code exécutée après confirmation */
  command: string;
  /** Question affichée dans la boîte de dialogue */
  question(): string;
  /** Libellé du bouton de confirmation */
  confirmLabel(): string;
  /** Raccourci affiché en mode double appui */
  shortcut: string;
}

const isMac = process.platform === 'darwin';
const mod = isMac ? 'Cmd' : 'Ctrl';

const ACTIONS: Record<Action, ActionInfo> = {
  quit: {
    command: 'workbench.action.quit',
    question: () => t('Do you really want to quit VS Code?'),
    confirmLabel: () => t('Quit'),
    shortcut: `${mod}+Q`,
  },
  closeWindow: {
    command: 'workbench.action.closeWindow',
    question: () => t('Do you really want to close this window?'),
    confirmLabel: () => t('Close Window'),
    shortcut: `${mod}+W`,
  },
  closeFolder: {
    command: 'workbench.action.closeFolder',
    question: () => t('Do you really want to close this folder / workspace?'),
    confirmLabel: () => t('Close Folder'),
    shortcut: `${mod}+K F`,
  },
};

/** Clé globalState : la proposition du réglage natif a déjà reçu une réponse définitive */
const NATIVE_PROMPT_DONE_KEY = 'safeQuit.nativeConfirmPromptDone';

const lastPress: Partial<Record<Action, number>> = {};
let statusItem: vscode.StatusBarItem | undefined;

function config() {
  return vscode.workspace.getConfiguration('safeQuit');
}

function dirtyCount(): number {
  return vscode.workspace.textDocuments.filter((d) => d.isDirty).length;
}

async function confirmWithDialog(info: ActionInfo): Promise<boolean> {
  const dirty = dirtyCount();
  const detail =
    dirty === 1
      ? t('⚠️ 1 unsaved file.')
      : dirty > 1
        ? t('⚠️ {0} unsaved files.', dirty)
        : t('Tip: you can switch to "double press" mode in the settings (safeQuit.mode).');

  const confirmLabel = info.confirmLabel();
  const choice = await vscode.window.showWarningMessage(
    info.question(),
    { modal: true, detail },
    confirmLabel
  );
  return choice === confirmLabel;
}

function confirmWithDoublePress(action: Action, info: ActionInfo): boolean {
  const delay = config().get<number>('doublePressDelay', 1500);
  const now = Date.now();
  const previous = lastPress[action] ?? 0;

  if (now - previous <= delay) {
    lastPress[action] = 0;
    return true;
  }

  lastPress[action] = now;
  vscode.window.setStatusBarMessage(
    '$(shield) ' + t('Press {0} again to confirm', info.shortcut),
    delay
  );
  return false;
}

function nativeConfirmIsAlways(): boolean {
  return vscode.workspace.getConfiguration('window').get<string>('confirmBeforeClose') === 'always';
}

/** Arguments passés par les raccourcis clavier (voir "args" dans package.json). */
interface GuardedArgs {
  viaKeyboard?: boolean;
}

/**
 * VS Code demandera-t-il lui-même confirmation quand on exécutera la commande native ?
 * D'après son code (workbench.action.quit et la fermeture de fenêtre) : oui si
 * window.confirmBeforeClose vaut "always", ou "keyboardOnly" pendant qu'une touche de
 * modification est enfoncée. « Fermer le dossier » n'est jamais confirmé par VS Code.
 */
function nativeWillAsk(action: Action, mode: string, viaKeyboard: boolean): boolean {
  if (action === 'closeFolder') {
    return false;
  }
  if (nativeConfirmIsAlways()) {
    return true;
  }
  // En mode double appui, le second appui exécute la commande alors que Cmd/Ctrl est
  // encore enfoncé : avec "keyboardOnly" (défaut sur macOS), VS Code redemande.
  // En mode dialogue, la touche est relâchée quand on clique : pas de seconde question.
  const setting = vscode.workspace.getConfiguration('window').get<string>('confirmBeforeClose');
  return setting === 'keyboardOnly' && viaKeyboard && mode === 'doublePress';
}

async function guarded(action: Action, args?: GuardedArgs): Promise<void> {
  const info = ACTIONS[action];

  if (!config().get<boolean>('enabled', true)) {
    await vscode.commands.executeCommand(info.command);
    return;
  }

  const mode = config().get<string>('mode', 'dialog');

  // Si VS Code va déjà demander confirmation, on ne demande pas une seconde fois.
  if (nativeWillAsk(action, mode, args?.viaKeyboard === true)) {
    await vscode.commands.executeCommand(info.command);
    return;
  }

  const ok =
    mode === 'doublePress'
      ? confirmWithDoublePress(action, info)
      : await confirmWithDialog(info);

  if (ok) {
    await vscode.commands.executeCommand(info.command);
  }
}

function updateStatusBar(): void {
  if (!statusItem) {
    return;
  }
  const cfg = config();
  if (!cfg.get<boolean>('showStatusBar', true)) {
    statusItem.hide();
    return;
  }
  const enabled = cfg.get<boolean>('enabled', true);
  statusItem.text = enabled ? '$(shield) Safe Quit' : '$(circle-slash) Safe Quit';
  statusItem.tooltip = enabled
    ? t('Protection against accidental closing: ON (click to turn off)')
    : t('Protection against accidental closing: OFF (click to turn on)');
  statusItem.show();
}

async function toggle(): Promise<void> {
  const enabled = config().get<boolean>('enabled', true);
  await config().update('enabled', !enabled, vscode.ConfigurationTarget.Global);
  vscode.window.showInformationMessage(
    !enabled ? t('Safe Quit: protection turned on 🛡️') : t('Safe Quit: protection turned off')
  );
}

/**
 * Réglage natif de VS Code que Safe Quit propose d'activer, pour couvrir ce que
 * l'extension ne peut pas intercepter elle-même (souris, OS, terminaux).
 */
interface NativeProtection {
  /** Clé globalState : l'utilisateur a déjà répondu « Activer » ou « Ne plus demander » */
  doneKey: string;
  /** Question posée quand c'est la seule protection proposée */
  question(): string;
  /** Message affiché après activation */
  enabledMessage(): string;
  /** Message affiché par la commande manuelle si c'est déjà actif */
  alreadyOnMessage(): string;
  isOn(): boolean;
  enable(): Promise<void>;
}

const WINDOW_PROTECTION: NativeProtection = {
  doneKey: NATIVE_PROMPT_DONE_KEY,
  question: () =>
    t(
      'Safe Quit protects keyboard shortcuts. Also turn on VS Code confirmation when closing with the mouse (Quit menu, ✕ button, macOS Dock, Alt+F4)?'
    ),
  enabledMessage: () =>
    t('Safe Quit: confirmation is now also on for the mouse (Quit menu, ✕ button, Dock, Alt+F4) 🛡️'),
  alreadyOnMessage: () =>
    t('Safe Quit: confirmation before closing (window.confirmBeforeClose) is already on.'),
  isOn: nativeConfirmIsAlways,
  enable: async () => {
    await vscode.workspace
      .getConfiguration('window')
      .update('confirmBeforeClose', 'always', vscode.ConfigurationTarget.Global);
  },
};

/**
 * Safe Terminal : VS Code sait déjà demander confirmation avant de tuer un terminal
 * où un processus tourne (serveur de dev, build, watch…), mais par défaut seulement
 * pour les terminaux ouverts dans l'éditeur. On l'active partout, ainsi qu'à la
 * fermeture de la fenêtre.
 */
const TERMINAL_PROTECTION: NativeProtection = {
  doneKey: 'safeQuit.terminalPromptDone',
  question: () =>
    t(
      'Safe Quit can also protect your terminals: VS Code will ask for confirmation before closing a terminal with a running process (dev server, build, watch…). Turn it on?'
    ),
  enabledMessage: () =>
    t('Safe Quit: terminals protected, you will be asked before killing a running process 🛡️'),
  alreadyOnMessage: () => t('Safe Quit: terminals are already protected.'),
  isOn: () => {
    const term = vscode.workspace.getConfiguration('terminal.integrated');
    return (
      term.get<string>('confirmOnKill') === 'always' && term.get<string>('confirmOnExit') !== 'never'
    );
  },
  enable: async () => {
    const term = vscode.workspace.getConfiguration('terminal.integrated');
    await term.update('confirmOnKill', 'always', vscode.ConfigurationTarget.Global);
    // Ne pas écraser un "always" choisi par l'utilisateur : seulement sortir de "never".
    if (term.get<string>('confirmOnExit') === 'never') {
      await term.update('confirmOnExit', 'hasChildProcesses', vscode.ConfigurationTarget.Global);
    }
  },
};

const NATIVE_PROTECTIONS = [WINDOW_PROTECTION, TERMINAL_PROTECTION];

/**
 * Propose, en une seule notification, d'activer les protections natives encore inactives.
 * Au démarrage, ne repropose pas celles auxquelles l'utilisateur a déjà répondu.
 * @param only commande manuelle : ne proposer que cette protection, même si déjà refusée
 */
async function offerNativeProtections(
  context: vscode.ExtensionContext,
  only?: NativeProtection
): Promise<void> {
  if (only?.isOn()) {
    vscode.window.showInformationMessage(only.alreadyOnMessage());
    return;
  }
  const pending = only
    ? [only]
    : NATIVE_PROTECTIONS.filter((p) => !p.isOn() && !context.globalState.get<boolean>(p.doneKey));
  if (pending.length === 0) {
    return;
  }

  // Phrase complète pour le cas groupé : assembler des morceaux se traduit mal.
  const question =
    pending.length === 1
      ? pending[0].question()
      : t(
          'Safe Quit protects keyboard shortcuts. Also turn on VS Code confirmation when closing with the mouse (Quit menu, ✕ button, macOS Dock, Alt+F4) and when closing a terminal with a running process (dev server, build…)?'
        );

  const enable = t('Turn On');
  const later = t('Later');
  const never = t("Don't Ask Again");
  const choice = await vscode.window.showInformationMessage(question, enable, later, never);

  if (choice === enable) {
    for (const p of pending) {
      await p.enable();
      await context.globalState.update(p.doneKey, true);
    }
    vscode.window.showInformationMessage(
      pending.length === 1
        ? pending[0].enabledMessage()
        : t('Safe Quit: protections turned on for the mouse and for terminals 🛡️')
    );
  } else if (choice === never) {
    for (const p of pending) {
      await context.globalState.update(p.doneKey, true);
    }
  }
  // « Plus tard » ou notification fermée : on reposera la question au prochain lancement.
}

export function activate(context: vscode.ExtensionContext): void {
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusItem.command = 'safeQuit.toggle';

  context.subscriptions.push(
    statusItem,
    vscode.commands.registerCommand('safeQuit.quit', (args?: GuardedArgs) => guarded('quit', args)),
    vscode.commands.registerCommand('safeQuit.closeWindow', (args?: GuardedArgs) =>
      guarded('closeWindow', args)
    ),
    vscode.commands.registerCommand('safeQuit.closeFolder', (args?: GuardedArgs) =>
      guarded('closeFolder', args)
    ),
    vscode.commands.registerCommand('safeQuit.toggle', toggle),
    vscode.commands.registerCommand('safeQuit.enableNativeConfirm', () =>
      offerNativeProtections(context, WINDOW_PROTECTION)
    ),
    vscode.commands.registerCommand('safeQuit.protectTerminals', () =>
      offerNativeProtections(context, TERMINAL_PROTECTION)
    ),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('safeQuit')) {
        updateStatusBar();
      }
    })
  );

  updateStatusBar();
  void offerNativeProtections(context);
}

export function deactivate(): void {
  // rien à nettoyer : tout est dans context.subscriptions
}
