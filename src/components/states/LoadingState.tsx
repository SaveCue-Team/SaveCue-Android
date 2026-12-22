import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../theme';

export default function LoadingState({ message = 'Đang xử lý…' }: { message?: string }) {
    return (
        <View
            style={styles.container}
            accessibilityLiveRegion="polite"
            accessibilityState={{ busy: true }}
        >
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.message}>
                {message}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        gap: spacing.sm,
    },

    message: {
        ...typography.body,
        color: colors.textSecondary,
        flex: 1,
    },
});
