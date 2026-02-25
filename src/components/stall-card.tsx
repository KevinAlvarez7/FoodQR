"use client";

import { ExternalLink, Heart, MapPin, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Stall } from "@/types/stall";
import { useStallStore } from "@/stores/stall-store";
import { formatDistance, getDistanceKm } from "@/lib/geolocation";

interface StallCardProps {
  stall: Stall;
  userLocation?: { lat: number; lng: number } | null;
  onOpen: (stall: Stall) => void;
}

export function StallCard({ stall, userLocation, onOpen }: StallCardProps) {
  const { toggleFavorite, deleteStall } = useStallStore();

  const distance =
    userLocation && stall.location
      ? getDistanceKm(userLocation, stall.location)
      : null;

  return (
    <Card
      className="group relative flex items-center gap-3 p-3 cursor-pointer hover:bg-accent/50 transition-colors"
      onClick={() => onOpen(stall)}
    >
      {/* Stall icon/favicon */}
      <div className="shrink-0 w-12 h-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
        {stall.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={stall.photo}
            alt={stall.name}
            className="w-full h-full object-cover"
          />
        ) : stall.favicon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={stall.favicon}
            alt=""
            className="w-6 h-6"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <ExternalLink className="w-5 h-5 text-muted-foreground" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-sm truncate">{stall.name}</h3>
        <p className="text-xs text-muted-foreground truncate">
          {new URL(stall.url).hostname}
        </p>
        <div className="flex items-center gap-2 mt-1">
          {distance !== null && (
            <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              {formatDistance(distance)}
            </span>
          )}
          {stall.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(stall.id);
          }}
          className="p-1.5 rounded-md hover:bg-muted transition"
        >
          <Heart
            className={`w-4 h-4 ${
              stall.isFavorite
                ? "fill-red-500 text-red-500"
                : "text-muted-foreground"
            }`}
          />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            deleteStall(stall.id);
          }}
          className="p-1.5 rounded-md hover:bg-destructive/10 transition"
        >
          <Trash2 className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
    </Card>
  );
}
