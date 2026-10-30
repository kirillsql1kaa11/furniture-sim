import type { MachineType } from '../sim/types';

export type ArtKind = MachineType | 'warehouse' | 'market';

const P = {
  wood: '#a97845',
  woodLight: '#c99a63',
  woodDark: '#6f4c2b',
  metal: '#8fa2b8',
  metalLight: '#c2d1e2',
  metalDark: '#58697c',
  stone: '#6f7c8c',
  stoneDark: '#4b5664',
  amber: '#e8a33d',
  amberLight: '#ffc16b',
  green: '#5fc48f',
  blue: '#6fa8dc',
  violet: '#a78bfa',
  rose: '#e08a8a',
  fire: '#f28d4a',
  fireLight: '#ffd27a',
  glass: '#bfe3ff',
  plastic: '#7fd1c5',
  paper: '#cbb387',
  white: '#e9eef4',
  dark: '#232b35',
};

function Stage({ tint = P.amber }: { tint?: string }) {
  return (
    <>
      <ellipse cx="60" cy="71" rx="45" ry="6" fill={tint} opacity="0.13" />
      <path d="M20 65h80" stroke="#3a4452" strokeWidth="1.1" strokeLinecap="round" opacity="0.5" />
    </>
  );
}

function LoggerArt() {
  return (
    <>
      <Stage tint={P.amber} />
      <rect x="24" y="52" width="18" height="13" rx="3" fill={P.woodDark} />
      <ellipse cx="42" cy="58.5" rx="4.5" ry="6.5" fill={P.woodLight} />
      <ellipse cx="42" cy="58.5" rx="2" ry="3.2" fill={P.woodDark} />
      <rect x="46" y="55" width="34" height="7" rx="3.5" fill={P.wood} />
      <ellipse cx="80" cy="58.5" rx="3.5" ry="3.5" fill={P.woodLight} />
      <rect x="48" y="46" width="28" height="7" rx="3.5" fill={P.woodLight} />
      <ellipse cx="76" cy="49.5" rx="3.2" ry="3.2" fill={P.wood} />
      <path d="M58 30l14 22" stroke={P.woodLight} strokeWidth="3" strokeLinecap="round" />
      <path d="M55 28l9-4 5 7-8 4z" fill={P.metalLight} />
      <path d="M90 64l8-9" stroke={P.green} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <circle cx="98" cy="53" r="3" fill={P.green} opacity="0.35" />
    </>
  );
}

function MineArt() {
  return (
    <>
      <Stage tint={P.blue} />
      <path d="M24 63h64M26 58l60 0" stroke={P.metalDark} strokeWidth="1.6" />
      <path d="M32 55v12M46 55v12M60 55v12M74 55v12M86 55v12" stroke={P.woodDark} strokeWidth="2" opacity="0.8" />
      <path d="M40 47h28l-4 12H44z" fill={P.metalDark} />
      <path d="M42 47h24" stroke={P.metalLight} strokeWidth="1.6" />
      <circle cx="48" cy="62" r="3.4" fill={P.dark} stroke={P.metal} />
      <circle cx="63" cy="62" r="3.4" fill={P.dark} stroke={P.metal} />
      <circle cx="50" cy="44" r="4.5" fill={P.amber} />
      <circle cx="58" cy="42" r="3.5" fill={P.stone} />
      <circle cx="56" cy="47" r="3" fill={P.blue} opacity="0.8" />
      <path d="M88 30l-10 24" stroke={P.woodLight} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M82 26c6 0 10 4 10 9-5 0-9-3-10-9z" fill={P.metal} />
      <path d="M82 30c-5 1-8 5-9 9 4-1 8-4 9-9z" fill={P.metalLight} />
    </>
  );
}

function QuarryArt() {
  return (
    <>
      <Stage tint={P.violet} />
      <path d="M22 63l14-9 22-2 10 4 26-2 4 9z" fill={P.stoneDark} />
      <path d="M34 54l10-7 20-1 8 4-10 3-20 1z" fill={P.stone} />
      <path d="M46 47l8-6 14-1 6 3-8 3-14 1z" fill={P.metalDark} opacity="0.8" />
      <path d="M76 50l6-4 10 1 4 5-8 3-8-1z" fill={P.violet} opacity="0.7" />
      <path d="M30 48l-4 10" stroke={P.woodLight} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M26 47l10 0 0 4-10 0z" fill={P.metalLight} />
      <rect x="86" y="52" width="9" height="11" rx="2" fill={P.paper} />
      <path d="M86 55h9M86 59h9" stroke={P.woodDark} strokeWidth="0.8" opacity="0.6" />
      <circle cx="94" cy="50" r="2.4" fill={P.violet} />
    </>
  );
}

function OilWellArt() {
  return (
    <>
      <Stage tint={P.rose} />
      <path d="M38 64l16-38 16 38" stroke={P.metal} strokeWidth="2" fill="none" />
      <path d="M42 64l12-26 12 26" stroke={P.metalDark} strokeWidth="1.3" fill="none" />
      <path d="M46 52h20M50 42h12M55 32h4" stroke={P.metalLight} strokeWidth="1.4" />
      <path d="M54 26l2-5 2 5" fill={P.amber} />
      <circle cx="56" cy="24" r="2" fill={P.amberLight} />
      <path d="M84 64l8-18" stroke={P.metalDark} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M78 47l20 4-2 7-20-4z" fill={P.metal} />
      <ellipse cx="78" cy="49" rx="3" ry="5" fill={P.metalLight} />
      <rect x="84" y="56" width="12" height="9" rx="2" fill={P.rose} opacity="0.55" />
      <circle cx="90" cy="60" r="2.2" fill={P.paper} />
    </>
  );
}

function PlantationArt() {
  return (
    <>
      <Stage tint={P.green} />
      {[38, 58, 78].map((x, index) => (
        <g key={x}>
          <path d={`M${x} 64v-${18 + index * 3}`} stroke={P.green} strokeWidth="2" strokeLinecap="round" />
          <path d={`M${x} 54c-6-3-8-7-8-10 4 0 7 2 8 6`} fill={P.green} opacity="0.6" />
          <path d={`M${x} 50c6-3 8-7 8-10-4 0-7 2-8 6`} fill={P.green} opacity="0.45" />
          <circle cx={x - 5} cy={44 - index} r="3" fill={P.white} />
          <circle cx={x + 5} cy={40 - index} r="2.6" fill={P.white} opacity="0.85" />
          <circle cx={x} cy={36 - index} r="3.2" fill={P.white} opacity="0.95" />
        </g>
      ))}
      <path d="M86 58h14l-2 8H88z" fill={P.wood} />
      <path d="M86 58h14" stroke={P.woodLight} strokeWidth="1.4" />
      <circle cx="93" cy="55" r="3" fill={P.white} />
    </>
  );
}

function SandpitArt() {
  return (
    <>
      <Stage tint={P.amber} />
      <path d="M24 64c6-12 18-16 30-13 10 2 14-5 24-3 8 2 12 8 15 16z" fill={P.amber} opacity="0.55" />
      <path d="M34 58c5-7 12-9 18-7" stroke={P.amberLight} strokeWidth="1.4" fill="none" />
      <circle cx="44" cy="60" r="1.3" fill={P.amberLight} />
      <circle cx="58" cy="56" r="1" fill={P.amberLight} />
      <circle cx="70" cy="61" r="1.2" fill={P.amberLight} />
      <path d="M82 64l4-11h18l4 11z" fill={P.metal} />
      <path d="M86 53h18" stroke={P.metalLight} strokeWidth="1.5" />
      <circle cx="88" cy="64" r="4" fill={P.dark} stroke={P.metalLight} />
      <circle cx="104" cy="64" r="4" fill={P.dark} stroke={P.metalLight} />
      <path d="M104 54l8-10" stroke={P.woodLight} strokeWidth="2" strokeLinecap="round" />
      <path d="M106 42l7 7" stroke={P.metalLight} strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function SawmillArt() {
  return (
    <>
      <Stage tint={P.amber} />
      <rect x="22" y="54" width="76" height="7" rx="3" fill={P.woodDark} />
      <rect x="26" y="48" width="44" height="7" rx="3.5" fill={P.wood} />
      <ellipse cx="70" cy="51.5" rx="3.5" ry="3.5" fill={P.woodLight} />
      <circle cx="80" cy="42" r="14" fill={P.metalDark} />
      <circle cx="80" cy="42" r="14" fill="none" stroke={P.metalLight} strokeWidth="1.4" strokeDasharray="3 3" />
      <circle cx="80" cy="42" r="3" fill={P.metalLight} />
      <path d="M80 28v28M66 42h28M70 32l20 20M90 32L70 52" stroke={P.metal} strokeWidth="1.1" opacity="0.7" />
      <path d="M56 58l6-4M50 61l5-6" stroke={P.amberLight} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="60" cy="64" r="1.2" fill={P.amberLight} />
      <circle cx="52" cy="64" r="1" fill={P.amberLight} />
    </>
  );
}

function MetalworksArt() {
  return (
    <>
      <Stage tint={P.blue} />
      <path d="M36 58h28l-5 8H42z" fill={P.metalDark} />
      <path d="M40 48h24l-3 10H43z" fill={P.metal} />
      <path d="M44 48h20l5-8H52z" fill={P.metalLight} />
      <path d="M86 34v18M86 34l8-6" stroke={P.woodLight} strokeWidth="3" strokeLinecap="round" />
      <path d="M90 25l10 4-6 7-8-3z" fill={P.metalLight} />
      <circle cx="76" cy="59" r="7" fill={P.metalDark} />
      <circle cx="76" cy="59" r="3" fill={P.dark} />
      <path d="M76 52v-2M76 68v-2M69 59h-2M85 59h-2M71 54l-1.4-1.4M82 65l-1.4-1.4M81 54l1.4-1.4M71 65l-1.4 1.4" stroke={P.metal} strokeWidth="1.4" />
      <path d="M54 42l5-6M60 40l6-7M66 43l4-6" stroke={P.amberLight} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="59" cy="35" r="1.3" fill={P.amberLight} />
    </>
  );
}

function SmelterArt() {
  return (
    <>
      <Stage tint={P.blue} />
      <rect x="30" y="34" width="38" height="30" rx="4" fill={P.stoneDark} />
      <path d="M30 42h38M30 50h38M30 58h38" stroke={P.stone} strokeWidth="1" opacity="0.6" />
      <rect x="75" y="24" width="10" height="40" rx="2" fill={P.metalDark} />
      <rect x="74" y="22" width="12" height="4" rx="2" fill={P.metal} />
      <rect x="36" y="48" width="16" height="14" rx="3" fill={P.dark} />
      <path d="M38 60c2-5 4-6 6-2 2-6 5-6 6 2z" fill={P.fire} />
      <path d="M40 60c1-3 2-4 3-1 1-3 2-3 3 1z" fill={P.fireLight} />
      <path d="M86 56l10-4 4 5-10 5z" fill={P.metal} />
      <path d="M90 52l8-2 3 6-8 3z" fill={P.amber} />
      <path d="M48 28c-4-5 4-6 0-11M58 28c-4-5 4-6 0-11" stroke={P.stone} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

function PlanerArt() {
  return (
    <>
      <Stage tint={P.green} />
      <rect x="24" y="50" width="72" height="10" rx="3" fill={P.metalDark} />
      <rect x="30" y="42" width="34" height="8" rx="2" fill={P.wood} />
      <rect x="34" y="34" width="26" height="8" rx="4" fill={P.metal} />
      <circle cx="72" cy="40" r="8" fill={P.metalLight} />
      <circle cx="72" cy="40" r="3" fill={P.metalDark} />
      <path d="M72 32v-4M80 40h4M72 48v4M64 40h-4" stroke={P.metalDark} strokeWidth="1.4" />
      <path d="M40 58c6 2 8 6 6 8M52 58c-5 3-6 6-4 8M62 58c5 2 7 5 5 8" stroke={P.amberLight} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M84 60h14" stroke={P.woodDark} strokeWidth="1.4" />
      <circle cx="92" cy="56" r="1.2" fill={P.amberLight} />
    </>
  );
}

function WorkbenchArt() {
  return (
    <>
      <Stage tint={P.blue} />
      <rect x="24" y="42" width="54" height="6" rx="2" fill={P.woodLight} />
      <path d="M30 48v16M72 48v16M30 58h42" stroke={P.woodDark} strokeWidth="3" strokeLinecap="round" />
      <path d="M78 48h10v16H78z" fill={P.metalDark} />
      <path d="M80 48v-6h6" stroke={P.metal} strokeWidth="2" />
      <path d="M38 36l10-4 3 4-10 4z" fill={P.metalLight} />
      <path d="M50 40l14-6" stroke={P.wood} strokeWidth="2" strokeLinecap="round" />
      <path d="M58 58v-10h14v10" fill={P.metal} opacity="0.85" />
      <path d="M56 48h18" stroke={P.woodLight} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M86 60l6-8M92 52l4 3" stroke={P.woodLight} strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function LoomArt() {
  return (
    <>
      <Stage tint={P.green} />
      <rect x="30" y="24" width="4" height="40" rx="1.5" fill={P.woodDark} />
      <rect x="80" y="24" width="4" height="40" rx="1.5" fill={P.woodDark} />
      <rect x="30" y="22" width="54" height="4" rx="2" fill={P.wood} />
      <rect x="30" y="58" width="54" height="4" rx="2" fill={P.wood} />
      {[40, 46, 52, 58, 64, 70, 76].map((x) => (
        <path key={x} d={`M${x} 26v32`} stroke={P.metalLight} strokeWidth="1" opacity="0.65" />
      ))}
      <rect x="38" y="40" width="36" height="14" rx="2" fill={P.rose} opacity="0.8" />
      <path d="M38 46h36M38 50h36" stroke={P.white} strokeWidth="0.8" opacity="0.4" />
      <path d="M54 34h18v6H54z" fill={P.woodLight} />
      <path d="M62 30v26" stroke={P.amber} strokeWidth="1.6" opacity="0.8" />
      <circle cx="84" cy="38" r="4" fill={P.wood} />
    </>
  );
}

function SewingArt() {
  return (
    <>
      <Stage tint={P.rose} />
      <rect x="26" y="54" width="68" height="7" rx="3" fill={P.metalDark} />
      <rect x="34" y="46" width="30" height="8" rx="3" fill={P.metal} />
      <path d="M62 46v-14h-8" stroke={P.metal} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M54 32v16" stroke={P.metalLight} strokeWidth="2" />
      <path d="M54 48l-2 5" stroke={P.metalLight} strokeWidth="1.2" />
      <circle cx="48" cy="28" r="5" fill={P.metalDark} />
      <circle cx="48" cy="28" r="2" fill={P.metalLight} />
      <rect x="72" y="42" width="12" height="12" rx="2" fill={P.rose} />
      <path d="M72 46h12M72 50h12" stroke={P.white} strokeWidth="0.8" opacity="0.4" />
      <path d="M40 54c10 4 22 4 32 2" stroke={P.rose} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
    </>
  );
}

function PaintMillArt() {
  return (
    <>
      <Stage tint={P.violet} />
      <path d="M28 44h20l-2 18H30z" fill={P.metalDark} />
      <ellipse cx="38" cy="44" rx="10" ry="4" fill={P.violet} />
      <path d="M66 48h18l-2 14H68z" fill={P.metalDark} />
      <ellipse cx="75" cy="48" rx="9" ry="3.6" fill={P.rose} />
      <path d="M46 30v30" stroke={P.metal} strokeWidth="2.4" />
      <path d="M36 28h20" stroke={P.metalLight} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M52 36c6 0 10 3 10 7-5 0-9-3-10-7z" fill={P.metal} />
      <path d="M32 36c-5 0-8 3-8 6 4 0 7-2 8-6z" fill={P.metalLight} />
      <path d="M30 52c4-3 8-3 12 0" stroke={P.violet} strokeWidth="1.4" fill="none" />
      <circle cx="26" cy="60" r="2" fill={P.rose} opacity="0.7" />
    </>
  );
}

function FurnaceArt() {
  return (
    <>
      <Stage tint={P.rose} />
      <rect x="28" y="36" width="44" height="28" rx="5" fill={P.woodDark} />
      <path d="M28 44h44M28 52h44" stroke={P.stoneDark} strokeWidth="1" opacity="0.6" />
      <rect x="70" y="20" width="11" height="44" rx="2" fill={P.stoneDark} />
      <path d="M72 20h7" stroke={P.stone} strokeWidth="2" />
      <path d="M38 64V52c0-6 6-8 12-8s12 2 12 8v12z" fill={P.dark} />
      <path d="M42 63c2-7 5-9 8-3 3-8 7-8 9 3z" fill={P.fire} />
      <path d="M45 63c2-4 3-5 5-1 2-4 4-4 6 1z" fill={P.fireLight} />
      <circle cx="76" cy="16" r="3" fill={P.stone} opacity="0.5" />
      <circle cx="82" cy="10" r="2" fill={P.stone} opacity="0.35" />
      <path d="M22 64l8-4 6 4" stroke={P.wood} strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

function GlassworksArt() {
  return (
    <>
      <Stage tint={P.blue} />
      <path d="M30 64V44c0-10 10-16 26-16s26 6 26 16v20z" fill={P.stoneDark} />
      <path d="M36 64V46c0-8 8-12 20-12s20 4 20 12v18z" fill={P.stone} />
      <path d="M44 64V50c0-5 5-8 12-8s12 3 12 8v14z" fill={P.dark} />
      <path d="M48 63c1-6 4-7 6-2 2-6 5-6 7 2z" fill={P.glass} opacity="0.85" />
      <path d="M84 58l-16-8" stroke={P.metal} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="90" cy="60" r="6" fill={P.glass} opacity="0.8" />
      <circle cx="90" cy="60" r="3" fill={P.white} opacity="0.5" />
      <path d="M92 50l4-8h6v12h-6z" fill={P.glass} opacity="0.55" />
      <path d="M38 22c-3-4 3-5 0-9M48 18c-3-4 3-5 0-9" stroke={P.stone} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
    </>
  );
}

function ChemicalArt() {
  return (
    <>
      <Stage tint={P.violet} />
      <rect x="24" y="34" width="24" height="30" rx="7" fill={P.metalDark} />
      <rect x="28" y="44" width="16" height="16" rx="5" fill={P.plastic} opacity="0.75" />
      <rect x="64" y="28" width="26" height="36" rx="8" fill={P.metalDark} />
      <rect x="68" y="42" width="18" height="18" rx="6" fill={P.violet} opacity="0.55" />
      <path d="M48 42h16M60 42V34h4" stroke={P.metal} strokeWidth="2.4" fill="none" />
      <circle cx="36" cy="52" r="1.6" fill={P.white} opacity="0.7" />
      <circle cx="40" cy="48" r="1.1" fill={P.white} opacity="0.6" />
      <circle cx="77" cy="50" r="1.7" fill={P.white} opacity="0.65" />
      <circle cx="74" cy="55" r="1.2" fill={P.white} opacity="0.5" />
      <circle cx="82" cy="36" r="3.4" fill={P.dark} stroke={P.metalLight} />
      <path d="M82 33v3l2 2" stroke={P.metalLight} strokeWidth="1" />
      <path d="M98 64V50h6v14" stroke={P.metal} strokeWidth="3" fill="none" />
    </>
  );
}

function PaintShopArt() {
  return (
    <>
      <Stage tint={P.violet} />
      <path d="M26 24h40" stroke={P.metal} strokeWidth="2" strokeLinecap="round" />
      <path d="M34 24v12M56 24v12" stroke={P.metalDark} strokeWidth="1.4" />
      <path d="M34 36h22v10H34z" fill={P.wood} />
      <path d="M36 36v-6h6v6M48 36v-6h6v6" fill={P.paper} />
      <rect x="34" y="46" width="22" height="4" rx="2" fill={P.woodDark} />
      <path d="M38 50v14M52 50v14" stroke={P.woodDark} strokeWidth="2.5" />
      <path d="M74 56l10-8 6 3-10 9z" fill={P.metal} />
      <path d="M90 51l6-4 3 6-6 2z" fill={P.metalLight} />
      <path d="M86 46l-3-4M92 44l-1-5" stroke={P.violet} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="78" cy="30" r="3" fill={P.violet} />
      <circle cx="88" cy="34" r="3" fill={P.rose} />
      <circle cx="96" cy="28" r="3" fill={P.glass} />
      <path d="M70 40h26v4H70z" fill={P.woodLight} opacity="0.6" />
    </>
  );
}

function UpholstererArt() {
  return (
    <>
      <Stage tint={P.rose} />
      <rect x="26" y="42" width="46" height="14" rx="4" fill={P.rose} />
      <rect x="26" y="32" width="12" height="16" rx="4" fill={P.rose} opacity="0.9" />
      <rect x="40" y="34" width="32" height="10" rx="4" fill={P.rose} opacity="0.75" />
      <rect x="30" y="56" width="6" height="7" rx="2" fill={P.woodDark} />
      <rect x="62" y="56" width="6" height="7" rx="2" fill={P.woodDark} />
      <path d="M42 40h9M54 40h9" stroke={P.white} strokeWidth="1" opacity="0.55" />
      <circle cx="46" cy="46" r="1.2" fill={P.white} opacity="0.5" />
      <circle cx="56" cy="46" r="1.2" fill={P.white} opacity="0.5" />
      <rect x="82" y="36" width="14" height="22" rx="7" fill={P.woodLight} />
      <path d="M84 42h10M84 48h10M84 54h10" stroke={P.paper} strokeWidth="1.2" opacity="0.7" />
      <path d="M86 58c4 2 8 2 10 0" stroke={P.paper} strokeWidth="1.4" fill="none" />
    </>
  );
}

function AssemblyArt() {
  return (
    <>
      <Stage tint={P.amber} />
      <rect x="26" y="46" width="30" height="18" rx="2" fill={P.paper} />
      <rect x="34" y="54" width="30" height="14" rx="2" fill={P.amber} opacity="0.7" />
      <path d="M26 52h30M40 46v18" stroke={P.woodDark} strokeWidth="1" opacity="0.6" />
      <path d="M34 61h30M48 54v14" stroke={P.woodDark} strokeWidth="1" opacity="0.5" />
      <path d="M74 62V44h10v18" fill={P.metal} />
      <path d="M76 38h6" stroke={P.metalLight} strokeWidth="2" />
      <path d="M84 34l8 8-4 4-8-8z" fill={P.woodLight} />
      <path d="M90 32l6 6" stroke={P.metalLight} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M64 30v12M60 34h8" stroke={P.woodDark} strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

function SplitterArt() {
  return (
    <>
      <Stage tint={P.violet} />
      <path d="M20 60h30v6H20z" fill={P.metalDark} />
      <path d="M22 58h26" stroke={P.metal} strokeWidth="2" />
      <path d="M50 58l18-16v-6L50 52z" fill={P.metal} opacity="0.9" />
      <path d="M50 66l18 0 18-14v-4L68 62z" fill={P.metal} opacity="0.8" />
      <path d="M52 60h16l14-12" stroke={P.violet} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M52 64h16l14 0" stroke={P.violet} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="69" cy="47" r="4" fill={P.violet} />
      <circle cx="69" cy="47" r="1.6" fill={P.dark} />
      <rect x="82" y="38" width="9" height="8" rx="1.5" fill={P.paper} />
      <rect x="86" y="52" width="9" height="8" rx="1.5" fill={P.amber} opacity="0.8" />
      <path d="M94 42h6M94 56h6" stroke={P.amberLight} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M99 40l3 2-3 2M99 54l3 2-3 2" fill={P.amberLight} />
    </>
  );
}

function WarehouseArt() {
  return (
    <>
      <Stage tint={P.green} />
      <rect x="24" y="24" width="72" height="40" rx="3" fill={P.metalDark} opacity="0.65" />
      <path d="M24 36h72M24 50h72M44 24v40M76 24v40" stroke={P.metal} strokeWidth="1.4" opacity="0.8" />
      <rect x="28" y="28" width="12" height="7" rx="1" fill={P.paper} />
      <rect x="48" y="40" width="12" height="9" rx="1" fill={P.amber} opacity="0.8" />
      <rect x="80" y="28" width="12" height="8" rx="1" fill={P.green} opacity="0.75" />
      <rect x="80" y="52" width="12" height="9" rx="1" fill={P.paper} opacity="0.8" />
      <path d="M28 60h12M48 60h12M62 52h10" stroke={P.wood} strokeWidth="2" opacity="0.7" />
      <circle cx="37" cy="46" r="5" fill={P.wood} />
      <path d="M34 43h6M34 47h6" stroke={P.woodDark} strokeWidth="1" />
      <path d="M24 64h72" stroke={P.green} strokeWidth="2" opacity="0.5" />
    </>
  );
}

function MarketArt() {
  return (
    <>
      <Stage tint={P.amber} />
      <path d="M24 28h72l-6 12H30z" fill={P.amber} />
      <path d="M36 28l-5 12M52 28l-5 12M68 28l-5 12M84 28l-5 12" stroke={P.woodDark} strokeWidth="1.2" opacity="0.6" />
      <path d="M30 40h60v22H30z" fill={P.woodDark} opacity="0.8" />
      <path d="M30 52h60" stroke={P.wood} strokeWidth="2" />
      <rect x="34" y="44" width="12" height="8" rx="1.5" fill={P.paper} />
      <rect x="50" y="46" width="8" height="6" rx="1.5" fill={P.green} opacity="0.8" />
      <circle cx="66" cy="47" r="3" fill={P.rose} />
      <circle cx="74" cy="47" r="3" fill={P.amberLight} />
      <path d="M84 46v12" stroke={P.metal} strokeWidth="1.4" />
      <rect x="79" y="54" width="10" height="8" rx="1" fill={P.paper} />
      <path d="M81 57h6M81 60h4" stroke={P.woodDark} strokeWidth="0.8" opacity="0.6" />
    </>
  );
}

function art(kind: ArtKind) {
  switch (kind) {
    case 'logger':
      return <LoggerArt />;
    case 'mine':
      return <MineArt />;
    case 'quarry':
      return <QuarryArt />;
    case 'oilWell':
      return <OilWellArt />;
    case 'plantation':
      return <PlantationArt />;
    case 'sandpit':
      return <SandpitArt />;
    case 'sawmill':
      return <SawmillArt />;
    case 'metalworks':
      return <MetalworksArt />;
    case 'smelter':
      return <SmelterArt />;
    case 'planer':
      return <PlanerArt />;
    case 'workbench':
      return <WorkbenchArt />;
    case 'loom':
      return <LoomArt />;
    case 'sewing':
      return <SewingArt />;
    case 'paintMill':
      return <PaintMillArt />;
    case 'furnace':
      return <FurnaceArt />;
    case 'glassworks':
      return <GlassworksArt />;
    case 'chemical':
      return <ChemicalArt />;
    case 'paintShop':
      return <PaintShopArt />;
    case 'upholsterer':
      return <UpholstererArt />;
    case 'assembly':
      return <AssemblyArt />;
    case 'splitter':
      return <SplitterArt />;
    case 'warehouse':
      return <WarehouseArt />;
    case 'market':
      return <MarketArt />;
  }
}

export function MachineArt({ kind, slice = false }: { kind: ArtKind; slice?: boolean }) {
  return (
    <svg
      className="machine-art"
      viewBox="0 0 120 80"
      preserveAspectRatio={slice ? 'xMidYMid slice' : 'xMidYMid meet'}
      aria-hidden="true"
      focusable="false"
    >
      {art(kind)}
    </svg>
  );
}
