import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Button from '../common/Button';
import { colors, radius, spacing, typography } from '../../theme';

type Props = { message: string; title?: string; onRetry?: () => void; retryLabel?: string };

export default function ErrorState({ message, title = 'Không thể xử lý nội dung', onRetry, retryLabel = 'Thử lại' }: Props) {
    return (
        <View
            style={styles.container}
            accessibilityLiveRegion="polite"
        >
            <View style={styles.heading}>
                <Feather
                    name="alert-circle"
                    size={20}
                    color={colors.error}
                />
                <Text style={styles.title}>
                    {title}
                </Text>
            </View>
            <Text style={styles.message}>
                {message}
            </Text>
            {onRetry && (
                <Button
                    title={retryLabel}
                    variant="secondary"
                    onPress={onRetry}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: spacing.sm,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.error,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
    },

    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },

    title: {
        ...typography.body,
        color: colors.error,
        fontWeight: '600',
        flex: 1,
    },

    message: {
        ...typography.body,
        color: colors.textPrimary,
    },
});
