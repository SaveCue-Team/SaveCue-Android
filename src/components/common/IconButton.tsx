import {
    Pressable,
    StyleSheet,
    type ViewStyle,
} from 'react-native';

import { Feather } from '@expo/vector-icons';
import { colors, radius } from '../../theme';

type IconButtonProps = {
    name: keyof typeof Feather.glyphMap;
    onPress: () => void;
    accessibilityLabel: string;
    size?: number;
    color?: string;
    disabled?: boolean;
    style?: ViewStyle;
};

export default function IconButton({
    name,
    onPress,
    accessibilityLabel,
    size = 24,
    color = colors.textPrimary,
    disabled = false,
    style,
}: IconButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="Button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
                styles.base,
                pressed && !disabled && styles.pressed,
                disabled && styles.disabled,
                style,
            ]}
        >
            <Feather
                name={name}
                size={size}
                color={color}
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        width: 48,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: radius.sm,
    },

    pressed: {
        backgroundColor: colors.primarySelected,
    },

    disabled: {
        opacity: 0.5,
    },
});
