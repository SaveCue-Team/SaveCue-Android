import {
    View,
    Text,
    Pressable,
    StyleSheet,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import { Feather } from '@expo/vector-icons'

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme'

type TagChipProps = {
    label: string;
    selected?: boolean;
    disabled?: boolean;
    onPress?: () => void;
    onRemove?: () => void;
    style?: StyleProp<ViewStyle>;
};

export default function TagChip({
    label,
    selected = false,
    disabled = false,
    onPress,
    onRemove,
    style,
}: TagChipProps) {
    return (
        <View style={[styles.container,
        selected && styles.selected,
        disabled && styles.disabled,
            style,
        ]}
        >
            <Pressable
                onPress={onPress}
                disabled={disabled || !onPress}
                accessibilityRole={onPress ? 'button' : undefined}
                accessibilityState={onPress ? { selected, disabled } : undefined}
                style={({ pressed }) => [
                    styles.labelContainer,
                    pressed && styles.pressed,
                ]}
            >
                <Text style={[
                    styles.label,
                    selected && styles.selectedLabel,
                ]}
                >
                    {label}
                </Text>
            </Pressable>

            {onRemove && (
                <Pressable
                    onPress={onRemove}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${label}`}
                    hitSlop={4}
                    style={({ pressed }) => [
                        styles.removeButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Feather
                        name="x"
                        size={14}
                        color={selected ? colors.primary : colors.textSecondary}
                    />
                </Pressable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        minHeight: 22,
        maxWidth: '100%',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    labelContainer: {
        flexShrink: 1,
        paddingHorizontal: spacing.sm,
        paddingVertical: 1,
    },

    label: {
        ...typography.caption,
        color: colors.textPrimary,
    },

    selected: {
        backgroundColor: colors.primarySelected,
        borderColor: colors.primary,
    },

    selectedLabel: {
        color: colors.primary,
    },

    removeButton: {
        minWidth: 32,
        minHeight: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },

    pressed: {
        opacity: 0.7,
    },

    disabled: {
        opacity: 0.5,
    },
});
