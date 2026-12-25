import { useState, useRef } from 'react';
import {
    Alert,
    Keyboard,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { UNKNOWN_TAG } from '../domain/tags';
import { getNewTagError } from '../utils/tags';

import {
    colors,
    radius,
    spacing,
    typography,
} from '../theme';

type BookmarkTagData = {
    tags: string[];
};

type TagManagementScreenProps = {
    tags: string[];
    bookmarks: BookmarkTagData[];
    onBack: () => void;
    onAddTag: (name: string) => Promise<string>;
    onRenameTag: (oldName: string, newName: string) => Promise<string>;
    onRemoveTag: (name: string) => Promise<void>;
};

export default function TagManagementScreen({
    tags,
    bookmarks,
    onBack,
    onAddTag,
    onRenameTag,
    onRemoveTag,
}: TagManagementScreenProps) {
    const [newTagName, setNewTagName] = useState('');
    const [editingTag, setEditingTag] = useState<string | null>(null);
    const [editedTagName, setEditedTagName] = useState('');
    const [tagToRemove, setTagToRemove] = useState<string | null>(null);
    const skipBlurSaveRef = useRef(false);
    const savingRef = useRef(false);

    const getBookmarkCount = (tagName: string) =>
        bookmarks.filter((bookmark) => bookmark.tags.includes(tagName)).length;

    const handleCreateTag = async () => {
        if (savingRef.current) return;
        const normalizedName = newTagName.trim();

        const error = getNewTagError(normalizedName, tags);
        if (error) {
            Alert.alert('Không thể tạo thẻ', error);
            return;
        }

        savingRef.current = true;
        try {
            await onAddTag(normalizedName);
            setNewTagName('');
            Keyboard.dismiss();
        } catch (caught) {
            Alert.alert('Không thể tạo thẻ', caught instanceof Error ? caught.message : 'Vui lòng thử lại.');
        } finally {
            savingRef.current = false;
        }
    };

    const handleStartRename = (tagName: string) => {
        if (savingRef.current) return;
        Keyboard.dismiss();
        setEditingTag(tagName);
        setEditedTagName(tagName);
    };

    const handleCancelRename = () => {
        if (savingRef.current) return;
        skipBlurSaveRef.current = false;
        setEditingTag(null);
        setEditedTagName('');
        Keyboard.dismiss();
    };

    const handleSaveRename = async () => {
        if (!editingTag || savingRef.current) return;

        const normalizedName = editedTagName.trim();

        if (!normalizedName) {
            Alert.alert('Thiếu tên thẻ', 'Tên thẻ không được để trống.');
            return;
        }

        if (normalizedName.length > 30) {
            Alert.alert('Tên thẻ quá dài', 'Tên thẻ chỉ được tối đa 30 ký tự.');
            return;
        }

        const duplicated = tags.some(
            (tag) =>
                tag !== editingTag &&
                tag.toLocaleLowerCase() === normalizedName.toLocaleLowerCase()
        );

        if (duplicated) {
            Alert.alert('Thẻ đã tồn tại', 'Vui lòng chọn một tên thẻ khác.');
            return;
        }

        savingRef.current = true;
        try {
            if (normalizedName !== editingTag) {
                await onRenameTag(editingTag, normalizedName);
            }
            setEditingTag(null);
            setEditedTagName('');
            Keyboard.dismiss();
        } catch (caught) {
            Alert.alert('Không thể đổi tên thẻ', caught instanceof Error ? caught.message : 'Vui lòng thử lại.');
        } finally {
            savingRef.current = false;
        }
    };

    const getRemoveMessage = (tagName: string) => {
        const count = getBookmarkCount(tagName);
        if (count === 0) return `Thẻ "${tagName}" chưa được bookmark nào sử dụng.`;
        const usage = `Thẻ "${tagName}" đang được ${count} bookmark sử dụng.`;
        const onlyTagCount = tagName === UNKNOWN_TAG ? 0
            : bookmarks.filter(({ tags: used }) => used.length === 1 && used[0] === tagName).length;
        const moved = onlyTagCount > 0
            ? ` ${onlyTagCount} bookmark không có thẻ nào khác sẽ được gắn thẻ "${UNKNOWN_TAG}".` : '';
        return `${usage} Thẻ sẽ bị gỡ khỏi các bookmark này.${moved} Không bookmark nào bị xóa.`;
    };

    const handleRemoveTag = async () => {
        const tagName = tagToRemove;
        setTagToRemove(null);
        if (tagName === null || savingRef.current) return;
        savingRef.current = true;
        try {
            await onRemoveTag(tagName);
        } catch (caught) {
            Alert.alert('Không thể xóa thẻ', caught instanceof Error ? caught.message : 'Vui lòng thử lại.');
        } finally {
            savingRef.current = false;
        }
    };

    return (
        <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
        >
            <View style={styles.header}>
                <Pressable
                    onPress={onBack}
                    style={({ pressed }) => [
                        styles.backButton,
                        pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Quay lại Cài đặt"
                    hitSlop={8}
                >
                    <Feather
                        name="chevron-left"
                        size={24}
                        color={colors.textPrimary}
                    />
                </Pressable>

                <Text style={styles.screenTitle}>
                    Quản lý thẻ
                </Text>
            </View>

            <View style={styles.summaryRow}>
                <Text style={styles.summaryTitle}>
                    {tags.length} thẻ trong thư viện
                </Text>
                <Text style={styles.summaryCount}>
                    {bookmarks.length} bookmark
                </Text>
            </View>

            <View style={styles.tagCard}>
                {tags.length > 0 ? (
                    tags.map((tagName, index) => (
                        <View key={tagName}>
                            <View style={styles.tagRow}>
                                <View style={styles.tagInformation}>
                                    {editingTag === tagName ? (
                                        <TextInput
                                            style={styles.renameInput}
                                            value={editedTagName}
                                            onChangeText={setEditedTagName}
                                            autoFocus
                                            maxLength={30}
                                            selectTextOnFocus
                                            returnKeyType="done"
                                            onSubmitEditing={handleSaveRename}
                                            onBlur={() => {
                                                if (skipBlurSaveRef.current) {
                                                    skipBlurSaveRef.current = false;
                                                    return;
                                                }

                                                handleSaveRename();
                                            }}
                                            placeholder="Nhập tên thẻ mới"
                                            placeholderTextColor={colors.textSecondary}
                                            accessibilityLabel={`Tên mới cho thẻ ${tagName}`}
                                        />
                                    ) : (
                                        <Text style={styles.tagName}>
                                            {tagName}
                                        </Text>
                                    )}

                                    <Text style={styles.bookmarkCount}>
                                        {getBookmarkCount(tagName)} bookmark
                                    </Text>
                                </View>

                                {editingTag === tagName ? (
                                    <View style={styles.actions}>
                                        <Pressable
                                            onPressIn={() => {
                                                skipBlurSaveRef.current = true;
                                            }}
                                            onPress={() => {
                                                skipBlurSaveRef.current = false;
                                                handleSaveRename();
                                            }}
                                            style={styles.actionButton}
                                            accessibilityRole="button"
                                            accessibilityLabel="Lưu tên thẻ"
                                            hitSlop={6}
                                        >
                                            <Feather
                                                name="check"
                                                size={19}
                                                color={colors.primary}
                                            />
                                        </Pressable>

                                        <Pressable
                                            onPressIn={() => {
                                                skipBlurSaveRef.current = true;
                                            }}
                                            onPress={handleCancelRename}
                                            style={styles.actionButton}
                                            accessibilityRole="button"
                                            accessibilityLabel="Hủy đổi tên thẻ"
                                            hitSlop={6}
                                        >
                                            <Feather
                                                name="x"
                                                size={20}
                                                color={colors.textSecondary}
                                            />
                                        </Pressable>
                                    </View>
                                ) : (
                                    <View style={styles.actions}>
                                        <Pressable
                                            onPressIn={() => {
                                                if (editingTag !== null) {
                                                    skipBlurSaveRef.current = true;
                                                }
                                            }}
                                            onPress={() => {
                                                if (editingTag !== null) {
                                                    skipBlurSaveRef.current = false;
                                                    handleSaveRename();
                                                    return;
                                                }

                                                handleStartRename(tagName);
                                            }}
                                            style={styles.renameButton}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Đổi tên thẻ ${tagName}`}
                                            hitSlop={6}
                                        >
                                            <Feather
                                                name="edit-2"
                                                size={16}
                                                color={colors.primary}
                                            />
                                            <Text style={styles.renameText}>
                                                Đổi tên
                                            </Text>
                                        </Pressable>

                                        <Pressable
                                            onPressIn={() => {
                                                if (editingTag !== null) {
                                                    skipBlurSaveRef.current = true;
                                                }
                                            }}
                                            onPress={() => {
                                                if (editingTag !== null) {
                                                    skipBlurSaveRef.current = false;
                                                    handleSaveRename();
                                                    return;
                                                }

                                                setTagToRemove(tagName);
                                            }}
                                            style={styles.actionButton}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Xóa thẻ ${tagName}`}
                                            hitSlop={6}
                                        >
                                            <Feather
                                                name="trash-2"
                                                size={18}
                                                color="#DC2626"
                                            />
                                        </Pressable>
                                    </View>
                                )}
                            </View>

                            {index < tags.length - 1 ? (
                                <View style={styles.divider} />
                            ) : null}
                        </View>
                    ))
                ) : (
                    <View style={styles.emptyState}>
                        <Feather
                            name="tag"
                            size={24}
                            color={colors.textSecondary}
                        />
                        <Text style={styles.emptyText}>
                            Chưa có thẻ nào trong thư viện.
                        </Text>
                    </View>
                )}
            </View>

            <Text style={styles.helperText}>
                Một Bookmark có thể có nhiều thẻ, nên tổng lượt gắn thẻ có thể lớn hơn số Bookmark.
            </Text>

            <View style={styles.createSection}>
                <Text style={styles.fieldLabel}>
                    Tên thẻ mới · Không bắt buộc
                </Text>

                <TextInput
                    style={styles.newTagInput}
                    value={newTagName}
                    onChangeText={setNewTagName}
                    placeholder="Nhập tên thẻ"
                    placeholderTextColor={colors.textSecondary}
                    maxLength={30}
                    returnKeyType="done"
                    onSubmitEditing={handleCreateTag}
                    accessibilityLabel="Tên thẻ mới"
                />

                <Pressable
                    onPress={handleCreateTag}
                    style={({ pressed }) => [
                        styles.createButton,
                        pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                >
                    <Text style={styles.createButtonText}>
                        Tạo thẻ
                    </Text>
                </Pressable>
            </View>

            <View style={styles.infoRow}>
                <Feather
                    name="info"
                    size={16}
                    color={colors.textSecondary}
                />
                <Text style={styles.helperText}>
                    Xóa thẻ sẽ gỡ thẻ đó khỏi Bookmark; Bookmark không còn thẻ nào sẽ được gắn thẻ &quot;{UNKNOWN_TAG}&quot;. Không xóa bất kỳ Bookmark nào.
                </Text>
            </View>

            <ConfirmDialog
                visible={tagToRemove !== null}
                title="Xóa thẻ"
                message={tagToRemove === null ? '' : getRemoveMessage(tagToRemove)}
                confirmText="Xóa thẻ"
                cancelText="Hủy"
                destructive
                onConfirm={() => void handleRemoveTag()}
                onCancel={() => setTagToRemove(null)}
            />
        </ScrollView>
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
        gap: spacing.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    backButton: {
        width: 28,
        height: 34,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    screenTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '700',
        fontSize: 18,
    },
    summaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    summaryTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '600',
    },
    summaryCount: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    tagCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        paddingHorizontal: spacing.md,
    },
    tagRow: {
        minHeight: 61,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
    },
    tagInformation: {
        flex: 1,
        minWidth: 0,
        gap: 4,
    },
    tagName: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    bookmarkCount: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    renameButton: {
        minHeight: 36,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: spacing.xs,
    },
    renameText: {
        ...typography.caption,
        color: colors.primary,
        fontWeight: '600',
    },
    actionButton: {
        width: 30,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    renameInput: {
        minHeight: 38,
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: radius.sm,
        paddingHorizontal: spacing.sm,
        ...typography.body,
        color: colors.textPrimary,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
    },
    helperText: {
        ...typography.caption,
        color: colors.textSecondary,
        lineHeight: 18,
    },
    createSection: {
        gap: spacing.sm,
        marginTop: spacing.xs,
    },
    fieldLabel: {
        ...typography.caption,
        color: colors.textPrimary,
        fontWeight: '600',
    },
    newTagInput: {
        minHeight: 46,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        paddingHorizontal: spacing.md,
        backgroundColor: colors.surface,
        ...typography.body,
        color: colors.textPrimary,
    },
    createButton: {
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        borderRadius: radius.sm,
    },
    createButtonText: {
        ...typography.body,
        color: colors.surface,
        fontWeight: '700',
    },
    emptyState: {
        minHeight: 90,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
    },
    emptyText: {
        ...typography.caption,
        color: colors.textSecondary,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.xs,
        marginTop: spacing.xs,
    },
    pressed: {
        opacity: 0.65,
    },
});
