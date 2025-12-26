import * as vscode from 'vscode';
import * as path from 'path';
import { Session, SavedTab } from './types';
import { SessionStorage } from './sessionStorage';

/**
 * Tree item representing a session or tab
 */
export class SessionTreeItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly sessionId: string,
    public readonly itemType: 'session' | 'tab',
    public readonly tabUri?: string
  ) {
    super(label, collapsibleState);

    this.contextValue = itemType;

    // Set icons based on item type
    if (itemType === 'session') {
      this.iconPath = new vscode.ThemeIcon('folder-library');
    } else if (itemType === 'tab') {
      this.iconPath = vscode.ThemeIcon.File;
      this.resourceUri = tabUri ? vscode.Uri.parse(tabUri) : undefined;
    }
  }
}

/**
 * TreeDataProvider for session list
 */
export class SessionTreeProvider implements vscode.TreeDataProvider<SessionTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<SessionTreeItem | undefined | null | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private storage: SessionStorage;
  private sessions: Session[] = [];

  constructor(storage: SessionStorage) {
    this.storage = storage;
  }

  /**
   * Refresh the tree view
   */
  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  /**
   * Get tree item for display
   */
  getTreeItem(element: SessionTreeItem): vscode.TreeItem {
    return element;
  }

  /**
   * Get children of tree item
   */
  async getChildren(element?: SessionTreeItem): Promise<SessionTreeItem[]> {
    // Root level - show all sessions
    if (!element) {
      this.sessions = await this.storage.getAllSessions();

      return this.sessions.map(session => {
        const tabCount = session.tabs.length;
        const date = new Date(session.updatedAt).toLocaleDateString();

        const item = new SessionTreeItem(
          session.name,
          vscode.TreeItemCollapsibleState.Collapsed,
          session.id,
          'session'
        );

        item.description = `${tabCount} tabs - ${date}`;
        item.tooltip = new vscode.MarkdownString(
          `**${session.name}**\n\n` +
          `- Tabs: ${tabCount}\n` +
          `- Created: ${new Date(session.createdAt).toLocaleString()}\n` +
          `- Updated: ${new Date(session.updatedAt).toLocaleString()}`
        );

        return item;
      });
    }

    // Session level - show tabs
    if (element.itemType === 'session') {
      const session = this.sessions.find(s => s.id === element.sessionId);

      if (!session) {
        return [];
      }

      return this.createTabItems(session.tabs, element.sessionId);
    }

    return [];
  }

  /**
   * Create tree items for tabs
   */
  private createTabItems(tabs: SavedTab[], sessionId: string): SessionTreeItem[] {
    return tabs.map(tab => {
      const uri = vscode.Uri.parse(tab.uri);
      const fileName = path.basename(uri.fsPath);
      const dirName = path.dirname(uri.fsPath);

      // Add pin indicator to label if pinned
      const displayLabel = tab.isPinned ? `📌 ${fileName}` : fileName;

      const item = new SessionTreeItem(
        displayLabel,
        vscode.TreeItemCollapsibleState.None,
        sessionId,
        'tab',
        tab.uri
      );

      item.description = this.shortenPath(dirName);
      item.tooltip = tab.uri;

      return item;
    });
  }

  /**
   * Shorten long paths for display
   */
  private shortenPath(dirPath: string): string {
    const maxLength = 40;

    if (dirPath.length <= maxLength) {
      return dirPath;
    }

    const parts = dirPath.split(path.sep);

    if (parts.length <= 2) {
      return '...' + dirPath.slice(-maxLength + 3);
    }

    return parts[0] + path.sep + '...' + path.sep + parts.slice(-2).join(path.sep);
  }
}
