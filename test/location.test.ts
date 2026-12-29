import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Uri } from 'vscode';
import { UserError } from '../src/errors';
import type { Branch, Remote, Repository } from '../src/git';
import { locateFile, pickGitHubRemote } from '../src/location';

const uri = (fsPath: string) => ({ fsPath }) as Uri;
const origin: Remote = { name: 'origin', fetchUrl: 'git@github.com:odoo/odoo.git' };
const dev: Remote = { name: 'dev', fetchUrl: 'https://github.com/odoo-dev/odoo.git' };
const gitlab: Remote = { name: 'lab', fetchUrl: 'git@gitlab.com:odoo/odoo.git' };
const pushedHead: Branch = {
  name: 'local',
  commit: 'abc123',
  upstream: { remote: 'origin', name: 'master' },
  ahead: 0,
};

interface Options {
  head?: Branch;
  remotes?: Remote[];
  modified?: string[];
  objectError?: unknown;
}

function fakeRepository({ head = pushedHead, remotes = [origin], modified = [], objectError }: Options = {}): Repository {
  return {
    rootUri: uri('/repo'),
    state: {
      HEAD: head,
      remotes,
      mergeChanges: [],
      indexChanges: [],
      workingTreeChanges: modified.map((file) => ({ uri: uri(file) })),
    },
    getObjectDetails: async () => {
      if (objectError) {
        throw objectError;
      }
    },
    status: async () => {},
  };
}

test('locates a file at the current commit', async () => {
  assert.deepEqual(await locateFile(fakeRepository(), '/repo/a/b.py', 'commit'), {
    repo: { owner: 'odoo', name: 'odoo' },
    ref: 'abc123',
    path: 'a/b.py',
    modified: false,
    pushed: true,
  });
});

test('the branch target uses the remote branch name', async () => {
  assert.equal((await locateFile(fakeRepository(), '/repo/a.py', 'branch')).ref, 'master');
});

test('a detached HEAD falls back to the commit', async () => {
  const location = await locateFile(fakeRepository({ head: { commit: 'abc123' } }), '/repo/a.py', 'branch');
  assert.equal(location.ref, 'abc123');
});

test('reports unpushed commits and modified files', async () => {
  const repository = fakeRepository({ head: { ...pushedHead, ahead: 1 }, modified: ['/repo/a.py'] });
  const location = await locateFile(repository, '/repo/a.py', 'commit');
  assert.equal(location.pushed, false);
  assert.equal(location.modified, true);
});

const failures: [name: string, options: Options, message: RegExp][] = [
  ['no commits', { head: { name: 'main' } }, /no commits/],
  ['no remote', { remotes: [] }, /no remote/],
  ['unsupported remote', { remotes: [gitlab] }, /github\.com/],
  ['uncommitted file', { objectError: { gitErrorCode: 'UnknownPath' } }, /not in the current commit/],
];

for (const [name, options, message] of failures) {
  test(`fails with a clear message: ${name}`, () =>
    assert.rejects(
      locateFile(fakeRepository(options), '/repo/a.py', 'commit'),
      (error) => error instanceof UserError && message.test(error.message),
    ));
}

test('other Git errors are not hidden', () =>
  assert.rejects(locateFile(fakeRepository({ objectError: new Error('boom') }), '/repo/a.py', 'commit'), /boom/));

test('prefers the tracked remote, then origin, then any on GitHub', () => {
  assert.equal(pickGitHubRemote([origin, dev], 'dev')?.name, 'dev');
  assert.equal(pickGitHubRemote([dev, origin], 'lab')?.name, 'origin');
  assert.equal(pickGitHubRemote([gitlab, dev], undefined)?.name, 'dev');
  assert.equal(pickGitHubRemote([gitlab], 'lab'), undefined);
});
