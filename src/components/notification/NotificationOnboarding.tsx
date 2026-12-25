import { Feather } from '@expo/vector-icons';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { hasNotificationPermission, requestNotificationPermission } from '../../reminder';
import { colors, radius, spacing, typography } from '../../theme';

const SEEN_KEY = 'savecue.onboarding.notifications';

/**
 * Shown once, on the first launch, when notifications are not allowed yet.
 * The system dialog only opens if the user taps "Bật thông báo": Android stops asking after
 * two refusals, so we do not spend one on a user who has not seen why reminders matter.
 */
export default function NotificationOnboarding() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let active = true;
        void (async () => {
            if (await Storage.getItem(SEEN_KEY)) return;
            if (await hasNotificationPermission()) {
                await Storage.setItem(SEEN_KEY, 'granted');
                return;
            }
            if (active) setVisible(true);
        })().catch(() => undefined);
        return () => { active = false; };
    }, []);

    const finish = async (enable: boolean) => {
        setVisible(false);
        await Storage.setItem(SEEN_KEY, enable ? 'asked' : 'later').catch(() => undefined);
        if (enable) await requestNotificationPermission().catch(() => false);
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={() => void finish(false)}>
            <View style={styles.backdrop}>
                <View style={styles.card}>
                    <View style={styles.icon}>
                        <Feather name="bell" size={28} color={colors.primary} />
                    </View>
                    <Text style={styles.title}>Bật nhắc xem lại?</Text>
                    <Text style={styles.body}>
                        SaveCue gửi thông báo đúng giờ bạn đặt để nhắc xem lại nội dung đã lưu.
                        Chỉ những nội dung bạn tự đặt nhắc mới có thông báo.
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
                        onPress={() => void finish(true)}
                    >
                        <Text style={styles.primaryText}>Bật thông báo</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
                        onPress={() => void finish(false)}
                    >
                        <Text style={styles.secondaryText}>Để sau</Text>
                    </Pressable>
                    <Text style={styles.caption}>Bạn có thể đổi lại trong Cài đặt bất cứ lúc nào.</Text>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(17, 24, 39, 0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.lg,
    },
    card: {
        width: '100%',
        maxWidth: 360,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg + spacing.sm,
        alignItems: 'center',
        gap: spacing.md,
    },
    icon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.primarySelected,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
    },
    body: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    primary: {
        alignSelf: 'stretch',
        backgroundColor: colors.primary,
        borderRadius: radius.sm,
        paddingVertical: spacing.md,
        alignItems: 'center',
        marginTop: spacing.xs,
    },
    primaryText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 15,
    },
    secondary: {
        alignSelf: 'stretch',
        borderRadius: radius.sm,
        paddingVertical: spacing.md,
        alignItems: 'center',
    },
    secondaryText: {
        color: colors.textSecondary,
        fontWeight: '600',
        fontSize: 15,
    },
    caption: {
        ...typography.caption,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    pressed: {
        opacity: 0.7,
    },
});
