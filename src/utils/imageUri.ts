import { isValidHttpUrl } from '../domain/urlParser';

/** Thumbnails are web images, copies kept in app storage, or inline demo images; anything else cannot be shown. */
export function isDisplayableImageUri(uri: string | null): uri is string {
    return Boolean(uri) && (/^(file|content):\/\/|^data:image\//i.test(uri!) || isValidHttpUrl(uri!));
}
