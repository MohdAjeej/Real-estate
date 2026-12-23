"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Download, File, Maximize, Minimize, Printer, Share2, ZoomIn, ZoomOut } from "lucide-react";
import { useNotice } from "./site";

const BROCHURE_FILE = "Cleaned_Brochure.pdf";

export function PrintButton() {
  return (
    <button type="button" className="btn" onClick={() => window.print()}>
      <Printer size={16} /> Print / Save as PDF
    </button>
  );
}

type ViewerProps = { title: string; pdfUrl: string };

/** Renders pages from the original PDF with PDF.js; no page images are substituted. */
export function BrochureViewer({ title, pdfUrl }: ViewerProps) {
  const say = useNotice((s) => s.say);
  const [doc, setDoc] = useState<any>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [spread, setSpread] = useState(false);
  const [viewMode, setViewMode] = useState<"pages" | "scroll">("pages");
  const [full, setFull] = useState(false);
  const [turn, setTurn] = useState<"" | "next" | "prev">("");
  const [loading, setLoading] = useState(true);
  const [pdfError, setPdfError] = useState("");
  const [retry, setRetry] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(550);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)");
    const onViewportChange = () => setSpread(wide.matches);
    onViewportChange();
    wide.addEventListener("change", onViewportChange);
    const onFullscreen = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      wide.removeEventListener("change", onViewportChange);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, []);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const updateWidth = () => {
      const style = window.getComputedStyle(element);
      const horizontalPadding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
      setAvailableWidth(Math.max(220, element.clientWidth - horizontalPadding));
    };
    updateWidth();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }
    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, [viewMode]);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: any;
    setLoading(true);
    setPdfError("");
    setDoc(null);
    setTotal(0);
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        loadingTask = pdfjs.getDocument({ url: pdfUrl, withCredentials: false });
        const loaded = await loadingTask.promise;
        if (cancelled) {
          await loaded.destroy();
          return;
        }
        setDoc(loaded);
        setTotal(loaded.numPages);
        setPage((current) => Math.min(Math.max(current, 1), loaded.numPages));
        setLoading(false);
      } catch (error) {
        if (!cancelled) {
          setPdfError(error instanceof Error ? error.message : "The brochure could not be loaded.");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      void loadingTask?.destroy?.();
    };
  }, [pdfUrl, retry]);

  const onPageRenderError = useCallback((message: string) => setPdfError(message), []);
  const shown = viewMode === "scroll"
    ? [page]
    : spread
      ? (page === 1 ? [1] : page % 2 === 0 ? [page, page + 1] : [page - 1, page]).filter((n) => n >= 1 && n <= total)
      : [page];
  const step = viewMode === "pages" && spread ? (page === 1 ? 1 : 2) : 1;
  const spreadBaseWidth = Math.min(1100, availableWidth);
  const singleBaseWidth = Math.min(550, availableWidth);
  const pageViewWidth = (viewMode === "pages" && spread && page > 1 ? spreadBaseWidth : singleBaseWidth) * zoom;
  const scrollViewWidth = Math.min(760, availableWidth) * zoom;

  const go = useCallback((to: number) => {
    if (!total) return;
    const next = Math.min(total, Math.max(1, to));
    if (viewMode === "scroll") {
      setPage(next);
      requestAnimationFrame(() => {
        const root = stageRef.current;
        const target = root?.querySelector<HTMLElement>(`[data-page="${next}"]`);
        if (root && target) {
          const top = root.scrollTop + target.getBoundingClientRect().top - root.getBoundingClientRect().top;
          root.scrollTo({ top: top - 20, behavior: "smooth" });
        }
      });
      return;
    }
    const normalized = spread && next > 1 && next % 2 === 1 ? next - 1 : next;
    if (normalized === page) return;
    setTurn(normalized > page ? "next" : "prev");
    setPage(normalized);
    window.setTimeout(() => setTurn(""), 450);
  }, [page, total, viewMode, spread]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.closest("input,textarea,select,button,a")) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") go(page + step);
      if (event.key === "ArrowLeft" || event.key === "PageUp") go(page - (spread && page > 2 ? 2 : 1));
      if (event.key === "Home") go(1);
      if (event.key === "End") go(total);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, page, step, spread, total]);

  const syncScrollPage = useCallback(() => {
    const root = stageRef.current;
    if (!root) return;
    const bounds = root.getBoundingClientRect();
    const visibleTop = Math.max(bounds.top, 0);
    const visibleBottom = Math.min(bounds.bottom, window.innerHeight);
    const visibleHeight = Math.max(0, visibleBottom - visibleTop);
    const line = visibleTop + Math.min(220, visibleHeight * 0.35);
    const candidates = Array.from(root.querySelectorAll<HTMLElement>("[data-page]"));
    const active = candidates.find((item) => item.getBoundingClientRect().bottom > line);
    const next = Number(active?.dataset.page || 1);
    setPage((current) => current === next ? current : next);
  }, []);

  const scrollToPage = useCallback((number: number, behavior: ScrollBehavior) => {
    const root = stageRef.current;
    const target = root?.querySelector<HTMLElement>(`[data-page="${number}"]`);
    if (!root || !target) return;
    const top = root.scrollTop + target.getBoundingClientRect().top - root.getBoundingClientRect().top;
    root.scrollTo({ top: top - 20, behavior });
  }, []);

  useEffect(() => {
    if (viewMode !== "scroll" || !total) return;
    scrollToPage(page, "auto");
  }, [viewMode, total, scrollToPage]);

  async function share() {
    const url = new URL(pdfUrl, window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        say("Brochure link copied");
      }
    } catch {
      /* Share was dismissed. */
    }
  }

  function printPdf() {
    const popup = window.open(pdfUrl, "_blank", "noopener,noreferrer");
    if (!popup) say("Allow pop-ups to open the brochure for printing");
  }

  return (
    <div ref={box} className={"bv" + (full ? " is-full" : "")}>
      <div className="bv-bar" role="toolbar" aria-label="Brochure controls">
        <button type="button" onClick={() => go(page - (spread && viewMode === "pages" && page > 2 ? 2 : 1))} disabled={loading || page <= 1} aria-label="Previous page">
          <ChevronLeft size={18} />
        </button>
        <label className="bv-page">
          <span className="sr-only">Page</span>
          <input type="number" min={1} max={total || 24} value={page} disabled={loading} onChange={(event) => go(Number(event.target.value) || 1)} />
          <span>/ {total || 24}</span>
        </label>
        <button type="button" onClick={() => go(page + step)} disabled={loading || page >= total} aria-label="Next page">
          <ChevronRight size={18} />
        </button>
        <span className="bv-sep" />
        <button type="button" onClick={() => setZoom((value) => Math.max(0.6, +(value - 0.2).toFixed(1)))} aria-label="Zoom out" disabled={loading}>
          <ZoomOut size={18} />
        </button>
        <span className="bv-zoom" aria-live="polite">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoom((value) => Math.min(2.8, +(value + 0.2).toFixed(1)))} aria-label="Zoom in" disabled={loading}>
          <ZoomIn size={18} />
        </button>
        <span className="bv-sep" />
        <button type="button" aria-pressed={viewMode === "pages"} onClick={() => setViewMode("pages")} title="Page view">
          <BookOpen size={17} /> <span className="bv-control-label">Pages</span>
        </button>
        <button type="button" aria-pressed={viewMode === "scroll"} onClick={() => setViewMode("scroll")} title="Continuous scrolling view">
          <File size={17} /> <span className="bv-control-label">Scroll</span>
        </button>
        {viewMode === "pages" && (
          <button type="button" aria-pressed={spread} onClick={() => { setSpread((value) => !value); setPage((value) => spread && value > 1 && value % 2 === 0 ? value + 1 : value); }} title={spread ? "Single page" : "Booklet spread"}>
            {spread ? <File size={17} /> : <BookOpen size={17} />}
            <span className="bv-control-label">{spread ? "Single" : "Spread"}</span>
          </button>
        )}
        <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())} aria-label={full ? "Exit full screen" : "Full screen"}>
          {full ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
        <span className="bv-sep" />
        <a href={pdfUrl} download={BROCHURE_FILE} className="bv-link">
          <Download size={16} /> <span className="bv-control-label">Download PDF</span>
        </a>
        <button type="button" onClick={printPdf} aria-label="Open brochure for printing">
          <Printer size={18} />
        </button>
        <button type="button" onClick={share} aria-label="Share brochure">
          <Share2 size={18} />
        </button>
      </div>
      <div ref={stageRef} className={"bv-stage" + (viewMode === "scroll" ? " is-scroll" : "")} onScroll={viewMode === "scroll" ? syncScrollPage : undefined}>
        {loading && (
          <div className="bv-state" role="status" aria-live="polite">
            <span className="bv-spinner" aria-hidden="true" />
            <strong>Loading brochure</strong>
            <span>Preparing the original 24-page PDF…</span>
          </div>
        )}
        {pdfError && !loading && (
          <div className="bv-state bv-state-error" role="alert">
            <strong>The brochure could not be displayed.</strong>
            <span>{pdfError}</span>
            <div className="bv-state-actions">
              <button type="button" className="outline-btn" onClick={() => setRetry((value) => value + 1)}>Try again</button>
              <a className="btn" href={pdfUrl} target="_blank" rel="noreferrer">Open the PDF</a>
            </div>
          </div>
        )}
        {doc && !pdfError && viewMode === "pages" && (
          <div className={"bv-spread" + (turn ? " turn-" + turn : "") + (shown.length === 1 && spread ? " single" : "")} style={{ width: `${pageViewWidth}px` }}>
            {shown.map((number) => (
              <PdfSheet key={number} doc={doc} page={number} zoom={zoom} onError={onPageRenderError} />
            ))}
          </div>
        )}
        {doc && !pdfError && viewMode === "scroll" && (
          <div className="bv-scroll" style={{ width: `${scrollViewWidth}px` }}>
            {Array.from({ length: total }, (_, index) => index + 1).map((number) => (
              <article className="bv-scroll-page" data-page={number} key={number}>
                <span className="bv-scroll-label">Page {number} of {total}</span>
                <PdfSheet lazy doc={doc} page={number} zoom={zoom} onError={onPageRenderError} />
              </article>
            ))}
          </div>
        )}
      </div>
      {!!total && !loading && !pdfError && (
        <div className="bv-thumbs" aria-label="Brochure pages">
          {Array.from({ length: total }, (_, index) => index + 1).map((number) => (
            <button key={number} type="button" aria-current={page === number ? "page" : undefined} onClick={() => go(number)} aria-label={`Go to page ${number}`}>
              <span className="bv-num">{number}</span>
              <small>{number}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PdfSheet({ doc, page, zoom, lazy = false, onError }: { doc: any; page: number; zoom: number; lazy?: boolean; onError: (message: string) => void }) {
  const shell = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [nearViewport, setNearViewport] = useState(!lazy);
  const [aspect, setAspect] = useState("210 / 297");

  useEffect(() => {
    if (!lazy) {
      setNearViewport(true);
      return;
    }
    const element = shell.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setNearViewport(!!entry?.isIntersecting), { rootMargin: "700px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [lazy, page]);

  useEffect(() => {
    let cancelled = false;
    let renderTask: any;
    const target = canvas.current;
    if (!target) return;
    if (!nearViewport) {
      target.width = 0;
      target.height = 0;
      return;
    }
    (async () => {
      try {
        const pdfPage = await doc.getPage(page);
        if (cancelled) return;
        const base = pdfPage.getViewport({ scale: 1 });
        setAspect(`${base.width} / ${base.height}`);
        const renderScale = Math.min(4, Math.max(0.8, zoom * (window.devicePixelRatio || 1) * 1.35));
        const viewport = pdfPage.getViewport({ scale: renderScale });
        target.width = Math.ceil(viewport.width);
        target.height = Math.ceil(viewport.height);
        const context = target.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas rendering is unavailable in this browser.");
        renderTask = pdfPage.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch (error) {
        if (!cancelled && (error as Error)?.name !== "RenderingCancelledException") {
          onError(error instanceof Error ? error.message : "A page could not be rendered.");
        }
      }
    })();
    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
  }, [doc, page, zoom, nearViewport, onError]);

  return (
    <div ref={shell} className="bv-sheet" style={{ aspectRatio: aspect }} aria-label={`Page ${page}`}>
      <canvas ref={canvas} className="bv-canvas" aria-label={`Brochure page ${page}`} />
      {lazy && !nearViewport && <span className="bv-page-loading">Page {page}</span>}
    </div>
  );
}
