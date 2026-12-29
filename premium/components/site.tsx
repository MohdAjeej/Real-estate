"use client";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  UsersRound,
  BookOpen,
  FileText,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  UserRound,
  Heart,
  Search,
  MapPin,
  MessageCircle,
  ArrowRight,
  Phone,
} from "lucide-react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import Image from "next/image";
import { SlidersHorizontal } from "lucide-react";
import { gsap } from "gsap";
import { cities, types, photos, money } from "@/lib/data";
import { create } from "zustand";
import { Button } from "./ui/button";
import { tel, type Brand } from "@/lib/brand";
export const useNotice = create<{ text: string; say: (s: string) => void }>(
  (set) => ({ text: "", say: (text) => set({ text }) }),
);
export async function request(path: string, data?: unknown, options: { signal?: AbortSignal } = {}) {
  const r = await fetch(
    "/api/v1/" + path,
    data === undefined
      ? { signal: options.signal }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
          signal: options.signal,
        },
  );
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Request failed");
  return result;
}
export function Client({ children, brand }: { children: React.ReactNode; brand: string }) {
  const [cache] = useState(() => new QueryClient());
  const { text, say } = useNotice();
  useEffect(() => {
    const c = new URLSearchParams(location.search).get("utm_campaign");
    if (c) sessionStorage.setItem("harbour-campaign", c.slice(0, 150));
  }, []);
  const [chat, set] = useState(false);
  const [messages, update] = useState<any[]>([]);
  const [busy, wait] = useState(false);
  const [thread] = useState(() =>
    typeof window === "undefined"
      ? ""
      : crypto.randomUUID?.() ||
        "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (s) =>
          (
            +s ^
            (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+s / 4)))
          ).toString(16),
        ),
  );
  useEffect(() => {
    const t = setTimeout(() => say(""), 4200);
    return () => clearTimeout(t);
  }, [text, say]);
  return (
    <QueryClientProvider client={cache}>
      {children}
      {text && (
        <div role="status" className="toast">
          {text}
        </div>
      )}
      <div className="chat">
        {chat && (
          <div className="chatpanel">
            <div className="between">
              <b>{brand} assistant</b>
              <button aria-label="Close" onClick={() => set(false)}>
                <X />
              </button>
            </div>
            <p>
              Describe a home, a city and a budget. Please leave out personal
              details. Chats are recorded for service.
            </p>
            <div aria-live="polite">
              {messages.map((m, i) => (
                <article key={i}>
                  <b>{m.q}</b>
                  <p>{m.text}</p>
                  {m.rows?.map((x: any) => (
                    <Link
                      key={x.slug}
                      href={"/property/" + x.slug}
                      onClick={() => set(false)}
                      className="flex gap-2 mb-3"
                    >
                      <img width="65" alt="" src={x.photos[0]} />
                      {x.demo ? "Example · " : ""}
                      {x.address} · {money(x.price)}
                    </Link>
                  ))}
                  <div className="tools">
                    {m.actions?.map(([label, href]: string[]) => (
                      <Link
                        className="underline"
                        href={href}
                        key={label}
                        onClick={() => set(false)}
                      >
                        {label} →
                      </Link>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <form
              className="flex"
              onSubmit={async (e) => {
                e.preventDefault();
                const el = e.currentTarget;
                const q = String(new FormData(el).get("q"));
                wait(true);
                try {
                  const out = await request("chat", { q, thread });
                  update((v) => [...v, { q, ...out }]);
                  el.reset();
                } catch (e: any) {
                  say(e.message);
                } finally {
                  wait(false);
                }
              }}
            >
              <input
                name="q"
                placeholder="A condo under $800k…"
                required
                maxLength={500}
              />
              <button aria-label="Send" className="btn" disabled={busy}>
                <ArrowRight />
              </button>
            </form>
            <Link href="/consultation" onClick={() => set(false)}>
              Speak with Suman →
            </Link>
          </div>
        )}
        <button className="bubble" aria-label="Chat" onClick={() => set(!chat)}>
          <MessageCircle />
        </button>
      </div>
    </QueryClientProvider>
  );
}
const menus: Record<string, string[][]> = {
  Buy: [
    ["Buyer services", "buy"],
    ["All properties", "properties"],
    ["Map search", "properties/map"],
    ["Luxury homes", "luxury"],
    ["Open houses", "open-houses"],
    ["Pre-construction", "pre-construction"],
    ["Mortgage calculator", "calculator"],
  ],
  Sell: [
    ["Seller services", "sell"],
    ["Home valuation", "valuation"],
  ],
  Rent: [
    ["Find a rental", "properties?purpose=Rent"],
    ["Rentals on the map", "properties/map?purpose=Rent"],
    ["Tenant & landlord services", "rent"],
  ],
  Communities: [
    ["All communities", "communities"],
    ["Market insights", "insights"],
  ],
  About: [
    ["About us", "about"],
    ["Our agents", "agents"],
    ["Journal", "blog"],
    ["RECO Information Guide", "resources/reco-information-guide"],
    ["Book a consultation", "consultation"],
  ],
};
const links = ["Home", "Buy", "Sell", "Rent", "Communities", "About", "Brochure", "Contact"];
const aboutIcons: Record<string, typeof UserRound> = {
  about: UserRound,
  agents: UsersRound,
  blog: BookOpen,
  "resources/reco-information-guide": FileText,
  consultation: CalendarDays,
};
export function Header({ office, user }: { office: Pick<Brand, "mobile" | "logo">; user: boolean }) {
  const [open, set] = useState(""),
    [mobile, menu] = useState(false);
  const route = usePathname();
  useEffect(() => {
    function close(e?: Event) {
      // React also listens on the document, so stopPropagation cannot shield the toggles.
      if (e?.composedPath().some((n) => n instanceof Element && n.matches("header button"))) return;
      set("");
      menu(false);
    }
    close();
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [route]);
  return (
    <header>
      <div className="wrap between">
        <Link href="/" className="brand" aria-label="Suman Homes home">
          <img src={office.logo} width={863} height={586} alt="RE/MAX Gold" />
          <b className="brand-name">Suman <span>Homes</span></b>
        </Link>
        <nav className={mobile ? "expanded" : ""} aria-label="Main">
          {links.map((label) => {
            const href = label === "Home" ? "/" : "/" + label.toLowerCase();
            const items = menus[label];
            return (
              <div
                key={label}
                className="nav-item"
                onPointerEnter={(e) => items && !mobile && e.pointerType === "mouse" && set(label)}
                onPointerLeave={(e) => items && !mobile && e.pointerType === "mouse" && set("")}
                onKeyDown={(e) => e.key === "Escape" && set("")}
              >
                <Link
                  href={href}
                  className="nav-link"
                  aria-current={route === href ? "page" : undefined}
                  onClick={() => mobile && menu(false)}
                >
                  {label}
                </Link>
                {items && (
                  <button
                    onClick={() => {
                      set(open === label ? "" : label);
                    }}
                    aria-expanded={open === label}
                    aria-label={"More in " + label}
                    className="dropdown-toggle"
                  >
                    <ChevronDown size={14} />
                  </button>
                )}
                {items && open === label && (
                  <div className={label === "About" ? "dropdown about-menu" : "dropdown"}>
                    {items.map(([t, url]) => {
                      const Icon = label === "About" && aboutIcons[url];
                      return (
                        <Link href={"/" + url} key={t} onClick={() => menu(false)}
                          aria-current={route === "/" + url ? "page" : undefined}>
                          {Icon && <Icon size={18} aria-hidden="true" />}
                          {t}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          <Link href="/dashboard?tab=Saved" className="nav-saved mobile">
            Saved properties
          </Link>
          <Link href="/valuation" className="cta mobile">
            Free Home Valuation
          </Link>
        </nav>
        <div className="header-actions">
          <a className="call-broker" href={tel(office.mobile)} aria-label={"Call " + office.mobile}>
            <Phone size={17} aria-hidden="true" /><span>{office.mobile}</span>
          </a>
          <Link className="saved" href="/dashboard?tab=Saved" aria-label="Saved properties">
            <Heart size={20} />
          </Link>
          <Link aria-label={user ? "Account" : "Sign in"} href={user ? "/dashboard" : "/login"}>
            <UserRound size={20} />
          </Link>
          <Link href="/valuation" className="cta desktop">
            Free Home Valuation
          </Link>
          <button
            aria-label="Menu"
            aria-expanded={mobile}
            className="mobile"
            onClick={() => menu(!mobile)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function Hero({
  headline,
  image,
  office,
}: {
  headline?: string;
  image?: string;
  office: Pick<Brand, "broker">;
}) {
  const [slide, move] = useState(0),
    [tab, set] = useState("Buy"),
    [filters, expand] = useState(false),
    [compact, setCompact] = useState(false),
    [q, search] = useState("");
  const h = useRef<HTMLDivElement>(null);
  const { data } = useQuery({
    queryKey: ["suggest", q],
    enabled: q.length > 1,
    queryFn: () => request("suggest?q=" + encodeURIComponent(q)),
  });
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 480px)");
    const sync = () => setCompact(narrow.matches);
    sync();
    narrow.addEventListener("change", sync);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo(
        h.current,
        { y: 14, opacity: 0.2 },
        { y: 0, opacity: 1, duration: 0.7 },
      );
    return () => narrow.removeEventListener("change", sync);
  }, []);
  return (
    <section className="hero">
      <Image
        key={slide}
        fill
        sizes="100vw"
        unoptimized={slide === 0 && !!image && !image.startsWith("/photos/")}
        fetchPriority="high"
        src={[image || photos(3), photos(2), photos(8)][slide]}
        alt=""
      />
      <div ref={h} className="wrap hero-grid">
        <div className="hero-copy">
          <h1>{headline || "Sell Your House Faster at the Best Value"}</h1>
          <p>Discover your home&apos;s market value with expert real estate guidance from {office.broker}.</p>
          <p className="hero-tagline">Prepare. Promote. Sell.</p>
          <div className="tools">
            <Link href="/valuation" className="btn">
              Get a Free Home Valuation
            </Link>
            <Link href="/properties" className="outline-btn">
              Explore Properties
            </Link>
          </div>
        </div>
        <div className="controls">
          <div>
            0{slide + 1} <progress max="3" value={slide + 1} /> 03
          </div>
          <button
            aria-label="Previous photo"
            onClick={() => move((slide + 2) % 3)}
          >
            <ChevronLeft />
          </button>
          <button aria-label="Next photo" onClick={() => move((slide + 1) % 3)}>
            <ChevronRight />
          </button>
        </div>
        <div className="hero-search">
        <div className="tabs">
          {["Buy", "Sell", "Rent"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
              {t}
            </button>
          ))}
        </div>
        <form
          className="finder"
          action={tab === "Sell" ? "/valuation" : "/properties"}
        >
          <MapPin size={21} aria-hidden="true" />
          <input
            placeholder={
              tab === "Sell"
                ? "Enter your property address"
                : compact ? "City, address or MLS®" : "City, neighbourhood, address or MLS®"
            }
            aria-label={tab === "Sell" ? "Property address" : "City, neighbourhood, address or MLS®"}
            name="q"
            value={q}
            onChange={(e) => search(e.target.value)}
            list="suggestions"
          />
          <datalist id="suggestions">
            {[...Object.keys(cities), ...(data?.items || [])].map((x, i) => (
              <option key={i} value={x} />
            ))}
          </datalist>
          {tab !== "Sell" && (
            <>
              <input type="hidden" name="purpose" value={tab} />
              <select aria-label="Home type" name="type">
                <option value="">All property types</option>
                {types.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button className="filter-control" type="button" aria-expanded={filters} aria-controls="home-filters" onClick={() => expand(!filters)}>
                <SlidersHorizontal size={18} /> Filters
              </button>
            </>
          )}
          <Button>
            <Search size={19} />
            <span>{tab === "Sell" ? "Get valuation" : "Search"}</span>
          </Button>
          {tab !== "Sell" && (
            <div id="home-filters" hidden={!filters}>
              {Object.entries({ min: "Min price ($)", max: "Max price ($)", beds: "Min bedrooms", baths: "Min bathrooms" }).map(([name, label]) => (
                <label key={name}>{label}<input type="number" name={name} min="0" placeholder="Any" /></label>
              ))}
              <button type="reset" onClick={() => search("")}>Reset</button>
            </div>
          )}
        </form>
        </div>
      </div>
    </section>
  );
}
