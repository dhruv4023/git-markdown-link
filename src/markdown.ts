/**
 * Escape text so that it renders unchanged inside `[...]`.
 *
 * Only characters that Markdown would interpret are touched, so `snake_case` stays readable.
 * HTML-like tags are left as they are.
 */
export function escapeLinkText(text: string): string {
  return (
    text
      // Backticks are escaped because backslashes do not work inside code spans.
      .replace(/[\\[\]`*~]/g, '\\$&')
      // Underscores inside a word are literal.
      .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\_')
      // Entities such as &lt; would be decoded.
      .replace(/&(?=#?\w+;)/g, '\\&')
      // <https://x>, <a@b.c> and <xsl:template> are autolinks, and links cannot be nested.
      .replace(/<(?=[^\s<>]+[:@][^\s<>]*>)/g, '\\<')
      // A blank line, or a line that starts a list, heading, HTML block..., would end the link.
      // An encoded newline renders the same without starting a new source line.
      .replace(/\r?\n(?=[ \t]*(?:\r?\n|[#>+\-=<|:]|\d+[.)]))/g, '&#10;')
  );
}

export function markdownLink(text: string, url: string): string {
  return `[${escapeLinkText(text)}](${url})`;
}
