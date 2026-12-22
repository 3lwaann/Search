"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Worker } from "tesseract.js";
import type { Found } from "@/app/api/read/route";
import { pretty } from "@/lib/text";
import { useLang } from "./Lang";
import { Price } from "./Price";

type State = "idle" | "camera" | "loading" | "reading" | "done";

/** Shrinks a photo and raises its contrast, which makes small print on boxes far easier to read. */
function prepare(source: HTMLVideoElement | ImageBitmap): HTMLCanvasElement {
  const w = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const h = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  const scale = Math.min(1, 1600 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.filter = "grayscale(1) contrast(1.35)";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Only product barcodes. Looking for every kind of code is slower and finds things that are not there. */
async function barcodeReader() {
  const [{ BrowserMultiFormatOneDReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
  const formats = [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E];
  return new BrowserMultiFormatOneDReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, formats]]));
}

export function Scanner() {
  const { lang, t } = useLang();
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const worker = useRef<Promise<Worker> | null>(null);
  const stopCodes = useRef<(() => void) | null>(null);
  const [state, setState] = useState<State>("idle");
  const [found, setFound] = useState<Found[]>([]);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const stop = useCallback(() => {
    stopCodes.current?.();
    stopCodes.current = null;
    stream.current?.getTracks().forEach((x) => x.stop());
    stream.current = null;
  }, []);

  useEffect(
    () => () => {
      stop();
      void worker.current?.then((w) => w.terminate()).catch(() => {});
    },
    [stop],
  );

  const reader = () => {
    worker.current ??= import("tesseract.js").then(({ createWorker }) =>
      createWorker(lang === "ar" ? ["eng", "ara"] : ["eng"], 1, { workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr", workerBlobURL: false }),
    );
    worker.current.catch(() => (worker.current = null));
    return worker.current;
  };

  const onCode = async (code: string) => {
    stop();
    setState("reading");
    setMessage(t("barcode", { code }));
    try {
      const { name } = (await (await fetch(`/api/barcode?code=${code}`)).json()) as { name?: string | null };
      if (name) return router.push(`/search?q=${encodeURIComponent(name)}`);
      setMessage(t("barcodeUnknown"));
    } catch {
      setMessage(t("error"));
    }
    setState("done");
  };

  const start = async () => {
    setFound([]);
    setMessage("");
    setPreview(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } });
    } catch {
      setMessage(t("noCamera"));
      return;
    }
    setState("camera");
    const el = video.current!;
    el.srcObject = stream.current;
    await el.play().catch(() => {});
    void reader(); // Warm up while the person is aiming.
    // Barcodes are looked for all the time the camera is on.
    const codes = await barcodeReader();
    if (!stream.current) return;
    const controls = await codes.decodeFromStream(stream.current, el, (result) => {
      const code = result?.getText() ?? "";
      if (/^\d{8,14}$/.test(code) && stopCodes.current) void onCode(code);
    });
    stopCodes.current = () => controls.stop();
  };

  const read = async (canvas: HTMLCanvasElement) => {
    setPreview(canvas.toDataURL("image/jpeg", 0.7));
    setFound([]);
    setMessage("");
    setState("loading");
    try {
      const w = await reader();
      setState("reading");
      const { data } = await w.recognize(canvas);
      const res = await fetch("/api/read", { method: "POST", body: data.text });
      const list = res.ok ? ((await res.json()) as Found[]) : [];
      setFound(list);
      setMessage(list.length ? "" : t("noText"));
    } catch {
      setMessage(t("error"));
    }
    setState("done");
  };

  const fromCamera = () => {
    const canvas = prepare(video.current!);
    stop();
    void read(canvas);
  };

  const fromFile = async (file: File | undefined) => {
    if (!file) return;
    stop();
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return setMessage(t("error"));
    try {
      const url = URL.createObjectURL(file);
      const code = await (await barcodeReader()).decodeFromImageUrl(url).then((r) => r.getText()).catch(() => "");
      URL.revokeObjectURL(url);
      if (/^\d{8,14}$/.test(code)) return void onCode(code);
    } catch {
      // No barcode reader: go on to the text.
    }
    await read(prepare(bitmap));
  };

  const busy = state === "loading" || state === "reading";

  return (
    <div className="scan-page">
      <div className={busy ? "finder busy" : "finder"}>
        <video ref={video} playsInline muted hidden={state !== "camera"} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {state !== "camera" && preview && <img src={preview} alt="" />}
        {state !== "camera" && !preview && (
          <svg viewBox="0 0 120 70" aria-hidden="true">{[4, 2, 6, 2, 3, 7, 2, 4, 2, 5, 3, 2, 6, 3].map((w, i, all) => (<rect key={i} x={all.slice(0, i).reduce((n, v) => n + v + 4.6, 0)} width={w} height={i % 13 === 0 || i === 7 ? 70 : 60} fill="currentColor" />))}</svg>
        )}
        <span className="corners" aria-hidden="true"><i /><i /><i /><i /></span>
      </div>
      <div className="scan-side">
        <div className="scan-act">
          {state === "camera" ? (
            <>
              <button type="button" className="btn" onClick={fromCamera}>{t("takePhoto")}</button>
              <button type="button" className="btn ghost" onClick={() => { stop(); setState("idle"); }}>{t("stopCamera")}</button>
            </>
          ) : (
            <button type="button" className="btn" onClick={start} disabled={busy}>{t("startCamera")}</button>
          )}
          <label className={busy ? "btn ghost off" : "btn ghost"}>
            {t("upload")}
            <input type="file" accept="image/*" className="sr" disabled={busy} onChange={(e) => { void fromFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        <p role="status" className="scan-msg">{state === "loading" ? t("loadingReader") : state === "reading" && !message ? t("reading") : message}</p>
        {found.length === 0 && !busy && !message && (
          <dl className="tips">
            {(["1", "2", "3"] as const).map((n) => (<div key={n}><dt>{t(`tip${n}`)}</dt><dd>{t(`tip${n}Text`)}</dd></div>))}
          </dl>
        )}
        {found.length > 0 && (
          <>
            <h2>{t("found")}</h2>
            <ul className="found">
              {found.map((f) => (
                <li key={f.q}><Link href={`/search?q=${encodeURIComponent(f.q)}&condition=all`} dir="auto"><span>{pretty(f.q)}</span>{f.price !== null && <Price value={f.price} />}</Link></li>
              ))}
            </ul>
            {found.length > 1 && <Link className="btn ghost" href={`/list?items=${encodeURIComponent(found.map((f) => f.q).join("\n"))}`}>{t("searchAll")}</Link>}
          </>
        )}
      </div>
    </div>
  );
}
