export type PageOrientation = 'landscape' | 'portrait';

export type ViewMode = 'page' | 'grid';

export type AlbumTheme = 'white' | 'beige' | 'navy';

export type AlbumFont = 'gothic' | 'serif' | 'handwriting';

export interface AlbumPhoto {
  id: string;
  src: string;
  fileName: string;
  title: string;
  description: string;
  width?: number;
  height?: number;
  createdAt: number;
}

export interface AlbumConfig {
  albumTitle: string;
  albumSubtitle: string;
  authorName: string;
  albumDate: string;
  closingTitle: string;
  closingMessage: string;
  orientation: PageOrientation;
  theme: AlbumTheme;
  font: AlbumFont;
  includeCover: boolean;
}
