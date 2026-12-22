export function normalizeUrl(value: string): string {
    const input = value.trim();
    const invalid = () => new Error('Liên kết không hợp lệ. Hãy nhập tên miền hoặc URL HTTP/HTTPS.');
    if (!input || /[\s\\\u0000-\u001f\u007f]/u.test(input)) throw invalid();
    const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(input);
    const domainWithPort = /^[^/?#:]+\.\w+:\d+(?:[/?#]|$)/u.test(input);
    if (hasScheme && !domainWithPort && !/^https?:\/\/[^/]/i.test(input)) throw invalid();
    if (input.startsWith('//')) throw invalid();
    let parsed: URL;
    try {
        parsed = new URL(hasScheme && !domainWithPort ? input : `https://${input}`);
    } catch {
        throw invalid();
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw invalid();
    const hostname = parsed.hostname.replace(/\.$/, '');
    if (hostname.startsWith('[') && hostname.endsWith(']')) return parsed.toString();
    if (/^[\d.]+$/.test(hostname)) {
        const rawHost = input.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].replace(/:\d+$/, '');
        if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(rawHost) || rawHost !== hostname) throw invalid();
        return parsed.toString();
    }
    const labels = hostname.split('.');
    if (hostname.length > 253 || labels.length < 2 || labels.some(label =>
        !/^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label)
    )) throw invalid();
    if (!/^(?:[a-z]{2,63}|xn--[a-z\d-]+)$/i.test(labels[labels.length - 1])) throw invalid();
    parsed.hostname = hostname;
    return parsed.toString();
}
