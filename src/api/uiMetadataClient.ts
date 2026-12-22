import type { BookmarkMetadata } from '../types/bookmark';
import { normalizeUrl } from '../utils/normalizeUrl';

export type { BookmarkMetadata } from '../types/bookmark';

type ErrorCode = 'configuration' | 'http' | 'network' | 'timeout' | 'cancelled' | 'response';

export class MetadataApiError extends Error {
    constructor(public readonly code: ErrorCode, message: string, public readonly status?: number) {
        super(message);
        this.name = 'MetadataApiError';
    }
}

const HTTP_MESSAGES: Record<number, string> = {
    400: 'Dịch vụ không chấp nhận liên kết này. Hãy kiểm tra URL.',
    422: 'Không thể trích xuất thông tin trang này. Bạn có thể nhập tiêu đề thủ công.',
    429: 'Đã gửi quá nhiều yêu cầu. Vui lòng đợi rồi thử lại.',
    504: 'Website phản hồi quá lâu. Vui lòng thử lại sau.',
};

export function parseMetadataResponse(value: unknown): BookmarkMetadata {
    const invalid = () => new MetadataApiError('response', 'Dữ liệu metadata không hợp lệ. Bạn có thể nhập tiêu đề thủ công.');
    if (!value || typeof value !== 'object') throw invalid();
    const body = value as Record<string, unknown>;
    if (typeof body.url !== 'string'
        || (body.title !== null && typeof body.title !== 'string')
        || (body.thumbnailUrl != null && typeof body.thumbnailUrl !== 'string')
        || typeof body.source !== 'string'
        || !['web', 'youtube', 'tiktok', 'facebook'].includes(body.source)) throw invalid();
    try {
        return {
            url: normalizeUrl(body.url),
            title: typeof body.title === 'string' ? body.title.trim() || null : null,
            thumbnailUrl: typeof body.thumbnailUrl === 'string' && body.thumbnailUrl.trim()
                ? normalizeUrl(body.thumbnailUrl) : null,
            source: body.source as BookmarkMetadata['source'],
        };
    } catch {
        throw invalid();
    }
}

type ClientOptions = {
    baseUrl?: string;
    timeoutMs?: number;
    fetcher?: typeof fetch;
};

export function createMetadataClient({ baseUrl, timeoutMs = 15000, fetcher = fetch }: ClientOptions) {
    return async (input: string, signal?: AbortSignal): Promise<BookmarkMetadata> => {
        const url = normalizeUrl(input);
        let endpoint: URL;
        try {
            if (!baseUrl?.trim()) throw new Error();
            endpoint = new URL(`${baseUrl.trim().replace(/\/+$/, '')}/metadata`);
            if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password
                || endpoint.search || endpoint.hash) throw new Error();
        } catch {
            throw new MetadataApiError('configuration', 'Chưa cấu hình Metadata API hợp lệ (EXPO_PUBLIC_METADATA_URL). Bạn vẫn có thể nhập tiêu đề để lưu.');
        }
        const controller = new AbortController();
        let timedOut = false;
        const cancel = () => controller.abort();
        signal?.addEventListener('abort', cancel);
        const timeout = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, timeoutMs);
        let rejectAbort: () => void = () => {};
        const aborted = new Promise<never>((_resolve, reject) => {
            rejectAbort = () => reject(new MetadataApiError(
                timedOut ? 'timeout' : 'cancelled',
                timedOut ? 'Hết thời gian lấy thông tin. Vui lòng thử lại.' : 'Đã hủy yêu cầu.'
            ));
            controller.signal.addEventListener('abort', rejectAbort);
        });
        try {
            if (signal?.aborted) controller.abort();
            const request = async () => {
                if (controller.signal.aborted) return await aborted;
                const response = await fetcher(endpoint.toString(), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ url }),
                    signal: controller.signal,
                });
                if (response.status !== 200) {
                    throw new MetadataApiError('http', HTTP_MESSAGES[response.status]
                        ?? `Không thể lấy metadata (HTTP ${response.status}). Vui lòng thử lại.`, response.status);
                }
                let body: unknown;
                try {
                    body = await response.json();
                } catch {
                    throw new MetadataApiError('response', 'Metadata API trả về JSON không hợp lệ.');
                }
                return parseMetadataResponse(body);
            };
            return await Promise.race([aborted, request()]);
        } catch (caught) {
            if (caught instanceof MetadataApiError) throw caught;
            throw new MetadataApiError('network', 'Không kết nối được Metadata API. Kiểm tra mạng và thử lại.');
        } finally {
            clearTimeout(timeout);
            signal?.removeEventListener('abort', cancel);
            controller.signal.removeEventListener('abort', rejectAbort);
        }
    };
}

export const fetchMetadata = createMetadataClient({ baseUrl: process.env.EXPO_PUBLIC_METADATA_URL });
