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

async function enableNativeConfirm(): Promise<void> {
  await vscode.workspace
    .getConfiguration('window')
    .update('confirmBeforeClose', 'always', vscode.ConfigurationTarget.Global);
  vscode.window.showInformationMessage(
    'Safe Quit : confirmation activée aussi pour la souris (menu Quitter, bouton ✕, Dock, Alt+F4) 🛡️'
  );
}

/**
 * Au premier lancement, propose d'activer `window.confirmBeforeClose: "always"`,
 * qui couvre les fermetures que l'extension ne peut pas intercepter.
 * @param force afficher même si l'utilisateur a déjà répondu (commande manuelle)
 */
async function offerNativeConfirm(context: vscode.ExtensionContext, force = false): Promise<void> {
  if (nativeConfirmIsAlways()) {
    if (force) {
      vscode.window.showInformationMessage(
        'Safe Quit : la confirmation à la fermeture (window.confirmBeforeClose) est déjà activée.'
      );
    }
    return;
  }
  if (!force && context.globalState.get<boolean>(NATIVE_PROMPT_DONE_KEY)) {
    return;
  }

  const enable = 'Activer';
  const later = 'Plus tard';
  const never = 'Ne plus demander';
  const choice = await vscode.window.showInformationMessage(
    'Safe Quit protège les raccourcis clavier. Activer aussi la confirmation de VS Code pour les ' +
      'fermetures à la souris (menu Quitter, bouton ✕, Dock macOS, Alt+F4) ?',
    enable,
    later,
    never
  );

  if (choice === enable) {
    await enableNativeConfirm();
    await context.globalState.update(NATIVE_PROMPT_DONE_KEY, true);
  } else if (choice === never) {
    await context.globalState.update(NATIVE_PROMPT_DONE_KEY, true);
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
      offerNativeConfirm(context, true)
    ),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('safeQuit')) {
        updateStatusBar();
      }
    })
  );

  updateStatusBar();
  void offerNativeConfirm(context);
}

export function deactivate(): void {
  // rien à nettoyer : tout est dans context.subscriptions
}
