export interface GitHubRepo {
  owner: string;
  name: string;
}

const HOSTS = new Set(['github.com', 'www.github.com', 'ssh.github.com']);
const URL_REMOTE = /^(?:https?|ssh|git|git\+ssh):\/\/(?:[^/@]*@)?([^/:@]+)(?::\d+)?\/(.+)$/i;
const SCP_REMOTE = /^(?:[^/@:]+@)?([^/:@]+):(?!\/\/)(.+)$/;
const REPO_PATH = /^\/?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/*$/;

/** Parse an HTTPS, SSH or scp-style remote URL. Returns undefined if it is not on github.com. */
export function parseGitHubRemote(url: string): GitHubRepo | undefined {
  const trimmed = url.trim();
  const [, host, path] = URL_REMOTE.exec(trimmed) ?? SCP_REMOTE.exec(trimmed) ?? [];
  if (!host || !path || !HOSTS.has(host.toLowerCase())) {
    return undefined;
  }
  const [, owner, name] = REPO_PATH.exec(path) ?? [];
  return owner && name ? { owner, name } : undefined;
}
