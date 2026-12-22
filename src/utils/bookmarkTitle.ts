import { normalizeUrl } from './normalizeUrl';

export function getUrlFallbackTitle(input: string): string | null {
    try {
        const pathname = new URL(normalizeUrl(input)).pathname;
        const segment = pathname.split('/').filter(Boolean).at(-1);
        if (!segment) return null;
        const decoded = decodeURIComponent(segment).normalize('NFC');
        const title = decoded.replace(/\.(?:html?|php|aspx?)$/i, '')
            .replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
        if (!title || !/\p{L}/u.test(title) || /[%\u0000-\u001f\u007f]/u.test(title)
            || /^(?:index|default|watch|view|article|post|wiki)$/i.test(title)
            || /^[a-f\d]{16,}$/i.test(title)) return null;
        return title;
    } catch {
        return null;
    }
}
