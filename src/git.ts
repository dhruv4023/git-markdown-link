import type { Event, Uri } from 'vscode';

/**
 * The parts of the built-in Git extension API (version 1) that this extension uses.
 * Full definition: https://github.com/microsoft/vscode/blob/main/extensions/git/src/api/git.d.ts
 */
export interface GitExtension {
  readonly enabled: boolean;
  getAPI(version: 1): GitAPI;
}

export interface GitAPI {
  readonly state: 'uninitialized' | 'initialized';
  readonly onDidChangeState: Event<'uninitialized' | 'initialized'>;
  getRepository(uri: Uri): Repository | null;
}

export interface Repository {
  readonly rootUri: Uri;
  readonly state: RepositoryState;
  /** Rejects with gitErrorCode "UnknownPath" if the path does not exist in the given tree. */
  getObjectDetails(treeish: string, path: string): Promise<unknown>;
  status(): Promise<void>;
}

export interface RepositoryState {
  readonly HEAD: Branch | undefined;
  readonly remotes: readonly Remote[];
  readonly mergeChanges: readonly Change[];
  readonly indexChanges: readonly Change[];
  readonly workingTreeChanges: readonly Change[];
}

export interface Branch {
  /** Undefined when HEAD is detached. */
  readonly name?: string;
  readonly commit?: string;
  readonly upstream?: { readonly remote: string; readonly name: string };
  readonly ahead?: number;
}

export interface Remote {
  readonly name: string;
  readonly fetchUrl?: string;
  readonly pushUrl?: string;
}

export interface Change {
  readonly uri: Uri;
}
