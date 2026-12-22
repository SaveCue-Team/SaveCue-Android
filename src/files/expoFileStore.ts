import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import type { FileStore } from './FileStore';
import { safeFileName } from './safeFileName';

/** Not the cache directory: Android may clear that at any time. */
const folder = () => new Directory(Paths.document, 'bookmark-files');

export const expoFileStore: FileStore = {
  /** One folder per file, so the copy keeps its own name: PDF viewers and share sheets display it. */
  async save(uri, name) {
    const directory = new Directory(folder(), randomUUID());
    directory.create({ intermediates: true });
    try {
      const copy = new File(directory, safeFileName(name));
      await new File(uri).copy(copy);
      return copy.uri;
    } catch (err) {
      if (directory.exists) directory.delete(); // half-written
      throw err;
    }
  },

  async remove(uri) {
    if (!uri.startsWith(`${folder().uri.replace(/\/+$/, '')}/`)) return; // never touch the user's originals
    const file = new File(uri);
    const directory = file.parentDirectory;
    if (file.exists) file.delete();
    if (directory.uri.replace(/\/+$/, '') !== folder().uri.replace(/\/+$/, '') && directory.exists) directory.delete();
  },
};
