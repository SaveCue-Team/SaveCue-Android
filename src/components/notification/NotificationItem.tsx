import {
    View,
    Text,
    Pressable,
    StyleSheet,
} from 'react-native';

import { Feather } from '@expo/vector-icons';

import type { AppNotification } from '../../types/notification';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme';

type NotificationItemProps = {
    notification: AppNotification;
    onPress: (notification: AppNotification) => void;
};

const NOTIFICATION_META = {
    PERSONAL_REMINDER: {
        icon: 'bell' as const,
        label: 'Nhắc riêng',
    },
    UNREAD_COUNT: {
        icon: 'bookmark' as const,
        label: 'Thống kê Bookmark',
    },
    BOOKMARK_RECOMMENDATION: {
        icon: 'star' as const,
        label: 'Đề cử Bookmark',
    },
};

function formatDate(timestamp: number) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return 'Thời gian không hợp lệ';
    }

    const now = new Date();

    const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

    const isYesterday = (() => {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);

        return (
            date.getDate() === yesterday.getDate() &&
            date.getMonth() === yesterday.getMonth() &&
            date.getFullYear() === yesterday.getFullYear()
        );
    })();

    const dayLabel = isToday
        ? 'Hôm nay'
        : isYesterday
            ? 'Hôm qua'
            : `${String(date.getDate()).padStart(2, '0')}/${String(
                date.getMonth() + 1
            ).padStart(2, '0')}/${date.getFullYear()}`;

    const time = [
        String(date.getHours()).padStart(2, '0'),
        String(date.getMinutes()).padStart(2, '0'),
    ].join(':');

    return `${dayLabel} · ${time}`;
}

export default function NotificationItem({
    notification,
    onPress,
}: NotificationItemProps) {
    const meta = NOTIFICATION_META[notification.type];

    return (
        <Pressable
            onPress={() => onPress(notification)}
            accessibilityRole="button"
            accessibilityLabel={`${notification.title}, ${notification.isRead ? 'Đã đọc' : 'Chưa đọc'
                }`}
            style={({ pressed }) => [
                styles.container,
                !notification.isRead && styles.unreadContainer,
                pressed && styles.pressed,
            ]}
        >
            <View style={[
                styles.iconContainer,
                !notification.isRead && styles.unreadIconContainer,
            ]}
            >
                <Feather
                    name={meta.icon}
                    size={20}
                    color={colors.primary}
                />
            </View>

            <View style={styles.content}>
                <View style={styles.header}>
                    <Text
                        style={styles.title}
                        numberOfLines={2}
                    >
                        {notification.title}
                    </Text>

                    {!notification.isRead && (
                        <View style={styles.unreadDot} />
                    )}
                </View>

                <Text style={styles.description}>
                    {notification.message}
                </Text>

                <View style={styles.footer}>
                    <Text style={styles.typeText}>
                        {meta.label}
                    </Text>

                    <Text style={styles.timeText}>
                        {formatDate(notification.createdAt)}
                    </Text>
                </View>

                {notification.bookmarkId !== null && (
                    <View style={styles.openRow}>
                        <Text style={styles.openText}>
                            Mở Bookmark
                        </Text>

                        <Feather
                            name="arrow-right"
                            size={15}
                            color={colors.primary}
                        />
                    </View>
                )}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        padding: spacing.md,
        gap: spacing.md,
    },

    unreadContainer: {
        borderColor: colors.primary,
        backgroundColor: colors.primarySelected,
    },

    iconContainer: {
        width: 42,
        height: 42,
        borderRadius: radius.sm,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },

    unreadIconContainer: {
        backgroundColor: colors.surface,
    },

    content: {
        flex: 1,
        gap: spacing.sm,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },

    title: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '700',
        flex: 1,
    },

    unreadDot: {
        width: 9,
        height: 9,
        borderRadius: 5,
        backgroundColor: colors.primary,
        marginTop: 5,
    },

    description: {
        ...typography.caption,
        color: colors.textSecondary,
        lineHeight: 20,
    },

    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: spacing.xs,
    },

    typeText: {
        ...typography.caption,
        color: colors.primary,
        fontWeight: '600',
    },

    timeText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    openRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginTop: spacing.xs,
    },

    openText: {
        ...typography.caption,
        color: colors.primary,
        fontWeight: '600',
    },

    pressed: {
        opacity: 0.7,
    },
});
