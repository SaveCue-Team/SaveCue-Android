
import { useRef, useState, type ComponentRef } from 'react';

import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
    Alert,
    Share,
} from 'react-native';

import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';

import type { BookmarkCardData } from '../components/bookmark/BookmarkCard';
import ErrorState from '../components/states/ErrorState';
import { openContent } from '../linking/openContent';
import { assertLocalThumbnailAccessible, openBookmarkFile } from '../services/bookmarkContent';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../theme';

type BookmarkDetailScreenProps = {
    bookmark: BookmarkCardData;
    onBack: () => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
    onOpenSource: (id: string) => Promise<void>;
};

const SOURCE_LABELS = {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    web: 'Web',
    device: 'Thiết bị',
} as const;

const STATUS_OPTIONS: Record<
    BookmarkCardData['status'],
    {
        value: BookmarkCardData['status'];
        label: string;
        background: string;
        border: string;
        color: string;
    }
> = {
    UNREAD: {
        value: 'UNREAD',
        label: 'Chưa xem',
        background: '#FEF3C7',
        border: '#FDE68A',
        color: '#B45309',
    },
    IN_PROGRESS: {
        value: 'IN_PROGRESS',
        label: 'Đang xem',
        background: '#DBEAFE',
        border: '#BFDBFE',
        color: '#1D4ED8',
    },
    DONE: {
        value: 'DONE',
        label: 'Đã xem',
        background: '#DCFCE7',
        border: '#BBF7D0',
        color: '#15803D',
    },
};

function formatDate(timestamp: number) {
    const date = new Date(timestamp);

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

export default function BookmarkDetailScreen({
    bookmark,
    onBack,
    onEdit,
    onDelete,
    onOpenSource,
}: BookmarkDetailScreenProps) {
    const [imageFailed, setImageFailed] = useState(() => {
        try {
            assertLocalThumbnailAccessible(bookmark.thumbnailUrl);
            return false;
        } catch {
            return true;
        }
    });
    const [showMenu, setShowMenu] = useState(false);
    const [contentError, setContentError] = useState('');
    const contentScroll = useRef<ComponentRef<typeof ScrollView>>(null);

    const displayTitle =
        bookmark.alias?.trim() ||
        bookmark.title?.trim() ||
        bookmark.url;

    const originalTitle =
        bookmark.alias?.trim() && bookmark.title?.trim()
            ? bookmark.title.trim()
            : null;

    const currentStatus = STATUS_OPTIONS[bookmark.status];

    const handleOpenLink = async () => {
        try {
            setContentError('');
            if (bookmark.file) await openBookmarkFile(bookmark.file);
            else if (bookmark.source !== 'device') {
                const openedIn = await openContent({ url: bookmark.url, source: bookmark.source });
                if (openedIn === 'failed') throw new Error('Không thể mở liên kết trên thiết bị này.');
            }

            if (bookmark.status === 'UNREAD') {
                await onOpenSource(bookmark.id);
            }
        } catch (error) {
            setContentError(error instanceof Error ? error.message : 'Đường dẫn hoặc file không còn truy cập được trên thiết bị.');
            contentScroll.current?.scrollTo({ y: 0, animated: true });
        }
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: bookmark.file?.uri ?? bookmark.url,
            });
        } catch {
            Alert.alert(
                'Không thể chia sẻ',
                'Đã xảy ra lỗi khi chia sẻ đường dẫn.'
            );
        }
    };

    const handleDelete = () => {
        Alert.alert(
            'Xóa Bookmark',
            `Bạn có chắc chắn muốn xóa "${displayTitle}" khỏi thư viện?`,
            [
                {
                    text: 'Hủy',
                    style: 'cancel',
                },
                {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: () => onDelete(bookmark.id),
                },
            ]
        );
    };

    return (
        <View style={styles.screen}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable
                    onPress={onBack}
                    style={styles.headerButton}
                    accessibilityRole="button"
                    accessibilityLabel="Quay lại"
                    hitSlop={8}
                >
                    <Feather
                        name="chevron-left"
                        size={25}
                        color={colors.textPrimary}
                    />
                </Pressable>

                <Text style={styles.headerTitle}>
                    Chi tiết bookmark
                </Text>

                <Pressable
                    onPress={() => setShowMenu((current) => !current)}
                    style={styles.headerButton}
                    accessibilityRole="button"
                    accessibilityLabel="Tùy chọn bookmark"
                    hitSlop={8}
                >
                    <Feather
                        name="more-horizontal"
                        size={24}
                        color={colors.textPrimary}
                    />
                </Pressable>
            </View>

            {/* More menu */}
            {showMenu && (
                <View style={styles.menu}>
                    <Pressable
                        onPress={() => {
                            setShowMenu(false);
                            handleShare();
                        }}
                        style={styles.menuOption}
                    >
                        <Feather
                            name="share-2"
                            size={17}
                            color={colors.textPrimary}
                        />
                        <Text style={styles.menuText}>
                            Chia sẻ nội dung
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            setShowMenu(false);
                            handleOpenLink();
                        }}
                        style={styles.menuOption}
                    >
                        <Feather
                            name="external-link"
                            size={17}
                            color={colors.textPrimary}
                        />
                        <Text style={styles.menuText}>
                            Mở nội dung
                        </Text>
                    </Pressable>
                </View>
            )}

            <ScrollView
                ref={contentScroll}
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {contentError !== '' && (
                    <ErrorState
                        title="Không thể mở nội dung"
                        message={contentError}
                        onRetry={() => void handleOpenLink()}
                    />
                )}
                {/* Bookmark information */}
                <View style={styles.bookmarkCard}>
                    {/* Thumbnail */}
                    <View style={styles.thumbnailContainer}>
                        {bookmark.thumbnailUrl && !imageFailed ? (
                            <Image
                                source={{
                                    uri: bookmark.thumbnailUrl,
                                }}
                                style={styles.thumbnail}
                                contentFit="cover"
                                cachePolicy="memory-disk"
                                transition={200}
                                onError={() => setImageFailed(true)}
                            />
                        ) : (
                            <View style={styles.thumbnailPlaceholder}>
                                <Feather
                                    name={bookmark.file?.kind === 'DOCUMENT' ? 'file-text' : 'image'}
                                    size={38}
                                    color={colors.textSecondary}
                                />
                            </View>
                        )}

                        {bookmark.source !== 'web' && bookmark.source !== 'device' && (
                            <View style={styles.playButton}>
                                <Feather
                                    name="play"
                                    size={22}
                                    color={colors.textPrimary}
                                />
                            </View>
                        )}
                    </View>

                    {imageFailed && (
                        <ErrorState
                            title="Không tải được ảnh thu nhỏ"
                            message="Ảnh đã bị xóa, mất quyền truy cập hoặc không tải được từ URL. Nội dung bookmark vẫn được giữ nguyên."
                            onRetry={() => {
                                try {
                                    assertLocalThumbnailAccessible(bookmark.thumbnailUrl);
                                    setImageFailed(false);
                                } catch {
                                    setImageFailed(true);
                                }
                            }}
                        />
                    )}

                    {/* Titles */}
                    <Text style={styles.title}>
                        {displayTitle}
                    </Text>

                    {originalTitle && (
                        <Text style={styles.originalTitle}>
                            {originalTitle}
                        </Text>
                    )}

                    {/* Source and saved date */}
                    <View style={styles.sourceRow}>
                        <Feather
                            name="link"
                            size={14}
                            color={colors.textSecondary}
                        />

                        <Text style={styles.sourceText}>
                            {SOURCE_LABELS[bookmark.source]}
                            {' · Đã lưu '}
                            {formatDate(bookmark.createdAt)}
                        </Text>
                    </View>

                    {/* Tags */}
                    {bookmark.tags.length > 0 && (
                        <View style={styles.tagContainer}>
                            {bookmark.tags.map((tag) => (
                                <View
                                    key={tag}
                                    style={styles.tag}
                                >
                                    <Text style={styles.tagText}>
                                        {tag}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    )}

                    <View style={styles.divider} />

                    {/* Status */}
                    <View style={styles.statusRow}>
                        <Text style={styles.statusLabel}>
                            Trạng thái
                        </Text>

                        <View style={[
                            styles.statusBadge,
                            {
                                backgroundColor: currentStatus.background,
                                borderColor: currentStatus.border,
                            },
                        ]}
                        >
                            <Text style={[
                                styles.statusText,
                                {
                                    color: currentStatus.color,
                                },
                            ]}
                            >
                                {currentStatus.label}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Personal reminder */}
                {bookmark.remindAt !== null && (
                    <Pressable
                        onPress={() =>
                            Alert.alert(
                                'Nhắc riêng',
                                'Màn hình chỉnh sửa lịch nhắc sẽ được triển khai ở công đoạn tiếp theo.'
                            )
                        }
                        style={({ pressed }) => [
                            styles.reminderCard,
                            pressed && styles.pressed,
                        ]}
                    >
                        <View style={styles.reminderIcon}>
                            <Feather
                                name="bell"
                                size={19}
                                color={colors.error}
                            />
                        </View>

                        <View style={styles.reminderInformation}>
                            <Text style={styles.reminderTitle}>
                                Nhắc riêng đang bật
                            </Text>

                            <Text style={styles.reminderTime}>
                                {formatReminder(bookmark.remindAt)}
                            </Text>

                            <Text style={styles.reminderDescription}>
                                Bạn đã đặt lịch nhắc cho Bookmark này.
                            </Text>
                        </View>

                        <Feather
                            name="chevron-right"
                            size={20}
                            color={colors.textSecondary}
                        />
                    </Pressable>
                )}

                {/* Main actions */}
                <View style={styles.actions}>
                    <Pressable
                        onPress={handleOpenLink}
                        style={({ pressed }) => [
                            styles.openButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Feather
                            name="external-link"
                            size={17}
                            color={colors.surface}
                        />

                        <Text style={styles.openButtonText}>
                            Mở
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => onEdit(bookmark.id)}
                        style={({ pressed }) => [
                            styles.editButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Feather
                            name="edit-2"
                            size={17}
                            color={colors.textPrimary}
                        />

                        <Text style={styles.editButtonText}>
                            Sửa
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={handleDelete}
                        style={({ pressed }) => [
                            styles.deleteButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Feather
                            name="trash-2"
                            size={17}
                            color={colors.error}
                        />

                        <Text style={styles.deleteButtonText}>
                            Xóa
                        </Text>
                    </Pressable>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.background,
    },

    header: {
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        gap: spacing.sm,
    },

    headerButton: {
        width: 34,
        height: 42,
        alignItems: 'center',
        justifyContent: 'center',
    },

    headerTitle: {
        flex: 1,
        ...typography.body,
        fontWeight: '700',
        color: colors.textPrimary,
    },

    menu: {
        position: 'absolute',
        top: 48,
        right: spacing.md,
        zIndex: 10,
        minWidth: 190,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        padding: spacing.xs,
        elevation: 5,
    },

    menuOption: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.sm,
    },

    menuText: {
        ...typography.caption,
        color: colors.textPrimary,
    },

    scroll: {
        flex: 1,
    },

    content: {
        padding: spacing.lg,
        paddingBottom: spacing.lg,
        gap: spacing.md,
    },

    bookmarkCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        padding: spacing.md,
        gap: spacing.sm,
    },

    thumbnailContainer: {
        width: '100%',
        height: 190,
        borderRadius: radius.sm,
        overflow: 'hidden',
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },

    thumbnail: {
        width: '100%',
        height: '100%',
    },

    thumbnailPlaceholder: {
        flex: 1,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },

    playButton: {
        position: 'absolute',
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: 'rgba(255,255,255,0.9)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        ...typography.body,
        fontSize: 21,
        lineHeight: 28,
        fontWeight: '700',
        color: colors.textPrimary,
    },

    originalTitle: {
        ...typography.caption,
        color: colors.textSecondary,
        lineHeight: 20,
    },

    sourceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },

    sourceText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    tagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginTop: spacing.xs,
    },

    tag: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    tagText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginVertical: spacing.xs,
    },

    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },

    statusLabel: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    statusActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    statusBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderWidth: 1,
        borderRadius: radius.sm,
    },

    statusText: {
        ...typography.caption,
        fontWeight: '600',
    },

    smallEditButton: {
        minHeight: 36,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    smallEditText: {
        ...typography.caption,
        color: colors.textPrimary,
        fontWeight: '600',
    },

    statusOptions: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        padding: spacing.xs,
        gap: spacing.xs,
    },

    statusOption: {
        minHeight: 42,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.sm,
        borderRadius: radius.sm,
    },

    statusOptionText: {
        ...typography.body,
        fontWeight: '600',
    },

    reminderCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
    },

    reminderIcon: {
        width: 42,
        height: 42,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FEF2F2',
        borderRadius: radius.sm,
    },

    reminderInformation: {
        flex: 1,
        gap: 3,
    },

    reminderTitle: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    reminderTime: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    reminderDescription: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    openButton: {
        flex: 1,
        minHeight: 46,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: colors.primary,
        borderRadius: radius.sm,
    },

    openButtonText: {
        ...typography.body,
        fontWeight: '700',
        color: colors.surface,
    },

    editButton: {
        flex: 1,
        minHeight: 46,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    editButtonText: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    deleteButton: {
        flex: 1,
        minHeight: 46,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: '#FEF2F2',
        borderWidth: 1,
        borderColor: '#FECACA',
        borderRadius: radius.sm,
    },

    deleteButtonText: {
        ...typography.body,
        fontWeight: '600',
        color: colors.error,
    },

    pressed: {
        opacity: 0.65,
    },
});
