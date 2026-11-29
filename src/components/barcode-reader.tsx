"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"] as const;
const SCAN_INTERVAL_MS = 180;
const SAME_CODE_COOLDOWN_MS = 2000;
const SCAN_VIBRATION_MS = 60;

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type NativeDetector = { new (options: object): Detector; getSupportedFormats(): Promise<string[]> };

async function createDetector(): Promise<Detector> {
  const Native = (globalThis as unknown as { BarcodeDetector?: NativeDetector }).BarcodeDetector;
  const supported = Native ? await Native.getSupportedFormats().catch(() => []) : [];
  if (Native && supported.includes("ean_13")) {
    return new Native({ formats: FORMATS.filter((f) => supported.includes(f)) });
  }
  const { BarcodeDetector } = await import("barcode-detector/ponyfill");
  return new BarcodeDetector({ formats: [...FORMATS] });
}

function cameraErrorMessage(error: unknown) {
  const name = (error as Error)?.name;
  if (name === "NotAllowedError") return "Permita o uso da câmera nas configurações do navegador.";
  if (name === "NotFoundError") return "Nenhuma câmera encontrada neste aparelho.";
  return "Não foi possível abrir a câmera. Use o campo de código abaixo.";
}

export function BarcodeReader({
  onScan,
  className = "",
  paused = false,
}: {
  onScan: (barcode: string) => void;
  className?: string;
  paused?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef<{ barcode: string; at: number }>({ barcode: "", at: 0 });
  const callback = useRef(onScan);
  const pausedRef = useRef(paused);
  const [state, setState] = useState<"idle" | "starting" | "reading" | "error">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    callback.current = onScan;
    pausedRef.current = paused;
  }, [onScan, paused]);

  const active = state === "starting" || state === "reading";

  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    (async () => {
      try {
        const detector = await createDetector();
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        setState("reading");

        const scan = async () => {
          if (cancelled || !video.current) return;
          if (!pausedRef.current && video.current.readyState >= 2) {
            try {
              const found = await detector.detect(video.current);
              const barcode = found[0]?.rawValue;
              const now = Date.now();
              if (barcode && (barcode !== last.current.barcode || now - last.current.at > SAME_CODE_COOLDOWN_MS)) {
                last.current = { barcode, at: now };
                navigator.vibrate?.(SCAN_VIBRATION_MS);
                callback.current(barcode);
              }
            } catch {}
          }
          timer = setTimeout(scan, SCAN_INTERVAL_MS);
        };
        scan();
      } catch (e) {
        setState("error");
        setMessage(cameraErrorMessage(e));
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active]);

  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-md bg-slate-900 ${className}`}>
      <video ref={video} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${state === "reading" ? "" : "hidden"}`} />

      <div aria-hidden="true" className="pointer-events-none relative h-[46%] w-[78%] max-w-[340px]">
        <span className="absolute top-0 left-0 size-9 rounded-tl-2xl border-t-4 border-l-4 border-white" />
        <span className="absolute top-0 right-0 size-9 rounded-tr-2xl border-t-4 border-r-4 border-white" />
        <span className="absolute bottom-0 left-0 size-9 rounded-bl-2xl border-b-4 border-l-4 border-white" />
        <span className="absolute right-0 bottom-0 size-9 rounded-br-2xl border-r-4 border-b-4 border-white" />
        {state === "reading" && (
          <span className="absolute inset-x-3 top-1/2 h-[3px] animate-pulse rounded-full bg-border shadow-[0_0_16px_var(--petal)]" />
        )}
      </div>

      {state !== "reading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
          {state === "error" ? (
            <p className="max-w-xs text-sm">{message}</p>
          ) : (
            <Button type="button" onClick={() => setState("starting")} disabled={state === "starting"} className="bg-card text-primary hover:bg-card/90">
              {state === "starting" ? "Abrindo câmera…" : "Abrir câmera"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
