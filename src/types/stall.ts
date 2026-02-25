export interface StallLocation {
  lat: number;
  lng: number;
  address?: string;
}

export interface Stall {
  id: string;
  name: string;
  url: string;
  qrData: string;
  location?: StallLocation;
  photo?: string;
  favicon?: string;
  ogImage?: string;
  tags: string[];
  isFavorite: boolean;
  createdAt: number;
  lastAccessedAt: number;
  notes?: string;
}

export type StallSortMode = "recent" | "favorites" | "alphabetical" | "nearby";
