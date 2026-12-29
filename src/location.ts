import * as path from 'node:path';
import { UserError } from './errors';
import type { Branch, Remote, Repository } from './git';
import { parseGitHubRemote, type GitHubRepo } from './remote';

export type PermalinkTarget = 'commit' | 'branch';

export interface FileLocation {
  repo: GitHubRepo;
  ref: string;
  path: string;
  /** The file differs from the current commit, so line numbers may be off. */
  modified: boolean;
  /** The current commit is known to be on the remote. */
  pushed: boolean;
}

/** Find where a local file lives on GitHub. */
export async function locateFile(
  repository: Repository,
  filePath: string,
  target: PermalinkTarget,
): Promise<FileLocation> {
  if (!repository.state.HEAD) {
    await repository.status();
  }
  const { HEAD: head, remotes } = repository.state;
  if (!head?.commit) {
    throw new UserError('This repository has no commits yet.');
  }

  const remote = pickGitHubRemote(remotes, head.upstream?.remote);
  if (!remote) {
    throw new UserError(
      remotes.length ? 'No remote of this repository is on github.com.' : 'This repository has no remote.',
    );
  }

  const relativePath = repoRelativePath(repository.rootUri.fsPath, filePath);
  if (!(await existsInCommit(repository, head.commit, relativePath))) {
    throw new UserError(`${relativePath} is not in the current commit. Commit and push it first.`);
  }

  const upstream = head.upstream?.remote === remote.name ? head.upstream : undefined;
  return {
    repo: remote.repo,
    ref: pickRef(head, head.commit, target, upstream?.name),
    path: relativePath,
    modified: hasUncommittedChanges(repository, filePath),
    pushed: upstream !== undefined && !head.ahead,
  };
}

/** Prefer the remote that the branch tracks, then origin, then the first one on GitHub. */
export function pickGitHubRemote(
  remotes: readonly Remote[],
  upstreamName: string | undefined,
): { name: string; repo: GitHubRepo } | undefined {
  const candidates = remotes.flatMap(({ name, fetchUrl, pushUrl }) => {
    const repo = parseGitHubRemote(fetchUrl ?? '') ?? parseGitHubRemote(pushUrl ?? '');
    return repo ? [{ name, repo }] : [];
  });
  return (
    candidates.find(({ name }) => name === upstreamName) ??
    candidates.find(({ name }) => name === 'origin') ??
    candidates[0]
  );
}

function pickRef(head: Branch, commit: string, target: PermalinkTarget, upstreamBranch: string | undefined): string {
  // The remote branch can have another name than the local one. A detached HEAD has no branch.
  return target === 'branch' ? (upstreamBranch ?? head.name ?? commit) : commit;
}

function repoRelativePath(root: string, file: string): string {
  const relative = path.relative(root, file);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new UserError('This file is outside its Git repository.');
  }
  return relative.split(path.sep).join('/');
}

async function existsInCommit(repository: Repository, commit: string, file: string): Promise<boolean> {
  try {
    await repository.getObjectDetails(commit, file);
    return true;
  } catch (error) {
    if ((error as { gitErrorCode?: string }).gitErrorCode === 'UnknownPath') {
      return false;
    }
    throw error;
  }
}

function hasUncommittedChanges({ state }: Repository, filePath: string): boolean {
  return [state.mergeChanges, state.indexChanges, state.workingTreeChanges].some((changes) =>
    changes.some(({ uri }) => uri.fsPath === filePath),
  );
}
