export function getNewTagError(name: string, tags: string[]): string | null {
    const normalizedName = name.trim();
    if (!normalizedName) return 'Vui lòng nhập tên thẻ trước khi tạo.';
    if (normalizedName.length > 30) return 'Tên thẻ chỉ được tối đa 30 ký tự.';
    if (tags.some(tag => tag.toLocaleLowerCase() === normalizedName.toLocaleLowerCase())) return 'Thẻ đã tồn tại. Vui lòng chọn một tên khác.';
    return null;
}
