export interface Folder {
  Id: string;
  Name: string;
  FolderId: string | null;
  Created: string;
  /** The folders and visible media directly in it. Only from `get()` and `list()`. */
  FilesCount?: number;
  /** Only from `create()` and `rename()`. */
  AccountId?: string;
  /** Only from `create()` and `rename()`. */
  Status?: string;
  /** Only from `create()` and `rename()`. */
  Modified?: string;
  /** Only from `create()` and `rename()`. */
  ModifiedBy?: string;
}

export interface FolderListParams {
  /** Lists the folders directly inside this one, not deeper. */
  folderId?: string;
  q?: string;
  /** 0 to 100000. */
  _page?: number;
  /** 1 to 100; defaults to 12. */
  _count?: number;
  /** Defaults to `created`. */
  orderBy?: 'created' | 'name';
  /** Defaults to `desc`. */
  orderDir?: 'asc' | 'desc';
}

export interface CreateFolderParams {
  /** Up to 64 bytes. */
  name: string;
  folderId?: string;
}
