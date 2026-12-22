import { useState } from 'react';

import {
    View,
    TextInput,
    StyleSheet,
} from 'react-native';

import { Feather } from '@expo/vector-icons';
import IconButton from './IconButton';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme';

type SearchBarProps = {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
};

export default function SearchBar({
    value,
    onChangeText,
    placeholder = 'Search bookmarks...',
}: SearchBarProps) {
    const [focused, setFocused] = useState(false);

    return (
        <View style={[
            styles.container,
            focused && styles.focused,
        ]}
        >
            <Feather
                name="search"
                size={20}
                color={
                    focused
                        ? colors.primary
                        : colors.textSecondary
                }
            />

            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={colors.textSecondary}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                accessibilityLabel="Search bookmarks"
            />

            {value.length > 0 && (
                <IconButton
                    name="x"
                    size={18}
                    color={colors.textSecondary}
                    accessibilityLabel="Clear search"
                    onPress={() => onChangeText('')}
                    style={styles.clearButton}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 48,
        paddingHorizontal: spacing.md,
        gap: spacing.sm,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
    },

    focused: {
        borderColor: colors.primary,
    },

    input: {
        ...typography.body,
        flex: 1,
        minHeight: 46,
        paddingVertical: spacing.sm,
        color: colors.textPrimary,
    },

    clearButton: {
        width: 48,
        height: 48,
    },
});
