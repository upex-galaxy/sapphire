export function normalizeServerUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname) return null;
    return `${url.protocol}//${url.host}${url.pathname}`.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function parseConfigLink(link: string): string | null {
  const match = /^sapphire:\/\/config\?(.*)$/i.exec(link.trim());
  if (!match) return null;
  const server = new URLSearchParams(match[1]).get('server');
  return server ? normalizeServerUrl(server) : null;
}

export const SERVER_URL_KEY = 'sapphire.serverUrl';
