"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Worker } from "tesseract.js";
import type { Found } from "@/app/api/read/route";
import { openEye, SIDE, type Eye, type Seen } from "@/lib/see";
import { pretty } from "@/lib/text";
import { THINGS } from "@/lib/things";
import { CloseIcon, TorchIcon } from "./Icons";
import { useLang } from "./Lang";
import { Price } from "./Price";

/** A search from the photo. `thing` marks a guess from its looks, not a name that was read. */
type Hit = Found & { thing?: true };
type State = "idle" | "camera" | "loading" | "reading" | "done";

/** Shrinks a photo and raises its contrast, which makes small print on boxes far easier to read. From the camera it takes the part inside the corners. */
function prepare(source: HTMLVideoElement | ImageBitmap, most = 1600): HTMLCanvasElement {
  const live = source instanceof HTMLVideoElement;
  const [fullW, fullH] = live ? [source.videoWidth, source.videoHeight] : [source.width, source.height];
  // The finder shows the middle of the picture, and the corners frame most of that.
  const shown = live ? Math.max(source.clientWidth / fullW, source.clientHeight / fullH) || 1 : 1;
  const w = live ? Math.min(fullW, (source.clientWidth / shown) * 0.88) : fullW;
  const h = live ? Math.min(fullH, (source.clientHeight / shown) * 0.8) : fullH;
  const scale = Math.min(1, most / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.filter = "grayscale(1) contrast(1.35)";
  ctx.drawImage(source, (fullW - w) / 2, (fullH - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** The colours of a small copy: the middle of the picture, and all of it on white. A thing is recognised best when it fills the frame, but its ends should not be cut off either. */
function glance(source: HTMLVideoElement | ImageBitmap): Uint8ClampedArray[] {
  const [w, h] = source instanceof HTMLVideoElement ? [source.videoWidth, source.videoHeight] : [source.width, source.height];
  return [Math.min(w, h), Math.max(w, h)].map((side) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIDE;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIDE, SIDE);
    const k = SIDE / side;
    ctx.drawImage(source, (SIDE - w * k) / 2, (SIDE - h * k) / 2, w * k, h * k);
    return ctx.getImageData(0, 0, SIDE, SIDE).data;
  });
}

interface Detector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
type DetectorMaker = { new (o: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> };
const CODES = ["ean_13", "ean_8", "upc_a", "upc_e"];

/** The barcode reader built into Android and Mac browsers. Faster than ours, and it reads tilted and blurry codes. */
async function builtIn(): Promise<Detector | null> {
  const Maker = (globalThis as { BarcodeDetector?: DetectorMaker }).BarcodeDetector;
  const formats = await Maker?.getSupportedFormats().catch((): string[] => []);
  return Maker && formats?.includes("ean_13") ? new Maker({ formats: CODES.filter((f) => formats.includes(f)) }) : null;
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** A name that was read may be a used thing. A chair is a chair, so the page picks what to show first. */
const answer = (f: Hit) => `/search?q=${encodeURIComponent(f.q)}${f.thing ? "" : "&condition=all"}`;
const isCode = (s: string | undefined): s is string => /^\d{8,14}$/.test(s ?? "");
const buzz = () => navigator.vibrate?.(35);

/** What some phone cameras can do and browsers do not describe. */
type Extras = { torch?: boolean; zoom?: { min: number; max: number } };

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
  /** The reading that goes on now. The reader may only be closed after it. */
  const job = useRef<Promise<unknown>>(Promise.resolve());
  const eye = useRef<Promise<Eye> | null>(null);
  const stopCodes = useRef<(() => void) | null>(null);
  /** Goes up when the camera starts or stops, so work from an earlier turn knows that it is over. */
  const turn = useRef(0);
  const [state, setState] = useState<State>("idle");
  const [found, setFound] = useState<Hit[]>([]);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [can, setCan] = useState<Extras>({});
  const [torch, setTorch] = useState(false);
  const [near, setNear] = useState(false);
  const [over, setOver] = useState(false);

  const stop = useCallback(() => {
    turn.current++;
    stopCodes.current?.();
    stopCodes.current = null;
    stream.current?.getTracks().forEach((x) => x.stop());
    stream.current = null;
    setTorch(false);
    setNear(false);
  }, []);

  useEffect(
    () => () => {
      stop();
      void worker.current?.then((w) => job.current.then(() => w.terminate())).catch(() => {});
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

  const recognize = (w: Worker, canvas: HTMLCanvasElement) => {
    const going = w.recognize(canvas);
    job.current = going.catch(() => {});
    return going;
  };

  const see = async (views: Uint8ClampedArray[]): Promise<Seen[]> => {
    eye.current ??= fetch("/see/things.bin").then(async (r) => {
      if (!r.ok) throw new Error("no model");
      return openEye(await r.arrayBuffer(), "/see/");
    });
    eye.current.catch(() => (eye.current = null));
    return (await eye.current)(views);
  };

  /** What the picture shows, with prices. Names already read from the box say more, so these come after them. */
  const priced = async (seen: Seen[]): Promise<Hit[]> => {
    if (!seen.length) return [];
    const names = seen.map((s) => THINGS[s.k][lang === "ar" ? 1 : 0]);
    const res = await fetch(`/api/read?things=${encodeURIComponent(names.join(","))}`);
    return res.ok ? ((await res.json()) as Found[]).map((f) => ({ ...f, thing: true })) : [];
  };

  const look = async (text: string): Promise<Found[]> => {
    const res = await fetch("/api/read", { method: "POST", body: text });
    return res.ok ? ((await res.json()) as Found[]) : [];
  };

  const onCode = async (code: string) => {
    buzz();
    stop();
    setFound([]);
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

  const watchCodes = async (el: HTMLVideoElement, mine: number) => {
    const native = await builtIn();
    if (native) {
      while (turn.current === mine) {
        const code = (await native.detect(el).catch(() => []))[0]?.rawValue;
        if (turn.current === mine && isCode(code)) return void onCode(code);
        await pause(120);
      }
      return;
    }
    const codes = await barcodeReader();
    if (turn.current !== mine || !stream.current) return;
    const controls = await codes.decodeFromStream(stream.current, el, (result) => {
      if (turn.current === mine && isCode(result?.getText())) void onCode(result!.getText());
    });
    if (turn.current === mine) stopCodes.current = () => controls.stop();
    else controls.stop();
  };

  /** Reads the name on the box again and again while the camera is on, so nobody has to press anything. */
  const watchText = async (el: HTMLVideoElement, mine: number) => {
    const w = await reader();
    if (turn.current !== mine) return;
    let last = "";
    let thing = -1;
    let shown = -1;
    let named = false;
    const show = (list: Hit[]) => setFound((before) => {
      if (before[0]?.q !== list[0].q) buzz();
      return list;
    });
    while (turn.current === mine) {
      await pause(400);
      // The page may be gone by now, and a picture without a size cannot be read.
      if (turn.current !== mine) return;
      if (document.hidden || !el.videoWidth || !el.clientWidth) continue;
      const { data } = await recognize(w, prepare(el, 1100));
      const text = data.text.trim();
      if (turn.current !== mine) return;
      if (data.confidence >= 45 && text.length >= 5 && text !== last) {
        last = text;
        const list = await look(text);
        if (turn.current !== mine) return;
        if (list.length) {
          named = true;
          show(list);
        }
      }
      // A name that was read stays. Without one, the thing itself is looked at, and has to look the same twice.
      if (named) continue;
      const seen = await see(glance(el)).catch((): Seen[] => []);
      const top = seen[0]?.k ?? -1;
      if (turn.current !== mine) return;
      if (top >= 0 && top === thing && top !== shown && seen[0].sure > 0.5) {
        const list = await priced(seen);
        if (turn.current === mine && list.length) {
          shown = top;
          show(list);
        }
      }
      thing = top;
    }
  };

  const start = async () => {
    stop();
    const mine = turn.current;
    setFound([]);
    setMessage("");
    setPreview(null);
    let got: MediaStream;
    try {
      got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } });
    } catch {
      setMessage(t("noCamera"));
      return;
    }
    if (turn.current !== mine) return got.getTracks().forEach((x) => x.stop());
    stream.current = got;
    setCan((got.getVideoTracks()[0].getCapabilities?.() ?? {}) as Extras);
    setState("camera");
    const el = video.current!;
    el.srcObject = got;
    await el.play().catch(() => {});
    void watchCodes(el, mine).catch(() => {});
    void watchText(el, mine).catch(() => {});
  };

  const set = (extra: Record<string, unknown>) => stream.current?.getVideoTracks()[0].applyConstraints({ advanced: [extra as MediaTrackConstraintSet] }).catch(() => {});

  const read = async (canvas: HTMLCanvasElement, views: Uint8ClampedArray[]) => {
    setPreview(canvas.toDataURL("image/jpeg", 0.7));
    setFound([]);
    setMessage("");
    setState("loading");
    try {
      const looks = see(views).then(priced).catch((): Hit[] => []);
      const w = await reader();
      setState("reading");
      const { data } = await recognize(w, canvas);
      const [names, things] = await Promise.all([look(data.text), looks]);
      // A pattern can look like letters. What was seen counts for more than text that is hard to read.
      const read = data.confidence < 45 && things.length ? [] : names;
      const list: Hit[] = [...read, ...things.filter((x) => !read.some((n) => n.q === x.q))];
      setFound(list);
      setMessage(list.length ? "" : t("noText"));
      if (list.length) buzz();
    } catch {
      setMessage(t("error"));
    }
    setState("done");
  };

  const fromCamera = () => {
    const canvas = prepare(video.current!);
    const views = glance(video.current!);
    stop();
    void read(canvas, views);
  };

  const fromFile = async (file: File | null | undefined) => {
    if (!file) return;
    stop();
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return setMessage(t("error"));
    try {
      const native = await builtIn();
      let code = (await native?.detect(bitmap).catch(() => []))?.[0]?.rawValue;
      if (!isCode(code)) {
        const url = URL.createObjectURL(file);
        code = await (await barcodeReader()).decodeFromImageUrl(url).then((r) => r.getText()).catch(() => "");
        URL.revokeObjectURL(url);
      }
      if (isCode(code)) return void onCode(code);
    } catch {
      // No barcode reader: go on to the text.
    }
    await read(prepare(bitmap), glance(bitmap));
  };

  // Someone who allowed the camera before should not have to press a button again.
  const begin = useEffectEvent(() => void start());
  const pasted = useEffectEvent((e: ClipboardEvent) => {
    const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
    if (file) void fromFile(file);
  });
  useEffect(() => {
    let here = true;
    void navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((p) => here && p.state === "granted" && begin())
      .catch(() => {});
    const onPaste = (e: ClipboardEvent) => pasted(e);
    addEventListener("paste", onPaste);
    return () => {
      here = false;
      removeEventListener("paste", onPaste);
    };
  }, []);

  const busy = state === "loading" || state === "reading";
  const live = state === "camera";
  const first = found[0];
  const names = found.filter((f) => !f.thing);

  return (
    <div className="scan-page">
      <div
        className="finder"
        data-state={busy ? "busy" : state}
        data-hit={live && first ? "" : undefined}
        data-over={over ? "" : undefined}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void fromFile(e.dataTransfer.files[0]); }}
      >
        <video ref={video} playsInline muted hidden={!live} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!live && preview && <img src={preview} alt="" />}
        {!live && !preview && <svg viewBox="0 0 92 60" aria-hidden="true">{[0, 8, 14, 26, 32, 42, 48, 60, 66, 78, 88].map((x, i) => (<rect key={x} x={x} width={i % 3 === 2 ? 7 : 3} height="60" rx="1.5" fill="currentColor" />))}</svg>}
        <span className="corners" aria-hidden="true"><i /><i /><i /><i /></span>
        <span className="beam" aria-hidden="true" />
        {live && (
          <>
            <button type="button" className="lens-btn end" aria-label={t("stopCamera")} onClick={() => { stop(); setFound([]); setState("idle"); }}><CloseIcon /></button>
            {can.torch && <button type="button" className="lens-btn start" aria-label={t("torch")} aria-pressed={torch} onClick={() => { setTorch(!torch); void set({ torch: !torch }); }}><TorchIcon /></button>}
            <div className="lens-foot">
              {first && (
                <Link key={first.q} className="lens-hit" href={answer(first)} dir="auto"><span>{pretty(first.q)}</span>{first.price !== null && <Price value={first.price} />}</Link>
              )}
              <button type="button" className="shutter" aria-label={t("takePhoto")} onClick={fromCamera} />
              {can.zoom && can.zoom.max >= 2 && <button type="button" className="lens-btn zoom" aria-label={t("zoom")} aria-pressed={near} onClick={() => { setNear(!near); void set({ zoom: near ? Math.max(1, can.zoom!.min) : 2 }); }}><bdi>{near ? "1×" : "2×"}</bdi></button>}
            </div>
          </>
        )}
      </div>
      <div className="scan-side">
        <div className="scan-act">
          {!live && <button type="button" className="btn" onClick={start} disabled={busy}>{t("startCamera")}</button>}
          <label className={busy ? "btn soft off" : "btn soft"}>
            {t("upload")}
            <input type="file" accept="image/*" className="sr" disabled={busy} onChange={(e) => { void fromFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        <p role="status" className="scan-msg">{state === "loading" ? t("loadingReader") : state === "reading" && !message ? t("reading") : message}</p>
        {found.length > (live ? 1 : 0) && (
          <>
            <ul className="found" aria-label={t("found")}>
              {found.slice(live ? 1 : 0).map((f) => (
                <li key={f.q}><Link href={answer(f)} dir="auto"><span>{pretty(f.q)}</span>{f.price !== null && <Price value={f.price} />}</Link></li>
              ))}
            </ul>
            {!live && names.length > 1 && <Link className="btn soft" href={`/list?items=${encodeURIComponent(names.map((f) => f.q).join("\n"))}`}>{t("searchAll")}</Link>}
          </>
        )}
      </div>
    </div>
  );
}
