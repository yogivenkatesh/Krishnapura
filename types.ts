
export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  dataUrl: string;
}

export enum FileCategory {
  All = 'All Files',
  Photos = 'Photos',
  Videos = 'Videos',
  Documents = 'Documents',
}
