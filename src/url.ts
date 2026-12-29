import type { LineRange } from './lines';
import type { GitHubRepo } from './remote';

export interface BlobLocation {
  repo: GitHubRepo;
  /** Commit hash or branch name. */
  ref: string;
  /** Path relative to the repository root, with forward slashes. */
  path: string;
  lines?: LineRange;
}

/** GitHub shows these rendered, and line anchors only work in the plain view. */
const RENDERED = /\.(?:md|markdown|mdown|mkdn?|rst|adoc|asciidoc|asc|org|textile|rdoc|creole|mediawiki|wiki|pod|ipynb)$/i;

export function buildBlobUrl({ repo, ref, path, lines }: BlobLocation): string {
  const url = `https://github.com/${repo.owner}/${repo.name}/blob/${encodePath(ref)}/${encodePath(path)}`;
  if (!lines) {
    return url;
  }
  return url + (RENDERED.test(path) ? '?plain=1' : '') + lineAnchor(lines);
}

export function lineAnchor({ start, end }: LineRange): string {
  return start === end ? `#L${start}` : `#L${start}-L${end}`;
}

/** Parentheses are encoded too, because they would end the Markdown link early. */
function encodePath(path: string): string {
  return path
    .split('/')
    .map(encodeURIComponent)
    .join('/')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
}
