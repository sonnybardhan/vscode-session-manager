/**
 * Represents a saved session containing tab information
 */
export interface Session {
  /** Unique identifier for the session */
  id: string;

  /** User-defined name for the session */
  name: string;

  /** Timestamp when the session was created */
  createdAt: number;

  /** Timestamp when the session was last updated */
  updatedAt: number;

  /** Array of saved tabs in this session */
  tabs: SavedTab[];
}

/**
 * Represents an individual saved tab
 */
export interface SavedTab {
  /** File URI as string */
  uri: string;

  /** View column (1, 2, 3, etc.) representing editor group position */
  viewColumn: number;

  /** Whether this tab was the active tab in its group */
  isActive: boolean;

  /** Whether the tab was pinned */
  isPinned: boolean;

  /** Whether the tab was in preview mode */
  isPreview: boolean;

  /** Type of tab input */
  inputType: TabInputType;
}

/**
 * Supported tab input types
 */
export type TabInputType =
  | 'text'      // Regular text file
  | 'notebook'  // Jupyter notebook
  | 'custom'    // Custom editor
  | 'unknown';  // Other types (will attempt generic open)

/**
 * Storage structure for all sessions
 */
export interface SessionStorageData {
  /** Version of the storage format for migrations */
  version: number;

  /** Map of session ID to session data */
  sessions: Record<string, Session>;
}
