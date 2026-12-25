
import { useState } from 'react';

import {
    View,
    Text,
    Pressable,
    Alert,
    StyleSheet,
} from 'react-native';

import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { BookmarkRecord } from '../../types/bookmark';

import TagChip from '../common/TagChip';
import StatusBadge from '../common/StatusBadge';
import { openContent } from '../../linking/openContent';
import { openBookmarkFile } from '../../services/bookmarkContent';
import { isDisplayableImageUri } from '../../utils/imageUri';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme';

export type BookmarkCardData = BookmarkRecord;

type BookmarkCardProps = {
    bookmark: BookmarkCardData;
    onPressDetails: (id: string) => void;
    onPressStatus: (id: string) => void;
    onOpenSource: (id: string) => Promise<void>;
};

const THUMBNAIL_FADE_MS = 200;

const SOURCE_LABELS = {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    web: 'Web',
    device: 'Thiết bị',
} as const;

function formatDate(value: number | string) {
    let date: Date;

    if (typeof value === 'number') {
        date = new Date(
            value < 100000000000 ? value * 1000 : value
        );
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
        return '--/--/----';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
}

function formatReminder(timestamp: number) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return 'Thời gian không hợp lệ';
    }

    const now = new Date();

    const time = [
        String(date.getHours()).padStart(2, '0'),
        String(date.getMinutes()).padStart(2, '0'),
    ].join(':');

    const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

    const isTomorrow = (() => {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);

        return (
            date.getDate() === tomorrow.getDate() &&
            date.getMonth() === tomorrow.getMonth() &&
            date.getFullYear() === tomorrow.getFullYear()
        );
    })();

    const dayLabel = isToday
        ? 'Hôm nay'
        : isTomorrow
            ? 'Ngày mai'
            : formatDate(timestamp);

    return `${dayLabel}, ${time}`;
}

export default function BookmarkCard({
    bookmark,
    onPressDetails,
    onPressStatus,
    onOpenSource,
}: BookmarkCardProps) {
    // Remember which thumbnail failed, so a new thumbnailUrl is tried again without an effect.
    const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
    const imageFailed = failedThumbnailUrl !== null && failedThumbnailUrl === bookmark.thumbnailUrl;

    const displayTitle =
        bookmark.alias?.trim() ||
        bookmark.title?.trim() ||
        bookmark.url;

    const originalTitle =
        bookmark.alias?.trim() &&
            bookmark.title?.trim()
            ? bookmark.title.trim()
            : null;

    const showThumbnail =
        isDisplayableImageUri(bookmark.thumbnailUrl) && !imageFailed;

    // The icon doubles as the loading placeholder, so hide it once the image covers it.
    const [loadedThumbnailUrl, setLoadedThumbnailUrl] = useState<string | null>(null);
    const showPlaceholderIcon = !showThumbnail || loadedThumbnailUrl !== bookmark.thumbnailUrl;

    // Same rules as BookmarkDetailScreen: open in the matching app when possible
    // (and report content_opened), show an error instead of failing silently.
    const handleOpenLink = async () => {
        try {
            if (bookmark.file) await openBookmarkFile(bookmark.file);
            else if (bookmark.source !== 'device') {
                const openedIn = await openContent({ url: bookmark.url, source: bookmark.source });
                if (openedIn === 'failed') throw new Error('Không thể mở liên kết trên thiết bị này.');
            }

            if (bookmark.status === 'UNREAD') {
                await onOpenSource(bookmark.id);
            }
        } catch (error) {
            Alert.alert(
                'Không mở được nội dung',
                error instanceof Error ? error.message : 'Đường dẫn hoặc file không còn truy cập được trên thiết bị.',
            );
        }
    };

    return (
        <View style={styles.container}>
            <Pressable 
                style={styles.mainContent}
                onPress={handleOpenLink}
            >
                <View style={styles.thumbnail}>
                    {showPlaceholderIcon && (
                        <Feather
                            name={bookmark.file?.kind === 'DOCUMENT' ? 'file-text' : 'image'}
                            size={24}
                            color={colors.textSecondary}
                        />
                    )}

                    {showThumbnail && (
                        <Image
                            source={{ uri: bookmark.thumbnailUrl! }}
                            style={StyleSheet.absoluteFill}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            transition={THUMBNAIL_FADE_MS}
                            onLoad={() => setLoadedThumbnailUrl(bookmark.thumbnailUrl)}
                            onError={() => setFailedThumbnailUrl(bookmark.thumbnailUrl)}
                        />
                    )}
                </View>

                <View style={styles.information}>
                    <Text
                        style={styles.title}
                        numberOfLines={1}
                    >
                        {displayTitle}
                    </Text>

                    {originalTitle && (
                        <Text
                            style={styles.source}
                            numberOfLines={1}
                        >
                            {originalTitle}
                        </Text>
                    )}

                    <Text
                        style={styles.source}
                        numberOfLines={1}
                    >
                        {SOURCE_LABELS[bookmark.source]}
                        {' · '}
                        {formatDate(bookmark.createdAt)}
                    </Text>
                </View>
            </Pressable>

            <View style={styles.metadata}>
                <View style={styles.tags}>
                    {bookmark.tags.map((tag) => (
                        <TagChip
                            key={tag}
                            label={tag}
                        />
                    ))}
                </View>

                <Pressable
                    onPress={() => onPressStatus(bookmark.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Thay đổi trạng thái: ${bookmark.status}`}
                    hitSlop={6}
                    style={({ pressed }) => [
                        styles.status,
                        pressed && styles.pressed,
                    ]}
                >
                    <StatusBadge status={bookmark.status} />
                </Pressable>

                <Pressable
                    onPress={() => onPressDetails(bookmark.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Chi tiết bookmark"
                    style={({ pressed }) => [
                        styles.detailButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.detailText}>
                        Chi tiết
                    </Text>
                </Pressable>
            </View>

            {bookmark.remindAt !== null && (
                <View style={styles.reminder}>
                    <Feather
                        name="bell"
                        size={12}
                        color={colors.error}
                    />

                    <Text style={styles.reminderText}>
                        {formatReminder(bookmark.remindAt)}
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        padding: spacing.md,
        gap: spacing.sm,
    },

    mainContent: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
    },

    thumbnail: {
        width: 76,
        height: 76,
        borderRadius: radius.sm,
        overflow: 'hidden',
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },

    information: {
        flex: 1,
        gap: spacing.xs,
    },

    title: {
        ...typography.body,
        fontWeight: '700',
        color: colors.textPrimary,
    },

    source: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    metadata: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    tags: {
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.xs,
        minWidth: 0,
    },

    status: {
        flexShrink: 0,
    },

    detailButton: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 1,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    detailText: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    reminder: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },

    reminderText: {
        ...typography.caption,
        color: colors.error,
        fontWeight: '600',
    },

    pressed: {
        opacity: 0.6,
    },
});
