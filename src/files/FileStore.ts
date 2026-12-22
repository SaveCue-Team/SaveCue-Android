/** Private copies of files the user picked. The repository depends on this, not on expo-file-system. */
export interface FileStore {
  /** Copy `uri` (file: or content:) into app storage; resolves to the copy's URI. */
  save(uri: string, name?: string): Promise<string>;
  /** Delete a copy made by save(). Ignores missing files and anything outside the app's folder. */
  remove(uri: string): Promise<void>;
}
