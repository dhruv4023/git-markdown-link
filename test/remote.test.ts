import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGitHubRemote } from '../src/remote';

const odoo = { owner: 'odoo', name: 'odoo' };

for (const url of [
  'https://github.com/odoo/odoo.git',
  'https://github.com/odoo/odoo',
  'https://github.com/odoo/odoo/',
  'https://GitHub.com/odoo/odoo.git',
  'https://user:token@github.com/odoo/odoo.git',
  'git@github.com:odoo/odoo.git',
  'git@github.com:odoo/odoo',
  'github.com:odoo/odoo.git',
  'ssh://git@github.com/odoo/odoo.git',
  'ssh://git@ssh.github.com:443/odoo/odoo.git',
  'git://github.com/odoo/odoo.git',
]) {
  test(`parses ${url}`, () => assert.deepEqual(parseGitHubRemote(url), odoo));
}

test('keeps dots and dashes in names', () => {
  assert.deepEqual(parseGitHubRemote('git@github.com:my-org/site.github.io.git'), {
    owner: 'my-org',
    name: 'site.github.io',
  });
});

for (const url of [
  '',
  'https://gitlab.com/odoo/odoo.git',
  'git@bitbucket.org:odoo/odoo.git',
  'https://github.com.evil.com/odoo/odoo.git',
  'https://evil.com/github.com/odoo/odoo.git',
  'https://github.com/odoo',
  'https://github.com/a/b/c',
  '/srv/git/odoo.git',
  '../odoo.git',
]) {
  test(`rejects ${url || 'an empty URL'}`, () => assert.equal(parseGitHubRemote(url), undefined));
}
