# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

VS Code extension that allows users to save and restore groups of open editor tabs as named sessions. Sessions are persisted to VS Code workspace state and displayed in a custom sidebar tree view.

## Build Commands

- `npm run compile` - Type check and bundle with esbuild
- `npm run check-types` - TypeScript type checking only
- `npm run watch` - Development mode with auto-rebuild on file changes
- `npm run package` - Production build (minified, no sourcemaps)
- `npm run lint` - ESLint on TypeScript files

## Development Workflow

1. Press F5 in VS Code to launch Extension Development Host
2. Use `npm run watch` for continuous rebuilding during development
3. Reload the Extension Development Host window to test changes

## Architecture

**Entry Point:** `src/extension.ts` → bundled to `dist/extension.js`

**Core Components:**
- `extension.ts` - Activates extension, registers commands and tree view
- `sessionManager.ts` - Business logic for save/restore/delete/rename operations
- `sessionStorage.ts` - Persistence layer using VS Code workspace state
- `sessionTreeProvider.ts` - TreeDataProvider for sidebar UI
- `types.ts` - TypeScript interfaces (Session, SavedTab, StoredSessionData)

**Pattern:** SessionManager receives SessionStorage and SessionTreeProvider via constructor injection. Storage operations go through SessionStorage, UI updates through SessionTreeProvider.

**Storage Format:** Sessions stored in workspace state with structure `{ version: 1, sessions: { [id]: Session } }`

## Extension Commands

Commands are defined in `package.json` under `contributes.commands`:
- `sessionManager.saveSession` - Save current tabs as session
- `sessionManager.restoreSession` - Restore session tabs
- `sessionManager.deleteSession` - Delete session
- `sessionManager.renameSession` - Rename session
- `sessionManager.refreshSessions` - Refresh tree view
