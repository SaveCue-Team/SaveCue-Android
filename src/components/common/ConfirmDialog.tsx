import {
    Modal,
    View,
    Text,
    Pressable,
    StyleSheet,
} from 'react-native';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme';

type ConfirmDialogProps = {
    visible: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    destructive?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function ConfirmDialog({
    visible,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    destructive = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onCancel}
        >
            <View style={styles.overlay}>
                <View style={styles.dialog}>
                    <Text style={styles.title}>
                        {title}
                    </Text>

                    <Text style={styles.message}>
                        {message}
                    </Text>

                    <View style={styles.actions}>
                        <Pressable
                            onPress={onCancel}
                            style={({ pressed }) => [
                                styles.button,
                                styles.cancelButton,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text style={styles.cancelText}>
                                {cancelText}
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={onConfirm}
                            style={({ pressed }) => [
                                styles.button,
                                destructive
                                    ? styles.destructiveButton
                                    : styles.confirmButton,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text style={styles.confirmButtonText}>
                                {confirmText}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },

    dialog: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        gap: spacing.md,
    },

    title: {
        ...typography.screenTitle,
        color: colors.textPrimary,
    },

    message: {
        ...typography.body,
        color: colors.textSecondary,
    },

    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: spacing.sm,
        marginTop: spacing.sm,
    },

    button: {
        flex: 1,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.md,
        borderRadius: radius.sm,
    },

    cancelButton: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
    },

    confirmButton: {
        backgroundColor: colors.primary
    },

    destructiveButton: {
        backgroundColor: colors.error,
    },

    cancelText: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '600',
    },

    confirmButtonText: {
        ...typography.body,
        color: '#FFFFFF',
        fontWeight: '600',
    },

    pressed: {
        opacity: 0.75,
    },
});
