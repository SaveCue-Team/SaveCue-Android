import { createMetadataClient, MetadataApiError } from '../api/uiMetadataClient';
import { normalizeUrl } from '../utils/normalizeUrl';
import { detectBookmarkSource } from '../utils/bookmarkSource';
import type { MetadataRepository } from './contracts';
import { DataError, fromHttpStatus } from './errors';
import { dataSourceConfig, parseDataSourceMode, type DataSourceMode } from './config';
import { RepositorySource } from './source';

export class ApiMetadataRepository implements MetadataRepository {
    private readonly client;
    constructor(private readonly baseUrl = dataSourceConfig.metadataBaseUrl) {
        this.client = createMetadataClient({ baseUrl });
    }
    async extract(url: string, signal?: AbortSignal) {
        if (!this.baseUrl?.trim()) throw new DataError('unimplemented', 'Chưa cấu hình EXPO_PUBLIC_METADATA_URL; chưa gửi yêu cầu tới Metadata API.');
        try {
            return await this.client(url, signal);
        } catch (error) {
            if (!(error instanceof MetadataApiError)) throw new DataError('validation', error instanceof Error ? error.message : 'URL không hợp lệ.');
            if (error.status) throw new DataError(fromHttpStatus(error.status).kind, error.message, error.status);
            throw new DataError(error.code === 'response' ? 'invalid-response' : error.code === 'http' ? 'business' : error.code, error.message);
        }
    }
}

export class MockMetadataRepository implements MetadataRepository {
    async extract(input: string, signal?: AbortSignal) {
        if (signal?.aborted) throw new DataError('cancelled', 'Đã hủy yêu cầu.');
        const url = normalizeUrl(input);
        return { url, title: null, thumbnailUrl: null, source: detectBookmarkSource(url) };
    }
}

export async function getBookmarkMetadata(url: string, signal?: AbortSignal, mode?: DataSourceMode) {
    normalizeUrl(url);
    if (signal?.aborted) throw new DataError('cancelled', 'Đã hủy yêu cầu.');
    const repository = new RepositorySource<MetadataRepository>(new ApiMetadataRepository(), new MockMetadataRepository(), mode ?? parseDataSourceMode(dataSourceConfig.mode));
    const data = await repository.read(selected => selected.extract(url, signal));
    return { data, isUsingMock: repository.source === 'mock', fallbackError: repository.fallbackError };
}
