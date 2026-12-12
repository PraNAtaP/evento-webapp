import { memo } from "react";

/**
 * Tiga layer ilustrasi SVG inline bertema wedding untuk landing page Evento.
 * Seluruh layer memakai viewBox 1536x1024 yang identik agar posisi gerbang floral
 * dan taman pernikahan tetap sejajar 1:1 selama animasi zoom berlangsung.
 */

export const HeroSceneSvg = memo(function HeroSceneSvg({ className = "kx-bg" }) {
    return (
        <svg
            className={className}
            viewBox="0 0 1536 1024"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Ilustrasi taman pernikahan bernuansa krem dan peach dengan untaian bunga gantung, bukit lembut, dan lorong taman pengantin"
        >
            <defs>
                <linearGradient id="evento-hero-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFF5EE" />
                    <stop offset="68%" stopColor="#FDE6D2" />
                    <stop offset="100%" stopColor="#F2C6B4" />
                </linearGradient>
            </defs>

            {/* Langit krem ke krem peach penuh */}
            <rect x="-320" y="-240" width="2176" height="1504" fill="url(#evento-hero-sky)" />

            <g transform="translate(768 525) scale(0.75) translate(-768 -610)">
                {/* Lingkaran matahari/cahaya hangat di balik gerbang pernikahan */}
                <circle cx="768" cy="548" r="212" fill="#E9A690" opacity="0.42" />
                <circle cx="768" cy="548" r="152" fill="#F2C6B4" opacity="0.56" />

                {/* Awan lembut datar di tepi kiri & kanan langit */}
                <g fill="#FFF5EE" opacity="0.9">
                    <rect x="64" y="232" width="205" height="42" rx="21" />
                    <circle cx="132" cy="228" r="30" />
                    <circle cx="186" cy="222" r="36" />

                    <rect x="1264" y="242" width="205" height="42" rx="21" />
                    <circle cx="1332" cy="238" r="32" />
                    <circle cx="1386" cy="232" r="28" />
                </g>

                {/* Bukit & taman sage lembut di kejauhan */}
                <path
                    d="M-320 755 Q 240 665 510 722 T 1040 714 T 1856 692 L 1856 890 L -320 890 Z"
                    fill="#CFD8C4"
                    opacity="0.55"
                />
                <path
                    d="M-320 800 Q 320 735 640 785 T 1280 778 T 1856 792 L 1856 890 L -320 890 Z"
                    fill="#667066"
                    opacity="0.28"
                />

                {/* Lantai teras taman pernikahan krem peach (pengganti area air) */}
                <rect x="-320" y="882" width="2176" height="420" fill="#FDE6D2" />
                <line x1="-320" y1="882" x2="1856" y2="882" stroke="#F2C6B4" strokeWidth="10" />

                {/* Karpet lorong pengantin (wedding aisle) di atas lantai teras */}
                <path
                    d="M 638 882 H 898 L 976 1280 H 560 Z"
                    fill="#FFF5EE"
                    stroke="#F2C6B4"
                    strokeWidth="8"
                    strokeLinejoin="round"
                />
                {/* Kelopak bunga di sepanjang karpet lorong pengantin */}
                <g fill="#E9A690" opacity="0.9">
                    <circle cx="655" cy="924" r="7" />
                    <circle cx="881" cy="924" r="7" />
                    <circle cx="635" cy="976" r="8" />
                    <circle cx="901" cy="976" r="8" />
                </g>
                <g fill="#F2C6B4">
                    <circle cx="672" cy="952" r="6" />
                    <circle cx="864" cy="952" r="6" />
                </g>

                {/* Lentera lilin pernikahan di kiri & kanan pintu lorong karpet */}
                <g stroke="#3E4A40" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round">
                    <rect x="576" y="868" width="38" height="52" rx="8" fill="#FFF5EE" />
                    <path d="M 572 868 L 595 848 L 618 868 Z" fill="#E9A690" />
                    <circle cx="595" cy="896" r="9" fill="#F2C6B4" />

                    <rect x="922" y="868" width="38" height="52" rx="8" fill="#FFF5EE" />
                    <path d="M 918 868 L 941 848 L 964 868 Z" fill="#E9A690" />
                    <circle cx="941" cy="896" r="9" fill="#F2C6B4" />
                </g>

                {/* Kursi tamu pernikahan berhias pita berdiri di atas lantai teras */}
                <g stroke="#3E4A40" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
                    {/* Kiri */}
                    <path d="M 46 908 V 988 M 102 908 V 988 M 46 945 H 102" fill="none" />
                    <rect x="42" y="932" width="64" height="18" rx="9" fill="#FFF5EE" />
                    <circle cx="42" cy="940" r="8" fill="#E9A690" />
                    <path d="M 134 908 V 988 M 190 908 V 988 M 134 945 H 190" fill="none" />
                    <rect x="130" y="932" width="64" height="18" rx="9" fill="#FFF5EE" />
                    <circle cx="130" cy="940" r="8" fill="#E9A690" />

                    {/* Kanan */}
                    <path d="M 1346 908 V 988 M 1402 908 V 988 M 1346 945 H 1402" fill="none" />
                    <rect x="1342" y="932" width="64" height="18" rx="9" fill="#FFF5EE" />
                    <circle cx="1406" cy="940" r="8" fill="#E9A690" />
                    <path d="M 1434 908 V 988 M 1490 908 V 988 M 1434 945 H 1490" fill="none" />
                    <rect x="1430" y="932" width="64" height="18" rx="9" fill="#FFF5EE" />
                    <circle cx="1494" cy="940" r="8" fill="#E9A690" />
                </g>

                {/* Untaian sulur daun & bunga gantung pengantin di kiri & kanan atas */}
                <g stroke="#3E4A40" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                    <path d="M -220 42 Q 130 164 375 104" />
                    <path d="M 1161 104 Q 1406 164 1756 42" />
                </g>
                {/* Kelopak & daun kiri */}
                <g stroke="#3E4A40" strokeWidth="4.5" strokeLinejoin="round">
                    <ellipse cx="48" cy="126" rx="14" ry="22" transform="rotate(-24 48 126)" fill="#667066" />
                    <circle cx="92" cy="134" r="18" fill="#E9A690" />
                    <circle cx="92" cy="134" r="7" fill="#FFF5EE" />
                    <ellipse cx="146" cy="144" rx="13" ry="20" transform="rotate(18 146 144)" fill="#9CCFDA" />
                    <circle cx="196" cy="142" r="20" fill="#FFF5EE" />
                    <circle cx="196" cy="142" r="8" fill="#F2C6B4" />
                    <ellipse cx="250" cy="138" rx="13" ry="20" transform="rotate(-16 250 138)" fill="#667066" />
                    <circle cx="298" cy="128" r="17" fill="#F2C6B4" />
                    <circle cx="298" cy="128" r="6" fill="#FFF5EE" />
                    <ellipse cx="344" cy="118" rx="12" ry="18" transform="rotate(24 344 118)" fill="#9CCFDA" />
                </g>
                {/* Kelopak & daun kanan */}
                <g stroke="#3E4A40" strokeWidth="4.5" strokeLinejoin="round">
                    <ellipse cx="1192" cy="118" rx="12" ry="18" transform="rotate(-24 1192 118)" fill="#9CCFDA" />
                    <circle cx="1238" cy="128" r="17" fill="#F2C6B4" />
                    <circle cx="1238" cy="128" r="6" fill="#FFF5EE" />
                    <ellipse cx="1286" cy="138" rx="13" ry="20" transform="rotate(16 1286 138)" fill="#667066" />
                    <circle cx="1340" cy="142" r="20" fill="#FFF5EE" />
                    <circle cx="1340" cy="142" r="8" fill="#F2C6B4" />
                    <ellipse cx="1390" cy="144" rx="13" ry="20" transform="rotate(-18 1390 144)" fill="#9CCFDA" />
                    <circle cx="1444" cy="134" r="18" fill="#E9A690" />
                    <circle cx="1444" cy="134" r="7" fill="#FFF5EE" />
                    <ellipse cx="1488" cy="126" rx="14" ry="22" transform="rotate(24 1488 126)" fill="#667066" />
                </g>

                {/* Untaian fairy lights hangat di sisi taman & di balik lengkungan */}
                <path
                    d="M -180 735 Q 160 822 370 784 M 508 518 Q 768 575 1028 518 M 1166 784 Q 1376 822 1716 735"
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
            </g>
        </svg>
    );
});

/**
 * Lebar bukaan lengkungan gerbang pernikahan dalam koordinat viewBox 1536 (630 px * 0.75 = 473 px).
 * Dipakai oleh archScaleFor() agar animasi zoom tepat melintasi gerbang menuju venue resepsi.
 */
export const ARCH_SPAN_PX = 473;

export const BridgeArchSvg = memo(function BridgeArchSvg({ className = "kx-br" }) {
    return (
        <svg
            className={className}
            viewBox="0 0 1536 1024"
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <g transform="translate(768 525) scale(0.75) translate(-768 -610)">
                {/* Vas tiang bunga pernikahan berdiri di atas lantai teras samping kiri & kanan pergola */}
                <g stroke="#3E4A40" strokeWidth="6.5" strokeLinejoin="round">
                    {/* Vas kiri (digeser tepat ke samping pilar kiri) */}
                    <g transform="translate(96 0)">
                        <rect x="134" y="772" width="44" height="122" rx="10" fill="#FFF5EE" />
                        <rect x="122" y="886" width="68" height="16" rx="8" fill="#F2C6B4" />
                        <rect x="122" y="762" width="68" height="18" rx="9" fill="#F2C6B4" />
                        <ellipse cx="116" cy="738" rx="18" ry="12" transform="rotate(-24 116 738)" fill="#667066" />
                        <ellipse cx="196" cy="738" rx="18" ry="12" transform="rotate(24 196 738)" fill="#667066" />
                        <circle cx="134" cy="736" r="24" fill="#9CCFDA" />
                        <circle cx="178" cy="736" r="24" fill="#F2C6B4" />
                        <circle cx="156" cy="712" r="26" fill="#E9A690" />
                        <circle cx="156" cy="712" r="10" fill="#FFF5EE" />
                    </g>

                    {/* Vas kanan (digeser tepat ke samping pilar kanan) */}
                    <g transform="translate(-96 0)">
                        <rect x="1358" y="772" width="44" height="122" rx="10" fill="#FFF5EE" />
                        <rect x="1346" y="886" width="68" height="16" rx="8" fill="#F2C6B4" />
                        <rect x="1346" y="762" width="68" height="18" rx="9" fill="#F2C6B4" />
                        <ellipse cx="1340" cy="738" rx="18" ry="12" transform="rotate(-24 1340 738)" fill="#667066" />
                        <ellipse cx="1420" cy="738" rx="18" ry="12" transform="rotate(24 1420 738)" fill="#667066" />
                        <circle cx="1358" cy="736" r="24" fill="#F2C6B4" />
                        <circle cx="1402" cy="736" r="24" fill="#9CCFDA" />
                        <circle cx="1380" cy="712" r="26" fill="#E9A690" />
                        <circle cx="1380" cy="712" r="10" fill="#FFF5EE" />
                    </g>
                </g>

                {/* Rangka lengkung pergola pernikahan warna krem-peach cerah & anggun (lubang tengah x:453..1083 transparan 1:1) */}
                <path
                    fillRule="evenodd"
                    d="M 326 1280 V 454 Q 326 416 364 416 H 446 Q 552 344 768 344 Q 984 344 1090 416 H 1172 Q 1210 416 1210 454 V 1280 H 1083 V 711 A 315 315 0 0 0 453 711 V 1280 Z"
                    fill="#FDE6D2"
                    stroke="#3E4A40"
                    strokeWidth="10"
                    strokeLinejoin="round"
                />

                {/* Dua pilar pergola ramping warna krem gading beraksen pastel */}
                <rect
                    x="320"
                    y="416"
                    width="133"
                    height="864"
                    rx="24"
                    fill="#FFF5EE"
                    stroke="#3E4A40"
                    strokeWidth="9"
                />
                <rect
                    x="1083"
                    y="416"
                    width="133"
                    height="864"
                    rx="24"
                    fill="#FFF5EE"
                    stroke="#3E4A40"
                    strokeWidth="9"
                />

                {/* Topi pilar membulat warna peach lembut */}
                <rect
                    x="306"
                    y="392"
                    width="161"
                    height="42"
                    rx="21"
                    fill="#F2C6B4"
                    stroke="#3E4A40"
                    strokeWidth="9"
                />
                <rect
                    x="1069"
                    y="392"
                    width="161"
                    height="42"
                    rx="21"
                    fill="#F2C6B4"
                    stroke="#3E4A40"
                    strokeWidth="9"
                />

                {/* Kain tirai pengantin (sheer drapery) & pita coral mengikat di tiap pilar */}
                <g stroke="#3E4A40" strokeWidth="7" strokeLinejoin="round">
                    <path d="M 453 676 Q 505 745 480 825 Q 448 910 453 1024 H 416 Q 406 875 430 785 Z" fill="#FDE6D2" />
                    <path d="M 1083 676 Q 1031 745 1056 825 Q 1088 910 1083 1024 H 1120 Q 1130 875 1106 785 Z" fill="#FDE6D2" />
                    {/* Pita ikat tirai */}
                    <rect x="352" y="754" width="68" height="22" rx="11" fill="#E9A690" />
                    <rect x="1116" y="754" width="68" height="22" rx="11" fill="#E9A690" />
                </g>

                {/* Panel ukiran lengkung di pilar dengan ornamen bunga */}
                <g stroke="#3E4A40" strokeWidth="7" strokeLinejoin="round">
                    <rect x="352" y="482" width="68" height="128" rx="34" fill="#F2C6B4" />
                    <circle cx="386" cy="546" r="20" fill="#FFF5EE" />
                    <circle cx="386" cy="546" r="9" fill="#E9A690" />
                    <circle cx="386" cy="664" r="16" fill="#9CCFDA" />

                    <rect x="1116" y="482" width="68" height="128" rx="34" fill="#F2C6B4" />
                    <circle cx="1150" cy="546" r="20" fill="#FFF5EE" />
                    <circle cx="1150" cy="546" r="9" fill="#E9A690" />
                    <circle cx="1150" cy="664" r="16" fill="#9CCFDA" />
                </g>

                {/* List lengkung peach & forest mengikuti bibir gerbang pengantin */}
                <path
                    d="M 453 1280 V 711 A 315 315 0 0 1 1083 711 V 1280"
                    fill="none"
                    stroke="#F2C6B4"
                    strokeWidth="22"
                    strokeLinecap="round"
                />
                <path
                    d="M 453 1280 V 711 A 315 315 0 0 1 1083 711 V 1280"
                    fill="none"
                    stroke="#3E4A40"
                    strokeWidth="8"
                    strokeLinecap="round"
                />

                {/* Simbol dua cincin pernikahan bertaut + mahkota bunga di puncak lengkungan */}
                <g stroke="#3E4A40" strokeWidth="6.5" strokeLinejoin="round">
                    {/* Daun kiri & kanan puncak */}
                    <ellipse cx="648" cy="368" rx="32" ry="17" transform="rotate(-18 648 368)" fill="#9CCFDA" />
                    <ellipse cx="888" cy="368" rx="32" ry="17" transform="rotate(18 888 368)" fill="#9CCFDA" />
                    <ellipse cx="688" cy="348" rx="28" ry="15" transform="rotate(-8 688 348)" fill="#667066" />
                    <ellipse cx="848" cy="348" rx="28" ry="15" transform="rotate(8 848 348)" fill="#667066" />

                    {/* Kelopak bunga puncak */}
                    <circle cx="712" cy="378" r="28" fill="#F2C6B4" />
                    <circle cx="824" cy="378" r="28" fill="#F2C6B4" />
                    <circle cx="712" cy="378" r="10" fill="#FFF5EE" />
                    <circle cx="824" cy="378" r="10" fill="#FFF5EE" />
                    <circle cx="768" cy="364" r="34" fill="#E9A690" />
                    {/* Dua cincin pengantin di tengah mahkota bunga */}
                    <circle cx="758" cy="364" r="12" fill="none" stroke="#FFF5EE" strokeWidth="5" />
                    <circle cx="778" cy="364" r="12" fill="none" stroke="#FFF5EE" strokeWidth="5" />

                    {/* Buket sudut kiri lengkungan */}
                    <ellipse cx="448" cy="482" rx="28" ry="16" transform="rotate(-35 448 482)" fill="#9CCFDA" />
                    <circle cx="482" cy="458" r="28" fill="#FFF5EE" />
                    <circle cx="456" cy="492" r="24" fill="#E9A690" />
                    <circle cx="482" cy="458" r="10" fill="#F2C6B4" />

                    {/* Buket sudut kanan lengkungan */}
                    <ellipse cx="1088" cy="482" rx="28" ry="16" transform="rotate(35 1088 482)" fill="#9CCFDA" />
                    <circle cx="1054" cy="458" r="28" fill="#FFF5EE" />
                    <circle cx="1080" cy="492" r="24" fill="#E9A690" />
                    <circle cx="1054" cy="458" r="10" fill="#F2C6B4" />
                </g>
            </g>
        </svg>
    );
});

export const EventVenueSvg = memo(function EventVenueSvg({ className, banner = false }) {
    const viewBox = banner ? "0 180 1536 520" : "0 0 1536 1024";
    const groupTransform = banner
        ? "translate(768 435) scale(0.42) translate(-768 -560)"
        : "translate(768 570) scale(0.74) translate(-768 -620)";

    return (
        <svg
            className={className}
            viewBox={viewBox}
            preserveAspectRatio="xMidYMid slice"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Ilustrasi resepsi pernikahan dengan pelaminan floral, lampu kristal gantung, tiang bunga, kue pernikahan, dan meja tamu"
        >
            {/* Latar ruangan krem penuh */}
            <rect x="-400" y="-300" width="2336" height="1624" fill="#FFF5EE" />

            <g transform={groupTransform}>
                {/* Lantai resepsi krem peach penuh */}
                <rect x="-2400" y="718" width="6336" height="1200" fill="#FDE6D2" />
                <line x1="-2400" y1="718" x2="3936" y2="718" stroke="#F2C6B4" strokeWidth="10" />

                {/* Panel backdrop lengkung pelaminan pengantin */}
                <path d="M 418 718 V 455 A 350 350 0 0 1 1118 455 V 718 Z" fill="#FDE6D2" />
                <path d="M 520 718 V 490 A 248 248 0 0 1 1016 490 V 718 Z" fill="#9CCFDA" opacity="0.45" />
                <path d="M 596 718 V 525 A 172 172 0 0 1 940 525 V 718 Z" fill="#FFF5EE" opacity="0.72" />

                {/* Rangkaian bunga lengkung pada backdrop pelaminan */}
                <g stroke="#3E4A40" strokeWidth="6" strokeLinejoin="round">
                    <ellipse cx="640" cy="368" rx="26" ry="14" transform="rotate(-16 640 368)" fill="#667066" />
                    <ellipse cx="896" cy="368" rx="26" ry="14" transform="rotate(16 896 368)" fill="#667066" />
                    <circle cx="688" cy="358" r="24" fill="#FFF5EE" />
                    <circle cx="848" cy="358" r="24" fill="#FFF5EE" />
                    <circle cx="732" cy="348" r="26" fill="#F2C6B4" />
                    <circle cx="804" cy="348" r="26" fill="#F2C6B4" />
                    <circle cx="768" cy="342" r="30" fill="#E9A690" />
                    <circle cx="768" cy="342" r="11" fill="#FFF5EE" />
                </g>

                {/* Lampu gantung kristal pernikahan */}
                <g stroke="#3E4A40" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
                    {/* Chandelier kiri besar */}
                    <line x1="210" y1="-450" x2="210" y2="175" />
                    <path d="M 135 215 Q 210 250 285 215" fill="none" />
                    <path d="M 155 188 Q 210 218 265 188" fill="none" />
                    <circle cx="155" cy="188" r="11" fill="#FFF5EE" />
                    <circle cx="265" cy="188" r="11" fill="#FFF5EE" />
                    <circle cx="135" cy="215" r="12" fill="#FDE6D2" />
                    <circle cx="285" cy="215" r="12" fill="#FDE6D2" />
                    <circle cx="210" cy="238" r="15" fill="#E9A690" />
                    <circle cx="210" cy="188" r="13" fill="#9CCFDA" />

                    {/* Lampu gantung kiri dalam */}
                    <line x1="425" y1="-450" x2="425" y2="145" />
                    <path d="M 380 185 Q 425 138 470 185 Z" fill="#9CCFDA" />
                    <circle cx="425" cy="196" r="13" fill="#FFF5EE" />

                    {/* Lampu gantung kanan dalam */}
                    <line x1="1110" y1="-450" x2="1110" y2="145" />
                    <path d="M 1065 185 Q 1110 138 1155 185 Z" fill="#9CCFDA" />
                    <circle cx="1110" cy="196" r="13" fill="#FFF5EE" />

                    {/* Chandelier kanan besar */}
                    <line x1="1326" y1="-450" x2="1326" y2="175" />
                    <path d="M 1251 215 Q 1326 250 1401 215" fill="none" />
                    <path d="M 1271 188 Q 1326 218 1381 188" fill="none" />
                    <circle cx="1271" cy="188" r="11" fill="#FFF5EE" />
                    <circle cx="1381" cy="188" r="11" fill="#FFF5EE" />
                    <circle cx="1251" cy="215" r="12" fill="#FDE6D2" />
                    <circle cx="1401" cy="215" r="12" fill="#FDE6D2" />
                    <circle cx="1326" cy="238" r="15" fill="#E9A690" />
                    <circle cx="1326" cy="188" r="13" fill="#9CCFDA" />
                </g>

                {/* Tiang penyangga bunga pernikahan sisi kiri (pengganti balon) */}
                <g stroke="#3E4A40" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round">
                    <rect x="172" y="510" width="28" height="208" rx="10" fill="#FFF5EE" />
                    <rect x="150" y="698" width="72" height="20" rx="10" fill="#F2C6B4" />
                    <rect x="158" y="498" width="56" height="20" rx="10" fill="#F2C6B4" />
                    {/* Buket bunga besar di atas tiang kiri */}
                    <ellipse cx="132" cy="468" rx="22" ry="14" transform="rotate(-24 132 468)" fill="#667066" />
                    <ellipse cx="240" cy="468" rx="22" ry="14" transform="rotate(24 240 468)" fill="#667066" />
                    <circle cx="152" cy="466" r="30" fill="#F2C6B4" />
                    <circle cx="220" cy="466" r="30" fill="#9CCFDA" />
                    <circle cx="186" cy="436" r="34" fill="#E9A690" />
                    <circle cx="186" cy="472" r="26" fill="#FFF5EE" />
                    <circle cx="186" cy="436" r="12" fill="#FFF5EE" />
                </g>

                {/* Tiang penyangga bunga pernikahan sisi kanan */}
                <g stroke="#3E4A40" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round">
                    <rect x="1336" y="510" width="28" height="208" rx="10" fill="#FFF5EE" />
                    <rect x="1314" y="698" width="72" height="20" rx="10" fill="#F2C6B4" />
                    <rect x="1322" y="498" width="56" height="20" rx="10" fill="#F2C6B4" />
                    {/* Buket bunga besar di atas tiang kanan */}
                    <ellipse cx="1296" cy="468" rx="22" ry="14" transform="rotate(-24 1296 468)" fill="#667066" />
                    <ellipse cx="1404" cy="468" rx="22" ry="14" transform="rotate(24 1404 468)" fill="#667066" />
                    <circle cx="1316" cy="466" r="30" fill="#9CCFDA" />
                    <circle cx="1384" cy="466" r="30" fill="#F2C6B4" />
                    <circle cx="1350" cy="436" r="34" fill="#E9A690" />
                    <circle cx="1350" cy="472" r="26" fill="#FFF5EE" />
                    <circle cx="1350" cy="436" r="12" fill="#FFF5EE" />
                </g>

                {/* Pelaminan, sofa pengantin, bunga tepi panggung & kue pernikahan */}
                <g stroke="#3E4A40" strokeWidth="7.5" strokeLinejoin="round" strokeLinecap="round">
                    {/* Alas & tangga pelaminan */}
                    <rect x="468" y="670" width="600" height="54" rx="24" fill="#E9A690" />
                    <rect x="648" y="724" width="240" height="30" rx="14" fill="#F2C6B4" />

                    {/* Sofa pelaminan pengantin di tengah */}
                    <rect x="642" y="544" width="252" height="106" rx="44" fill="#F2C6B4" />
                    <rect x="626" y="592" width="44" height="68" rx="20" fill="#E9A690" />
                    <rect x="866" y="592" width="44" height="68" rx="20" fill="#E9A690" />
                    <rect x="658" y="616" width="220" height="54" rx="20" fill="#FFF5EE" />
                    {/* Bantal sofa pengantin */}
                    <rect x="688" y="586" width="38" height="32" rx="12" fill="#9CCFDA" />
                    <rect x="810" y="586" width="38" height="32" rx="12" fill="#9CCFDA" />

                    {/* Rangkaian bunga di sisi kiri & kanan sofa pelaminan */}
                    <circle cx="546" cy="642" r="26" fill="#FFF5EE" />
                    <circle cx="578" cy="634" r="28" fill="#E9A690" />
                    <circle cx="562" cy="656" r="22" fill="#9CCFDA" />

                    <circle cx="990" cy="642" r="26" fill="#FFF5EE" />
                    <circle cx="958" cy="634" r="28" fill="#E9A690" />
                    <circle cx="974" cy="656" r="22" fill="#9CCFDA" />
                </g>

                {/* Kue pernikahan bertingkat di sisi kiri depan panggung */}
                <g transform="translate(-48 0)" stroke="#3E4A40" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round">
                    <line x1="560" y1="735" x2="560" y2="795" />
                    <line x1="528" y1="795" x2="592" y2="795" />
                    <rect x="506" y="720" width="108" height="18" rx="9" fill="#9CCFDA" />
                    <rect x="518" y="684" width="84" height="36" rx="10" fill="#FFF5EE" />
                    <rect x="528" y="652" width="64" height="32" rx="10" fill="#FDE6D2" />
                    <rect x="538" y="624" width="44" height="28" rx="9" fill="#F2C6B4" />
                    <circle cx="560" cy="610" r="10" fill="#E9A690" />
                </g>

                {/* Vas bunga lantai di sisi kanan depan panggung */}
                <g transform="translate(48 0)" stroke="#3E4A40" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round">
                    <path d="M 958 725 H 994 L 1004 795 H 948 Z" fill="#FFF5EE" />
                    <circle cx="956" cy="706" r="20" fill="#F2C6B4" />
                    <circle cx="996" cy="706" r="20" fill="#9CCFDA" />
                    <circle cx="976" cy="688" r="22" fill="#E9A690" />
                </g>

                {/* Meja jamuan tamu kiri dengan vas bunga & kursi pita */}
                <g stroke="#3E4A40" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 185 770 V 875 M 245 815 V 875 M 185 815 H 245" fill="none" />
                    <rect x="176" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                    <circle cx="176" cy="806" r="10" fill="#E9A690" />
                    <path d="M 475 770 V 875 M 415 815 V 875 M 415 815 H 475" fill="none" />
                    <rect x="408" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                    <circle cx="484" cy="806" r="10" fill="#E9A690" />
                    <line x1="330" y1="785" x2="330" y2="875" />
                    <line x1="286" y1="875" x2="374" y2="875" />
                    <ellipse cx="330" cy="778" rx="82" ry="22" fill="#FFF5EE" />
                    <path d="M 248 778 Q 330 834 412 778 Z" fill="#F2C6B4" />
                    <rect x="316" y="742" width="28" height="28" rx="10" fill="#9CCFDA" />
                    <circle cx="318" cy="730" r="12" fill="#F2C6B4" />
                    <circle cx="342" cy="730" r="12" fill="#FFF5EE" />
                    <circle cx="330" cy="720" r="13" fill="#E9A690" />
                </g>

                {/* Meja jamuan tamu kanan dengan vas bunga & kursi pita */}
                <g stroke="#3E4A40" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 1061 770 V 875 M 1121 815 V 875 M 1061 815 H 1121" fill="none" />
                    <rect x="1052" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                    <circle cx="1052" cy="806" r="10" fill="#E9A690" />
                    <path d="M 1351 770 V 875 M 1291 815 V 875 M 1291 815 H 1351" fill="none" />
                    <rect x="1284" y="798" width="76" height="22" rx="11" fill="#9CCFDA" />
                    <circle cx="1360" cy="806" r="10" fill="#E9A690" />
                    <line x1="1206" y1="785" x2="1206" y2="875" />
                    <line x1="1162" y1="875" x2="1250" y2="875" />
                    <ellipse cx="1206" cy="778" rx="82" ry="22" fill="#FFF5EE" />
                    <path d="M 1124 778 Q 1206 834 1288 778 Z" fill="#F2C6B4" />
                    <rect x="1192" y="742" width="28" height="28" rx="10" fill="#9CCFDA" />
                    <circle cx="1194" cy="730" r="12" fill="#F2C6B4" />
                    <circle cx="1218" cy="730" r="12" fill="#FFF5EE" />
                    <circle cx="1206" cy="720" r="13" fill="#E9A690" />
                </g>

                {/* Meja sweetheart depan tengah dengan bunga pengantin & lilin */}
                <g stroke="#3E4A40" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="768" y1="848" x2="768" y2="958" />
                    <line x1="714" y1="958" x2="822" y2="958" />
                    <ellipse cx="768" cy="842" rx="96" ry="24" fill="#FFF5EE" />
                    <path d="M 672 842 Q 768 906 864 842 Z" fill="#9CCFDA" />
                    <circle cx="746" cy="826" r="13" fill="#E9A690" />
                    <circle cx="790" cy="826" r="13" fill="#F2C6B4" />
                    <circle cx="768" cy="816" r="15" fill="#FFF5EE" />
                </g>
            </g>
        </svg>
    );
});
