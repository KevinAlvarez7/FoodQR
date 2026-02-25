"use client";

import { useEffect, useState, useMemo } from "react";
import { MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StallCard } from "@/components/stall-card";
import { useStallStore } from "@/stores/stall-store";
import { getCurrentLocation, getDistanceKm } from "@/lib/geolocation";
import type { Stall } from "@/types/stall";

export default function NearbyPage() {
  const { stalls, isLoading, loadStalls, recordAccess } = useStallStore();
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [isLocating, setIsLocating] = useState(true);

  useEffect(() => {
    loadStalls();
    getCurrentLocation().then((loc) => {
      if (loc) {
        setUserLocation(loc);
      } else {
        setLocationError(true);
      }
      setIsLocating(false);
    });
  }, [loadStalls]);

  const nearbyStalls = useMemo(() => {
    if (!userLocation) return [];
    return stalls
      .filter((s) => s.location)
      .map((s) => ({
        stall: s,
        distance: getDistanceKm(userLocation, s.location!),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [stalls, userLocation]);

  const stallsWithoutLocation = useMemo(
    () => stalls.filter((s) => !s.location),
    [stalls]
  );

  const handleOpen = (stall: Stall) => {
    recordAccess(stall.id);
    window.open(stall.url, "_blank");
  };

  const retryLocation = () => {
    setIsLocating(true);
    setLocationError(false);
    getCurrentLocation().then((loc) => {
      if (loc) {
        setUserLocation(loc);
      } else {
        setLocationError(true);
      }
      setIsLocating(false);
    });
  };

  if (isLoading || isLocating) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-4rem)] gap-3">
        <Navigation className="w-6 h-6 text-muted-foreground animate-pulse" />
        <p className="text-sm text-muted-foreground">Getting your location...</p>
      </div>
    );
  }

  if (locationError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-4rem)] gap-3 px-4 text-center">
        <MapPin className="w-10 h-10 text-muted-foreground" />
        <h2 className="text-lg font-medium">Location Unavailable</h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          Enable location access to see stalls sorted by distance from you.
        </p>
        <Button variant="outline" onClick={retryLocation}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6 pb-20">
      <h1 className="text-xl font-semibold mb-4">Nearby Stalls</h1>

      {nearbyStalls.length === 0 && stallsWithoutLocation.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <MapPin className="w-10 h-10 text-muted-foreground mb-3" />
          <h2 className="text-lg font-medium mb-1">No stalls nearby</h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            Scan QR codes at food stalls to start building your collection.
            Location is saved automatically.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {nearbyStalls.map(({ stall }) => (
            <StallCard
              key={stall.id}
              stall={stall}
              userLocation={userLocation}
              onOpen={handleOpen}
            />
          ))}
          {stallsWithoutLocation.length > 0 && (
            <>
              <p className="text-xs text-muted-foreground mt-4 mb-1">
                No location data ({stallsWithoutLocation.length})
              </p>
              {stallsWithoutLocation.map((stall) => (
                <StallCard
                  key={stall.id}
                  stall={stall}
                  userLocation={null}
                  onOpen={handleOpen}
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
