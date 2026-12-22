import {
    View,
    Text,
    StyleSheet,
} from 'react-native';

import {
    colors,
    spacing,
    radius,
    typography,
} from '../../theme'

import type { BookmarkStatus } from '../../types/bookmark';
export type { BookmarkStatus } from '../../types/bookmark';

type StatusBadgeProps = {
    status: BookmarkStatus;
}

export const STATUS_CONFIG = {
    UNREAD: {
        label: 'Chưa xem',
        backgroundColor: colors.surface,
        textColor: colors.textSecondary,
        borderColor: colors.border,
    },

    IN_PROGRESS: {
        label: 'Đang xem',
        backgroundColor: colors.primarySelected,
        textColor: colors.primary,
        borderColor: colors.primarySelected,
    },

    DONE: {
        label: 'Đã xem',
        backgroundColor: '#E8F5E9',
        textColor: '#2E7D32',
        borderColor: '#A5D6A7',
    },
};

export default function StatusBadge({
    status,
}: StatusBadgeProps) {
    const config = STATUS_CONFIG[status];

    return (
        <View style={[
            styles.container,
            {
                backgroundColor: config.backgroundColor,
                borderColor: config.borderColor,
            },
        ]}
        >
            <Text style={[
                styles.label,
                { color: config.textColor }
            ]}
            >
                {config.label}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignSelf: 'flex-start',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.sm,
        paddingVertical: 1,
        borderWidth: 1,
        borderRadius: radius.sm,
    },

    label: {
        ...typography.caption,
        fontWeight: '600',
    },
});
