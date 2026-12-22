import {
    Pressable,
    Text,
    StyleSheet,
    type ViewStyle,
} from 'react-native';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme';

type ButtonProps = {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'destructive';
    disabled?: boolean;
    style?: ViewStyle;
};

export default function Button({
    title,
    onPress,
    variant = 'primary',
    disabled = false,
    style,
}: ButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={({ pressed }) => [
                styles.base,
                styles[variant],
                disabled && styles.disabled,
                pressed && !disabled && styles.pressed,
                style,
            ]}
        >
            <Text style={[
                styles.text,
                variant === 'secondary' && styles.secondaryText,
            ]}
            >
                {title}
            </Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        minHeight: 44,
        paddingHorizontal: spacing.lg,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: radius.sm,
    },

    primary: {
        backgroundColor: colors.primary,
    },

    secondary: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },

    destructive: {
        backgroundColor: colors.error,
    },

    text: {
        fontSize: typography.body.fontSize,
        fontWeight: '700',
        color: colors.surface,
    },

    secondaryText: {
        color: colors.textPrimary,
    },

    disabled: {
        opacity: 0.5,
    },

    pressed: {
        opacity: 0.8,
    },
});
