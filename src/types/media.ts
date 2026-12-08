export interface Folder {
  Id: string;
  Name: string;
  FolderId: string | null;
  Created: string;
}

export interface FolderListParams {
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
  name: string;
  folderId?: string;
}
