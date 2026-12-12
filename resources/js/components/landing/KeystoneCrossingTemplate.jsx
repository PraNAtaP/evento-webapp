import * as React from "react";
import { Link } from "react-router-dom";
import "./keystoneCrossing.css";

const ASSETS = "https://kedhar-components.pages.dev/keystone-crossing-template/";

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
 * Koreografi animasi scroll (dipertahankan persis sesuai template).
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

export function archScaleFor(w, h) {
    const k = Math.max(w / 1536, h / 1024);
    return Math.max(1.85, (1.31 * w) / (745 * k));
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
        down: <path d="m6 9 6 6 6-6" />,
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
    assetBase = ASSETS,
    className,
    style,
}) {
    const track = React.useRef(null);
    const pin = React.useRef(null);
    const [section, setSection] = React.useState(0);
    const [slide, setSlide] = React.useState(0);
    const pic = (k) => assetBase + k + ".webp";

    React.useEffect(() => {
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
            hint: q(".kx-hint"),
        };
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        let shown = -1;
        let cur = -1;
        let raf = 0;
        const blur = (b) => (b > 0.05 ? "blur(" + b.toFixed(2) + "px)" : "none");
        const target = () => {
            const r = t.getBoundingClientRect();
            const run = r.height - root.clientHeight;
            return run > 0 ? clamp(-r.top / run) : 0;
        };
        const paint = (p) => {
            const f = frame(p, archScaleFor(root.clientWidth, root.clientHeight), mq.matches);
            el.s1.style.transform =
                "translate3d(0," + f.s1Y.toFixed(3) + "%,0) scale(" + f.s1Scale.toFixed(4) + ")";
            el.s1.style.opacity = f.s1O.toFixed(3);
            el.s1.style.visibility = f.s1O < 0.002 ? "hidden" : "";
            el.bg.style.filter = blur(f.bgBlur);
            el.wash.style.opacity = f.wash.toFixed(3);
            el.title.style.cssText =
                "opacity:" +
                f.titleO.toFixed(3) +
                ";filter:" +
                blur(f.titleB) +
                ";transform:translate3d(0," +
                f.titleY.toFixed(1) +
                "px,0)";
            el.hero.style.opacity = f.heroO.toFixed(3);
            el.hero.style.filter = blur(f.heroB);
            el.hero.style.transform = "translate3d(-50%," + f.heroY.toFixed(1) + "px,0)";
            el.hero.style.visibility = f.heroO < 0.01 ? "hidden" : "";
            el.hint.style.opacity = (1 - seg(p, 0, 0.04)).toFixed(3);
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
            el.s2.style.visibility = f.s2O < 0.002 ? "hidden" : "";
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
                ";transform:translate3d(" +
                f.cardsX.toFixed(2) +
                "vw,0,0);visibility:" +
                (f.cardsO < 0.01 ? "hidden" : "visible");
            if (f.section !== shown) setSection((shown = f.section));
        };
        const tick = () => {
            raf = 0;
            const goal = target();
            cur = cur < 0 || mq.matches ? goal : cur + (goal - cur) * 0.14;
            if (Math.abs(goal - cur) < 0.0004) cur = goal;
            paint(cur);
            if (cur !== goal) raf = requestAnimationFrame(tick);
        };
        const kick = () => {
            if (!raf) raf = requestAnimationFrame(tick);
        };
        tick();
        window.addEventListener("scroll", kick, { passive: true });
        window.addEventListener("resize", kick);
        mq.addEventListener("change", kick);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", kick);
            window.removeEventListener("resize", kick);
            mq.removeEventListener("change", kick);
        };
    }, []);

    const go = (stop) => (e) => {
        e.preventDefault();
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

    const last = CARDS.length - 2;
    return (
        <div className={"kx-root" + (className ? " " + className : "")} style={style}>
            <div ref={track} className="kx-track" style={{ height: "calc(" + height + " * " + length + ")" }}>
                <div ref={pin} className="kx-pin" style={{ height }}>
                    <div className="kx-scene kx-s1">
                        <img
                            className="kx-bg"
                            src={pic("hero")}
                            alt="Jembatan batu lengkung di antara dua menara di atas sungai pirus"
                            width={1536}
                            height={1024}
                            draggable={false}
                        />
                        <div className="kx-wash" style={{ opacity: 0 }} />
                        <img className="kx-br" src={pic("bridge")} alt="" width={1536} height={1024} draggable={false} />
                    </div>
                    <div className="kx-scene kx-s2" style={{ opacity: 0, visibility: "hidden" }}>
                        <img
                            src={pic("town")}
                            alt="Kota tua di tepi sungai dengan bangunan batu dan kubah"
                            width={1536}
                            height={1024}
                            draggable={false}
                            loading="eager"
                        />
                        <div className="kx-scrim" style={{ opacity: 0 }} />
                    </div>
                    <div className="kx-shade" />

                    <nav className="kx-nav" aria-label="Navigasi bagian">
                        <a className="kx-brand" href="#" onClick={go("intro")}>
                            Evento
                        </a>
                        <div className="kx-links">
                            {NAV.map(([label, stop], i) => (
                                <a key={stop} href={"#" + stop} className={section === i ? "on" : ""} onClick={go(stop)}>
                                    {label}
                                </a>
                            ))}
                        </div>
                        <Link className="kx-lang" to={loginPath}>
                            Masuk <Icon name="arrow" />
                        </Link>
                    </nav>

                    <h1 className="kx-title" aria-label="Evento">
                        EVENTO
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

                    <div className="kx-copy kx-arch" style={{ opacity: 0, visibility: "hidden" }}>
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
                                    Peran terhubung:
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

                    <div className="kx-copy kx-town" style={{ opacity: 0, visibility: "hidden" }}>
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

                    <div className="kx-cards" style={{ opacity: 0, visibility: "hidden" }}>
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
                            Masuk ke Platform <Icon name="arrow" />
                        </Link>
                        <div className="kx-clients" aria-label="Pengguna platform">
                            <span>EO (Event Organizer)</span>
                            <span>Klien</span>
                            <span>Vendor</span>
                        </div>
                    </div>
                </div>
                <div className="kx-photo">
                    <img src={pic("town")} alt="" width={1536} height={1024} loading="lazy" draggable={false} />
                    <span>Dari perencanaan awal hingga hari pelaksanaan.</span>
                </div>
                <div className="kx-foot">
                    <span>© 2026 Evento</span>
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
