/**
 * Tiga layer ilustrasi SVG inline pengganti foto eksternal untuk landing page Evento.
 * Seluruh layer memakai viewBox 1536x1024 yang identik agar posisi lengkungan
 * dan latar belakang tetap sejajar 1:1 selama animasi zoom berlangsung.
 */

export function HeroSceneSvg({ className = "kx-bg" }) {
    return (
        <svg
            className={className}
            viewBox="0 0 1536 1024"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Ilustrasi langit krem ke peach, matahari coral, perbukitan sage, bendera segitiga, dan untaian lampu acara"
        >
            <defs>
                <linearGradient id="evento-hero-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFF5EE" />
                    <stop offset="68%" stopColor="#FDE6D2" />
                    <stop offset="100%" stopColor="#F2C6B4" />
                </linearGradient>
            </defs>

            {/* Langit krem ke krem peach */}
            <rect width="1536" height="1024" fill="url(#evento-hero-sky)" />

            {/* Lingkaran coral besar di tengah area lengkungan */}
            <circle cx="768" cy="548" r="206" fill="#E9A690" opacity="0.48" />
            <circle cx="768" cy="548" r="148" fill="#F2C6B4" opacity="0.58" />

            {/* Awan lembut datar di tepi kiri & kanan langit (jauh dari judul tengah) */}
            <g fill="#FFF5EE" opacity="0.9">
                <rect x="64" y="232" width="205" height="42" rx="21" />
                <circle cx="132" cy="228" r="30" />
                <circle cx="186" cy="222" r="36" />

                <rect x="1264" y="242" width="205" height="42" rx="21" />
                <circle cx="1332" cy="238" r="32" />
                <circle cx="1386" cy="232" r="28" />
            </g>

            {/* Bukit sage di kejauhan (dua lapis datar membulat) */}
            <path
                d="M0 745 Q 240 640 510 708 T 1040 698 T 1536 670 L 1536 1024 L 0 1024 Z"
                fill="#9CCFDA"
                opacity="0.45"
            />
            <path
                d="M0 785 Q 290 695 590 755 T 1140 745 T 1536 770 L 1536 1024 L 0 1024 Z"
                fill="#667066"
                opacity="0.34"
            />
            <path
                d="M0 852 Q 380 792 768 842 T 1536 828 L 1536 1024 L 0 1024 Z"
                fill="#667066"
                opacity="0.55"
            />

            {/* Jalur air biru muda lembut di bawah lengkungan */}
            <rect x="0" y="908" width="1536" height="116" fill="#9CCFDA" opacity="0.68" />
            <g stroke="#FFF5EE" strokeWidth="8" strokeLinecap="round" opacity="0.72">
                <line x1="590" y1="950" x2="735" y2="950" />
                <line x1="805" y1="950" x2="940" y2="950" />
                <line x1="650" y1="984" x2="880" y2="984" />
            </g>

            {/* Tali bendera segitiga (bunting) di sudut kiri & kanan atas */}
            <g stroke="#3E4A40" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <path d="M -10 88 Q 165 166 365 108" />
                <path d="M 1171 108 Q 1371 166 1546 88" />
            </g>
            {/* Bendera segitiga membulat kiri */}
            <g stroke="#3E4A40" strokeWidth="5" strokeLinejoin="round">
                <path d="M 32 106 L 76 120 L 48 162 Z" fill="#E9A690" />
                <path d="M 104 126 L 150 134 L 124 176 Z" fill="#9CCFDA" />
                <path d="M 178 136 L 226 136 L 202 180 Z" fill="#F2C6B4" />
                <path d="M 254 134 L 300 126 L 282 170 Z" fill="#667066" />
                <path d="M 322 120 L 362 110 L 348 152 Z" fill="#E9A690" />
            </g>
            {/* Bendera segitiga membulat kanan */}
            <g stroke="#3E4A40" strokeWidth="5" strokeLinejoin="round">
                <path d="M 1174 110 L 1214 120 L 1188 152 Z" fill="#9CCFDA" />
                <path d="M 1236 126 L 1282 134 L 1254 170 Z" fill="#E9A690" />
                <path d="M 1310 136 L 1358 136 L 1334 180 Z" fill="#667066" />
                <path d="M 1386 134 L 1432 126 L 1412 176 Z" fill="#F2C6B4" />
                <path d="M 1460 120 L 1504 106 L 1488 162 Z" fill="#9CCFDA" />
            </g>

            {/* Untaian lampu kecil hangat di sisi bukit & bingkai dalam */}
            <path
                d="M 40 772 Q 200 822 370 784 M 508 518 Q 768 575 1028 518 M 1166 784 Q 1336 822 1496 772"
                fill="none"
                stroke="#3E4A40"
                strokeWidth="5"
                strokeLinecap="round"
            />
            <g stroke="#3E4A40" strokeWidth="4">
                <circle cx="90" cy="788" r="10" fill="#FFF5EE" />
                <circle cx="155" cy="801" r="10" fill="#FDE6D2" />
                <circle cx="222" cy="804" r="10" fill="#E9A690" />
                <circle cx="290" cy="798" r="10" fill="#FFF5EE" />
                <circle cx="578" cy="532" r="8" fill="#FFF5EE" />
                <circle cx="670" cy="544" r="8" fill="#FDE6D2" />
                <circle cx="866" cy="544" r="8" fill="#FDE6D2" />
                <circle cx="958" cy="532" r="8" fill="#FFF5EE" />
                <circle cx="1246" cy="798" r="10" fill="#FFF5EE" />
                <circle cx="1314" cy="804" r="10" fill="#E9A690" />
                <circle cx="1381" cy="801" r="10" fill="#FDE6D2" />
                <circle cx="1446" cy="788" r="10" fill="#FFF5EE" />
            </g>
        </svg>
    );
}

/**
 * Lebar bukaan lengkungan dalam koordinat viewBox 1536 (x: 453..1083 = 630 px).
 * Dipakai oleh archScaleFor() agar animasi zoom tepat mengisi dan melewati layar.
 */
export const ARCH_SPAN_PX = 630;

export function BridgeArchSvg({ className = "kx-br" }) {
    return (
        <svg
            className={className}
            viewBox="0 0 1536 1024"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            {/* Dinding sayap rendah di kiri & kanan */}
            <path
                d="M 0 860 H 270 V 1024 H 0 Z M 1266 860 H 1536 V 1024 H 1266 Z"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="10"
                strokeLinejoin="round"
            />
            <line x1="12" y1="886" x2="256" y2="886" stroke="#F2C6B4" strokeWidth="14" strokeLinecap="round" />
            <line x1="1280" y1="886" x2="1524" y2="886" stroke="#F2C6B4" strokeWidth="14" strokeLinecap="round" />

            {/* Badan utama gerbang lengkung (puncak luar y:336 agar langit judul tetap bersih, lubang tengah x:453..1083 y:396..1024 TRANSPARAN) */}
            <path
                fillRule="evenodd"
                d="M 264 1024 V 442 Q 264 402 304 402 H 442 Q 550 336 768 336 Q 986 336 1094 402 H 1232 Q 1272 402 1272 442 V 1024 H 1083 V 711 A 315 315 0 0 0 453 711 V 1024 Z"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="12"
                strokeLinejoin="round"
            />

            {/* Dua pilar kiri dan kanan */}
            <rect
                x="252"
                y="412"
                width="201"
                height="612"
                rx="28"
                fill="#3E4A40"
                stroke="#3E4A40"
                strokeWidth="10"
            />
            <rect
                x="1083"
                y="412"
                width="201"
                height="612"
                rx="28"
                fill="#3E4A40"
                stroke="#3E4A40"
                strokeWidth="10"
            />

            {/* Topi pilar membulat warna sage & list peach */}
            <rect
                x="234"
                y="382"
                width="236"
                height="52"
                rx="26"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="10"
            />
            <rect
                x="1066"
                y="382"
                width="236"
                height="52"
                rx="26"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="10"
            />
            <line x1="272" y1="408" x2="432" y2="408" stroke="#F2C6B4" strokeWidth="10" strokeLinecap="round" />
            <line x1="1104" y1="408" x2="1264" y2="408" stroke="#F2C6B4" strokeWidth="10" strokeLinecap="round" />

            {/* Detail membulat di pilar (gaya elemen logo Evento) */}
            <rect x="310" y="485" width="84" height="132" rx="42" fill="#667066" stroke="#F2C6B4" strokeWidth="10" />
            <circle cx="352" cy="686" r="22" fill="#9CCFDA" />
            <rect x="314" y="756" width="76" height="26" rx="13" fill="#E9A690" />

            <rect x="1142" y="485" width="84" height="132" rx="42" fill="#667066" stroke="#F2C6B4" strokeWidth="10" />
            <circle cx="1184" cy="686" r="22" fill="#9CCFDA" />
            <rect x="1146" y="756" width="76" height="26" rx="13" fill="#E9A690" />

            {/* List lengkung peach tebal mengikuti bibir bukaan lengkungan */}
            <path
                d="M 453 1024 V 711 A 315 315 0 0 1 1083 711 V 1024"
                fill="none"
                stroke="#F2C6B4"
                strokeWidth="22"
                strokeLinecap="round"
            />
            <path
                d="M 453 1024 V 711 A 315 315 0 0 1 1083 711 V 1024"
                fill="none"
                stroke="#3E4A40"
                strokeWidth="8"
                strokeLinecap="round"
            />

            {/* Keystone kecil membulat tepat di puncak lengkungan (di bawah area judul) */}
            <rect
                x="736"
                y="346"
                width="64"
                height="66"
                rx="22"
                fill="#E9A690"
                stroke="#3E4A40"
                strokeWidth="9"
            />
        </svg>
    );
}

export function EventVenueSvg({ className }) {
    return (
        <svg
            className={className}
            viewBox="0 0 1536 1024"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Ilustrasi suasana acara dengan panggung kecil, meja bundar, lampu gantung, balon, dan kursi sederhana"
        >
            {/* Latar ruangan krem & lantai krem peach */}
            <rect width="1536" height="1024" fill="#FFF5EE" />
            <rect x="0" y="718" width="1536" height="306" fill="#FDE6D2" />
            <line x1="0" y1="718" x2="1536" y2="718" stroke="#F2C6B4" strokeWidth="10" />

            {/* Panel backdrop lengkung lembut di belakang panggung */}
            <path d="M 438 718 V 470 A 330 330 0 0 1 1098 470 V 718 Z" fill="#FDE6D2" />
            <path d="M 548 718 V 505 A 220 220 0 0 1 988 505 V 718 Z" fill="#9CCFDA" opacity="0.48" />

            {/* Lampu gantung */}
            <g stroke="#3E4A40" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
                <line x1="210" y1="0" x2="210" y2="210" />
                <path d="M 155 255 Q 210 198 265 255 Z" fill="#E9A690" />
                <circle cx="210" cy="265" r="15" fill="#FFF5EE" />

                <line x1="425" y1="0" x2="425" y2="155" />
                <path d="M 380 195 Q 425 148 470 195 Z" fill="#9CCFDA" />
                <circle cx="425" cy="204" r="13" fill="#FFF5EE" />

                <line x1="1110" y1="0" x2="1110" y2="155" />
                <path d="M 1065 195 Q 1110 148 1155 195 Z" fill="#9CCFDA" />
                <circle cx="1110" cy="204" r="13" fill="#FFF5EE" />

                <line x1="1326" y1="0" x2="1326" y2="210" />
                <path d="M 1271 255 Q 1326 198 1381 255 Z" fill="#E9A690" />
                <circle cx="1326" cy="265" r="15" fill="#FFF5EE" />
            </g>

            {/* Rangkaian balon sisi kiri */}
            <g stroke="#3E4A40" strokeWidth="6" strokeLinecap="round">
                <path d="M 162 518 Q 178 615 192 718" fill="none" />
                <path d="M 235 485 Q 220 605 198 718" fill="none" />
                <path d="M 112 568 Q 152 640 186 718" fill="none" />
                <ellipse cx="162" cy="462" rx="46" ry="56" fill="#E9A690" />
                <ellipse cx="236" cy="426" rx="48" ry="58" fill="#9CCFDA" />
                <ellipse cx="110" cy="512" rx="42" ry="52" fill="#F2C6B4" />
            </g>

            {/* Rangkaian balon sisi kanan */}
            <g stroke="#3E4A40" strokeWidth="6" strokeLinecap="round">
                <path d="M 1372 518 Q 1358 615 1344 718" fill="none" />
                <path d="M 1298 485 Q 1316 605 1338 718" fill="none" />
                <path d="M 1426 568 Q 1386 640 1350 718" fill="none" />
                <ellipse cx="1372" cy="462" rx="46" ry="56" fill="#9CCFDA" />
                <ellipse cx="1298" cy="426" rx="48" ry="58" fill="#E9A690" />
                <ellipse cx="1426" cy="512" rx="42" ry="52" fill="#FFF5EE" />
            </g>

            {/* Panggung kecil di tengah */}
            <g stroke="#3E4A40" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
                <rect x="520" y="540" width="496" height="145" rx="34" fill="#F2C6B4" />
                <circle cx="768" cy="602" r="36" fill="#FFF5EE" />
                <circle cx="768" cy="602" r="14" fill="#E9A690" />
                <rect x="468" y="670" width="600" height="58" rx="26" fill="#E9A690" />
                <rect x="658" y="728" width="220" height="32" rx="16" fill="#F2C6B4" />
            </g>

            {/* Meja bundar kiri & kursi sederhana */}
            <g stroke="#3E4A40" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 185 770 V 875 M 245 815 V 875 M 185 815 H 245" fill="none" />
                <rect x="176" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                <path d="M 475 770 V 875 M 415 815 V 875 M 415 815 H 475" fill="none" />
                <rect x="408" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                <line x1="330" y1="785" x2="330" y2="875" />
                <line x1="286" y1="875" x2="374" y2="875" />
                <ellipse cx="330" cy="778" rx="82" ry="22" fill="#FFF5EE" />
                <path d="M 248 778 Q 330 834 412 778 Z" fill="#F2C6B4" />
                <rect x="314" y="742" width="32" height="28" rx="12" fill="#9CCFDA" />
                <circle cx="330" cy="734" r="13" fill="#E9A690" />
            </g>

            {/* Meja bundar kanan & kursi sederhana */}
            <g stroke="#3E4A40" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 1061 770 V 875 M 1121 815 V 875 M 1061 815 H 1121" fill="none" />
                <rect x="1052" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                <path d="M 1351 770 V 875 M 1291 815 V 875 M 1291 815 H 1351" fill="none" />
                <rect x="1284" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                <line x1="1206" y1="785" x2="1206" y2="875" />
                <line x1="1162" y1="875" x2="1250" y2="875" />
                <ellipse cx="1206" cy="778" rx="82" ry="22" fill="#FFF5EE" />
                <path d="M 1124 778 Q 1206 834 1288 778 Z" fill="#F2C6B4" />
                <rect x="1190" y="742" width="32" height="28" rx="12" fill="#9CCFDA" />
                <circle cx="1206" cy="734" r="13" fill="#E9A690" />
            </g>

            {/* Meja bundar depan tengah */}
            <g stroke="#3E4A40" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="768" y1="848" x2="768" y2="958" />
                <line x1="714" y1="958" x2="822" y2="958" />
                <ellipse cx="768" cy="842" rx="96" ry="24" fill="#FFF5EE" />
                <path d="M 672 842 Q 768 906 864 842 Z" fill="#9CCFDA" />
                <circle cx="752" cy="828" r="12" fill="#E9A690" />
                <circle cx="782" cy="826" r="14" fill="#F2C6B4" />
            </g>
        </svg>
    );
}
