import * as vscode from 'vscode';
import { v4 as uuidv4 } from 'uuid';
import { Session, SavedTab, TabInputType } from './types';
import { SessionStorage } from './sessionStorage';
import { SessionTreeProvider, SessionTreeItem } from './sessionTreeProvider';

export class SessionManager {
  private storage: SessionStorage;
  private treeProvider: SessionTreeProvider;

  constructor(storage: SessionStorage, treeProvider: SessionTreeProvider) {
    this.storage = storage;
    this.treeProvider = treeProvider;
  }

  /**
   * Save the current session
   */
  async saveSession(): Promise<void> {
    // Get session name from user
    const name = await vscode.window.showInputBox({
      prompt: 'Enter a name for this session',
      placeHolder: 'My Session',
      validateInput: async (value) => {
        if (!value || value.trim().length === 0) {
          return 'Session name cannot be empty';
        }
        if (await this.storage.sessionNameExists(value.trim())) {
          return 'A session with this name already exists';
        }
        return null;
      }
    });

    if (!name) {
      return; // User cancelled
    }

    // Extract current tabs
    const tabs = this.extractAllTabs();

    if (tabs.length === 0) {
      vscode.window.showWarningMessage('No tabs to save in the current session');
      return;
    }

    // Create session object
    const session: Session = {
      id: uuidv4(),
      name: name.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tabs
    };

    // Save to storage
    await this.storage.saveSession(session);

    // Refresh tree view
    this.treeProvider.refresh();

    vscode.window.showInformationMessage(
      `Session "${session.name}" saved with ${tabs.length} tab(s)`
    );
  }

  /**
   * Extract all tabs from current editor state using the Tab API
   */
  private extractAllTabs(): SavedTab[] {
    const savedTabs: SavedTab[] = [];
    const tabGroups = vscode.window.tabGroups.all;

    for (const group of tabGroups) {
      const viewColumn = group.viewColumn ?? vscode.ViewColumn.One;

      for (const tab of group.tabs) {
        const savedTab = this.extractTabInfo(tab, viewColumn);
        if (savedTab) {
          savedTabs.push(savedTab);
        }
      }
    }

    return savedTabs;
  }

  /**
   * Extract information from a single tab
   */
  private extractTabInfo(tab: vscode.Tab, viewColumn: number): SavedTab | null {
    const input = tab.input;

    // Handle TabInputText (regular files)
    if (input instanceof vscode.TabInputText) {
      return {
        uri: input.uri.toString(),
        viewColumn,
        isActive: tab.isActive,
        isPinned: tab.isPinned,
        isPreview: tab.isPreview,
        inputType: 'text'
      };
    }

    // Handle TabInputNotebook (Jupyter notebooks)
    if (input instanceof vscode.TabInputNotebook) {
      return {
        uri: input.uri.toString(),
        viewColumn,
        isActive: tab.isActive,
        isPinned: tab.isPinned,
        isPreview: tab.isPreview,
        inputType: 'notebook'
      };
    }

    // Handle TabInputCustom (custom editors)
    if (input instanceof vscode.TabInputCustom) {
      return {
        uri: input.uri.toString(),
        viewColumn,
        isActive: tab.isActive,
        isPinned: tab.isPinned,
        isPreview: tab.isPreview,
        inputType: 'custom'
      };
    }

    // Skip unsupported types (Terminal, Webview without URI, Diff, etc.)
    return null;
  }

  /**
   * Restore a saved session
   */
  async restoreSession(item: SessionTreeItem): Promise<void> {
    const session = await this.storage.getSession(item.sessionId);

    if (!session) {
      vscode.window.showErrorMessage('Session not found');
      return;
    }

    // Restore tabs (add to existing - don't close current tabs)
    let restoredCount = 0;
    let failedCount = 0;

    for (const tab of session.tabs) {
      try {
        await this.openTab(tab);
        restoredCount++;
      } catch (error) {
        console.error(`Failed to restore tab: ${tab.uri}`, error);
        failedCount++;
      }
    }

    // Update session timestamp
    session.updatedAt = Date.now();
    await this.storage.saveSession(session);

    // Show result
    if (failedCount > 0) {
      vscode.window.showWarningMessage(
        `Restored ${restoredCount} tab(s), ${failedCount} failed`
      );
    } else {
      vscode.window.showInformationMessage(
        `Session "${session.name}" restored (${restoredCount} tabs)`
      );
    }
  }

  /**
   * Open a single tab
   */
  private async openTab(tab: SavedTab): Promise<void> {
    const uri = vscode.Uri.parse(tab.uri);

    switch (tab.inputType) {
      case 'text':
        await vscode.window.showTextDocument(uri, {
          viewColumn: tab.viewColumn,
          preview: tab.isPreview,
          preserveFocus: !tab.isActive
        });
        break;

      case 'notebook':
        await vscode.commands.executeCommand(
          'vscode.openWith',
          uri,
          'jupyter-notebook',
          { viewColumn: tab.viewColumn }
        );
        break;

      case 'custom':
      case 'unknown':
      default:
        // Try generic open for custom/unknown types
        await vscode.commands.executeCommand('vscode.open', uri, {
          viewColumn: tab.viewColumn
        });
    }
  }

  /**
   * Delete a session
   */
  async deleteSession(item: SessionTreeItem): Promise<void> {
    const session = await this.storage.getSession(item.sessionId);

    if (!session) {
      vscode.window.showErrorMessage('Session not found');
      return;
    }

    // Confirm deletion
    const confirm = await vscode.window.showWarningMessage(
      `Delete session "${session.name}"?`,
      { modal: true },
      'Delete'
    );

    if (confirm !== 'Delete') {
      return;
    }

    await this.storage.deleteSession(session.id);
    this.treeProvider.refresh();

    vscode.window.showInformationMessage(`Session "${session.name}" deleted`);
  }

  /**
   * Rename a session
   */
  async renameSession(item: SessionTreeItem): Promise<void> {
    const session = await this.storage.getSession(item.sessionId);

    if (!session) {
      vscode.window.showErrorMessage('Session not found');
      return;
    }

    const newName = await vscode.window.showInputBox({
      prompt: 'Enter new name for the session',
      value: session.name,
      validateInput: async (value) => {
        if (!value || value.trim().length === 0) {
          return 'Session name cannot be empty';
        }
        if (value.trim() !== session.name &&
            await this.storage.sessionNameExists(value.trim())) {
          return 'A session with this name already exists';
        }
        return null;
      }
    });

    if (!newName || newName.trim() === session.name) {
      return;
    }

    session.name = newName.trim();
    session.updatedAt = Date.now();

    await this.storage.saveSession(session);
    this.treeProvider.refresh();

    vscode.window.showInformationMessage(`Session renamed to "${session.name}"`);
  }
}
