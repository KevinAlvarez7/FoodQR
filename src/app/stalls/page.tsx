"use client";

import { useEffect, useState, useMemo } from "react";
import { Search, Store } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StallCard } from "@/components/stall-card";
import { useStallStore } from "@/stores/stall-store";
import { getCurrentLocation } from "@/lib/geolocation";
import { getDistanceKm } from "@/lib/geolocation";
import type { Stall, StallSortMode } from "@/types/stall";

export default function StallsPage() {
  const {
    stalls,
    isLoading,
    sortMode,
    searchQuery,
    loadStalls,
    setSortMode,
    setSearchQuery,
    recordAccess,
  } = useStallStore();

  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  useEffect(() => {
    loadStalls();
    getCurrentLocation().then((loc) => {
      if (loc) setUserLocation(loc);
    });
  }, [loadStalls]);

  const filteredStalls = useMemo(() => {
    let result = stalls;

    // Filter by search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q)) ||
          s.url.toLowerCase().includes(q)
      );
    }

    // Sort
    result = [...result].sort((a, b) => {
      switch (sortMode) {
        case "favorites":
          if (a.isFavorite !== b.isFavorite)
            return a.isFavorite ? -1 : 1;
          return b.lastAccessedAt - a.lastAccessedAt;
        case "alphabetical":
          return a.name.localeCompare(b.name);
        case "nearby":
          if (!userLocation) return 0;
          const distA = a.location
            ? getDistanceKm(userLocation, a.location)
            : Infinity;
          const distB = b.location
            ? getDistanceKm(userLocation, b.location)
            : Infinity;
          return distA - distB;
        case "recent":
        default:
          return b.lastAccessedAt - a.lastAccessedAt;
      }
    });

    return result;
  }, [stalls, searchQuery, sortMode, userLocation]);

  const handleOpen = (stall: Stall) => {
    recordAccess(stall.id);
    window.open(stall.url, "_blank");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100dvh-4rem)]">
        <div className="text-sm text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6 pb-20">
      <h1 className="text-xl font-semibold mb-4">My Stalls</h1>

      {stalls.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stalls..."
              className="pl-9"
            />
          </div>

          {/* Sort tabs */}
          <Tabs
            value={sortMode}
            onValueChange={(v) => setSortMode(v as StallSortMode)}
            className="mb-4"
          >
            <TabsList className="w-full">
              <TabsTrigger value="recent" className="flex-1">
                Recent
              </TabsTrigger>
              <TabsTrigger value="favorites" className="flex-1">
                Favorites
              </TabsTrigger>
              <TabsTrigger value="alphabetical" className="flex-1">
                A-Z
              </TabsTrigger>
              <TabsTrigger value="nearby" className="flex-1">
                Nearby
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Stall list */}
          <div className="flex flex-col gap-2">
            {filteredStalls.map((stall) => (
              <StallCard
                key={stall.id}
                stall={stall}
                userLocation={userLocation}
                onOpen={handleOpen}
              />
            ))}
            {filteredStalls.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No stalls match &ldquo;{searchQuery}&rdquo;
              </p>
            )}
          </div>

          <p className="text-xs text-muted-foreground text-center mt-4">
            {stalls.length} stall{stalls.length !== 1 ? "s" : ""} saved
          </p>
        </>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Store className="w-8 h-8 text-muted-foreground" />
      </div>
      <h2 className="text-lg font-medium mb-1">No stalls saved yet</h2>
      <p className="text-sm text-muted-foreground max-w-xs">
        Scan a food stall&apos;s QR code to save it here. Next time, just tap to
        open their ordering page and skip the queue.
      </p>
    </div>
  );
}
