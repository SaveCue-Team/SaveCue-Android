import { DataError } from './errors';

export type DataSourceMode = 'api-first' | 'mock-only' | 'api-only';

export function parseDataSourceMode(value?: string): DataSourceMode {
    if (!value) return 'api-first';
    if (value === 'api-first' || value === 'mock-only' || value === 'api-only') return value;
    throw new DataError('configuration', 'EXPO_PUBLIC_DATA_SOURCE phải là api-first, mock-only hoặc api-only.');
}

export const dataSourceConfig = {
    mode: process.env.EXPO_PUBLIC_DATA_SOURCE,
    apiBaseUrl: process.env.EXPO_PUBLIC_API_URL,
    metadataBaseUrl: process.env.EXPO_PUBLIC_METADATA_URL,
    mockDataset: process.env.EXPO_PUBLIC_MOCK_DATASET === 'empty' ? 'empty' as const : 'demo' as const,
};
