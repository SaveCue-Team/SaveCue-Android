import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
} from 'react-native';

import { Feather } from '@expo/vector-icons';

import NotificationItem from '../components/notification/NotificationItem';

import type { AppNotification } from '../types/notification';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../theme';

type NotificationScreenProps = {
    notifications: AppNotification[];
    onPressNotification: (notification: AppNotification) => void;
    onMarkAllAsRead: () => void;
};

export default function NotificationScreen({
    notifications,
    onPressNotification,
    onMarkAllAsRead,
}: NotificationScreenProps) {
    const unreadNotifications = notifications.filter(
        (item) => !item.isRead
    );

    const personalNotifications = notifications.filter(
        (item) => item.type === 'PERSONAL_REMINDER'
    );

    const generalNotifications = notifications.filter(
        (item) => item.type !== 'PERSONAL_REMINDER'
    );

    const renderSection = (
        title: string,
        items: AppNotification[]
    ) => {
        if (items.length === 0) return null;

        return (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                        {title}
                    </Text>

                    <Text style={styles.count}>
                        {items.length}
                    </Text>
                </View>

                <View style={styles.notificationList}>
                    {items.map((notification) => (
                        <NotificationItem
                            key={notification.id}
                            notification={notification}
                            onPress={onPressNotification}
                        />
                    ))}
                </View>
            </View>
        );
    };

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.header}>
                <View style={styles.headerText}>
                    <Text style={styles.title}>
                        Thông báo
                    </Text>

                    <Text style={styles.subtitle}>
                        Đừng bỏ lỡ nội dung đã lưu.
                    </Text>
                </View>

                <View style={styles.headerIcon}>
                    <Feather
                        name="bell"
                        size={22}
                        color={colors.primary}
                    />
                </View>
            </View>

            <View style={styles.summary}>
                <View style={styles.summaryText}>
                    <Text style={styles.sectionTitle}>
                        Tất cả thông báo
                    </Text>

                    <Text style={styles.count}>
                        {unreadNotifications.length} chưa đọc
                    </Text>
                </View>

                {unreadNotifications.length > 0 && (
                    <Pressable
                        onPress={onMarkAllAsRead}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                            styles.markAllButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.markAllText}>
                            Đánh dấu tất cả đã đọc
                        </Text>
                    </Pressable>
                )}
            </View>

            {notifications.length > 0 ? (
                <>
                    {renderSection(
                        'Nhắc riêng',
                        personalNotifications
                    )}

                    {renderSection(
                        'Nhắc chung',
                        generalNotifications
                    )}
                </>
            ) : (
                <View style={styles.emptyState}>
                    <View style={styles.emptyIcon}>
                        <Feather
                            name="bell-off"
                            size={32}
                            color={colors.textSecondary}
                        />
                    </View>

                    <Text style={styles.emptyTitle}>
                        Chưa có thông báo nào
                    </Text>

                    <Text style={styles.emptyDescription}>
                        Những thông báo nhắc nhở và đề cử
                        sẽ xuất hiện ở đây.
                    </Text>
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },

    content: {
        flexGrow: 1,
        padding: spacing.lg,
        gap: spacing.lg,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    headerText: {
        flex: 1,
        gap: spacing.xs,
    },

    title: {
        ...typography.screenTitle,
        color: colors.textPrimary,
    },

    subtitle: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: radius.sm,
        backgroundColor: colors.primarySelected,
        alignItems: 'center',
        justifyContent: 'center',
    },

    summary: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },

    summaryText: {
        gap: spacing.xs,
    },

    section: {
        gap: spacing.md,
    },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    sectionTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '700',
    },

    count: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    markAllButton: {
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.sm,
    },

    markAllText: {
        ...typography.caption,
        color: colors.primary,
        fontWeight: '600',
    },

    notificationList: {
        gap: spacing.md,
    },

    emptyState: {
        flex: 1,
        minHeight: 260,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
        gap: spacing.sm,
    },

    emptyIcon: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.sm,
    },

    emptyTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '700',
    },

    emptyDescription: {
        ...typography.caption,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },

    pressed: {
        opacity: 0.6,
    },
});
