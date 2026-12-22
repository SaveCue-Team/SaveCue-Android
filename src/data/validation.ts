import type { Bookmark } from './contracts';
import type { AppNotification } from '../types/notification';
import { DataError } from './errors';

function requireValid(condition: boolean): asserts condition {
    if (!condition) throw new DataError('invalid-response', 'Dữ liệu Backend không khớp mô hình ứng dụng.');
}

export function validateTag(value: string): string {
    requireValid(typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 30);
    return value;
}

export function validateTags(value: string[]): string[] {
    requireValid(Array.isArray(value));
    value.forEach(validateTag);
    requireValid(new Set(value.map(tag => tag.toLocaleLowerCase())).size === value.length);
    return value;
}

export function validateBookmark(value: Bookmark): Bookmark {
    requireValid(Boolean(value) && typeof value === 'object');
    requireValid(typeof value.id === 'string' && value.id.length > 0 && typeof value.url === 'string');
    requireValid((value.title === null || typeof value.title === 'string')
        && (value.alias === null || typeof value.alias === 'string')
        && (value.thumbnailUrl === null || typeof value.thumbnailUrl === 'string'));
    requireValid(['web', 'youtube', 'tiktok', 'facebook', 'device'].includes(value.source)
        && ['VIDEO', 'ARTICLE', 'IMAGE', 'DOCUMENT'].includes(value.contentType)
        && ['UNREAD', 'IN_PROGRESS', 'DONE'].includes(value.status)
        && Number.isFinite(value.createdAt)
        && (value.remindAt === null || Number.isFinite(value.remindAt)));
    validateTags(value.tags);
    if (value.file !== undefined) {
        requireValid(Boolean(value.file) && typeof value.file.uri === 'string' && value.file.uri.length > 0
            && typeof value.file.name === 'string' && typeof value.file.mimeType === 'string'
            && ['IMAGE', 'DOCUMENT'].includes(value.file.kind));
    }
    return value;
}

export function validateNotification(value: AppNotification): AppNotification {
    requireValid(Boolean(value) && typeof value === 'object');
    requireValid(typeof value.id === 'string' && value.id.length > 0
        && ['PERSONAL_REMINDER', 'UNREAD_COUNT', 'BOOKMARK_RECOMMENDATION'].includes(value.type)
        && (value.bookmarkId === null || typeof value.bookmarkId === 'string')
        && typeof value.title === 'string' && typeof value.message === 'string'
        && typeof value.isRead === 'boolean' && Number.isFinite(value.createdAt));
    return value;
}

export function validateList<Value extends { id: string }>(values: Value[], validate: (value: Value) => Value): Value[] {
    requireValid(Array.isArray(values));
    values.forEach(validate);
    requireValid(new Set(values.map(value => value.id)).size === values.length);
    return values;
}
