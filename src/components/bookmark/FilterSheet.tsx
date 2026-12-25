import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Button from '../common/Button';
import FilterChip from '../common/FilterChip';
import IconButton from '../common/IconButton';
import { STATUS_CONFIG } from '../common/StatusBadge';
import type { BookmarkContentType, BookmarkSource, BookmarkStatus } from '../../types/bookmark';
import { countActiveFilters, NO_FILTERS, SOURCE_LABELS, toggleOption, type BookmarkFilters } from '../../utils/bookmarkFilters';
import { colors, radius, spacing, typography } from '../../theme';

type Props = {
    visible: boolean;
    filters: BookmarkFilters;
    availableTags: string[];
    /** Bookmarks matching the current search and filters. */
    resultCount: number;
    onChange: (filters: BookmarkFilters) => void;
    onClose: () => void;
};

const TYPES: { value: BookmarkContentType; label: string }[] = [
    { value: 'VIDEO', label: 'Video' },
    { value: 'ARTICLE', label: 'Bài viết' },
    { value: 'IMAGE', label: 'Ảnh' },
    { value: 'DOCUMENT', label: 'Tệp / PDF' },
];
const SOURCES = (['youtube', 'tiktok', 'facebook', 'web', 'device'] as const)
    .map(value => ({ value, label: SOURCE_LABELS[value] }));
const STATUSES = (['UNREAD', 'IN_PROGRESS', 'DONE'] as const)
    .map(value => ({ value, label: STATUS_CONFIG[value].label }));

/** Bottom sheet with every filter category. Changes apply immediately to the list behind it. */
export default function FilterSheet({ visible, filters, availableTags, resultCount, onChange, onClose }: Props) {
    const insets = useSafeAreaInsets();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    accessibilityRole="button"
                    accessibilityLabel="Đóng bộ lọc"
                    onPress={onClose}
                />
                <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
                    <View style={styles.header}>
                        <Text style={styles.title}>
                            Bộ lọc
                        </Text>
                        <IconButton
                            name="x"
                            accessibilityLabel="Đóng bộ lọc"
                            onPress={onClose}
                        />
                    </View>
                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={styles.content}
                    >
                        <FilterSection<BookmarkContentType>
                            title="Loại nội dung"
                            options={TYPES}
                            selected={filters.types}
                            onChange={types => onChange({ ...filters, types })}
                        />
                        <FilterSection<BookmarkSource>
                            title="Nguồn"
                            options={SOURCES}
                            selected={filters.sources}
                            onChange={sources => onChange({ ...filters, sources })}
                        />
                        <FilterSection<BookmarkStatus>
                            title="Trạng thái"
                            options={STATUSES}
                            selected={filters.statuses}
                            onChange={statuses => onChange({ ...filters, statuses })}
                        />
                        <FilterSection<string>
                            title="Thẻ"
                            options={availableTags.map(tag => ({ value: tag, label: tag }))}
                            selected={filters.tags}
                            emptyText="Chưa có thẻ nào."
                            onChange={tags => onChange({ ...filters, tags })}
                        />
                    </ScrollView>
                    <View style={styles.actions}>
                        <Button
                            title="Xóa bộ lọc"
                            variant="secondary"
                            style={styles.action}
                            disabled={countActiveFilters(filters) === 0}
                            onPress={() => onChange(NO_FILTERS)}
                        />
                        <Button
                            title={`Xem ${resultCount} bookmark`}
                            style={styles.action}
                            onPress={onClose}
                        />
                    </View>
                </View>
            </View>
        </Modal>
    );
}

type SectionProps<Option extends string> = {
    title: string;
    options: { value: Option; label: string }[];
    selected: Option[];
    emptyText?: string;
    onChange: (selected: Option[]) => void;
};

function FilterSection<Option extends string>({ title, options, selected, emptyText, onChange }: SectionProps<Option>) {
    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>
                {title}
            </Text>
            <View style={styles.options}>
                {options.map(option => (
                    <FilterChip
                        key={option.value}
                        label={option.label}
                        selected={selected.includes(option.value)}
                        onPress={() => onChange(toggleOption(selected, option.value))}
                    />
                ))}
                {options.length === 0 && (
                    <Text style={styles.emptyText}>
                        {emptyText}
                    </Text>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.45)' },
    sheet: { maxHeight: '80%', backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: spacing.lg, paddingRight: spacing.xs, paddingTop: spacing.xs },
    title: { ...typography.body, fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    scroll: { flexGrow: 0, flexShrink: 1 },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.lg },
    section: { gap: spacing.sm },
    sectionTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    emptyText: { ...typography.body, color: colors.textSecondary },
    actions: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
    action: { flex: 1, paddingHorizontal: spacing.sm },
});
