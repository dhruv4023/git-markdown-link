import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildBlobUrl } from '../src/url';

const repo = { owner: 'odoo', name: 'odoo' };
const base = 'https://github.com/odoo/odoo/blob';

test('one line', () => {
  assert.equal(
    buildBlobUrl({ repo, ref: 'abc123', path: 'addons/a.xml', lines: { start: 25, end: 25 } }),
    `${base}/abc123/addons/a.xml#L25`,
  );
});

test('line range', () => {
  assert.equal(
    buildBlobUrl({ repo, ref: 'abc123', path: 'a.py', lines: { start: 25, end: 30 } }),
    `${base}/abc123/a.py#L25-L30`,
  );
});

test('no lines', () => {
  assert.equal(buildBlobUrl({ repo, ref: 'abc123', path: 'README.md' }), `${base}/abc123/README.md`);
});

test('rendered files use the plain view for line anchors', () => {
  assert.equal(
    buildBlobUrl({ repo, ref: 'abc123', path: 'README.md', lines: { start: 2, end: 2 } }),
    `${base}/abc123/README.md?plain=1#L2`,
  );
});

test('encodes the path and branch, but keeps slashes', () => {
  assert.equal(
    buildBlobUrl({ repo, ref: 'fix/issue#1', path: 'a b/(é)?.ts' }),
    `${base}/fix/issue%231/a%20b/%28%C3%A9%29%3F.ts`,
  );
});
