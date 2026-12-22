import type { DataSourceMode } from './config';
import { canFallback, DataError } from './errors';

export type DataSource = 'api' | 'mock';

export class RepositorySource<Repository> {
    source: DataSource | null = null;
    fallbackReason: string | null = null;
    fallbackError: DataError | null = null;
    private hasMockWrites = false;
    private ready = false;

    constructor(readonly api: Repository, readonly mock: Repository, readonly mode: DataSourceMode) {}

    get isPinnedToMock() {
        return this.source === 'mock' && this.hasMockWrites;
    }

    pinMockWrites() {
        if (this.source === 'mock') this.hasMockWrites = true;
    }

    async read<Result>(read: (repository: Repository) => Promise<Result>): Promise<Result> {
        this.ready = false;
        if (this.mode === 'mock-only' || (this.source === 'mock' && this.hasMockWrites)) {
            const result = await read(this.mock);
            this.source = 'mock';
            this.ready = true;
            return result;
        }
        try {
            const result = await read(this.api);
            this.source = 'api';
            this.fallbackReason = null;
            this.fallbackError = null;
            this.ready = true;
            return result;
        } catch (error) {
            if (this.mode === 'api-only' || !canFallback(error)) throw error;
            const result = await read(this.mock);
            this.source = 'mock';
            this.ready = true;
            this.fallbackReason = error instanceof DataError ? error.kind : null;
            this.fallbackError = error instanceof DataError ? error : null;
            return result;
        }
    }

    async write<Result>(write: (repository: Repository) => Promise<Result>): Promise<Result> {
        if (!this.source || !this.ready) throw new DataError('busy', 'Hãy tải dữ liệu thành công trước khi chỉnh sửa.');
        const result = await write(this.source === 'api' ? this.api : this.mock);
        this.pinMockWrites();
        return result;
    }
}
