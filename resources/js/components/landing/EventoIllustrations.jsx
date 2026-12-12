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

            {/* Lingkaran coral besar sebagai pusat cahaya di balik lengkungan */}
            <circle cx="768" cy="468" r="218" fill="#E9A690" opacity="0.52" />
            <circle cx="768" cy="468" r="158" fill="#F2C6B4" opacity="0.6" />

            {/* Awan lembut datar di sisi kiri & kanan langit */}
            <g fill="#FFF5EE" opacity="0.88">
                <rect x="92" y="210" width="220" height="44" rx="22" />
                <circle cx="165" cy="208" r="32" />
                <circle cx="222" cy="202" r="40" />

                <rect x="1220" y="236" width="210" height="42" rx="21" />
                <circle cx="1290" cy="232" r="34" />
                <circle cx="1348" cy="226" r="28" />
            </g>

            {/* Bukit sage di kejauhan (dua lapis datar membulat) */}
            <path
                d="M0 735 Q 240 620 510 695 T 1040 685 T 1536 655 L 1536 1024 L 0 1024 Z"
                fill="#9CCFDA"
                opacity="0.45"
            />
            <path
                d="M0 770 Q 290 675 590 745 T 1140 735 T 1536 760 L 1536 1024 L 0 1024 Z"
                fill="#667066"
                opacity="0.34"
            />
            <path
                d="M0 845 Q 380 780 768 835 T 1536 820 L 1536 1024 L 0 1024 Z"
                fill="#667066"
                opacity="0.55"
            />

            {/* Jalur air biru muda lembut di bawah lengkungan */}
            <rect x="0" y="905" width="1536" height="119" fill="#9CCFDA" opacity="0.68" />
            <g stroke="#FFF5EE" strokeWidth="8" strokeLinecap="round" opacity="0.72">
                <line x1="590" y1="948" x2="735" y2="948" />
                <line x1="805" y1="948" x2="940" y2="948" />
                <line x1="650" y1="982" x2="880" y2="982" />
            </g>

            {/* Tali bendera segitiga (bunting) sisi kiri & kanan atas */}
            <g stroke="#3E4A40" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <path d="M -20 112 Q 190 210 420 138" />
                <path d="M 1116 138 Q 1346 210 1556 112" />
            </g>
            {/* Bendera segitiga membulat kiri */}
            <g stroke="#3E4A40" strokeWidth="5" strokeLinejoin="round">
                <path d="M 42 135 L 88 150 L 58 194 Z" fill="#E9A690" />
                <path d="M 118 158 L 166 168 L 138 214 Z" fill="#9CCFDA" />
                <path d="M 196 171 L 246 173 L 222 220 Z" fill="#F2C6B4" />
                <path d="M 276 171 L 324 164 L 306 212 Z" fill="#667066" />
                <path d="M 352 158 L 398 145 L 384 192 Z" fill="#E9A690" />
            </g>
            {/* Bendera segitiga membulat kanan */}
            <g stroke="#3E4A40" strokeWidth="5" strokeLinejoin="round">
                <path d="M 1138 145 L 1184 158 L 1152 192 Z" fill="#9CCFDA" />
                <path d="M 1212 164 L 1260 171 L 1230 212 Z" fill="#E9A690" />
                <path d="M 1290 173 L 1340 171 L 1314 220 Z" fill="#667066" />
                <path d="M 1370 168 L 1418 158 L 1398 214 Z" fill="#F2C6B4" />
                <path d="M 1448 150 L 1494 135 L 1478 194 Z" fill="#9CCFDA" />
            </g>

            {/* Untaian lampu kecil hangat di sisi bukit */}
            <path
                d="M 40 765 Q 200 818 370 778 M 1166 778 Q 1336 818 1496 765"
                fill="none"
                stroke="#3E4A40"
                strokeWidth="5"
                strokeLinecap="round"
            />
            <g stroke="#3E4A40" strokeWidth="4">
                <circle cx="90" cy="781" r="10" fill="#FFF5EE" />
                <circle cx="155" cy="795" r="10" fill="#FDE6D2" />
                <circle cx="222" cy="798" r="10" fill="#E9A690" />
                <circle cx="290" cy="792" r="10" fill="#FFF5EE" />
                <circle cx="1246" cy="792" r="10" fill="#FFF5EE" />
                <circle cx="1314" cy="798" r="10" fill="#E9A690" />
                <circle cx="1381" cy="795" r="10" fill="#FDE6D2" />
                <circle cx="1446" cy="781" r="10" fill="#FFF5EE" />
            </g>
        </svg>
    );
}

/**
 * Lebar bukaan lengkungan dalam koordinat viewBox 1536 (x: 428..1108 = 680 px).
 * Dipakai oleh archScaleFor() agar animasi zoom tepat mengisi dan melewati layar.
 */
export const ARCH_SPAN_PX = 680;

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
                d="M 0 855 H 260 V 1024 H 0 Z M 1276 855 H 1536 V 1024 H 1276 Z"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="10"
                strokeLinejoin="round"
            />
            <line x1="12" y1="882" x2="246" y2="882" stroke="#F2C6B4" strokeWidth="14" strokeLinecap="round" />
            <line x1="1290" y1="882" x2="1524" y2="882" stroke="#F2C6B4" strokeWidth="14" strokeLinecap="round" />

            {/* Badan utama gerbang lengkung (lubang tengah x:428..1108, puncak y:330 TRANSPARAN) */}
            <path
                fillRule="evenodd"
                d="M 244 1024 V 380 Q 244 334 290 334 H 416 Q 530 236 768 236 Q 1006 236 1120 334 H 1246 Q 1292 334 1292 380 V 1024 H 1108 V 670 A 340 340 0 0 0 428 670 V 1024 Z"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="12"
                strokeLinejoin="round"
            />

            {/* Dua pilar kiri dan kanan dengan aksen hijau tua & krem */}
            <rect
                x="232"
                y="344"
                width="196"
                height="680"
                rx="28"
                fill="#3E4A40"
                stroke="#3E4A40"
                strokeWidth="10"
            />
            <rect
                x="1108"
                y="344"
                width="196"
                height="680"
                rx="28"
                fill="#3E4A40"
                stroke="#3E4A40"
                strokeWidth="10"
            />

            {/* Topi pilar membulat warna sage & list peach */}
            <rect
                x="214"
                y="310"
                width="232"
                height="56"
                rx="28"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="10"
            />
            <rect
                x="1090"
                y="310"
                width="232"
                height="56"
                rx="28"
                fill="#667066"
                stroke="#3E4A40"
                strokeWidth="10"
            />
            <line x1="252" y1="338" x2="408" y2="338" stroke="#F2C6B4" strokeWidth="10" strokeLinecap="round" />
            <line x1="1128" y1="338" x2="1284" y2="338" stroke="#F2C6B4" strokeWidth="10" strokeLinecap="round" />

            {/* Jendela/panel membulat di pilar (gaya elemen logo Evento) */}
            <rect x="288" y="425" width="84" height="140" rx="42" fill="#667066" stroke="#F2C6B4" strokeWidth="10" />
            <circle cx="330" cy="640" r="24" fill="#9CCFDA" />
            <rect x="292" y="715" width="76" height="28" rx="14" fill="#E9A690" />

            <rect x="1164" y="425" width="84" height="140" rx="42" fill="#667066" stroke="#F2C6B4" strokeWidth="10" />
            <circle cx="1206" cy="640" r="24" fill="#9CCFDA" />
            <rect x="1168" y="715" width="76" height="28" rx="14" fill="#E9A690" />

            {/* List lengkung peach tebal mengikuti bibir bukaan lengkungan */}
            <path
                d="M 428 1024 V 670 A 340 340 0 0 1 1108 670 V 1024"
                fill="none"
                stroke="#F2C6B4"
                strokeWidth="24"
                strokeLinecap="round"
            />
            <path
                d="M 428 1024 V 670 A 340 340 0 0 1 1108 670 V 1024"
                fill="none"
                stroke="#3E4A40"
                strokeWidth="8"
                strokeLinecap="round"
            />

            {/* Keystone membulat di puncak lengkungan */}
            <rect
                x="728"
                y="264"
                width="80"
                height="92"
                rx="26"
                fill="#E9A690"
                stroke="#3E4A40"
                strokeWidth="10"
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

            {/* Lampu gantung kiri, tengah-kiri, tengah-kanan, kanan */}
            <g stroke="#3E4A40" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
                {/* Lampu 1 */}
                <line x1="210" y1="0" x2="210" y2="210" />
                <path d="M 155 255 Q 210 198 265 255 Z" fill="#E9A690" />
                <circle cx="210" cy="265" r="15" fill="#FFF5EE" />
                {/* Lampu 2 */}
                <line x1="425" y1="0" x2="425" y2="155" />
                <path d="M 380 195 Q 425 148 470 195 Z" fill="#9CCFDA" />
                <circle cx="425" cy="204" r="13" fill="#FFF5EE" />
                {/* Lampu 3 */}
                <line x1="1110" y1="0" x2="1110" y2="155" />
                <path d="M 1065 195 Q 1110 148 1155 195 Z" fill="#9CCFDA" />
                <circle cx="1110" cy="204" r="13" fill="#FFF5EE" />
                {/* Lampu 4 */}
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
                {/* Karpet / backdrop panggung */}
                <rect x="520" y="540" width="496" height="145" rx="34" fill="#F2C6B4" />
                <circle cx="768" cy="602" r="36" fill="#FFF5EE" />
                <circle cx="768" cy="602" r="14" fill="#E9A690" />
                {/* Dek panggung membulat */}
                <rect x="468" y="670" width="600" height="58" rx="26" fill="#E9A690" />
                {/* Anak tangga panggung */}
                <rect x="658" y="728" width="220" height="32" rx="16" fill="#F2C6B4" />
            </g>

            {/* Meja bundar kiri & kursi sederhana */}
            <g stroke="#3E4A40" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                {/* Kursi kiri 1 */}
                <path d="M 185 770 V 875 M 245 815 V 875 M 185 815 H 245" fill="none" />
                <rect x="176" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                {/* Kursi kiri 2 */}
                <path d="M 475 770 V 875 M 415 815 V 875 M 415 815 H 475" fill="none" />
                <rect x="408" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                {/* Meja bundar kiri */}
                <line x1="330" y1="785" x2="330" y2="875" />
                <line x1="286" y1="875" x2="374" y2="875" />
                <ellipse cx="330" cy="778" rx="82" ry="22" fill="#FFF5EE" />
                <path d="M 248 778 Q 330 834 412 778 Z" fill="#F2C6B4" />
                {/* Dekorasi kecil di atas meja kiri */}
                <rect x="314" y="742" width="32" height="28" rx="12" fill="#9CCFDA" />
                <circle cx="330" cy="734" r="13" fill="#E9A690" />
            </g>

            {/* Meja bundar kanan & kursi sederhana */}
            <g stroke="#3E4A40" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                {/* Kursi kanan 1 */}
                <path d="M 1061 770 V 875 M 1121 815 V 875 M 1061 815 H 1121" fill="none" />
                <rect x="1052" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                {/* Kursi kanan 2 */}
                <path d="M 1351 770 V 875 M 1291 815 V 875 M 1291 815 H 1351" fill="none" />
                <rect x="1284" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                {/* Meja bundar kanan */}
                <line x1="1206" y1="785" x2="1206" y2="875" />
                <line x1="1162" y1="875" x2="1250" y2="875" />
                <ellipse cx="1206" cy="778" rx="82" ry="22" fill="#FFF5EE" />
                <path d="M 1124 778 Q 1206 834 1288 778 Z" fill="#F2C6B4" />
                {/* Dekorasi kecil di atas meja kanan */}
                <rect x="1190" y="742" width="32" height="28" rx="12" fill="#9CCFDA" />
                <circle cx="1206" cy="734" r="13" fill="#E9A690" />
            </g>

            {/* Meja bundar depan tengah (foreground halus) */}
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
