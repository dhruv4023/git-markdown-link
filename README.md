# Git Markdown Link

A small VS Code extension that copies the selected code as a Markdown link to the same lines on GitHub.

It uses VS Code's built-in Git extension and has no runtime dependencies.

## Usage

| Command | Link text | Link target |
| --- | --- | --- |
| `Copy Selection as GitHub Markdown Link` | The selected text | The selected lines |
| `Copy File as GitHub Markdown Link` | The file path in the repository | The file |

Both commands are in the Command Palette. The first one is also in the editor's context menu when text is selected.

### Examples

One line, with `permalinkTarget` set to `branch`:

```markdown
[<field name="timeout" widget="integer"/>](https://github.com/odoo/odoo/blob/master/addons/point_of_sale/views/pos_printer_view.xml#L25)
```

Several lines, with the default `commit` target:

```markdown
[def add(a, b):
    return a + b](https://github.com/me/repo/blob/3f2a9c1d5e7b8a6f4c3d2e1f0a9b8c7d6e5f4a3b/calc.py#L4-L5)
```

A file:

```markdown
[src/calc.py](https://github.com/me/repo/blob/3f2a9c1d5e7b8a6f4c3d2e1f0a9b8c7d6e5f4a3b/src/calc.py)
```

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `gitMarkdownLink.permalinkTarget` | `commit` | `commit` links to the current commit and stays accurate. `branch` follows the branch, so line numbers can drift. With a detached HEAD, `branch` uses the commit. |
| `gitMarkdownLink.includeLineRange` | `true` | Add `#L25` or `#L25-L30` to selection links. |
| `gitMarkdownLink.showConfirmation` | `true` | Show a notification after copying. Warnings and errors are always shown. |

## Behavior

- **Remotes:** only `github.com` is supported, over HTTPS or SSH. With several remotes, the one the current branch tracks is used, then `origin`, then the first one on GitHub. GitHub Enterprise and SSH host aliases are not supported.
- **Nothing is copied** when the selection is empty, the file is not in a Git repository, there is no GitHub remote, or the file is not in the current commit.
- **The link is copied with a warning** when the selection's file has uncommitted changes, or when the current commit may not be pushed.
- **Several cursors:** only the primary selection is used.
- **Rendered files** such as Markdown get `?plain=1`, because GitHub ignores line anchors in the rendered view.

### Escaping

Characters that Markdown would interpret, such as `[`, `]`, `*` and backticks, are escaped with a backslash, so the text renders as selected. Two cases to know about:

- A line break before a blank line, or before a line that would start a new Markdown block, is written as `&#10;`. Otherwise it would break the link.
- HTML and XML tags are copied as they are. Renderers that allow inline HTML, including GitHub, treat them as HTML and may hide them.

## Installation

Build the `.vsix` file as described below, then run:

```sh
code --install-extension git-markdown-link-0.1.0.vsix
```

You can also use `Extensions: Install from VSIX...` in the Command Palette. VS Code 1.90 or later is required.

## Development

Requires Node.js 25 or later.

```sh
npm install
npm test        # compile and run the unit tests
npm run watch   # recompile on change
```

Press `F5` in VS Code to try the extension in a new window.

| File | Purpose |
| --- | --- |
| `src/extension.ts` | Commands, settings, notifications and access to the Git extension |
| `src/location.ts` | Remote, ref and path of a file |
| `src/remote.ts` | Remote URL parsing |
| `src/url.ts` | GitHub URLs and line anchors |
| `src/lines.ts` | Selection to line range |
| `src/markdown.ts` | Markdown escaping |
| `src/git.ts` | Types for the built-in Git extension API |

Only `extension.ts` needs VS Code at run time. The other modules are tested with Node's test runner.

### Build the `.vsix`

```sh
npm run package
```

This downloads `vsce` through `npx` and creates `git-markdown-link-0.1.0.vsix`. It requires Node.js 25 or later. With an older version, run:

```sh
npx --yes -p node@25 -p @vscode/vsce@4.1.1 vsce package
```

### Publish to the Marketplace

Pushing a version tag runs `.github/workflows/publish.yml`, which tests, packages and publishes the extension. It uses [Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension), so no access token is needed.

Set it up once:

1. Create a publisher at <https://marketplace.visualstudio.com/manage> and set its ID as `publisher` in `package.json`.
2. Open the publisher, select **Trusted Publishing**, then **Create**. Enter the repository owner `dhruv4023`, the repository `git-markdown-link` and the workflow `publish.yml`. Leave the environment empty.
3. If the repository is private, run the workflow within 48 hours, or the policy expires.

Then, for each release, commit your changes and run:

```sh
npm version patch   # or minor, or major: updates package.json, commits and creates the tag
git push --follow-tags
```

The workflow stops if the tag does not match the version in `package.json`.
# git-markdown-link
# git-markdown-link

## License

[MIT](LICENSE)
