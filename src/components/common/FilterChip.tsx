import {
    Pressable,
    Text,
    StyleSheet,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import { Feather } from '@expo/vector-icons';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme';

type FilterChipProps = {
    label: string;
    selected?: boolean;
    dropdown?: boolean;
    disabled?: boolean;
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
};

export default function FilterChip({
    label,
    selected = false,
    dropdown = false,
    disabled = false,
    onPress,
    style,
}: FilterChipProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{
                selected,
                disabled,
            }}
            style={({ pressed }) => [
                styles.container,
                selected && styles.selected,
                pressed && styles.pressed,
                disabled && styles.disabled,
                style,
            ]}
        >
            <Text style={[
                styles.label,
                selected && styles.selectedLabel,
            ]}
            >
                {label}
            </Text>

            {dropdown && (
                <Feather
                    name="chevron-down"
                    size={16}
                    color={
                        selected
                            ? colors.primary
                            : colors.textSecondary
                    }
                />
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',

        minHeight: 40,

        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        gap: spacing.sm,

        backgroundColor: colors.surface,

        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    label: {
        ...typography.body,
        color: colors.textPrimary,
    },

    selected: {
        backgroundColor: colors.primarySelected,
        borderColor: colors.primary,
    },

    selectedLabel: {
        color: colors.primary,
    },

    pressed: {
        opacity: 0.8,
    },

    disabled: {
        opacity: 0.5,
    },
});
