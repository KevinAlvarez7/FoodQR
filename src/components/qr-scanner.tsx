"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ScanSource = "camera" | "photo";

interface QrScannerProps {
  onScan: (decodedText: string, source: ScanSource) => void;
  onError?: (error: string) => void;
}

export function QrScanner({ onScan, onError }: QrScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasStartedRef = useRef(false);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === 2) {
          await scannerRef.current.stop();
        }
      } catch {
        // Scanner may already be stopped
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
    hasStartedRef.current = false;
  }, []);

  const startScanner = useCallback(async () => {
    if (hasStartedRef.current || !containerRef.current) return;
    hasStartedRef.current = true;

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          onScan(decodedText, "camera");
          stopScanner();
        },
        () => {
          // QR code not found in this frame - ignore
        }
      );

      setIsScanning(true);
      setHasPermission(true);
    } catch (err) {
      hasStartedRef.current = false;
      setHasPermission(false);
      onError?.(
        err instanceof Error ? err.message : "Failed to access camera"
      );
    }
  }, [onScan, onError, stopScanner]);

  useEffect(() => {
    startScanner();
    return () => {
      stopScanner();
    };
  }, [startScanner, stopScanner]);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // Stop live scanner if running
      await stopScanner();

      const scanner = new Html5Qrcode("qr-reader-file");
      const result = await scanner.scanFile(file, true);
      onScan(result, "photo");
    } catch {
      onError?.("No QR code found in the image. Try another photo.");
    }

    // Reset input so same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Live scanner viewport */}
      <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden bg-black">
        <div id="qr-reader" ref={containerRef} className="w-full h-full" />
        {/* Hidden element for file scanning */}
        <div id="qr-reader-file" className="hidden" />

        {/* Scanner overlay */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none">
            {/* Corner markers */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-[250px] h-[250px] relative">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white rounded-tl" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white rounded-tr" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white rounded-bl" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white rounded-br" />
              </div>
            </div>
          </div>
        )}

        {/* No permission state */}
        {hasPermission === false && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted gap-3 p-6 text-center">
            <Camera className="w-12 h-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Camera access is needed to scan QR codes.
            </p>
            <Button variant="outline" size="sm" onClick={startScanner}>
              Try Again
            </Button>
          </div>
        )}

        {/* Stop button */}
        {isScanning && (
          <button
            onClick={stopScanner}
            className="absolute top-3 right-3 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 w-full max-w-sm">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileImport}
        />
        <Button
          variant="outline"
          className="flex-1 gap-2"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="w-4 h-4" />
          Import from Photos
        </Button>
        {!isScanning && hasPermission !== false && (
          <Button className="flex-1 gap-2" onClick={startScanner}>
            <Camera className="w-4 h-4" />
            Start Camera
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center max-w-sm">
        Point your camera at a food stall&apos;s QR code, or import a photo of one
        from your gallery.
      </p>
    </div>
  );
}
