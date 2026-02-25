"use client";

import { useState } from "react";
import { QrScanner, type ScanSource } from "@/components/qr-scanner";
import { AddStallDialog } from "@/components/add-stall-dialog";
import { ScanLine } from "lucide-react";

export default function ScanPage() {
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [scanSource, setScanSource] = useState<ScanSource>("camera");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-4rem)] px-4 py-8">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
          <ScanLine className="w-6 h-6 text-primary" />
        </div>
        <h1 className="text-xl font-semibold">Scan QR Code</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Save food stalls to order ahead next time
        </p>
      </div>

      {scannedData === null && (
        <QrScanner
          onScan={(data, source) => {
            setError(null);
            setScanSource(source);
            setScannedData(data);
          }}
          onError={setError}
        />
      )}

      {error && (
        <p className="mt-4 text-sm text-destructive text-center">{error}</p>
      )}

      <AddStallDialog
        open={scannedData !== null}
        onOpenChange={(open) => {
          if (!open) setScannedData(null);
        }}
        qrData={scannedData ?? ""}
        source={scanSource}
      />
    </div>
  );
}
