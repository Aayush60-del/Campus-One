export function normalizeSlashPath(path: string): string {
  if (!path) {
    return '';
  }

  return `/${path.replace(/^\/+|\/+$/g, '')}`;
}

export function removeLeadingSlash(path: string): string {
  return path.replace(/^\/+/, '');
}
