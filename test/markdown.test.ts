import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeLinkText, markdownLink } from '../src/markdown';

test('matches the documented output', () => {
  const text = `<field name="timeout" widget="integer" options="{'type': 'number', 'step': 1000}" placeholder="3000" groups="base.group_no_one"/>`;
  const url =
    'https://github.com/odoo/odoo/blob/master/addons/point_of_sale/views/pos_printer_view.xml#L25';
  assert.equal(markdownLink(text, url), `[${text}](${url})`);
});

const cases: [name: string, input: string, expected: string][] = [
  ['brackets', 'a[0] = [1]', 'a\\[0\\] = \\[1\\]'],
  ['a nested link', '[x](y)', '\\[x\\](y)'],
  ['backslashes', 'a\\]\\', 'a\\\\\\]\\\\'],
  ['backticks', '`a[0]`', '\\`a\\[0\\]\\`'],
  ['emphasis', '*args, **kw ~~x~~', '\\*args, \\*\\*kw \\~\\~x\\~\\~'],
  ['underscores only outside words', '__init__ snake_case _x', '\\_\\_init\\_\\_ snake_case \\_x'],
  ['entities only', 'a && b &lt; &#10; &x', 'a && b \\&lt; \\&#10; &x'],
  ['autolinks', '<https://x.y> <xsl:if> <a href="b:c">', '\\<https://x.y> \\<xsl:if> <a href="b:c">'],
  ['surrounding whitespace', '\t  a  b ', '\t  a  b '],
  ['plain newlines', 'a\n    b\r\nc', 'a\n    b\r\nc'],
  ['blank lines', 'a\n\n  \nb', 'a&#10;&#10;  \nb'],
  ['lines that start a block', 'a\n# b\r\n  - c\n1. d\n<div>', 'a&#10;# b&#10;  - c&#10;1. d&#10;<div>'],
];

for (const [name, input, expected] of cases) {
  test(`escapes: ${name}`, () => assert.equal(escapeLinkText(input), expected));
}
