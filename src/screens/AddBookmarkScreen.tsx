import { useEffect, useRef, useState, type ComponentRef } from 'react';

import {
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import {
    SafeAreaProvider,
    SafeAreaView,
    useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';

import Button from '../components/common/Button';
import IconButton from '../components/common/IconButton';
import TextInput from '../components/common/TextInput';
import TagChip from '../components/common/TagChip';
import Skeleton from '../components/common/Skeleton';
import { STATUS_CONFIG } from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ReminderEditor from '../components/bookmark/ReminderEditor';
import LoadingState from '../components/states/LoadingState';
import ErrorState from '../components/states/ErrorState';
import { assertBookmarkFileAccessible, pickBookmarkFile } from '../services/bookmarkContent';
import { libraryStore } from '../data/libraryStore';
import { DataError } from '../data/errors';
import { trackSaveFailure, type SaveEntry } from '../analytics';
import { InvalidUrlError } from '../domain/errors';
import { applyBookmarkMetadata, applyFallbackTitle, buildBookmark, changeDraftFile, changeDraftForUrl, changeDraftUrl, createBookmarkDraft, isValidBookmarkUrl, type BookmarkDraft } from '../utils/bookmarkDraft';
import { getUrlFallbackTitle } from '../utils/bookmarkTitle';
import { normalizeUrl } from '../utils/normalizeUrl';
import { formatDate, formatTime, parseReminder } from '../utils/reminder';
import { getNewTagError } from '../utils/tags';
import type { AddBookmarkInitialData, BookmarkFile, NewBookmarkData } from '../types/bookmark';
import { colors, radius, spacing, typography } from '../theme';

export type { AddBookmarkInitialData, NewBookmarkData } from '../types/bookmark';

type Props = {
    visible: boolean;
    initialData?: AddBookmarkInitialData | null;
    availableTags: string[];
    onAddTag: (name: string) => Promise<string>;
    isDataLoading?: boolean;
    dataError?: string;
    onRetryData?: () => void;
    onClose: () => void;
    onSave: (bookmark: NewBookmarkData) => Promise<void>;
    /** Where the user started saving, for analytics. 'share' also looks up the shared link right away. */
    entry?: SaveEntry;
};

const SOURCES = [
    { value: 'web', label: 'Web' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'facebook', label: 'Facebook' },
] as const;
const STATUSES = ['UNREAD', 'IN_PROGRESS', 'DONE'] as const;

export default function AddBookmarkScreen(props: Props) {
    return props.visible ? <AddBookmarkForm {...props} /> : null;
}

function AddBookmarkForm({ initialData = null, availableTags, onAddTag, onClose, onSave, isDataLoading, dataError, onRetryData, entry = 'manual' }: Props) {
    const insets = useSafeAreaInsets();
    const [initialDraft] = useState(() => createBookmarkDraft(initialData));
    const [draft, setDraft] = useState(initialDraft);
    // What the draft would be without the user's edits: filled in by metadata too, so closing an untouched share does not ask.
    const [untouchedDraft, setUntouchedDraft] = useState(initialDraft);
    const [busy, setBusy] = useState<'metadata' | 'file' | null>(null);
    const [error, setError] = useState('');
    const [imageFailed, setImageFailed] = useState(false);
    const [metadataError, setMetadataError] = useState('');
    const [metadataStatus, setMetadataStatus] = useState<'idle' | 'loading' | 'success' | 'failure'>('idle');
    const [saveError, setSaveError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isCreatingTag, setIsCreatingTag] = useState(false);
    const tagSaving = useRef(false);
    const [thumbnailEditorVisible, setThumbnailEditorVisible] = useState(false);
    const [thumbnailInput, setThumbnailInput] = useState(initialDraft.thumbnailUrl);
    const [thumbnailError, setThumbnailError] = useState('');
    const [editingMetadata, setEditingMetadata] = useState(false);
    const [tagEditorVisible, setTagEditorVisible] = useState(false);
    const [tagSectionY, setTagSectionY] = useState(0);
    // Opening "+ Thêm thẻ" brings the tag section into view above the keyboard (backlog N5).
    useEffect(() => {
        if (!tagEditorVisible) return;
        const reveal = () => contentScroll.current?.scrollTo({ y: Math.max(0, tagSectionY - spacing.md), animated: true });
        reveal();
        const subscription = Keyboard.addListener('keyboardDidShow', reveal);
        return () => subscription.remove();
    }, [tagEditorVisible, tagSectionY]);
    const [newTagName, setNewTagName] = useState('');
    const [tagError, setTagError] = useState('');
    const [reminderVisible, setReminderVisible] = useState(false);
    const [confirmClose, setConfirmClose] = useState(false);
    const operation = useRef(0);
    const metadataController = useRef<AbortController | null>(null);
    const saving = useRef(false);
    const contentScroll = useRef<ComponentRef<typeof ScrollView>>(null);

    const update = (changes: Partial<BookmarkDraft>) => {
        setDraft(current => ({ ...current, ...changes }));
        setError('');
        setSaveError('');
    };

    const close = () => {
        cancelMetadata();
        Keyboard.dismiss();
        onClose();
    };

    const requestClose = () => {
        if (saving.current || tagSaving.current) return;
        Keyboard.dismiss();
        const changed = JSON.stringify(draft) !== JSON.stringify(untouchedDraft)
            || newTagName.trim().length > 0
            || (thumbnailEditorVisible && thumbnailInput !== draft.thumbnailUrl);
        if (changed) setConfirmClose(true);
        else close();
    };

    const showError = (message: string) => {
        setError(message);
        contentScroll.current?.scrollTo({ y: 0, animated: true });
    };

    const cancelMetadata = () => {
        operation.current += 1;
        metadataController.current?.abort();
    };

    const analyzeUrl = async () => {
        if (busy) return;
        await requestMetadata();
    };

    const requestMetadata = async () => {
        Keyboard.dismiss();
        if (!isValidBookmarkUrl(draft.url)) {
            showError('Vui lòng nhập tên miền hoặc liên kết hợp lệ.');
            return;
        }
        const url = normalizeUrl(draft.url);
        const changeDrafts = (change: (current: BookmarkDraft) => BookmarkDraft) => {
            setDraft(current => changeDraftForUrl(current, url, change));
            setUntouchedDraft(current => changeDraftForUrl(current, url, change));
        };
        const request = ++operation.current;
        const controller = new AbortController();
        metadataController.current?.abort();
        metadataController.current = controller;
        changeDrafts(current => current); // show the normalized URL
        setBusy('metadata');
        setError('');
        setMetadataError('');
        setMetadataStatus('loading');
        try {
            const result = await libraryStore.extractMetadata(url, controller.signal);
            if (request !== operation.current) return;
            const metadata = result.data;
            if (result.isUsingMock || !metadata.title) {
                setMetadataStatus('failure');
                setMetadataError(result.isUsingMock
                    ? result.fallbackError?.message ?? 'Chế độ Mock: không gửi yêu cầu lấy metadata tới website.'
                    : 'Metadata API trả về thành công nhưng thiếu tiêu đề.');
                changeDrafts(current => applyFallbackTitle(result.isUsingMock ? current : applyBookmarkMetadata(current, metadata)));
                setEditingMetadata(true);
            } else {
                changeDrafts(current => applyBookmarkMetadata(current, metadata));
                setMetadataStatus('success');
                setImageFailed(false);
            }
        } catch (caught) {
            if (request !== operation.current || (caught instanceof DataError && caught.kind === 'cancelled')) return;
            setMetadataError(caught instanceof Error ? caught.message : 'Không thể lấy thông tin liên kết.');
            setMetadataStatus('failure');
            changeDrafts(applyFallbackTitle);
            setEditingMetadata(true);
        } finally {
            if (request === operation.current) setBusy(null);
        }
    };

    // A shared link is looked up without a tap. Runs once per form; /add remounts it for every share.
    useEffect(() => {
        if (entry === 'share' && isValidBookmarkUrl(initialDraft.url)) void requestMetadata();
        return cancelMetadata;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const chooseFile = async (kind: BookmarkFile['kind']) => {
        if (busy) return;
        Keyboard.dismiss();
        const request = ++operation.current;
        setBusy('file');
        setError('');
        try {
            const file = await pickBookmarkFile(kind);
            if (!file || request !== operation.current) return;
            assertBookmarkFileAccessible(file);
            setDraft(current => changeDraftFile(current, file));
            setMetadataStatus('idle');
            setImageFailed(false);
            setEditingMetadata(false);
            setMetadataError('');
        } catch (caught) {
            if (request === operation.current) showError(caught instanceof Error ? caught.message : 'Không thể chọn file. Vui lòng thử lại.');
        } finally {
            if (request === operation.current) setBusy(null);
        }
    };

    const chooseThumbnail = async () => {
        if (busy) return;
        Keyboard.dismiss();
        const request = ++operation.current;
        setBusy('file');
        setThumbnailError('');
        try {
            const file = await pickBookmarkFile('IMAGE');
            if (!file || request !== operation.current) return;
            assertBookmarkFileAccessible(file);
            update({ thumbnailUrl: file.uri, thumbnailKind: 'local', thumbnailFile: file });
            setThumbnailEditorVisible(false);
            setImageFailed(false);
        } catch (caught) {
            if (request === operation.current) {
                setThumbnailError(caught instanceof Error ? caught.message : 'Không thể chọn ảnh thu nhỏ.');
            }
        } finally {
            if (request === operation.current) setBusy(null);
        }
    };

    const applyThumbnailUrl = () => {
        try {
            const thumbnailUrl = normalizeUrl(thumbnailInput);
            update({ thumbnailUrl, thumbnailKind: 'remote', thumbnailFile: null });
            setThumbnailInput(thumbnailUrl);
            setThumbnailError('');
            setImageFailed(false);
            Keyboard.dismiss();
        } catch {
            setThumbnailError('URL ảnh không hợp lệ. Hãy nhập liên kết hoặc tên miền kèm đường dẫn ảnh.');
        }
    };

    const toggleTag = (tag: string) => update({ tags: draft.tags.includes(tag) ? draft.tags.filter(item => item !== tag) : [...draft.tags, tag] });

    const createTag = async () => {
        if (tagSaving.current || saving.current || isDataLoading || dataError) return;
        const validationError = getNewTagError(newTagName, availableTags);
        if (validationError) {
            setTagError(validationError);
            return;
        }
        tagSaving.current = true;
        setIsCreatingTag(true);
        try {
            const name = await onAddTag(newTagName.trim());
            setDraft(current => ({ ...current, tags: [...current.tags, name] }));
            setNewTagName('');
            setTagError('');
            setTagEditorVisible(false);
            Keyboard.dismiss();
        } catch (caught) {
            setTagError(caught instanceof Error ? caught.message : 'Không thể tạo thẻ.');
        } finally {
            tagSaving.current = false;
            setIsCreatingTag(false);
        }
    };

    const save = async () => {
        if (saving.current || tagSaving.current || busy === 'file' || isDataLoading || dataError) return;
        const metadataPending = busy === 'metadata';
        setSaveError('');
        setError('');
        try {
            if (draft.file) assertBookmarkFileAccessible(draft.file);
            if (draft.thumbnailFile) assertBookmarkFileAccessible(draft.thumbnailFile);
            if (thumbnailEditorVisible && thumbnailInput !== draft.thumbnailUrl) {
                showError('Hãy bấm “Dùng ảnh này” hoặc đóng phần URL ảnh trước khi lưu.');
                return;
            }
            const bookmark = buildBookmark(draft, { metadataPending });
            saving.current = true;
            setIsSaving(true);
            if (metadataPending) {
                // The repository looks the link up itself after saving: do not ask the server twice.
                cancelMetadata();
                setBusy(null);
                setMetadataStatus('idle');
            }
            await onSave(bookmark);
            close();
        } catch (caught) {
            const message = caught instanceof Error ? caught.message : 'Không thể lưu bookmark.';
            if (saving.current) {
                setSaveError(message);
                if (metadataPending) void requestMetadata(); // still on the form: resume the lookup
            } else {
                // Rejected by the form before onSave(), so the caller never sees it: track it here (MON-BUG-01).
                if (!draft.file && !isValidBookmarkUrl(draft.url)) trackSaveFailure(new InvalidUrlError(), entry);
                showError(message);
            }
            saving.current = false;
        } finally {
            saving.current = false;
            setIsSaving(false);
        }
    };

    const thumbnail = draft.thumbnailUrl
        ? (draft.thumbnailKind === 'local' ? draft.thumbnailUrl
            : isValidBookmarkUrl(draft.thumbnailUrl) ? normalizeUrl(draft.thumbnailUrl) : '')
        : draft.thumbnailKind === 'auto' && draft.file?.kind === 'IMAGE' ? draft.file.uri : '';
    const isLoadingMetadata = metadataStatus === 'loading';
    const metadataNotice = metadataStatus !== 'failure' ? ''
        : !draft.title.trim() ? 'Bạn vẫn có thể lưu ngay, SaveCue sẽ tự lấy lại tiêu đề sau.'
            : !draft.keepTitle && draft.title === getUrlFallbackTitle(draft.url)
                ? 'Tên dự phòng từ đường dẫn, không phải tiêu đề lấy từ website. Bạn có thể Sửa thông tin.'
                : 'Bạn vẫn có thể lưu với tiêu đề đã nhập hoặc chọn Sửa thông tin.';
    const hasPreview = Boolean(draft.file || draft.url || draft.title);

    return (
        <Modal
            visible
            animationType="slide"
            presentationStyle="fullScreen"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={requestClose}
        >
            <SafeAreaProvider>
                <SafeAreaView style={styles.screen}>
                    <KeyboardAvoidingView
                        style={styles.screen}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        keyboardVerticalOffset={insets.top}
                    >
                        <View style={styles.header}>
                            <IconButton
                                name="arrow-left"
                                accessibilityLabel="Quay lại"
                                onPress={requestClose}
                            />
                            <Text style={styles.headerTitle}>
                                Thêm bookmark
                            </Text>
                        </View>
                        <ScrollView
                            ref={contentScroll}
                            style={styles.scroll}
                            contentContainerStyle={styles.content}
                            keyboardShouldPersistTaps="handled"
                        >
                            {isDataLoading && (
                                <LoadingState message="Đang tải dữ liệu…" />
                            )}
                            {dataError && (
                                <ErrorState
                                    message={dataError}
                                    onRetry={onRetryData}
                                />
                            )}
                            {isSaving && (
                                <LoadingState message="Đang lưu bookmark…" />
                            )}
                            <View style={styles.section}>
                                <Text style={styles.label}>
                                    Dán liên kết
                                </Text>
                                <View style={styles.urlRow}>
                                    <View style={styles.grow}>
                                        <TextInput
                                            accessibilityLabel="Dán liên kết"
                                            value={draft.url}
                                            editable={busy !== 'file'}
                                            placeholder="Nhập liên kết hoặc tên miền website"
                                            keyboardType="url"
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            onSubmitEditing={() => void analyzeUrl()}
                                            onChangeText={value => {
                                                cancelMetadata();
                                                setBusy(null);
                                                setDraft(current => changeDraftUrl(current, value));
                                                setImageFailed(false);
                                                setMetadataError('');
                                                setMetadataStatus('idle');
                                                setSaveError('');
                                                setError('');
                                            }}
                                        />
                                    </View>
                                    <IconButton
                                        name="search"
                                        accessibilityLabel="Lấy thông tin liên kết"
                                        disabled={Boolean(busy) || !draft.url.trim()}
                                        onPress={() => void analyzeUrl()}
                                    />
                                </View>
                                <View style={styles.row}>
                                    <Button
                                        title="Chọn ảnh"
                                        variant="secondary"
                                        style={styles.grow}
                                        disabled={Boolean(busy)}
                                        onPress={() => void chooseFile('IMAGE')}
                                    />
                                    <Button
                                        title="Chọn tệp / PDF"
                                        variant="secondary"
                                        style={styles.grow}
                                        disabled={Boolean(busy)}
                                        onPress={() => void chooseFile('DOCUMENT')}
                                    />
                                </View>
                                {busy === 'file' && (
                                    <LoadingState message="Đang chọn nội dung…" />
                                )}
                                {error !== '' && (
                                    <ErrorState
                                        title="Kiểm tra nội dung bookmark"
                                        message={error}
                                    />
                                )}
                                {saveError !== '' && (
                                    <ErrorState
                                        title="Lưu bookmark thất bại"
                                        message={saveError}
                                    />
                                )}
                                {metadataStatus === 'failure' && metadataError !== '' && (
                                    <ErrorState
                                        title="Chưa lấy được tiêu đề từ metadata"
                                        message={metadataError}
                                        onRetry={busy ? undefined : () => void analyzeUrl()}
                                    />
                                )}
                                {metadataStatus === 'success' && (
                                    <Text style={styles.helper}>
                                        Đã lấy thông tin từ Metadata API.
                                    </Text>
                                )}
                                {metadataNotice !== '' && (
                                    <Text style={styles.helper}>
                                        {metadataNotice}
                                    </Text>
                                )}
                                {hasPreview && (
                                    <View style={styles.preview}>
                                        {thumbnail && !imageFailed ? (
                                            <Image
                                                source={{ uri: thumbnail }}
                                                style={styles.thumbnail}
                                                contentFit="cover"
                                                cachePolicy="memory-disk"
                                                transition={200}
                                                onError={() => setImageFailed(true)}
                                            />
                                        ) : isLoadingMetadata && !imageFailed && draft.thumbnailKind === 'auto' ? (
                                            <Skeleton style={styles.thumbnail} />
                                        ) : (
                                            <View style={styles.thumbnail}>
                                                <Feather
                                                    name={draft.file ? (draft.file.kind === 'IMAGE' ? 'image' : 'file-text') : 'link'}
                                                    size={26}
                                                    color={colors.textSecondary}
                                                />
                                            </View>
                                        )}
                                        <View style={styles.grow}>
                                            {isLoadingMetadata && !draft.title ? (
                                                <View
                                                    accessible
                                                    accessibilityLabel="Đang lấy thông tin liên kết…"
                                                    accessibilityLiveRegion="polite"
                                                    accessibilityState={{ busy: true }}
                                                    style={styles.titleSkeleton}
                                                >
                                                    <Skeleton style={styles.titleSkeletonLine} />
                                                    <Skeleton style={styles.titleSkeletonShortLine} />
                                                </View>
                                            ) : (
                                                <Text
                                                    style={styles.previewTitle}
                                                    numberOfLines={2}
                                                >
                                                    {draft.title || 'Chưa có tiêu đề'}
                                                </Text>
                                            )}
                                            <Text style={styles.helper}>
                                                {draft.file
                                                    ? `${draft.file.kind === 'IMAGE' ? 'Ảnh' : 'Tài liệu'} · Thiết bị`
                                                    : SOURCES.find(source => source.value === draft.source)?.label}
                                            </Text>
                                            {draft.file ? (
                                                <Pressable
                                                    accessibilityRole="button"
                                                    onPress={() => {
                                                        update({ file: null, title: '', keepTitle: false });
                                                        setImageFailed(false);
                                                    }}
                                                >
                                                    <Text style={styles.actionText}>
                                                        Bỏ chọn file
                                                    </Text>
                                                </Pressable>
                                            ) : (
                                                <Pressable
                                                    accessibilityRole="button"
                                                    onPress={() => setEditingMetadata(current => !current)}
                                                >
                                                    <Text style={styles.actionText}>
                                                        {editingMetadata ? 'Thu gọn' : 'Sửa thông tin'}
                                                    </Text>
                                                </Pressable>
                                            )}
                                        </View>
                                    </View>
                                )}
                                {imageFailed && (
                                    <ErrorState
                                        title="Không tải được ảnh"
                                        message="Ảnh không còn truy cập được hoặc không đúng định dạng. Bạn có thể thử lại, đổi hoặc bỏ ảnh thu nhỏ."
                                        onRetry={() => setImageFailed(false)}
                                    />
                                )}
                                {!draft.file && (editingMetadata || (draft.url.length > 0 && !draft.title && !isLoadingMetadata)) && (
                                    <View style={styles.section}>
                                        <TextInput
                                            label="Tiêu đề gốc"
                                            accessibilityLabel="Tiêu đề gốc"
                                            value={draft.title}
                                            editable={busy !== 'file'}
                                            onFocus={() => setEditingMetadata(true)}
                                            onChangeText={title => update({ title, keepTitle: true })}
                                            placeholder="Nhập tiêu đề hoặc kiểm tra liên kết"
                                        />
                                        <Text style={styles.label}>
                                            Nguồn
                                        </Text>
                                        <View style={styles.chips}>
                                            {SOURCES.map(source => (
                                                <TagChip
                                                    key={source.value}
                                                    label={source.label}
                                                    selected={draft.source === source.value}
                                                    disabled={busy === 'file'}
                                                    onPress={() => update({ source: source.value, keepSource: true })}
                                                    style={styles.chip}
                                                />
                                            ))}
                                        </View>
                                    </View>
                                )}
                                {hasPreview && (
                                    <View style={styles.section}>
                                        <Text style={styles.label}>
                                            Ảnh thu nhỏ · Không bắt buộc
                                        </Text>
                                        <Text style={styles.helper}>
                                            Ảnh đại diện, không thay thế liên kết hoặc file nội dung.
                                        </Text>
                                        <View style={styles.row}>
                                            <Button
                                                title="Ảnh từ thiết bị"
                                                variant="secondary"
                                                style={styles.grow}
                                                disabled={Boolean(busy)}
                                                onPress={() => void chooseThumbnail()}
                                            />
                                            <Button
                                                title={thumbnailEditorVisible ? 'Đóng URL ảnh' : 'Ảnh từ URL'}
                                                variant="secondary"
                                                style={styles.grow}
                                                disabled={Boolean(busy)}
                                                onPress={() => {
                                                    setThumbnailInput(draft.thumbnailKind === 'local' ? '' : draft.thumbnailUrl);
                                                    setThumbnailEditorVisible(current => !current);
                                                    setThumbnailError('');
                                                }}
                                            />
                                        </View>
                                        {thumbnailEditorVisible && (
                                            <View style={styles.section}>
                                                <TextInput
                                                    accessibilityLabel="URL ảnh thu nhỏ"
                                                    value={thumbnailInput}
                                                    editable={!busy}
                                                    onChangeText={setThumbnailInput}
                                                    onSubmitEditing={applyThumbnailUrl}
                                                    keyboardType="url"
                                                    autoCapitalize="none"
                                                    autoCorrect={false}
                                                    placeholder="Nhập URL ảnh"
                                                />
                                                <Button
                                                    title="Dùng ảnh này"
                                                    variant="secondary"
                                                    disabled={Boolean(busy)}
                                                    onPress={applyThumbnailUrl}
                                                />
                                            </View>
                                        )}
                                        {thumbnailError !== '' && (
                                            <ErrorState message={thumbnailError} />
                                        )}
                                        {Boolean(thumbnail) && (
                                            <Button
                                                title="Bỏ ảnh thu nhỏ"
                                                variant="secondary"
                                                onPress={() => {
                                                    update({ thumbnailUrl: '', thumbnailKind: 'remote', thumbnailFile: null });
                                                    setThumbnailInput('');
                                                    setThumbnailError('');
                                                    setImageFailed(false);
                                                }}
                                            />
                                        )}
                                    </View>
                                )}
                            </View>
                            <View style={styles.section}>
                                <View style={styles.row}>
                                    <Text style={styles.label}>
                                        Tên riêng
                                    </Text>
                                    <Text style={styles.helper}>
                                        Không bắt buộc
                                    </Text>
                                </View>
                                <TextInput
                                    accessibilityLabel="Tên riêng"
                                    value={draft.alias}
                                    onChangeText={alias => update({ alias })}
                                    maxLength={100}
                                    placeholder="Đặt tên gợi nhớ cho bookmark"
                                />
                            </View>
                            <View
                                style={styles.section}
                                onLayout={event => setTagSectionY(event.nativeEvent.layout.y)}
                            >
                                <Text style={styles.label}>
                                    Thẻ · Không bắt buộc
                                </Text>
                                <View style={styles.chips}>
                                    {availableTags.map(tag => (
                                        <TagChip
                                            key={tag}
                                            label={tag}
                                            selected={draft.tags.includes(tag)}
                                            onPress={() => toggleTag(tag)}
                                            style={styles.chip}
                                        />
                                    ))}
                                    <Button
                                        title="+ Thêm thẻ"
                                        variant="secondary"
                                        disabled={isCreatingTag || isSaving}
                                        onPress={() => setTagEditorVisible(current => !current)}
                                    />
                                </View>
                                {tagEditorVisible && (
                                    <View style={styles.section}>
                                        <TextInput
                                            label="Tên thẻ mới"
                                            accessibilityLabel="Tên thẻ mới"
                                            autoFocus
                                            value={newTagName}
                                            editable={!isCreatingTag}
                                            onChangeText={value => {
                                                setNewTagName(value);
                                                setTagError('');
                                            }}
                                            maxLength={30}
                                            error={tagError || undefined}
                                            onSubmitEditing={createTag}
                                        />
                                        <Button
                                            title="Tạo thẻ"
                                            variant="secondary"
                                            disabled={isCreatingTag || isSaving || isDataLoading}
                                            onPress={createTag}
                                        />
                                        {isCreatingTag && (
                                            <LoadingState message="Đang tạo thẻ…" />
                                        )}
                                    </View>
                                )}
                            </View>
                            <View style={styles.section}>
                                <Text style={styles.label}>
                                    Trạng thái
                                </Text>
                                <View style={styles.row}>
                                    {STATUSES.map(status => (
                                        <Pressable
                                            key={status}
                                            accessibilityRole="radio"
                                            accessibilityState={{ checked: draft.status === status }}
                                            onPress={() => update({ status })}
                                            style={[styles.status, draft.status === status && styles.selectedStatus]}
                                        >
                                            <Text style={[styles.statusText, { color: STATUS_CONFIG[status].textColor }]}>
                                                {STATUS_CONFIG[status].label}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>
                            <View style={styles.reminder}>
                                <Pressable
                                    style={styles.row}
                                    accessibilityRole="button"
                                    accessibilityLabel="Tùy chọn nhắc riêng"
                                    onPress={() => {
                                        Keyboard.dismiss();
                                        setReminderVisible(true);
                                    }}
                                >
                                    <Feather
                                        name="bell"
                                        size={20}
                                        color={colors.textSecondary}
                                    />
                                    <View style={styles.grow}>
                                        <Text style={styles.label}>
                                            Nhắc riêng
                                        </Text>
                                        <Text style={styles.helper}>
                                            {draft.remindAt === null
                                                ? 'Chưa đặt lịch · Không tự tạo nhắc'
                                                : `${formatDate(draft.remindAt)} · ${formatTime(draft.remindAt)}`}
                                        </Text>
                                    </View>
                                    <Text style={styles.helper}>
                                        Tùy chọn
                                    </Text>
                                    <Feather
                                        name="chevron-right"
                                        size={18}
                                        color={colors.textSecondary}
                                    />
                                </Pressable>
                                <View style={styles.reminderHint}>
                                    <Text style={[styles.helper, styles.grow]}>
                                        Nhấn để đặt lịch nhắc riêng cho bookmark này.
                                    </Text>
                                    <Pressable
                                        accessibilityRole="button"
                                        onPress={() => {
                                            Keyboard.dismiss();
                                            setReminderVisible(true);
                                        }}
                                        style={styles.scheduleButton}
                                    >
                                        <Text style={styles.actionText}>
                                            Đặt lịch
                                        </Text>
                                    </Pressable>
                                </View>
                            </View>
                            <Text style={styles.helper}>
                                Tiêu đề gốc được giữ nguyên khi lưu.
                            </Text>
                        </ScrollView>
                        <View style={styles.footer}>
                            <Button
                                title="Lưu Bookmark"
                                disabled={busy === 'file' || isSaving || isDataLoading || Boolean(dataError) || (!draft.url.trim() && !draft.file)}
                                onPress={save}
                            />
                        </View>
                    </KeyboardAvoidingView>
                    {reminderVisible && (
                        <ReminderEditor
                            initialDate={draft.remindAt === null ? '' : formatDate(draft.remindAt)}
                            initialTime={draft.remindAt === null ? '' : formatTime(draft.remindAt)}
                            displayTitle={draft.alias.trim() || draft.title || 'Bookmark mới'}
                            onSave={(date, time) => update({ remindAt: parseReminder(date, time) })}
                            onRemove={() => update({ remindAt: null })}
                            onClose={() => setReminderVisible(false)}
                        />
                    )}
                    <ConfirmDialog
                        visible={confirmClose}
                        title="Hủy thêm bookmark?"
                        message="Những thay đổi chưa lưu sẽ bị mất. Thẻ đã tạo vẫn được giữ trong thư viện."
                        confirmText="Rời khỏi"
                        cancelText="Tiếp tục chỉnh sửa"
                        destructive
                        onConfirm={close}
                        onCancel={() => setConfirmClose(false)}
                    />
                </SafeAreaView>
            </SafeAreaProvider>
        </Modal>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: spacing.sm, gap: spacing.sm },
    headerTitle: { ...typography.body, fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    scroll: { flex: 1 },
    content: { padding: spacing.lg, gap: spacing.lg },
    section: { gap: spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    urlRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    grow: { flex: 1, minWidth: 0 },
    label: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
    helper: { ...typography.caption, lineHeight: 18, color: colors.textSecondary },
    preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg },
    thumbnail: { width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
    previewTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
    titleSkeleton: { gap: spacing.sm, paddingVertical: spacing.xs },
    titleSkeletonLine: { height: 14 },
    titleSkeletonShortLine: { height: 14, width: '60%' },
    actionText: { ...typography.caption, color: colors.primary, paddingVertical: spacing.sm },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
    chip: { minHeight: 44, justifyContent: 'center' },
    status: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, backgroundColor: colors.surface },
    selectedStatus: { borderColor: colors.primary, backgroundColor: colors.primarySelected },
    statusText: { ...typography.caption, fontWeight: '600', textAlign: 'center' },
    reminder: { padding: spacing.md, gap: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.surface },
    reminderHint: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm },
    scheduleButton: { minHeight: 44, justifyContent: 'center' },
    footer: { padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
});
