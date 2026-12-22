import { useState } from 'react';
import {
    Alert,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import * as IntentLauncher from 'expo-intent-launcher';
import * as Application from 'expo-application';

import { Feather } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';

import TagManagementScreen from './TagManagementScreen';

import {
    colors,
    radius,
    spacing,
    typography,
} from '../theme';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

type BookmarkTagData = {
    tags: string[];
};

type SettingsScreenProps = {
    tags: string[];
    bookmarks: BookmarkTagData[];
    onAddTag: (name: string) => Promise<string>;
    onRenameTag: (oldName: string, newName: string) => Promise<string>;
    onRemoveTag: (name: string) => Promise<void>;
};

type SettingsRowProps = {
    icon: FeatherIconName;
    title: string;
    description: string;
    trailingText?: string;
    onPress: () => void;
    iconColor?: string;
};

export default function SettingsScreen({
    tags,
    bookmarks,
    onAddTag,
    onRenameTag,
    onRemoveTag,
}: SettingsScreenProps) {
    const [showTagManagement, setShowTagManagement] = useState(false);

    const showNotAvailable = (featureName: string) => {
        Alert.alert(
            featureName,
            'Chức năng này sẽ được triển khai ở công đoạn tiếp theo.',
            [{ text: 'Đã hiểu' }]
        );
    };

    const openAndroidAppSettings = async () => {
        try {
            if (Platform.OS === 'android') {
                const packageName = Application.applicationId;

                if (!packageName) {
                    throw new Error('Không xác định được package ID.');
                }

                await IntentLauncher.startActivityAsync(
                    IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS,
                    {
                        extra: {
                            'android.provider.extra.APP_PACKAGE': packageName,
                        },
                    }
                );

                return;
            }

            await Linking.openSettings();
        } catch {
            Alert.alert(
                'Không thể mở cài đặt thông báo',
                'Bạn hãy mở Cài đặt Android và tìm ứng dụng để quản lý quyền thông báo.',
                [{ text: 'Đã hiểu' }]
            );
        }
    };

    if (showTagManagement) {
        return (
            <TagManagementScreen
                tags={tags}
                bookmarks={bookmarks}
                onBack={() => setShowTagManagement(false)}
                onAddTag={onAddTag}
                onRenameTag={onRenameTag}
                onRemoveTag={onRemoveTag}
            />
        );
    }

    return (
        <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
        >
            <View style={styles.header}>
                <Text style={styles.screenTitle}>
                    Cài đặt
                </Text>
                <Text style={styles.screenSubtitle}>
                    Một thư viện, theo cách của bạn.
                </Text>
            </View>

            <SettingsSection title="Thông báo & nhắc xem">
                <SettingsRow
                    icon="bell"
                    iconColor="#DC2626"
                    title="Nhắc tự động"
                    description="Cấu hình các lịch nhắc tự động"
                    trailingText="Thiết lập"
                    onPress={() => showNotAvailable('Nhắc tự động')}
                />
                <View style={styles.rowDivider} />
                <SettingsRow
                    icon="shield"
                    title="Quyền thông báo"
                    description="Quản lý quyền gửi thông báo"
                    trailingText="Cài đặt"
                    onPress={openAndroidAppSettings}
                />
                <View style={styles.rowDivider} />
                <SettingsRow
                    icon="clock"
                    title="Nhắc riêng theo lịch"
                    description="Quản lý lịch nhắc của Bookmark"
                    trailingText="Xem lịch"
                    onPress={() => showNotAvailable('Nhắc riêng theo lịch')}
                />
            </SettingsSection>

            <SettingsSection title="Thư viện & hiển thị">
                <SettingsRow
                    icon="tag"
                    title="Quản lý thẻ"
                    description={
                        tags.length > 0
                            ? `${tags.length} thẻ · ${bookmarks.length} bookmark`
                            : 'Chưa có thẻ nào trong thư viện'
                    }
                    onPress={() => setShowTagManagement(true)}
                />
                <View style={styles.rowDivider} />
                <SettingsRow
                    icon="sun"
                    title="Giao diện"
                    description="Tùy chỉnh giao diện ứng dụng"
                    trailingText="Sáng"
                    onPress={() => showNotAvailable('Giao diện')}
                />
                <View style={styles.rowDivider} />
                <SettingsRow
                    icon="image"
                    title="Quyền ảnh & tệp"
                    description="Chỉ truy cập nội dung bạn chọn"
                    onPress={() => showNotAvailable('Quyền ảnh & tệp')}
                />
            </SettingsSection>

            <View style={styles.card}>
                <SettingsRow
                    icon="info"
                    title="Về ứng dụng"
                    description="SaveCue · Phiên bản thử nghiệm"
                    onPress={() => showNotAvailable('Về ứng dụng')}
                />
                <View style={styles.rowDivider} />
                <Pressable
                    onPress={() =>
                        showNotAvailable('Chính sách quyền riêng tư & điều khoản')
                    }
                    style={({ pressed }) => [
                        styles.policyRow,
                        pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                >
                    <Text style={styles.policyText}>
                        Chính sách quyền riêng tư & điều khoản
                    </Text>
                    <Feather
                        name="chevron-right"
                        size={18}
                        color={colors.textSecondary}
                    />
                </Pressable>
            </View>
        </ScrollView>
    );
}

function SettingsSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>
                {title}
            </Text>
            <View style={styles.card}>
                {children}
            </View>
        </View>
    );
}

function SettingsRow({
    icon,
    title,
    description,
    trailingText,
    onPress,
    iconColor = colors.primary,
}: SettingsRowProps) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.settingRow,
                pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${description}`}
        >
            <View style={styles.iconContainer}>
                <Feather
                    name={icon}
                    size={19}
                    color={iconColor}
                />
            </View>

            <View style={styles.rowContent}>
                <Text style={styles.rowTitle}>
                    {title}
                </Text>
                <Text style={styles.rowDescription}>
                    {description}
                </Text>
            </View>

            {trailingText ? (
                <Text style={styles.trailingText}>
                    {trailingText}
                </Text>
            ) : null}

            <Feather
                name="chevron-right"
                size={18}
                color={colors.textSecondary}
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        flexGrow: 1,
        padding: spacing.lg,
        paddingBottom: spacing.lg,
        gap: spacing.lg,
    },
    header: {
        gap: spacing.xs,
        marginBottom: spacing.xs,
    },
    screenTitle: {
        ...typography.screenTitle,
        color: colors.textPrimary,
    },
    screenSubtitle: {
        ...typography.caption,
        color: colors.textSecondary,
        fontSize: 14,
        lineHeight: 20,
    },
    section: {
        gap: spacing.sm,
    },
    sectionTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '700',
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        paddingHorizontal: spacing.md,
    },
    settingRow: {
        minHeight: 68,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
    },
    iconContainer: {
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.sm,
        backgroundColor: colors.primarySelected,
    },
    rowContent: {
        flex: 1,
        minWidth: 0,
        gap: 3,
    },
    rowTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '600',
    },
    rowDescription: {
        ...typography.caption,
        color: colors.textSecondary,
        lineHeight: 17,
    },
    trailingText: {
        ...typography.caption,
        color: colors.textSecondary,
        marginLeft: spacing.xs,
    },
    rowDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
    },
    policyRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    policyText: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    pressed: {
        opacity: 0.65,
    },
});
