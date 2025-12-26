import * as vscode from 'vscode';
import { Session, SessionStorageData } from './types';

const STORAGE_KEY = 'sessionManager.sessions';
const STORAGE_VERSION = 1;

export class SessionStorage {
  private context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  /**
   * Get all stored sessions sorted by most recently updated
   */
  async getAllSessions(): Promise<Session[]> {
    const storage = this.context.workspaceState.get<SessionStorageData>(STORAGE_KEY);

    if (!storage) {
      return [];
    }

    return Object.values(storage.sessions).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  }

  /**
   * Get a specific session by ID
   */
  async getSession(id: string): Promise<Session | undefined> {
    const storage = this.context.workspaceState.get<SessionStorageData>(STORAGE_KEY);

    if (!storage) {
      return undefined;
    }

    return storage.sessions[id];
  }

  /**
   * Save a new session or update existing
   */
  async saveSession(session: Session): Promise<void> {
    const storage = this.context.workspaceState.get<SessionStorageData>(STORAGE_KEY) ?? {
      version: STORAGE_VERSION,
      sessions: {}
    };

    storage.sessions[session.id] = session;

    await this.context.workspaceState.update(STORAGE_KEY, storage);
  }

  /**
   * Delete a session by ID
   */
  async deleteSession(id: string): Promise<boolean> {
    const storage = this.context.workspaceState.get<SessionStorageData>(STORAGE_KEY);

    if (!storage || !storage.sessions[id]) {
      return false;
    }

    delete storage.sessions[id];
    await this.context.workspaceState.update(STORAGE_KEY, storage);

    return true;
  }

  /**
   * Check if a session name already exists
   */
  async sessionNameExists(name: string): Promise<boolean> {
    const sessions = await this.getAllSessions();
    return sessions.some(s => s.name.toLowerCase() === name.toLowerCase());
  }
}
