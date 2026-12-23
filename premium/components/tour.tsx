"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Maximize, Minimize, Play, Pause, Share2, CalendarDays, FileText, MessageSquare, Layers, Move } from "lucide-react";
import { useNotice } from "./site";

type Room = { id: string; name: string; description: string; startSeconds: number | null; mediaUrl: string | null; floorPlanId: string | null; planX: number | null; planY: number | null };
type Pano = { id: string; url: string; title: string; roomId: string | null; initialYaw: number };
type Plan = { id: string; level: string; title: string; imageUrl: string; areaSqft: number | null };
export type Tour = { id: string; title: string; description: string; kind: string; url: string; embed: string | null; thumbnail: string | null; rooms: Room[]; panoramas: Pano[]; floorPlans: Plan[] };
type Info = { id: string; slug: string; title: string; address: string; city: string; price: number; purpose: string; beds: number; baths: number; size: number; photos: string[]; attribution: string | null; listingBrokerage: string | null };

const portrait = (t: Tour) => /youtube\.com\/shorts\//.test(t.url) || t.kind === "Cinematic";
const fmt = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const ytEmbed = (t: Tour, start?: number | null) => (t.embed || "").replace(/([?&])start=\d+&?/, "$1") + (start ? ((t.embed || "").includes("?") ? "&" : "?") + "start=" + start + "&autoplay=1" : "");

export function TourPlayer({ tours, property, price }: { tours: Tour[]; property: Info; price: string }) {
  const say = useNotice((s) => s.say);
  const [i, setI] = useState(0);
  const tour = tours[i];
  const [room, setRoom] = useState<Room | null>(null);
  const [pano, setPano] = useState<Pano | null>(tour.panoramas[0] && tour.kind === "Panorama" ? tour.panoramas[0] : null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [full, setFull] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [info, setInfo] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [seek, setSeek] = useState<number | null>(null);

  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  useEffect(() => {
    setRoom(null);
    setSeek(null);
    setPano(tour.kind === "Panorama" ? tour.panoramas[0] || null : null);
  }, [i]);

  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.().catch(() => say("Full screen is not available")));
  const togglePlay = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  function goRoom(r: Room) {
    setRoom(r);
    const p = tour.panoramas.find((x) => x.roomId === r.id);
    if (p) return setPano(p);
    setPano(null);
    if (r.startSeconds != null) {
      if (video.current) {
        video.current.currentTime = r.startSeconds;
        video.current.play().catch(() => {});
      } else setSeek(r.startSeconds);
    }
  }
  async function share() {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: tour.title + " — " + property.title, url });
      else {
        await navigator.clipboard.writeText(url);
        say("Tour link copied");
      }
    } catch {
      /* cancelled */
    }
  }
  // Rooms with something to show: a seek point, its own media, or a panorama.
  const rooms = tour.rooms.filter((r) => r.startSeconds != null || r.mediaUrl || tour.panoramas.some((p) => p.roomId === r.id));
  const roomMedia = room?.mediaUrl && !tour.panoramas.some((p) => p.roomId === room.id) ? room.mediaUrl : null;

  let body: React.ReactNode;
  if (pano) body = <Panorama key={pano.id} src={pano.url} yaw={pano.initialYaw} title={pano.title || room?.name || "360° view"} />;
  else if (roomMedia)
    body = /\.mp4(\?|$)/i.test(roomMedia) ? (
      <video key={roomMedia} src={roomMedia} controls autoPlay playsInline className="tour-media" />
    ) : (
      <img src={roomMedia} alt={room!.name} className="tour-media contain" />
    );
  else if (tour.kind === "MP4" || tour.kind === "Drone" || (tour.kind === "Cinematic" && /\.mp4(\?|$)/i.test(tour.url)))
    body = (
      <video
        ref={video}
        src={tour.url}
        poster={tour.thumbnail || undefined}
        playsInline
        preload="metadata"
        className="tour-media"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onClick={togglePlay}
        controls
      />
    );
  else if (tour.embed)
    body = (
      <iframe
        key={tour.id + ":" + (seek ?? "")}
        className={"tour-media" + (portrait(tour) ? " portrait" : "")}
        src={ytEmbed(tour, seek)}
        title={tour.title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; xr-spatial-tracking; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  else body = <div className="tour-media grid place-items-center text-white">This tour format cannot be played here.</div>;

  return (
    <div className="tour">
      <div ref={stage} className={"tour-stage" + (full ? " is-full" : "")}>
        {body}
        {info && (
          <div className="tour-info">
            <b>{price}</b>
            <span>{property.address}, {property.city}</span>
            <small>{property.beds} bd · {property.baths} ba{property.size ? " · " + property.size.toLocaleString("en-CA") + " ft²" : ""}</small>
            {room && <span className="tour-room">{room.name}</span>}
          </div>
        )}
        <div className="tour-controls">
          {video.current && (
            <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={18} /> : <Play size={18} />} <span className="tabular-nums">{fmt(time)}</span>
            </button>
          )}
          <button type="button" onClick={() => setInfo(!info)} aria-pressed={info}>
            <Layers size={18} /> Details
          </button>
          {tour.floorPlans.length > 0 && (
            <button type="button" onClick={() => setPlan(plan ? null : tour.floorPlans[0])} aria-pressed={!!plan}>
              Floor plan
            </button>
          )}
          <button type="button" onClick={share} aria-label="Share tour">
            <Share2 size={18} />
          </button>
          <button type="button" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>
            {full ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
        {plan && (
          <div className="tour-plan" role="dialog" aria-label={"Floor plan — " + plan.level}>
            <div className="tools">
              {tour.floorPlans.map((p) => (
                <button key={p.id} type="button" aria-pressed={p.id === plan.id} onClick={() => setPlan(p)}>
                  {p.level}
                </button>
              ))}
              <button type="button" onClick={() => setPlan(null)} aria-label="Close floor plan">✕</button>
            </div>
            <div className="tour-plan-img">
              <img src={plan.imageUrl} alt={"Floor plan, " + plan.level} />
              {tour.rooms
                .filter((r) => r.floorPlanId === plan.id && r.planX != null && r.planY != null)
                .map((r) => (
                  <button key={r.id} type="button" className="hotspot" style={{ left: r.planX! * 100 + "%", top: r.planY! * 100 + "%" }} onClick={() => { goRoom(r); setPlan(null); }} title={r.name}>
                    <span className="sr-only">{r.name}</span>
                  </button>
                ))}
            </div>
            {plan.areaSqft && <small className="text-white">{plan.areaSqft.toLocaleString("en-CA")} ft² · measurements approximate</small>}
          </div>
        )}
      </div>

      {tours.length > 1 && (
        <div className="tour-strip" role="tablist" aria-label="Tours">
          {tours.map((t, j) => (
            <button key={t.id} role="tab" aria-selected={i === j} onClick={() => setI(j)}>
              {t.thumbnail && <img src={t.thumbnail} alt="" />}
              <span>{t.title}</span>
              <small>{t.kind}</small>
            </button>
          ))}
        </div>
      )}

      <div className="tour-layout">
        <div>
          <h2 className="!text-3xl">{tour.title}</h2>
          {tour.description && <p>{tour.description}</p>}
          {rooms.length > 0 && (
            <>
              <h3 className="!text-xl pt-4">Rooms</h3>
              <div className="tour-rooms">
                {rooms.map((r) => (
                  <button key={r.id} type="button" aria-pressed={room?.id === r.id} onClick={() => goRoom(r)}>
                    {r.name}
                    {r.startSeconds != null && <small> · {fmt(r.startSeconds)}</small>}
                  </button>
                ))}
              </div>
            </>
          )}
          {tour.panoramas.length > 0 && (
            <>
              <h3 className="!text-xl pt-4">360° views</h3>
              <div className="tour-rooms">
                {tour.panoramas.map((p) => (
                  <button key={p.id} type="button" aria-pressed={pano?.id === p.id} onClick={() => { setPano(p); setRoom(tour.rooms.find((r) => r.id === p.roomId) || null); }}>
                    <Move size={14} /> {p.title || tour.rooms.find((r) => r.id === p.roomId)?.name || "Panorama"}
                  </button>
                ))}
              </div>
            </>
          )}
          {property.photos.length > 0 && (
            <>
              <h3 className="!text-xl pt-4">Listing photos</h3>
              <div className="tour-thumbs">
                {property.photos.slice(0, 12).map((src, k) => (
                  <Link key={src + k} href={"/property/" + property.slug}>
                    <img src={src} alt={"Photo " + (k + 1) + " of " + property.title} loading="lazy" />
                  </Link>
                ))}
              </div>
            </>
          )}
          {(property.attribution || property.listingBrokerage) && (
            <small className="block mt-4">
              {property.listingBrokerage ? "Listing brokerage: " + property.listingBrokerage + ". " : ""}
              {property.attribution}
            </small>
          )}
        </div>
        <aside className="panel tour-cta">
          <b className="text-2xl">{price}</b>
          <div>{property.address}, {property.city}</div>
          <a className="btn" href="#enquire">
            <CalendarDays size={16} /> Schedule a viewing
          </a>
          <a className="outline-btn" href="#enquire">
            <MessageSquare size={16} /> Contact an agent
          </a>
          <Link className="outline-btn" href={"/properties/" + property.slug + "/brochure"}>
            <FileText size={16} /> Property brochure
          </Link>
          <Link className="more" href={"/property/" + property.slug}>
            Back to listing →
          </Link>
        </aside>
      </div>
    </div>
  );
}

/** 360° viewer: spherical WebGL projection, with a CSS fallback when WebGL or cross-origin images are unavailable. */
function Panorama({ src, yaw = 0, title }: { src: string; yaw?: number; title: string }) {
  const [fallback, setFallback] = useState(false);
  return fallback ? <CssPanorama src={src} yaw={yaw} title={title} /> : <WebGLPanorama src={src} yaw={yaw} title={title} onFail={() => setFallback(true)} />;
}

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
// Ray through each pixel → longitude/latitude → equirectangular texture lookup.
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,fov,aspect;
const float PI=3.14159265359;
void main(){
  float f=tan(fov*.5);
  vec3 d=normalize(vec3(v.x*f*aspect,v.y*f,-1.));
  float cp=cos(pitch),sp=sin(pitch);
  d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
  float cy=cos(yaw),sy=sin(yaw);
  d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
  float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));
  gl_FragColor=texture2D(t,vec2(lon/(2.*PI)+.5,.5-lat/PI));
}`;
export const panoramaShader = { VERT, FRAG };

function WebGLPanorama({ src, yaw = 0, title, onFail }: { src: string; yaw?: number; title: string; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ yaw: (yaw * Math.PI) / 180, pitch: 0, fov: (75 * Math.PI) / 180, auto: true });
  const [loading, setLoading] = useState(true);
  const fail = useRef(onFail);
  fail.current = onFail;
  useEffect(() => {
    const c = canvas.current!;
    const gl = c.getContext("webgl", { antialias: true });
    if (!gl) return fail.current();
    const sh = (type: number, code: string) => {
      const x = gl.createShader(type)!;
      gl.shaderSource(x, code);
      gl.compileShader(x);
      return x;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return fail.current();
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    let raf = 0, ready = false, cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      // Downscale to the GPU's limit (and a power-of-two-free size works with CLAMP + LINEAR).
      const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, 8192);
      let source: TexImageSource = img;
      if (img.naturalWidth > max) {
        const k = max / img.naturalWidth, tmp = document.createElement("canvas");
        tmp.width = max;
        tmp.height = Math.round(img.naturalHeight * k);
        tmp.getContext("2d")!.drawImage(img, 0, 0, tmp.width, tmp.height);
        source = tmp;
      }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      } catch {
        return fail.current(); // cross-origin image without CORS headers
      }
      ready = true;
      setLoading(false);
    };
    img.onerror = () => !cancelled && fail.current();
    img.src = src;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const s = view.current;
      if (s.auto) s.yaw += 0.0006;
      if (ready) {
        gl.viewport(0, 0, w, h);
        gl.uniform1f(u("yaw"), s.yaw);
        gl.uniform1f(u("pitch"), s.pitch);
        gl.uniform1f(u("fov"), s.fov);
        gl.uniform1f(u("aspect"), w / Math.max(1, h));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [src]);

  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const pinch = useRef<{ d: number; fov: number } | null>(null);
  const points = useRef(new Map<number, { x: number; y: number }>());
  const zoom = (k: number) => (view.current.fov = Math.min((100 * Math.PI) / 180, Math.max((30 * Math.PI) / 180, view.current.fov * k)));
  const look = (dy: number, dp: number) => {
    const s = view.current;
    s.auto = false;
    s.yaw += dy;
    s.pitch = Math.max(-1.45, Math.min(1.45, s.pitch + dp));
  };
  return (
    <div className="panorama">
      <canvas
        ref={canvas}
        className="panorama-gl"
        role="img"
        aria-label={title + " — 360° view. Drag, or use arrow keys to look around; + and − to zoom."}
        tabIndex={0}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          view.current.auto = false;
          if (points.current.size === 2) {
            const [a, b] = [...points.current.values()];
            pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: view.current.fov };
            drag.current = null;
          } else drag.current = { x: e.clientX, y: e.clientY, yaw: view.current.yaw, pitch: view.current.pitch };
        }}
        onPointerMove={(e) => {
          if (!points.current.has(e.pointerId)) return;
          points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch.current && points.current.size === 2) {
            const [a, b] = [...points.current.values()];
            view.current.fov = pinch.current.fov;
            zoom(pinch.current.d / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)));
            return;
          }
          const d = drag.current;
          if (!d) return;
          const h = e.currentTarget.clientHeight || 1;
          const perPx = view.current.fov / h;
          view.current.yaw = d.yaw - (e.clientX - d.x) * perPx;
          view.current.pitch = Math.max(-1.45, Math.min(1.45, d.pitch + (e.clientY - d.y) * perPx));
        }}
        onPointerUp={(e) => {
          points.current.delete(e.pointerId);
          if (points.current.size < 2) pinch.current = null;
          drag.current = null;
        }}
        onPointerCancel={(e) => {
          points.current.delete(e.pointerId);
          pinch.current = null;
          drag.current = null;
        }}
        onWheel={(e) => zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08)}
        onKeyDown={(e) => {
          const step = 0.08;
          if (e.key === "ArrowLeft") look(-step, 0);
          else if (e.key === "ArrowRight") look(step, 0);
          else if (e.key === "ArrowUp") look(0, step);
          else if (e.key === "ArrowDown") look(0, -step);
          else if (e.key === "+" || e.key === "=") zoom(1 / 1.1);
          else if (e.key === "-") zoom(1.1);
          else return;
          e.preventDefault();
        }}
      />
      {loading && <span className="panorama-badge">Loading 360° view…</span>}
      {!loading && <span className="panorama-badge">360° · drag to look around · scroll or pinch to zoom</span>}
    </div>
  );
}

/** Fallback: drag-to-pan viewer using CSS background positioning (cylindrical). */
function CssPanorama({ src, yaw = 0, title }: { src: string; yaw?: number; title: string }) {
  const [x, setX] = useState(((yaw % 360) / 360) * 100);
  const [y, setY] = useState(50);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  useEffect(() => {
    let raf = 0;
    const spin = () => {
      if (!drag.current) setX((v) => v + 0.01);
      raf = requestAnimationFrame(spin);
    };
    raf = requestAnimationFrame(spin);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div
      className="panorama"
      role="img"
      aria-label={title + " — drag or use arrow keys to look around"}
      tabIndex={0}
      style={{ backgroundImage: "url(" + JSON.stringify(src) + ")", backgroundPosition: x + "% " + y + "%" }}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, ox: x, oy: y };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        setX(d.ox - ((e.clientX - d.x) / (e.currentTarget.clientWidth || 1)) * 50);
        setY(Math.min(100, Math.max(0, d.oy - ((e.clientY - d.y) / (e.currentTarget.clientHeight || 1)) * 60)));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") setX((v) => v - 3);
        if (e.key === "ArrowRight") setX((v) => v + 3);
        if (e.key === "ArrowUp") setY((v) => Math.max(0, v - 5));
        if (e.key === "ArrowDown") setY((v) => Math.min(100, v + 5));
      }}
    >
      <span className="panorama-badge">360° · drag to look around</span>
    </div>
  );
}
