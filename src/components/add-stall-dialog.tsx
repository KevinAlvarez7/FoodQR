"use client";

import { useState, useEffect } from "react";
import { Check, Loader2, ExternalLink, MapPin, MapPinOff } from "lucide-react";
import type { ScanSource } from "@/components/qr-scanner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStallStore } from "@/stores/stall-store";
import { getCurrentLocation } from "@/lib/geolocation";

interface AddStallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  qrData: string;
  source?: ScanSource;
}

interface Metadata {
  title: string;
  description?: string;
  ogImage?: string;
  favicon?: string;
}

export function AddStallDialog({
  open,
  onOpenChange,
  qrData,
  source = "camera",
}: AddStallDialogProps) {
  const { addStall, hasUrl } = useStallStore();
  const [name, setName] = useState("");
  const [metadata, setMetadata] = useState<Metadata | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDuplicate, setIsDuplicate] = useState(false);
  // For photo imports: null = not yet chosen, true = tag location, false = skip
  const [tagLocation, setTagLocation] = useState<boolean | null>(null);

  const url = extractUrl(qrData);

  useEffect(() => {
    if (!open || !url) return;

    setIsDuplicate(hasUrl(url));
    setIsLoading(true);
    setMetadata(null);
    setName("");
    setTagLocation(null);

    fetch("/api/metadata", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    })
      .then((res) => res.json())
      .then((data: Metadata) => {
        setMetadata(data);
        setName(data.title || new URL(url).hostname);
      })
      .catch(() => {
        setName(new URL(url).hostname);
      })
      .finally(() => setIsLoading(false));
  }, [open, url, hasUrl]);

  const handleSave = async () => {
    if (!url) return;
    setIsSaving(true);

    // Camera scans: always tag current location (user is at the stall).
    // Photo imports: only tag if user confirmed they're there now.
    const shouldTag = source === "camera" || tagLocation === true;
    const location = shouldTag ? await getCurrentLocation() : undefined;

    await addStall({
      url,
      qrData,
      name: name || new URL(url).hostname,
      location: location ?? undefined,
      favicon: metadata?.favicon,
      ogImage: metadata?.ogImage,
    });

    setIsSaving(false);
    onOpenChange(false);
  };

  if (!url) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Not a URL</DialogTitle>
            <DialogDescription>
              This QR code doesn&apos;t contain a web link. FoodQR works with QR
              codes that link to food ordering pages.
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground break-all bg-muted p-2 rounded-md">
            {qrData}
          </p>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {isDuplicate ? "Already Saved" : "Save Stall"}
          </DialogTitle>
          <DialogDescription>
            {isDuplicate
              ? "You already have this stall in your collection."
              : "Add this food stall to your collection."}
          </DialogDescription>
        </DialogHeader>

        {/* Preview */}
        <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
          <div className="shrink-0 w-10 h-10 rounded bg-background flex items-center justify-center">
            {metadata?.favicon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={metadata.favicon} alt="" className="w-5 h-5" />
            ) : (
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            {isLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-3 h-3 animate-spin" />
                Fetching stall info...
              </div>
            ) : (
              <>
                <p className="text-sm font-medium truncate">
                  {name || "Unknown stall"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {new URL(url).hostname}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Name input */}
        {!isDuplicate && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Stall Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ah Beng's Chicken Rice"
            />
          </div>
        )}

        {/* Location prompt — only for photo imports */}
        {!isDuplicate && source === "photo" && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Are you at this stall right now?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setTagLocation(true)}
                className={`flex-1 flex items-center justify-center gap-2 rounded-lg border py-2 text-sm transition-colors ${
                  tagLocation === true
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-border hover:bg-accent"
                }`}
              >
                <MapPin className="w-4 h-4" />
                Yes, tag location
              </button>
              <button
                onClick={() => setTagLocation(false)}
                className={`flex-1 flex items-center justify-center gap-2 rounded-lg border py-2 text-sm transition-colors ${
                  tagLocation === false
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-border hover:bg-accent"
                }`}
              >
                <MapPinOff className="w-4 h-4" />
                No, skip
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
          >
            {isDuplicate ? "Close" : "Cancel"}
          </Button>
          {!isDuplicate && (
            <Button
              className="flex-1 gap-2"
              onClick={handleSave}
              disabled={
                isSaving ||
                isLoading ||
                (source === "photo" && tagLocation === null)
              }
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Save Stall
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function extractUrl(text: string): string | null {
  // Check if the text itself is a valid URL
  try {
    const url = new URL(text);
    if (url.protocol === "http:" || url.protocol === "https:") return text;
  } catch {
    // not a direct URL
  }

  // Try to find a URL in the text
  const match = text.match(/https?:\/\/[^\s]+/);
  return match ? match[0] : null;
}
