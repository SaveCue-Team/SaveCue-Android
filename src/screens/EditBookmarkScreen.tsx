import { useCallback, useEffect, useRef, useState } from 'react';

import {
    View,
    Text,
    TextInput,
    ScrollView,
    Pressable,
    StyleSheet,
    Alert,
    Image,
    Keyboard,
    Modal,
    BackHandler,
} from 'react-native';

import ReminderEditor from '../components/bookmark/ReminderEditor';
import { formatDate, formatTime, parseReminder } from '../utils/reminder';

import { Feather } from '@expo/vector-icons';

import type { BookmarkCardData } from '../components/bookmark/BookmarkCard';
import ConfirmDialog from '../components/common/ConfirmDialog';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../theme';

type EditBookmarkScreenProps = {
    bookmark: BookmarkCardData;
    availableTags: string[];
    onBack: () => void;
    onSave: (
        id: string,
        changes: {
            alias: string | null;
            tags: string[];
            status: BookmarkCardData['status'];
            remindAt: number | null;
        }
    ) => Promise<void>;
};

const STATUS_OPTIONS = [
    {
        value: 'UNREAD',
        label: 'Chưa xem',
        color: '#B45309',
        background: '#FFF7ED',
        border: '#FED7AA',
    },
    {
        value: 'IN_PROGRESS',
        label: 'Đang xem',
        color: colors.primary,
        background: colors.primarySelected,
        border: '#C7D2FE',
    },
    {
        value: 'DONE',
        label: 'Đã xem',
        color: '#15803D',
        background: '#E8F5E9',
        border: '#A5D6A7',
    },
] as const;

export default function EditBookmarkScreen({
    bookmark,
    availableTags,
    onBack,
    onSave,
}: EditBookmarkScreenProps) {
    const savingRef = useRef(false);
    const [alias, setAlias] = useState(bookmark.alias ?? '');

    const [selectedTags, setSelectedTags] = useState<string[]>(
        bookmark.tags
    );

    const [selectedStatus, setSelectedStatus] = useState<
        BookmarkCardData['status']
    >(bookmark.status);

    const [reminderEnabled, setReminderEnabled] = useState(
        bookmark.remindAt !== null
    );

    const [reminderDate, setReminderDate] = useState(
        bookmark.remindAt !== null
            ? formatDate(bookmark.remindAt)
            : ''
    );

    const [reminderTime, setReminderTime] = useState(
        bookmark.remindAt !== null
            ? formatTime(bookmark.remindAt)
            : ''
    );

    const [imageFailed, setImageFailed] = useState(false);
    const [reminderModalVisible, setReminderModalVisible] = useState(false);
    const [tagModalVisible, setTagModalVisible] = useState(false);

    const [confirmAction, setConfirmAction] = useState<
        'SAVE' | 'BACK' | null
    >(null);

    const [pendingChanges, setPendingChanges] = useState<{
        alias: string | null;
        tags: string[];
        status: BookmarkCardData['status'];
        remindAt: number | null;
    } | null>(null);

    useEffect(() => {
        setAlias(bookmark.alias ?? '');
        setSelectedTags(bookmark.tags);
        setSelectedStatus(bookmark.status);

        setReminderEnabled(bookmark.remindAt !== null);

        setReminderDate(
            bookmark.remindAt !== null
                ? formatDate(bookmark.remindAt)
                : ''
        );

        setReminderTime(
            bookmark.remindAt !== null
                ? formatTime(bookmark.remindAt)
                : ''
        );

        setReminderModalVisible(false);
        setTagModalVisible(false);
        setConfirmAction(null);
        setPendingChanges(null);
        setImageFailed(false);
    }, [bookmark.id]);


    const displayTitle =
        bookmark.alias?.trim() ||
        bookmark.title?.trim() ||
        bookmark.url;

    const toggleTag = (tag: string) => {
        setSelectedTags((current) =>
            current.includes(tag)
                ? current.filter((item) => item !== tag)
                : [...current, tag]
        );
    };

    const openReminderEditor = () => {
        Keyboard.dismiss();
        setReminderModalVisible(true);
    };

    const hasUnsavedChanges = useCallback(() => {
        const originalReminderEnabled = bookmark.remindAt !== null;

        const originalReminderDate = originalReminderEnabled
            ? formatDate(bookmark.remindAt as number)
            : '';

        const originalReminderTime = originalReminderEnabled
            ? formatTime(bookmark.remindAt as number)
            : '';

        const hasReminderChanges =
            reminderEnabled !== originalReminderEnabled ||
            (reminderEnabled &&
                (
                    reminderDate !== originalReminderDate ||
                    reminderTime !== originalReminderTime
                ));

        const hasTagChanges =
            selectedTags.length !== bookmark.tags.length ||
            selectedTags.some((tag) => !bookmark.tags.includes(tag));

        return (
            (alias.trim() || null) !== (bookmark.alias?.trim() || null) ||
            selectedStatus !== bookmark.status ||
            hasReminderChanges ||
            hasTagChanges
        );
    }, [
        alias,
        selectedTags,
        selectedStatus,
        reminderEnabled,
        reminderDate,
        reminderTime,
        bookmark.id,
        bookmark.alias,
        bookmark.status,
        bookmark.remindAt,
        bookmark.tags,
    ]);

    const handleSave = () => {
        if (!hasUnsavedChanges()) {
            Keyboard.dismiss();
            onBack();
            return;
        }

        let remindAt: number | null = null;

        try {
            remindAt = reminderEnabled
                ? parseReminder(reminderDate, reminderTime)
                : null;
        } catch (error) {
            Alert.alert(
                'Thời gian nhắc không hợp lệ',
                error instanceof Error
                    ? error.message
                    : 'Vui lòng kiểm tra lại ngày và giờ.'
            );
            return;
        }

        setPendingChanges({
            alias: alias.trim() || null,
            tags: selectedTags,
            status: selectedStatus,
            remindAt,
        });

        setConfirmAction('SAVE');
    };

    const handleBack = useCallback(() => {
        if (savingRef.current) return;
        if (!hasUnsavedChanges()) {
            onBack();
            return;
        }

        setConfirmAction('BACK');
    }, [hasUnsavedChanges, onBack]);

    const handleConfirm = async () => {
        if (savingRef.current) return;
        const action = confirmAction;

        setConfirmAction(null);

        if (action === 'SAVE' && pendingChanges) {
            Keyboard.dismiss();
            savingRef.current = true;
            try {
                await onSave(bookmark.id, pendingChanges);
                setPendingChanges(null);
            } catch (caught) {
                Alert.alert('Không thể lưu bookmark', caught instanceof Error ? caught.message : 'Vui lòng thử lại.');
            } finally {
                savingRef.current = false;
            }
            return;
        }

        if (action === 'BACK') {
            setPendingChanges(null);
            onBack();
        }
    };

    const handleDismissConfirm = () => {
        setConfirmAction(null);
        setPendingChanges(null);
    };

    useEffect(() => {
        const subscription = BackHandler.addEventListener(
            'hardwareBackPress',
            () => {
                if (confirmAction !== null) {
                    return true;
                }

                if (reminderModalVisible) return true;

                if (tagModalVisible) {
                    setTagModalVisible(false);
                    return true;
                }

                handleBack();
                return true;
            }
        );

        return () => subscription.remove();
    }, [
        handleBack,
        confirmAction,
        reminderModalVisible,
        tagModalVisible,
    ]);

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Pressable
                    onPress={handleBack}
                    style={styles.headerButton}
                    accessibilityRole="button"
                    accessibilityLabel="Quay lại"
                >
                    <Feather
                        name="chevron-left"
                        size={25}
                        color={colors.textPrimary}
                    />
                </Pressable>

                <Text style={styles.headerTitle}>
                    Chỉnh sửa bookmark
                </Text>

                <View style={styles.headerRight} />
            </View>

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.previewCard}>
                    <View style={styles.previewThumbnail}>
                        {bookmark.thumbnailUrl && !imageFailed ? (
                            <Image
                                source={{ uri: bookmark.thumbnailUrl }}
                                style={styles.thumbnail}
                                resizeMode="cover"
                                onError={() => setImageFailed(true)}
                            />
                        ) : (
                            <View style={styles.thumbnailPlaceholder}>
                                <Feather
                                    name="image"
                                    size={28}
                                    color={colors.textSecondary}
                                />
                            </View>
                        )}
                    </View>

                    <View style={styles.previewInformation}>
                        <Text style={styles.previewLabel}>
                            TIÊU ĐỀ GỐC · GIỮ NGUYÊN
                        </Text>

                        <Text
                            style={styles.originalTitle}
                            numberOfLines={2}
                        >
                            {bookmark.title?.trim() || bookmark.url}
                        </Text>

                        <Text style={styles.sourceText}>
                            {bookmark.source.toUpperCase()}
                            {' · Đã lưu '}
                            {formatDate(bookmark.createdAt)}
                        </Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.fieldGroup}>
                        <View style={styles.labelRow}>
                            <Text style={styles.fieldLabel}>
                                Tên riêng
                            </Text>
                            <Text style={styles.optionalText}>
                                Không bắt buộc
                            </Text>
                        </View>

                        <TextInput
                            style={styles.input}
                            value={alias}
                            onChangeText={setAlias}
                            placeholder="Đặt tên gợi nhớ cho Bookmark"
                            placeholderTextColor={colors.textSecondary}
                            maxLength={100}
                            returnKeyType="done"
                        />
                    </View>

                    <View style={styles.fieldGroup}>
                        <View style={styles.labelRow}>
                            <Text style={styles.fieldLabel}>
                                Thẻ
                            </Text>
                            <Text style={styles.optionalText}>
                                Không bắt buộc
                            </Text>
                        </View>

                        <View style={styles.tagContainer}>
                            {selectedTags.map((tag) => (
                                <Pressable
                                    key={tag}
                                    onPress={() => toggleTag(tag)}
                                    style={styles.selectedTag}
                                >
                                    <Text style={styles.selectedTagText}>
                                        {tag}
                                    </Text>

                                    <Feather
                                        name="x"
                                        size={13}
                                        color={colors.textSecondary}
                                    />
                                </Pressable>
                            ))}

                            <Pressable
                                onPress={() => setTagModalVisible(true)}
                                style={styles.addTagButton}
                            >
                                <Feather
                                    name="plus"
                                    size={14}
                                    color={colors.textPrimary}
                                />
                                <Text style={styles.addTagText}>
                                    Thêm
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>
                            Trạng thái
                        </Text>

                        <View style={styles.statusContainer}>
                            {STATUS_OPTIONS.map((option) => {
                                const selected =
                                    selectedStatus === option.value;

                                return (
                                    <Pressable
                                        key={option.value}
                                        onPress={() =>
                                            setSelectedStatus(option.value)
                                        }
                                        style={[
                                            styles.statusOption,
                                            {
                                                borderColor: selected
                                                    ? option.color
                                                    : colors.border,
                                                backgroundColor: selected
                                                    ? option.background
                                                    : colors.surface,
                                            },
                                        ]}
                                        accessibilityRole="radio"
                                        accessibilityState={{ selected }}
                                    >
                                        <Text
                                            style={[
                                                styles.statusOptionText,
                                                { color: option.color },
                                                selected &&
                                                styles.statusSelectedText,
                                            ]}
                                            numberOfLines={1}
                                        >
                                            {option.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>
                </View>

                <View style={styles.reminderCard}>
                    <View style={styles.reminderHeader}>
                        <View style={styles.reminderHeading}>
                            <View style={styles.reminderIcon}>
                                <Feather
                                    name="bell"
                                    size={17}
                                    color={colors.primary}
                                />
                            </View>

                            <View style={styles.reminderTitleGroup}>
                                <Text style={styles.reminderTitle}>
                                    Nhắc riêng
                                </Text>

                                <Text style={styles.reminderSubtitle}>
                                    {reminderEnabled
                                        ? 'Nhắc riêng đang bật'
                                        : 'Chưa thiết lập lịch nhắc'}
                                </Text>
                            </View>
                        </View>

                        <Pressable
                            onPress={() => {
                                setReminderEnabled((current) => {
                                    const next = !current;

                                    if (next && !reminderDate) {
                                        const tomorrow = new Date();
                                        tomorrow.setDate(
                                            tomorrow.getDate() + 1
                                        );

                                        setReminderDate(
                                            formatDate(tomorrow.getTime())
                                        );

                                        setReminderTime('09:00');
                                    }

                                    return next;
                                });
                            }}
                            style={[
                                styles.toggle,
                                reminderEnabled && styles.toggleEnabled,
                            ]}
                            accessibilityRole="switch"
                            accessibilityState={{
                                checked: reminderEnabled,
                            }}
                        >
                            <View style={[
                                styles.toggleThumb,
                                reminderEnabled &&
                                styles.toggleThumbEnabled,
                            ]}
                            />
                        </Pressable>
                    </View>

                    {reminderEnabled && (
                        <Pressable
                            onPress={openReminderEditor}
                            style={styles.reminderEditRow}
                        >
                            <View style={styles.reminderEditInformation}>
                                <Text style={styles.reminderEditTitle}>
                                    Sửa ngày & giờ nhắc
                                </Text>

                                <Text style={styles.reminderEditSubtitle}>
                                    {reminderDate} · {reminderTime}
                                </Text>
                            </View>

                            <Feather
                                name="chevron-right"
                                size={19}
                                color={colors.textSecondary}
                            />
                        </Pressable>
                    )}

                    {!reminderEnabled && (
                        <Text style={styles.helperText}>
                            Bạn có thể bật nhắc riêng để không quên nội dung
                            đã lưu.
                        </Text>
                    )}
                </View>

                <Text style={styles.footerHint}>
                    Lần nhắc tiếp theo được xác định theo ngày và giờ bạn
                    thiết lập.
                </Text>
            </ScrollView>

            <View style={styles.bottomBar}>
                <Pressable
                    onPress={handleSave}
                    style={({ pressed }) => [
                        styles.saveButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Feather
                        name="check"
                        size={17}
                        color={colors.surface}
                    />

                    <Text style={styles.saveButtonText}>
                        Lưu thay đổi
                    </Text>
                </Pressable>
            </View>

            {reminderModalVisible && (
                <ReminderEditor
                    initialDate={reminderDate}
                    initialTime={reminderTime}
                    displayTitle={displayTitle}
                    onSave={(date, time) => {
                        setReminderDate(date);
                        setReminderTime(time);
                        setReminderEnabled(true);
                    }}
                    onRemove={() => {
                        setReminderEnabled(false);
                        setReminderDate('');
                        setReminderTime('');
                    }}
                    onClose={() => setReminderModalVisible(false)}
                />
            )}

            <Modal
                visible={tagModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setTagModalVisible(false)}
            >
                <View style={styles.tagModalOverlay}>
                    <Pressable
                        style={styles.tagModalBackdrop}
                        onPress={() => setTagModalVisible(false)}
                    />

                    <View style={styles.tagModalCard}>
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetTitle}>
                                Chọn thẻ
                            </Text>

                            <Pressable
                                onPress={() => setTagModalVisible(false)}
                                style={styles.closeButton}
                            >
                                <Feather
                                    name="x"
                                    size={21}
                                    color={colors.textSecondary}
                                />
                            </Pressable>
                        </View>

                        <ScrollView
                            style={styles.tagModalList}
                            showsVerticalScrollIndicator={false}
                        >
                            {availableTags.map((tag) => {
                                const selected = selectedTags.includes(tag);

                                return (
                                    <Pressable
                                        key={tag}
                                        onPress={() => toggleTag(tag)}
                                        style={styles.tagModalOption}
                                    >
                                        <Text style={[
                                            styles.tagModalOptionText,
                                            selected &&
                                            styles.tagModalOptionSelected,
                                        ]}
                                        >
                                            {tag}
                                        </Text>

                                        <Feather
                                            name={
                                                selected
                                                    ? 'check-square'
                                                    : 'square'
                                            }
                                            size={19}
                                            color={
                                                selected
                                                    ? colors.primary
                                                    : colors.textSecondary
                                            }
                                        />
                                    </Pressable>
                                );
                            })}

                            {availableTags.length === 0 && (
                                <Text style={styles.helperText}>
                                    Chưa có thẻ nào. Hãy tạo thẻ trong phần
                                    Cài đặt.
                                </Text>
                            )}
                        </ScrollView>

                        <Pressable
                            onPress={() => setTagModalVisible(false)}
                            style={styles.saveButton}
                        >
                            <Text style={styles.saveButtonText}>
                                Hoàn tất
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            <ConfirmDialog
                visible={confirmAction !== null}
                title={
                    confirmAction === 'SAVE'
                        ? 'Xác nhận lưu thay đổi?'
                        : 'Hủy chỉnh sửa?'
                }
                message={
                    confirmAction === 'SAVE'
                        ? 'Bạn có chắc chắn muốn lưu những thay đổi của Bookmark này không?'
                        : 'Những thay đổi chưa lưu sẽ bị mất. Bạn có muốn rời khỏi màn hình chỉnh sửa không?'
                }
                confirmText={
                    confirmAction === 'SAVE'
                        ? 'Lưu thay đổi'
                        : 'Rời khỏi'
                }
                cancelText="Tiếp tục chỉnh sửa"
                destructive={confirmAction === 'BACK'}
                onConfirm={handleConfirm}
                onCancel={handleDismissConfirm}
            />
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
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.surface,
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

    headerRight: {
        width: 34,
    },

    scroll: {
        flex: 1,
    },

    content: {
        padding: spacing.lg,
        paddingBottom: spacing.md,
        gap: spacing.md,
    },

    previewCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
    },

    previewThumbnail: {
        width: 76,
        height: 76,
        borderRadius: radius.sm,
        overflow: 'hidden',
        backgroundColor: colors.background,
    },

    thumbnail: {
        width: '100%',
        height: '100%',
    },

    thumbnailPlaceholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },

    previewInformation: {
        flex: 1,
        gap: spacing.xs,
    },

    previewLabel: {
        ...typography.caption,
        fontSize: 10,
        color: colors.textSecondary,
    },

    originalTitle: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    sourceText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    section: {
        gap: spacing.md,
        padding: spacing.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
    },

    fieldGroup: {
        gap: spacing.xs,
    },

    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },

    fieldLabel: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    optionalText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    input: {
        minHeight: 46,
        paddingHorizontal: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.background,
        ...typography.body,
        color: colors.textPrimary,
    },

    tagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },

    selectedTag: {
        minHeight: 34,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
    },

    selectedTagText: {
        ...typography.caption,
        color: colors.textPrimary,
    },

    addTagButton: {
        minHeight: 34,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
    },

    addTagText: {
        ...typography.caption,
        color: colors.textPrimary,
    },

    statusContainer: {
        flexDirection: 'row',
        gap: spacing.xs,
    },

    statusOption: {
        flex: 1,
        minHeight: 42,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xs,
        borderWidth: 1,
        borderRadius: radius.sm,
    },

    statusOptionText: {
        ...typography.caption,
        fontSize: 12,
    },

    statusSelectedText: {
        fontWeight: '700',
    },

    reminderCard: {
        gap: spacing.md,
        padding: spacing.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
    },

    reminderHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    reminderHeading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    reminderIcon: {
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.sm,
        backgroundColor: colors.primarySelected,
    },

    reminderTitleGroup: {
        gap: 2,
    },

    reminderTitle: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    reminderSubtitle: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    toggle: {
        width: 46,
        height: 26,
        justifyContent: 'center',
        padding: 3,
        borderRadius: 13,
        backgroundColor: colors.border,
    },

    toggleEnabled: {
        backgroundColor: colors.primary,
    },

    toggleThumb: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: colors.surface,
    },

    toggleThumbEnabled: {
        alignSelf: 'flex-end',
    },

    reminderEditRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    reminderEditInformation: {
        flex: 1,
        gap: spacing.xs,
    },

    reminderEditTitle: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.primary,
    },

    reminderEditSubtitle: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    helperText: {
        ...typography.caption,
        color: colors.textSecondary,
        lineHeight: 18,
    },

    footerHint: {
        ...typography.caption,
        color: colors.textSecondary,
        lineHeight: 18,
        paddingHorizontal: spacing.xs,
    },

    bottomBar: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.sm,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    saveButton: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        borderRadius: radius.sm,
        backgroundColor: colors.primary,
    },

    saveButtonText: {
        ...typography.body,
        fontWeight: '700',
        color: colors.surface,
    },

    pressed: {
        opacity: 0.7,
    },




    reminderSheetKeyboard: {
        paddingBottom: 0,
    },


    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    sheetTitle: {
        ...typography.body,
        fontWeight: '700',
        color: colors.textPrimary,
    },


    closeButton: {
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
    },











    tagModalOverlay: {
        flex: 1,
        justifyContent: 'center',
        padding: spacing.lg,
        backgroundColor: 'rgba(0,0,0,0.35)',
    },

    tagModalBackdrop: {
        ...StyleSheet.absoluteFill,
    },

    tagModalCard: {
        maxHeight: '75%',
        padding: spacing.lg,
        gap: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
    },

    tagModalList: {
        flexGrow: 0,
    },

    tagModalOption: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingHorizontal: spacing.xs,
    },

    tagModalOptionText: {
        ...typography.body,
        color: colors.textPrimary,
    },

    tagModalOptionSelected: {
        color: colors.primary,
        fontWeight: '600',
    },
});
