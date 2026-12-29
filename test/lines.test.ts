import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toLineRange } from '../src/lines';

function range(startLine: number, startChar: number, endLine: number, endChar: number) {
  return toLineRange({
    start: { line: startLine, character: startChar },
    end: { line: endLine, character: endChar },
  });
}

test('one line', () => assert.deepEqual(range(24, 4, 24, 10), { start: 25, end: 25 }));
test('several lines', () => assert.deepEqual(range(24, 4, 29, 1), { start: 25, end: 30 }));
test('a full line does not include the next one', () =>
  assert.deepEqual(range(24, 0, 25, 0), { start: 25, end: 25 }));
test('a selected blank line counts', () => assert.deepEqual(range(24, 3, 26, 0), { start: 25, end: 26 }));
