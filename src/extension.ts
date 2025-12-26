import * as vscode from 'vscode';
import { SessionManager } from './sessionManager';
import { SessionStorage } from './sessionStorage';
import { SessionTreeProvider } from './sessionTreeProvider';

export function activate(context: vscode.ExtensionContext) {
  // Initialize storage service
  const storage = new SessionStorage(context);

  // Initialize tree view provider
  const treeProvider = new SessionTreeProvider(storage);

  // Initialize session manager
  const sessionManager = new SessionManager(storage, treeProvider);

  // Register tree view
  const treeView = vscode.window.createTreeView('sessionManagerView', {
    treeDataProvider: treeProvider,
    showCollapseAll: true
  });

  // Register commands
  const commands = [
    vscode.commands.registerCommand(
      'sessionManager.saveSession',
      () => sessionManager.saveSession()
    ),
    vscode.commands.registerCommand(
      'sessionManager.restoreSession',
      (item) => sessionManager.restoreSession(item)
    ),
    vscode.commands.registerCommand(
      'sessionManager.deleteSession',
      (item) => sessionManager.deleteSession(item)
    ),
    vscode.commands.registerCommand(
      'sessionManager.renameSession',
      (item) => sessionManager.renameSession(item)
    ),
    vscode.commands.registerCommand(
      'sessionManager.refreshSessions',
      () => treeProvider.refresh()
    )
  ];

  // Add all disposables to subscriptions
  context.subscriptions.push(treeView, ...commands);

  console.log('Session Manager extension activated');
}

export function deactivate() {
  // Cleanup if needed
}
