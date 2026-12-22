export type DataErrorKind = 'unimplemented' | 'network' | 'timeout' | 'server' | 'authentication'
    | 'validation' | 'business' | 'rate-limit' | 'invalid-response' | 'configuration' | 'cancelled' | 'busy';

export class DataError extends Error {
    constructor(public readonly kind: DataErrorKind, message: string, public readonly status?: number) {
        super(message);
        this.name = 'DataError';
    }
}

export function fromHttpStatus(status: number): DataError {
    if (status === 401 || status === 403) return new DataError('authentication', 'Bạn chưa đăng nhập hoặc không có quyền thực hiện thao tác này.', status);
    if (status === 400 || status === 422) return new DataError('validation', 'Dữ liệu không hợp lệ. Hãy kiểm tra và thử lại.', status);
    if (status === 429) return new DataError('rate-limit', 'Quá nhiều yêu cầu. Vui lòng đợi rồi thử lại.', status);
    if (status === 501) return new DataError('unimplemented', 'Backend chưa triển khai chức năng này.', status);
    if (status === 408 || status === 504) return new DataError('timeout', 'Yêu cầu đã hết thời gian chờ.', status);
    if (status >= 500) return new DataError('server', 'Backend đang gặp lỗi. Vui lòng thử lại sau.', status);
    return new DataError('business', `Không thể thực hiện thao tác (HTTP ${status}).`, status);
}

export function canFallback(error: unknown): boolean {
    return error instanceof DataError && ['unimplemented', 'network', 'timeout', 'server'].includes(error.kind);
}

export function asDataError(error: unknown): DataError {
    return error instanceof DataError ? error : new DataError('business', error instanceof Error ? error.message : 'Không thể xử lý yêu cầu.');
}
