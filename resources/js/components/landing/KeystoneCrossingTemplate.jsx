import * as React from "react";
import { Link } from "react-router-dom";
import { ARCH_SPAN_PX, BridgeArchSvg, EventVenueSvg, HeroSceneSvg } from "./EventoIllustrations";
import "./keystoneCrossing.css";

// #region motion
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** 0 -> 1 saat p bergerak dari a ke b */
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a, b, t) => a + (b - a) * t;

/** Progres scroll (0..1 dari stage yang di-pin) untuk tiap titik navigasi */
export const STOPS = { intro: 0, bridge: 0.27, town: 0.55, work: 0.84 };

/**
 * Koreografi animasi scroll (timing, easing, blur, dan prefers-reduced-motion dipertahankan).
 */
export function frame(p, archScale = 2.2, reduced = false) {
    const out1 = smooth(seg(p, 0.075, 0.135));
    const creep = smooth(seg(p, 0.03, 0.145));
    const push = easeInOut(seg(p, 0.14, 0.2));
    const drift = smooth(seg(p, 0.21, 0.36));
    const through = easeOut(seg(p, 0.352, 0.392));
    const archIn = easeOut(seg(p, 0.15, 0.205));
    const archOut = seg(p, 0.344, 0.36);
    const townIn = easeOut(seg(p, 0.352, 0.392));
    const copyIn = easeOut(seg(p, 0.435, 0.49));
    const copyOut = seg(p, 0.61, 0.665);
    const cardsIn = easeOut(seg(p, 0.745, 0.805));
    const cardsOut = seg(p, 0.935, 0.975);
    const z = reduced ? 0 : 1;
    const s1 =
        1.05 +
        z * (0.05 * creep + (archScale - 1.1) * push + archScale * 0.22 * drift + archScale * 1.4 * through);
    return {
        titleO: 1 - out1,
        titleB: z * 14 * out1,
        titleY: z * -60 * out1,
        heroO: 1 - smooth(seg(p, 0.07, 0.125)),
        heroB: z * 10 * seg(p, 0.07, 0.125),
        heroY: z * 26 * seg(p, 0.07, 0.125),
        s1Scale: s1,
        s1Y: 3.6 * (1 - push) + z * (-7 * drift - 4 * through),
        bgBlur: z * mix(0, 13, smooth(seg(p, 0.14, 0.2))),
        wash: 0.7 * smooth(seg(p, 0.15, 0.2)),
        s1O: 1 - smooth(seg(p, 0.354, 0.378)),
        archO: archIn * (1 - archOut),
        archB: z * (12 * (1 - archIn) + 10 * archOut),
        archY: z * (24 * (1 - archIn) - 30 * archOut),
        s2O: townIn,
        s2B: z * 16 * (1 - townIn),
        s2Scale: 1 + z * (0.12 * (1 - townIn) + 0.03 * (1 - smooth(seg(p, 0.4, 1)))),
        scrim: copyIn * (1 - copyOut),
        townO: copyIn * (1 - copyOut),
        townB: z * (10 * (1 - copyIn) + 10 * copyOut),
        townY: z * (18 * (1 - copyIn) - 16 * copyOut),
        cardsO: cardsIn * (1 - cardsOut),
        cardsB: z * (16 * (1 - cardsIn) + 16 * cardsOut),
        cardsX: z * (26 * (1 - cardsIn) - 30 * smooth(seg(p, 0.77, 0.95))),
        section: p < 0.17 ? 0 : p < 0.39 ? 1 : p < 0.7 ? 2 : 3,
    };
}

/**
 * Menghitung skala zoom sesuai lebar bukaan lengkungan (ARCH_SPAN_PX = 630 dari 1536 px).
 * Pada layar tegak (portrait) dipastikan nilai zoom cukup agar lengkungan tetap melewati
 * batas atas maupun samping layar dengan mulus saat kamera melintas.
 */
export function archScaleFor(w, h) {
    const k = Math.max(w / 1536, h / 1024);
    const minPortraitScale = h > w ? 2.05 : 1.85;
    return Math.max(minPortraitScale, (1.08 * w) / (ARCH_SPAN_PX * k));
}
// #endregion

const CARDS = [
    {
        tag: "Analitik",
        title: "Dashboard analitik",
        text: "Pantau ringkasan acara, pendapatan, dan agenda tindakan EO dalam satu layar.",
        icon: "chart",
    },
    {
        tag: "Alur Kerja",
        title: "Kanban board",
        text: "Kelola progres setiap acara dari pengajuan hingga selesai secara visual dan terstruktur.",
        icon: "grid",
    },
    {
        tag: "Penjadwalan",
        title: "Smart calendar",
        text: "Cek ketersediaan tanggal acara secara cerdas untuk mencegah bentrok jadwal.",
        icon: "compass",
    },
    {
        tag: "Kolaborasi",
        title: "Koordinasi langsung di satu platform",
        text: "Satukan penawaran, revisi, persetujuan, dan progres antara EO, klien, dan vendor.",
        icon: "spark",
    },
    {
        tag: "Penugasan",
        title: "Tawaran pekerjaan vendor",
        text: "Kirim penawaran kerja langsung ke vendor dan pantau respons penerimaan secara cepat.",
        icon: "cursor",
    },
    {
        tag: "Katalog Layanan",
        title: "Kelola paket vendor",
        text: "Atur daftar paket jasa, harga, dan kelengkapan layanan vendor agar siap dipilih.",
        icon: "layers",
    },
];

const NAV = [
    ["Beranda", "intro"],
    ["Platform", "bridge"],
    ["Kolaborasi", "town"],
    ["Fitur", "work"],
];

function Icon({ name }) {
    const p = {
        spark: <path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19" />,
        chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
        compass: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="m15.5 8.5-2 5-5 2 2-5z" />
            </>
        ),
        grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
        cursor: <path d="m5 3 14 7-6 2-2 6z" />,
        layers: (
            <>
                <path d="m12 3 9 4.5-9 4.5-9-4.5Z" />
                <path d="m3 12 9 4.5 9-4.5" />
                <path d="m3 16.5 9 4.5 9-4.5" />
            </>
        ),
        arrow: <path d="M7 17 17 7M8 7h9v9" />,
        left: <path d="M19 12H5M11 6l-6 6 6 6" />,
        right: <path d="M5 12h14M13 6l6 6-6 6" />,
        menu: <path d="M4 7h16M4 12h16M4 17h16" />,
        close: <path d="M6 6l12 12M18 6 6 18" />,
    };
    return (
        <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {p[name]}
        </svg>
    );
}

export default function KeystoneCrossingTemplate({
    height = "100svh",
    length = 7,
    loginPath = "/login",
    className,
    style,
}) {
    const track = React.useRef(null);
    const pin = React.useRef(null);
    const navRef = React.useRef(null);
    const touchStartX = React.useRef(null);
    const [section, setSection] = React.useState(0);
    const [slide, setSlide] = React.useState(0);
    const [menuOpen, setMenuOpen] = React.useState(false);
    const [isMobile, setIsMobile] = React.useState(() =>
        typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false
    );

    const last = isMobile ? CARDS.length - 1 : CARDS.length - 2;

    React.useEffect(() => {
        const mqMobile = window.matchMedia("(max-width: 767px)");
        const onMediaChange = (e) => {
            setIsMobile(e.matches);
            if (!e.matches) setMenuOpen(false);
        };
        setIsMobile(mqMobile.matches);
        mqMobile.addEventListener("change", onMediaChange);
        return () => mqMobile.removeEventListener("change", onMediaChange);
    }, []);

    React.useEffect(() => {
        setSlide((s) => Math.min(s, last));
    }, [last]);

    React.useEffect(() => {
        if (!menuOpen) return;
        const onKey = (e) => {
            if (e.key === "Escape") setMenuOpen(false);
        };
        const onPointerDown = (e) => {
            if (navRef.current && !navRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("pointerdown", onPointerDown);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("pointerdown", onPointerDown);
        };
    }, [menuOpen]);

    React.useLayoutEffect(() => {
        const t = track.current;
        const root = pin.current;
        if (!t || !root) return;
        const q = (s) => root.querySelector(s);
        const el = {
            s1: q(".kx-s1"),
            bg: q(".kx-bg"),
            wash: q(".kx-wash"),
            title: q(".kx-title"),
            hero: q(".kx-hero"),
            arch: q(".kx-arch"),
            s2: q(".kx-s2"),
            scrim: q(".kx-scrim"),
            town: q(".kx-town"),
            cards: q(".kx-cards"),
            cardsDrift: q(".kx-cards-drift"),
            hint: q(".kx-hint"),
        };
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        let shown = -1;
        let cur = -1;
        let raf = 0;
        let lastTs = 0;
        const blur = (b) => (b > 0.05 ? "blur(" + b.toFixed(2) + "px)" : "none");
        const target = () => {
            const r = t.getBoundingClientRect();
            const run = r.height - root.clientHeight;
            return run > 0 ? clamp(-r.top / run) : 0;
        };
        const paint = (p) => {
            const f = frame(p, archScaleFor(root.clientWidth, root.clientHeight), mq.matches);
            const mobileView = root.clientWidth <= 767;
            // Di HP kartu sudah mengisi lebar layar sehingga tidak digeser keluar oleh drift scroll
            const cardsDriftX = mobileView ? 0 : f.cardsX;
            el.s1.style.transform =
                "translate3d(0," + f.s1Y.toFixed(3) + "%,0) scale(" + f.s1Scale.toFixed(4) + ")";
            el.s1.style.opacity = f.s1O.toFixed(3);
            el.s1.style.visibility = f.s1O < 0.002 ? "hidden" : "visible";
            el.bg.style.filter = blur(f.bgBlur);
            el.wash.style.opacity = f.wash.toFixed(3);
            el.title.style.cssText =
                "opacity:" +
                f.titleO.toFixed(3) +
                ";filter:" +
                blur(f.titleB) +
                ";transform:translate3d(0," +
                f.titleY.toFixed(1) +
                "px,0);visibility:" +
                (f.titleO < 0.01 ? "hidden" : "visible");
            el.hero.style.opacity = f.heroO.toFixed(3);
            el.hero.style.filter = blur(f.heroB);
            el.hero.style.transform = "translate3d(-50%," + f.heroY.toFixed(1) + "px,0)";
            el.hero.style.visibility = f.heroO < 0.01 ? "hidden" : "visible";
            const hintO = 1 - seg(p, 0, 0.04);
            el.hint.style.opacity = hintO.toFixed(3);
            el.hint.style.visibility = hintO < 0.01 ? "hidden" : "visible";
            el.arch.style.cssText =
                "opacity:" +
                f.archO.toFixed(3) +
                ";filter:" +
                blur(f.archB) +
                ";transform:translate3d(-50%," +
                f.archY.toFixed(1) +
                "px,0);visibility:" +
                (f.archO < 0.01 ? "hidden" : "visible");
            el.s2.style.opacity = f.s2O.toFixed(3);
            el.s2.style.filter = blur(f.s2B);
            el.s2.style.transform = "scale(" + f.s2Scale.toFixed(4) + ")";
            el.s2.style.visibility = f.s2O < 0.002 ? "hidden" : "visible";
            el.scrim.style.opacity = f.scrim.toFixed(3);
            el.town.style.cssText =
                "opacity:" +
                f.townO.toFixed(3) +
                ";filter:" +
                blur(f.townB) +
                ";transform:translate3d(-50%," +
                f.townY.toFixed(1) +
                "px,0);visibility:" +
                (f.townO < 0.01 ? "hidden" : "visible");
            el.cards.style.cssText =
                "opacity:" +
                f.cardsO.toFixed(3) +
                ";filter:" +
                blur(f.cardsB) +
                ";visibility:" +
                (f.cardsO < 0.01 ? "hidden" : "visible");
            el.cardsDrift.style.transform = "translate3d(" + cardsDriftX.toFixed(2) + "vw,0,0)";
            if (f.section !== shown) setSection((shown = f.section));
        };
        const tick = (ts) => {
            raf = 0;
            const goal = target();
            const dt = lastTs > 0 ? Math.min(0.1, Math.max(0.001, (ts - lastTs) / 1000)) : 1 / 60;
            lastTs = ts;
            const alpha = 1 - Math.exp(-10 * dt);
            cur = cur < 0 || mq.matches ? goal : cur + (goal - cur) * alpha;
            if (Math.abs(goal - cur) < 0.0004) cur = goal;
            paint(cur);
            if (cur !== goal) {
                raf = requestAnimationFrame(tick);
            } else {
                lastTs = 0;
            }
        };
        const kick = () => {
            if (!raf) raf = requestAnimationFrame(tick);
        };
        const syncImmediate = () => {
            if (raf) {
                cancelAnimationFrame(raf);
                raf = 0;
            }
            lastTs = 0;
            cur = target();
            paint(cur);
        };
        const navEntry = performance.getEntriesByType("navigation")?.[0];
        if (navEntry && navEntry.type === "reload") {
            const savedY = Number(sessionStorage.getItem("evento_landing_scroll"));
            if (Number.isFinite(savedY) && savedY > 0) {
                window.scrollTo({ top: savedY, behavior: "instant" });
            }
        }
        const saveScroll = () => {
            sessionStorage.setItem("evento_landing_scroll", String(Math.round(window.scrollY)));
        };
        const onScroll = () => {
            saveScroll();
            kick();
        };
        syncImmediate();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", kick);
        window.addEventListener("pageshow", syncImmediate);
        mq.addEventListener("change", kick);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", kick);
            window.removeEventListener("pageshow", syncImmediate);
            mq.removeEventListener("change", kick);
        };
    }, []);

    const go = (stop) => (e) => {
        e.preventDefault();
        setMenuOpen(false);
        const t = track.current;
        const root = pin.current;
        if (!t || !root) return;
        const r = t.getBoundingClientRect();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({
            top: window.scrollY + r.top + STOPS[stop] * (r.height - root.clientHeight) + 2,
            behavior: reduce ? "auto" : "smooth",
        });
    };

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX;
        if (typeof endX !== "number") return;
        const dx = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) < 36) return;
        if (dx < 0) setSlide((s) => Math.min(last, s + 1));
        else setSlide((s) => Math.max(0, s - 1));
    };

    return (
        <div className={"kx-root" + (className ? " " + className : "")} style={style}>
            <div ref={track} className="kx-track" style={{ height: "calc(" + height + " * " + length + ")" }}>
                <div ref={pin} className="kx-pin" style={{ height }}>
                    <div className="kx-scene kx-s1">
                        <HeroSceneSvg className="kx-bg" />
                        <div className="kx-wash" />
                        <BridgeArchSvg className="kx-br" />
                    </div>
                    <div className="kx-scene kx-s2">
                        <EventVenueSvg />
                        <div className="kx-scrim" />
                    </div>
                    <div className="kx-shade" />

                    <nav ref={navRef} className="kx-nav" aria-label="Navigasi bagian">
                        <a className="kx-brand" href="#" onClick={go("intro")} aria-label="Evento - Beranda">
                            <img src="/logo.png" alt="Evento" className="kx-brand-logo" />
                        </a>
                        <div className="kx-links">
                            {NAV.map(([label, stop], i) => (
                                <a key={stop} href={"#" + stop} className={section === i ? "on" : ""} onClick={go(stop)}>
                                    {label}
                                </a>
                            ))}
                        </div>
                        <div className="kx-nav-right">
                            <button
                                type="button"
                                className="kx-menu-btn"
                                aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
                                aria-expanded={menuOpen}
                                aria-controls="kx-mobile-nav-menu"
                                onClick={() => setMenuOpen((o) => !o)}
                            >
                                <Icon name={menuOpen ? "close" : "menu"} />
                            </button>
                            <Link className="kx-lang" to={loginPath}>
                                Masuk <Icon name="arrow" />
                            </Link>
                        </div>
                        {menuOpen && (
                            <div id="kx-mobile-nav-menu" className="kx-mobile-menu">
                                {NAV.map(([label, stop], i) => (
                                    <a
                                        key={stop}
                                        href={"#" + stop}
                                        className={section === i ? "on" : ""}
                                        onClick={go(stop)}
                                    >
                                        <span>{label}</span>
                                        <Icon name="arrow" />
                                    </a>
                                ))}
                            </div>
                        )}
                    </nav>

                    <h1 className="kx-title" aria-label="Evento">
                        Evento
                    </h1>
                    <div className="kx-hero">
                        <p>
                            Sistem manajemen acara terintegrasi yang menghubungkan EO (event organizer), klien, dan
                            vendor dalam satu platform.
                        </p>
                        <div className="kx-chips">
                            <a className="kx-chip" href="#bridge" onClick={go("bridge")}>
                                Platform
                            </a>
                            <a className="kx-chip" href="#town" onClick={go("town")}>
                                Kolaborasi
                            </a>
                            <a className="kx-chip" href="#work" onClick={go("work")}>
                                6 Fitur Utama
                            </a>
                        </div>
                    </div>
                    <div className="kx-hint" aria-hidden="true">
                        Gulir
                    </div>

                    <div className="kx-copy kx-arch">
                        <h2>
                            Satu jembatan untuk
                            <br />
                            setiap acara.
                        </h2>
                        <p>
                            Evento menjembatani rencana Event Organizer, kebutuhan klien, dan kesiapan vendor agar
                            seluruh tahapan acara berjalan terarah.
                        </p>
                        <div className="kx-stats">
                            <div>
                                <b>3</b>
                                <span>
                                    Peran pengguna:
                                    <br />
                                    EO, Klien &amp; Vendor
                                </span>
                            </div>
                            <div>
                                <b>6</b>
                                <span>
                                    Fitur inti
                                    <br />
                                    dalam satu platform
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="kx-copy kx-town">
                        <h2>
                            Koordinasi rapi,
                            <br />
                            acara terkendali.
                        </h2>
                        <p>
                            EO, klien, dan vendor berkolaborasi dari satu jadwal, satu penawaran, dan satu alur progres
                            yang transparan.
                        </p>
                        <Link className="kx-pill" to={loginPath}>
                            <Icon name="arrow" /> Masuk ke Evento
                        </Link>
                    </div>

                    <div
                        className="kx-cards"
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >
                        <div className="kx-cards-drift">
                            <div
                                className="kx-row"
                                style={{ transform: "translateX(calc((var(--cw) + var(--gap)) * " + -slide + "))" }}
                            >
                                {CARDS.map((c) => (
                                    <Link key={c.title} className="kx-card" to={loginPath}>
                                        <small>{c.tag}</small>
                                        <i>
                                            <Icon name={c.icon} />
                                        </i>
                                        <h3>{c.title}</h3>
                                        <p>{c.text}</p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                        <div className="kx-arrows">
                            <button
                                type="button"
                                aria-label="Fitur sebelumnya"
                                disabled={slide === 0}
                                onClick={() => setSlide((s) => Math.max(0, s - 1))}
                            >
                                <Icon name="left" />
                            </button>
                            <button
                                type="button"
                                aria-label="Fitur berikutnya"
                                disabled={slide >= last}
                                onClick={() => setSlide((s) => Math.min(last, s + 1))}
                            >
                                <Icon name="right" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <section className="kx-end" aria-label="Mulai bersama Evento">
                <div className="kx-end-grid">
                    <div>
                        <small>Evento · Platform Manajemen Acara</small>
                        <h2>
                            Mulai kelola acara
                            <br />
                            Anda bersama.
                        </h2>
                    </div>
                    <div>
                        <p>
                            Sistem manajemen acara terintegrasi yang menghubungkan EO (event organizer), klien, dan
                            vendor dalam satu platform.
                        </p>
                        <Link className="kx-mail" to={loginPath}>
                            Masuk ke Evento <Icon name="arrow" />
                        </Link>
                        <div className="kx-clients" aria-label="Peran pengguna">
                            <span>EO</span>
                            <span>Klien</span>
                            <span>Vendor</span>
                        </div>
                    </div>
                </div>
                <div className="kx-photo">
                    <EventVenueSvg />
                    <span>Dari perencanaan awal hingga hari pelaksanaan.</span>
                </div>
                <div className="kx-foot">
                    <div className="kx-foot-brand">
                        <img src="/logo.png" alt="Evento" className="kx-foot-logo" />
                        <span>© 2026 Evento</span>
                    </div>
                    <nav aria-label="Footer">
                        <a href="#" onClick={go("intro")}>
                            Kembali ke atas
                        </a>
                        <Link to={loginPath}>Masuk</Link>
                    </nav>
                </div>
            </section>
        </div>
    );
}
