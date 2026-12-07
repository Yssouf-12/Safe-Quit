import * as vscode from 'vscode';

type Action = 'quit' | 'closeWindow' | 'closeFolder';

interface ActionInfo {
  /** Commande native de VS Code exécutée après confirmation */
  command: string;
  /** Question affichée dans la boîte de dialogue */
  question: string;
  /** Libellé du bouton de confirmation */
  confirmLabel: string;
  /** Raccourci affiché en mode double appui */
  shortcut: string;
}

const isMac = process.platform === 'darwin';
const mod = isMac ? 'Cmd' : 'Ctrl';

const ACTIONS: Record<Action, ActionInfo> = {
  quit: {
    command: 'workbench.action.quit',
    question: 'Voulez-vous vraiment quitter VS Code ?',
    confirmLabel: 'Quitter',
    shortcut: `${mod}+Q`,
  },
  closeWindow: {
    command: 'workbench.action.closeWindow',
    question: 'Voulez-vous vraiment fermer cette fenêtre ?',
    confirmLabel: 'Fermer la fenêtre',
    shortcut: `${mod}+W`,
  },
  closeFolder: {
    command: 'workbench.action.closeFolder',
    question: 'Voulez-vous vraiment fermer ce dossier / workspace ?',
    confirmLabel: 'Fermer le dossier',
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
    dirty > 0
      ? `⚠️ ${dirty} fichier(s) non enregistré(s).`
      : 'Astuce : vous pouvez passer en mode « double appui » dans les paramètres (safeQuit.mode).';

  const choice = await vscode.window.showWarningMessage(
    info.question,
    { modal: true, detail },
    info.confirmLabel
  );
  return choice === info.confirmLabel;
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
    `$(shield) Appuyez à nouveau sur ${info.shortcut} pour confirmer`,
    delay
  );
  return false;
}

function nativeConfirmIsAlways(): boolean {
  return vscode.workspace.getConfiguration('window').get<string>('confirmBeforeClose') === 'always';
}

async function guarded(action: Action): Promise<void> {
  const info = ACTIONS[action];

  if (!config().get<boolean>('enabled', true)) {
    await vscode.commands.executeCommand(info.command);
    return;
  }

  // Si la confirmation native est active, VS Code demande déjà avant de quitter
  // ou de fermer la fenêtre : on évite une double confirmation.
  if ((action === 'quit' || action === 'closeWindow') && nativeConfirmIsAlways()) {
    await vscode.commands.executeCommand(info.command);
    return;
  }

  const mode = config().get<string>('mode', 'dialog');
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
    ? 'Protection contre la fermeture accidentelle : ACTIVE (cliquer pour désactiver)'
    : 'Protection contre la fermeture accidentelle : INACTIVE (cliquer pour activer)';
  statusItem.show();
}

async function toggle(): Promise<void> {
  const enabled = config().get<boolean>('enabled', true);
  await config().update('enabled', !enabled, vscode.ConfigurationTarget.Global);
  vscode.window.showInformationMessage(
    `Safe Quit : protection ${!enabled ? 'activée 🛡️' : 'désactivée'}`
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
  question: string;
  /** Morceau de phrase utilisé quand plusieurs protections sont proposées ensemble */
  summary: string;
  /** Message affiché après activation */
  enabledMessage: string;
  /** Message affiché par la commande manuelle si c'est déjà actif */
  alreadyOnMessage: string;
  isOn(): boolean;
  enable(): Promise<void>;
}

const WINDOW_PROTECTION: NativeProtection = {
  doneKey: NATIVE_PROMPT_DONE_KEY,
  question:
    'Safe Quit protège les raccourcis clavier. Activer aussi la confirmation de VS Code pour les ' +
    'fermetures à la souris (menu Quitter, bouton ✕, Dock macOS, Alt+F4) ?',
  summary: 'les fermetures à la souris (menu Quitter, bouton ✕, Dock macOS, Alt+F4)',
  enabledMessage:
    'Safe Quit : confirmation activée aussi pour la souris (menu Quitter, bouton ✕, Dock, Alt+F4) 🛡️',
  alreadyOnMessage:
    'Safe Quit : la confirmation à la fermeture (window.confirmBeforeClose) est déjà activée.',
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
  question:
    'Safe Quit peut aussi protéger vos terminaux : VS Code demandera confirmation avant de fermer un ' +
    'terminal où un processus tourne (serveur de dev, build, watch…). Activer ?',
  summary: 'les terminaux où un processus tourne (serveur de dev, build…)',
  enabledMessage:
    'Safe Quit : terminaux protégés, une confirmation sera demandée avant de tuer un processus en cours 🛡️',
  alreadyOnMessage: 'Safe Quit : les terminaux sont déjà protégés.',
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
    vscode.window.showInformationMessage(only.alreadyOnMessage);
    return;
  }
  const pending = only
    ? [only]
    : NATIVE_PROTECTIONS.filter((p) => !p.isOn() && !context.globalState.get<boolean>(p.doneKey));
  if (pending.length === 0) {
    return;
  }

  const question =
    pending.length === 1
      ? pending[0].question
      : 'Safe Quit protège les raccourcis clavier. Activer aussi la confirmation de VS Code pour ' +
        pending.map((p) => p.summary).join(', et pour ') +
        ' ?';

  const enable = 'Activer';
  const later = 'Plus tard';
  const never = 'Ne plus demander';
  const choice = await vscode.window.showInformationMessage(question, enable, later, never);

  if (choice === enable) {
    for (const p of pending) {
      await p.enable();
      await context.globalState.update(p.doneKey, true);
    }
    vscode.window.showInformationMessage(
      pending.length === 1
        ? pending[0].enabledMessage
        : 'Safe Quit : protections activées pour la souris et pour les terminaux 🛡️'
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
    vscode.commands.registerCommand('safeQuit.quit', () => guarded('quit')),
    vscode.commands.registerCommand('safeQuit.closeWindow', () => guarded('closeWindow')),
    vscode.commands.registerCommand('safeQuit.closeFolder', () => guarded('closeFolder')),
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
