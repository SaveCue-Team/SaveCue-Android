import * as DocumentPicker from 'expo-document-picker';
import { File, FileMode } from 'expo-file-system';
import { Linking, Platform } from 'react-native';
import type { BookmarkFile } from '../types/bookmark';

export async function pickBookmarkFile(kind: BookmarkFile['kind']): Promise<BookmarkFile | null> {
    const result = await DocumentPicker.getDocumentAsync({
        type: kind === 'IMAGE' ? 'image/*' : ['application/pdf', 'text/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: false,
        multiple: false,
        base64: false,
    });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (!asset?.uri) throw new Error('Không thể đọc file đã chọn. Vui lòng chọn lại.');
    return { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? (kind === 'IMAGE' ? 'image/*' : 'application/octet-stream'), kind, size: asset.size };
}

export function assertBookmarkFileAccessible(file: BookmarkFile): void {
    if (Platform.OS === 'web') return;
    try {
        const original = new File(file.uri);
        if (!original.exists) throw new Error('File unavailable');
        const handle = original.open(FileMode.ReadOnly);
        try {
            handle.readBytesSync(1);
        } finally {
            handle.close();
        }
    } catch {
        throw new Error('File gốc đã bị xóa hoặc không còn quyền truy cập. Hãy chọn lại file từ thiết bị.');
    }
}

export async function openBookmarkFile(file: BookmarkFile): Promise<void> {
    assertBookmarkFileAccessible(file);
    if (Platform.OS === 'web') {
        await Linking.openURL(file.uri);
    } else {
        await new File(file.uri).preview({ mimeType: file.mimeType, title: file.name });
    }
}

export function assertLocalThumbnailAccessible(uri: string | null): void {
    if (!uri || !/^(file|content):/i.test(uri)) return;
    assertBookmarkFileAccessible({ uri, name: 'Ảnh thu nhỏ', mimeType: 'image/*', kind: 'IMAGE' });
}
