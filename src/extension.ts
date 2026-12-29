import { realpath } from 'node:fs/promises';
import * as vscode from 'vscode';
import { UserError } from './errors';
import type { GitAPI, GitExtension } from './git';
import { toLineRange } from './lines';
import { locateFile, type FileLocation, type PermalinkTarget } from './location';
import { markdownLink } from './markdown';
import { buildBlobUrl } from './url';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('gitMarkdownLink.copySelection', () => run(copySelection)),
    vscode.commands.registerCommand('gitMarkdownLink.copyFile', () => run(copyFile)),
  );
}

async function run(command: (editor: vscode.TextEditor) => Promise<void>): Promise<void> {
  try {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      throw new UserError('Open a file first.');
    }
    await command(editor);
  } catch (error) {
    if (error instanceof UserError) {
      void vscode.window.showWarningMessage(error.message);
    } else {
      console.error('[git-markdown-link]', error);
      const reason = error instanceof Error ? error.message : String(error);
      void vscode.window.showErrorMessage(`Could not copy the GitHub link: ${reason}`);
    }
  }
}

async function copySelection({ document, selection }: vscode.TextEditor): Promise<void> {
  if (selection.isEmpty) {
    throw new UserError('Select some code first.');
  }
  // Read everything before the first await, so later edits cannot change it.
  const text = document.getText(selection);
  const lines = settings(document).get('includeLineRange', true) ? toLineRange(selection) : undefined;
  const unsaved = document.isDirty;
  const location = await locate(document);
  const warnings = pushWarnings(location);
  if (unsaved || location.modified) {
    warnings.push('The file has uncommitted changes, so the link may not match your selection.');
  }
  await copy(document, markdownLink(text, buildBlobUrl({ ...location, lines })), warnings);
}

async function copyFile({ document }: vscode.TextEditor): Promise<void> {
  const location = await locate(document);
  await copy(document, markdownLink(location.path, buildBlobUrl(location)), pushWarnings(location));
}

function pushWarnings({ pushed }: FileLocation): string[] {
  return pushed ? [] : ['The current commit may not be pushed, so the link may not work yet.'];
}

async function copy(document: vscode.TextDocument, link: string, warnings: string[]): Promise<void> {
  await vscode.env.clipboard.writeText(link);
  if (warnings.length) {
    void vscode.window.showWarningMessage(['GitHub link copied.', ...warnings].join(' '));
  } else if (settings(document).get('showConfirmation', true)) {
    void vscode.window.showInformationMessage('GitHub link copied.');
  }
}

async function locate(document: vscode.TextDocument): Promise<FileLocation> {
  if (document.uri.scheme !== 'file') {
    throw new UserError('Only files saved on disk can be linked.');
  }
  const target = settings(document).get<PermalinkTarget>('permalinkTarget', 'commit');
  const api = await gitApi();
  let file = document.uri;
  let repository = api.getRepository(file);
  if (!repository) {
    // The file may have been opened through a symlink, which the Git extension does not resolve.
    file = vscode.Uri.file(await realpath(file.fsPath));
    repository = api.getRepository(file);
  }
  if (!repository) {
    throw new UserError('This file is not in a Git repository that VS Code has open.');
  }
  return locateFile(repository, file.fsPath, target);
}

async function gitApi(): Promise<GitAPI> {
  const extension = vscode.extensions.getExtension<GitExtension>('vscode.git');
  const git = extension && (await extension.activate());
  if (!git?.enabled) {
    throw new UserError("VS Code's built-in Git extension is disabled.");
  }
  const api = git.getAPI(1);
  await whenInitialized(api);
  return api;
}

/** Git scans the workspace for repositories at startup. */
function whenInitialized(api: GitAPI): Promise<void> {
  if (api.state === 'initialized') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const listener = api.onDidChangeState((state) => {
      if (state === 'initialized') {
        listener.dispose();
        resolve();
      }
    });
  });
}

function settings(document: vscode.TextDocument): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration('gitMarkdownLink', document.uri);
}
