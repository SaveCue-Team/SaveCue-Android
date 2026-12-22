import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Button from '../common/Button';
import { colors, spacing, typography } from '../../theme';

type Props = { variant: 'library' | 'results'; onAction?: () => void };

export default function EmptyState({ variant, onAction }: Props) {
    const emptyLibrary = variant === 'library';
    return (
        <View style={styles.container}>
            <Feather
                name={emptyLibrary ? 'bookmark' : 'search'}
                size={32}
                color={colors.textSecondary}
            />
            <Text style={styles.title}>
                {emptyLibrary ? 'Chưa có bookmark' : 'Không tìm thấy bookmark phù hợp'}
            </Text>
            <Text style={styles.description}>
                {emptyLibrary ? 'Lưu liên kết hoặc file đầu tiên để xem lại sau.' : 'Thử từ khóa khác hoặc bỏ bớt bộ lọc.'}
            </Text>
            {onAction && (
                <Button
                    title={emptyLibrary ? 'Thêm bookmark' : 'Xóa bộ lọc'}
                    variant="secondary"
                    onPress={onAction}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        padding: spacing.lg,
        gap: spacing.md,
    },

    title: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
        textAlign: 'center',
    },

    description: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
    },
});
