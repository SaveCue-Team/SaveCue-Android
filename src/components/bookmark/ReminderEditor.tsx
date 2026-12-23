import { useEffect, useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ConfirmDialog from '../common/ConfirmDialog';
import { createReminderDate, formatDate, formatTime, parseReminder } from '../../utils/reminder';
import { colors, radius, spacing, typography } from '../../theme';

type Props = {
    initialDate: string;
    initialTime: string;
    displayTitle: string;
    onSave: (date: string, time: string) => void;
    onRemove: () => void;
    onClose: () => void;
};

export default function ReminderEditor({ initialDate, initialTime, displayTitle, onSave, onRemove, onClose }: Props) {
    const insets = useSafeAreaInsets();
    const [initialDraft] = useState(() => {
        const defaultReminder = Date.now() + 60_000;
        return {
            date: initialDate || formatDate(defaultReminder),
            time: initialTime || formatTime(defaultReminder),
        };
    });
    const [tempReminderDate, setTempReminderDate] = useState(initialDraft.date);
    const [tempReminderTime, setTempReminderTime] = useState(initialDraft.time);
    const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);
    const [keyboardVisible, setKeyboardVisible] = useState(false);
    const [confirmReminderClose, setConfirmReminderClose] = useState(false);

    useEffect(() => {
        const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
        const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
        return () => {
            show.remove();
            hide.remove();
        };
    }, []);

    const closeReminderModal = () => {
        Keyboard.dismiss();
        setPickerMode(null);
        setConfirmReminderClose(false);
        onClose();
    };

    const requestCloseReminderModal = () => {
        if (keyboardVisible) {
            Keyboard.dismiss();
            return;
        }
        setPickerMode(null);
        if (tempReminderDate === initialDraft.date && tempReminderTime === initialDraft.time) {
            closeReminderModal();
        } else {
            setConfirmReminderClose(true);
        }
    };

    const saveReminderEditor = () => {
        try {
            if (parseReminder(tempReminderDate, tempReminderTime) === null) {
                throw new Error('Vui lòng nhập đầy đủ ngày và giờ nhắc.');
            }
            onSave(tempReminderDate, tempReminderTime);
            closeReminderModal();
        } catch (error) {
            Alert.alert('Thời gian nhắc không hợp lệ', error instanceof Error ? error.message : 'Vui lòng kiểm tra lại ngày và giờ.');
        }
    };

    const handlePickerChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        if (event.type !== 'dismissed' && selectedDate) {
            if (pickerMode === 'date') setTempReminderDate(formatDate(selectedDate.getTime()));
            if (pickerMode === 'time') setTempReminderTime(formatTime(selectedDate.getTime()));
        }
        setPickerMode(null);
    };

    const openDatePicker = () => {
        Keyboard.dismiss();
        setPickerMode('date');
    };
    const openTimePicker = () => {
        Keyboard.dismiss();
        setPickerMode('time');
    };

    return (
        <>
            <Modal
                visible
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={requestCloseReminderModal}
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    keyboardVerticalOffset={0}
                >
                    <Pressable
                        style={styles.modalBackdrop}
                        onPress={requestCloseReminderModal}
                    />

                    <View style={[
                        styles.reminderSheet,
                        { paddingBottom: Math.max(insets.bottom, spacing.lg) },
                    ]}
                    >
                        <View style={styles.sheetHandle} />

                        <View style={styles.sheetHeader}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.sheetTitle}>
                                    Sửa nhắc riêng
                                </Text>
                                <Text style={styles.sheetSubtitle}>
                                    {`Dành cho "${displayTitle}"`}
                                </Text>
                            </View>

                            <Pressable
                                onPress={requestCloseReminderModal}
                                accessibilityRole="button"
                                accessibilityLabel="Đóng tùy chọn nhắc"
                                style={styles.closeButton}
                            >
                                <Feather
                                    name="x"
                                    size={21}
                                    color={colors.textSecondary}
                                />
                            </Pressable>
                        </View>

                        <View style={styles.sheetReminderStatus}>
                            <View style={styles.reminderHeading}>
                                <View style={styles.reminderIcon}>
                                    <Feather
                                        name="bell"
                                        size={17}
                                        color={colors.primary}
                                    />
                                </View>

                                <View>
                                    <Text style={styles.reminderTitle}>
                                        Bật nhắc riêng
                                    </Text>
                                    <Text style={styles.reminderSubtitle}>
                                        Chỉ nhắc bookmark này
                                    </Text>
                                </View>
                            </View>

                            <View style={[styles.toggle, styles.toggleEnabled]}>
                                <View style={[
                                    styles.toggleThumb,
                                    styles.toggleThumbEnabled,
                                ]}
                                />
                            </View>
                        </View>

                        <View style={styles.sheetFields}>
                            <View style={styles.sheetField}>
                                <Text style={styles.fieldLabel}>
                                    Ngày nhắc
                                </Text>

                                <View style={styles.dateInputWrapper}>
                                    <TextInput
                                        style={styles.sheetInput}
                                        value={tempReminderDate}
                                        onChangeText={setTempReminderDate}
                                        placeholder="DD/MM/YYYY"
                                        placeholderTextColor={
                                            colors.textSecondary
                                        }
                                        keyboardType="numeric"
                                        maxLength={10}
                                    />

                                    <Pressable
                                        onPress={openDatePicker}
                                        accessibilityRole="button"
                                        accessibilityLabel="Chọn ngày nhắc"
                                        hitSlop={10}
                                        style={styles.pickerButton}
                                    >
                                        <Feather
                                            name="calendar"
                                            size={18}
                                            color={colors.primary}
                                        />
                                    </Pressable>
                                </View>
                            </View>

                            <View style={styles.sheetField}>
                                <Text style={styles.fieldLabel}>
                                    Thời gian
                                </Text>

                                <View style={styles.dateInputWrapper}>
                                    <TextInput
                                        style={styles.sheetInput}
                                        value={tempReminderTime}
                                        onChangeText={setTempReminderTime}
                                        placeholder="HH:mm"
                                        placeholderTextColor={
                                            colors.textSecondary
                                        }
                                        keyboardType="default"
                                        inputMode="text"
                                        autoCorrect={false}
                                        autoCapitalize="none"
                                        maxLength={5}
                                    />

                                    <Pressable
                                        onPress={openTimePicker}
                                        accessibilityRole="button"
                                        accessibilityLabel="Chọn giờ nhắc"
                                        hitSlop={10}
                                        style={styles.pickerButton}
                                    >
                                        <Feather
                                            name="clock"
                                            size={18}
                                            color={colors.primary}
                                        />
                                    </Pressable>
                                </View>
                            </View>
                        </View>

                        <View style={styles.reminderInfo}>
                            <Feather
                                name="calendar"
                                size={17}
                                color={colors.primary}
                            />

                            <Text style={styles.reminderInfoText}>
                                Thời gian nhắc phải nằm trong tương lai.
                            </Text>
                        </View>

                        <Pressable
                            onPress={saveReminderEditor}
                            style={({ pressed }) => [
                                styles.saveButton,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text style={styles.saveButtonText}>
                                Lưu lịch nhắc
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                onRemove();
                                closeReminderModal();
                            }}
                            style={styles.removeReminderButton}
                        >
                            <Text style={styles.removeReminderText}>
                                Xóa nhắc riêng
                            </Text>
                        </Pressable>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <ConfirmDialog
                visible={confirmReminderClose}
                title="Hủy chỉnh sửa lịch nhắc?"
                message="Những thay đổi ngày và giờ nhắc chưa được lưu sẽ bị mất. Bạn có chắc chắn muốn đóng không?"
                confirmText="Đóng"
                cancelText="Tiếp tục chỉnh sửa"
                destructive
                onConfirm={() => {
                    setConfirmReminderClose(false);
                    closeReminderModal();
                }}
                onCancel={() => {
                    setConfirmReminderClose(false);
                }}
            />

            {pickerMode !== null && (
                <DateTimePicker
                    value={createReminderDate(
                        tempReminderDate,
                        tempReminderTime
                    )}
                    mode={pickerMode}
                    display={
                        Platform.OS === 'android'
                            ? pickerMode === 'date'
                                ? 'calendar'
                                : 'clock'
                            : 'spinner'
                    }
                    onChange={handlePickerChange}
                />
            )}


        </>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.35)',
    },

    modalBackdrop: {
        ...StyleSheet.absoluteFill,
    },

    reminderSheet: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.lg,
        gap: spacing.md,
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
    },

    sheetHandle: {
        alignSelf: 'center',
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.border,
        marginBottom: spacing.xs,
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

    sheetSubtitle: {
        ...typography.caption,
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },

    closeButton: {
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
    },

    sheetReminderStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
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

    sheetFields: {
        flexDirection: 'row',
        gap: spacing.sm,
    },

    sheetField: {
        flex: 1,
        gap: spacing.xs,
    },

    fieldLabel: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.textPrimary,
    },

    dateInputWrapper: {
        minHeight: 46,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.background,
    },

    sheetInput: {
        flex: 1,
        minWidth: 0,
        ...typography.caption,
        color: colors.textPrimary,
        paddingVertical: spacing.sm,
    },

    pickerButton: {
        minWidth: 30,
        minHeight: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },

    reminderInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.sm,
        backgroundColor: colors.primarySelected,
    },

    reminderInfoText: {
        flex: 1,
        ...typography.caption,
        color: colors.textPrimary,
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

    pressed: {
        opacity: 0.7,
    },

    saveButtonText: {
        ...typography.body,
        fontWeight: '700',
        color: colors.surface,
    },

    removeReminderButton: {
        minHeight: 42,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
    },

    removeReminderText: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.error,
    },
});
