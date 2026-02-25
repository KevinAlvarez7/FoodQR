"use client";

import { create } from "zustand";
import { v4 as uuid } from "uuid";
import { db } from "@/lib/db";
import type { Stall, StallLocation, StallSortMode } from "@/types/stall";

interface StallStore {
  stalls: Stall[];
  sortMode: StallSortMode;
  searchQuery: string;
  isLoading: boolean;

  loadStalls: () => Promise<void>;
  addStall: (data: {
    url: string;
    qrData: string;
    name?: string;
    location?: StallLocation;
    favicon?: string;
    ogImage?: string;
    photo?: string;
  }) => Promise<Stall>;
  updateStall: (id: string, updates: Partial<Stall>) => Promise<void>;
  deleteStall: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  recordAccess: (id: string) => Promise<void>;
  setSortMode: (mode: StallSortMode) => void;
  setSearchQuery: (query: string) => void;
  getStallById: (id: string) => Stall | undefined;
  hasUrl: (url: string) => boolean;
}

export const useStallStore = create<StallStore>((set, get) => ({
  stalls: [],
  sortMode: "recent",
  searchQuery: "",
  isLoading: true,

  loadStalls: async () => {
    const stalls = await db.stalls.toArray();
    set({ stalls, isLoading: false });
  },

  addStall: async (data) => {
    const stall: Stall = {
      id: uuid(),
      name: data.name || new URL(data.url).hostname,
      url: data.url,
      qrData: data.qrData,
      location: data.location,
      favicon: data.favicon,
      ogImage: data.ogImage,
      photo: data.photo,
      tags: [],
      isFavorite: false,
      createdAt: Date.now(),
      lastAccessedAt: Date.now(),
    };
    await db.stalls.add(stall);
    set((state) => ({ stalls: [...state.stalls, stall] }));
    return stall;
  },

  updateStall: async (id, updates) => {
    await db.stalls.update(id, updates);
    set((state) => ({
      stalls: state.stalls.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    }));
  },

  deleteStall: async (id) => {
    await db.stalls.delete(id);
    set((state) => ({ stalls: state.stalls.filter((s) => s.id !== id) }));
  },

  toggleFavorite: async (id) => {
    const stall = get().stalls.find((s) => s.id === id);
    if (!stall) return;
    const isFavorite = !stall.isFavorite;
    await db.stalls.update(id, { isFavorite });
    set((state) => ({
      stalls: state.stalls.map((s) =>
        s.id === id ? { ...s, isFavorite } : s
      ),
    }));
  },

  recordAccess: async (id) => {
    const lastAccessedAt = Date.now();
    await db.stalls.update(id, { lastAccessedAt });
    set((state) => ({
      stalls: state.stalls.map((s) =>
        s.id === id ? { ...s, lastAccessedAt } : s
      ),
    }));
  },

  setSortMode: (sortMode) => set({ sortMode }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  getStallById: (id) => get().stalls.find((s) => s.id === id),
  hasUrl: (url) => get().stalls.some((s) => s.url === url),
}));
