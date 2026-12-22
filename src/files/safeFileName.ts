const MAX_LENGTH = 80; // Vietnamese letters take up to 3 bytes; Android allows 255 bytes per name

/** A provider-supplied name made safe for one path segment (no separators, "..", URI syntax). Keeps the extension. */
export function safeFileName(name: string | undefined): string {
  const clean = (name ?? '')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|#%\u0000-\u001f\u007f]/g, '_')
    .replace(/^[.\s]+|[.\s]+$/g, '');
  if (!clean) return 'file';
  if (clean.length <= MAX_LENGTH) return clean;
  const extension = /\.[a-z0-9]{1,10}$/i.exec(clean)?.[0] ?? '';
  return clean.slice(0, MAX_LENGTH - extension.length) + extension;
}
