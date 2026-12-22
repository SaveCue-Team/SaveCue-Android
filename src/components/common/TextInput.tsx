import { useState } from 'react';

import {
    View,
    Text,
    TextInput as RNTextInput,
    StyleSheet,
    type TextInputProps as RNTextInputProps,
} from 'react-native';

import { colors, spacing, radius, typography } from '../../theme';

type TextInputProps = RNTextInputProps & {
    label?: string;
    error?: string;
};

export default function TextInput({
    label,
    error,
    editable = true,
    style,
    onFocus,
    onBlur,
    ...props
}: TextInputProps) {
    const [focused, setFocused] = useState(false);

    return (
        <View style={styles.container}>
            {label && (
                <Text style={styles.label}>
                    {label}
                </Text>
            )}

            <RNTextInput
                {...props}
                editable={editable}
                placeholderTextColor={colors.textSecondary}
                onFocus={(event) => {
                    setFocused(true);
                    onFocus?.(event);
                }}
                onBlur={(event) => {
                    setFocused(false);
                    onBlur?.(event);
                }}
                style={[
                    styles.input,
                    focused && styles.focused,
                    !editable && styles.disabled,
                    error && styles.error,
                    style,
                ]}
            />

            {error && (
                <Text style={styles.errorText}>
                    {error}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: spacing.sm,
    },

    label: {
        ...typography.body,
        fontWeight: '500',
        color: colors.textPrimary,
    },

    input: {
        ...typography.body,
        minHeight: 48,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface,
        color: colors.textPrimary,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    focused: {
        borderColor: colors.primary,
    },

    disabled: {
        opacity: 0.5,
    },

    error: {
        borderColor: colors.error,
    },

    errorText: {
        ...typography.caption,
        color: colors.error,
    },
});
