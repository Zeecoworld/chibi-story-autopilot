// ChibiCharacter.jsx — procedural SVG chibi rig matching the approved
// sample: big round head, huge glossy eyes with double highlights, rosy
// cheeks, small body, thick navy outlines, flat colours. No real-person
// likeness: every character is a generic fictional chibi figure.
//
// Drawn in a local space with feet at (0, 0), head top around y=-360.
// Pure function of (character, t, phase, seed): identity (skin/hair) is
// seeded by story seed + role, so the same role keeps the same face for
// the whole video while different videos cast differently.
import React from "react";
import { OUTLINE, FONT, hashStr, rngFrom, pickSeeded, starPoints } from "./theme.js";

export const SKIN_TONES = ["#ffe3c2", "#ffd3a6", "#f2b183", "#c97e4f", "#8d5524", "#6b3f22"];
export const HAIR_COLORS = ["#2b2118", "#4a2f1d", "#7a4a21", "#c98a3d", "#e8c877", "#22262e", "#8a8f98", "#b5522f"];
const CIVILIAN_COLORS = ["#3fa7a0", "#e2725b", "#7a6fd0", "#e8a13d", "#5b8dd9", "#c95b8f", "#69a84f", "#d95f4b"];

export const ROLE_STYLES = {
  detective: { torso: "#8a6a45", pants: "#5d4630", accent: "#c0392b", hat: "fedora" },
  officer: { torso: "#2b4c9b", pants: "#1f3568", accent: "#f2c230", hat: "police-cap" },
  suspect: { torso: "#333a4a", pants: "#232936", accent: "#e02b2b", hat: "hood" },
  witness: { torso: "#3fa7a0", pants: "#4a5568", accent: "#ffd23d", hat: null },
  family: { torso: "#c95b8f", pants: "#6b4a7a", accent: "#ffd23d", hat: null },
  judge: { torso: "#23232e", pants: "#23232e", accent: "#f2c230", hat: "wig" },
  lawyer: { torso: "#2e3a52", pants: "#232d42", accent: "#c0392b", hat: null },
  reporter: { torso: "#e2762b", pants: "#4a5568", accent: "#ffffff", hat: "press-cap" },
  survivor: { torso: "#e8a13d", pants: "#5d6b7a", accent: "#c0392b", hat: null },
  forensic: { torso: "#eef2f5", pants: "#dfe7ec", accent: "#2b8fd9", hat: "hairnet" },
  dispatcher: { torso: "#2b7a78", pants: "#33505e", accent: "#ffd23d", hat: "headset" },
  guard: { torso: "#3d5a80", pants: "#2c425e", accent: "#f2c230", hat: "guard-cap" },
  driver: { torso: "#4a6741", pants: "#37493a", accent: "#ffd23d", hat: "driver-cap" },
  bystander: { torso: "#5b8dd9", pants: "#4a5568", accent: "#ffffff", hat: null },
  attendant: { torso: "#8e2f4f", pants: "#6e2440", accent: "#ffd23d", hat: "pillbox" },
};
const CIVILIAN_ROLES = new Set(["witness", "family", "survivor", "bystander"]);

/* ---------------- face ---------------- */

function Eye({ cx, cy, emotion, blink, lookX }) {
  const closed = emotion === "happy" || emotion === "relieved";
  if (closed) {
    return <path d={`M ${cx - 26} ${cy + 6} Q ${cx} ${cy - 26} ${cx + 26} ${cy + 6}`} fill="none" stroke={OUTLINE} strokeWidth={9} strokeLinecap="round" />;
  }
  const half = emotion === "smug" || emotion === "deadpan" || emotion === "suspicious";
  const wide = emotion === "shocked" || emotion === "scared";
  const pupilR = wide ? 8 : 15;
  const irisR = wide ? 13 : 19;
  const lidY = half ? cy - 8 : cy - 34;
  const gaze = lookX + (emotion === "suspicious" ? 9 : emotion === "scared" ? -8 : 0);
  return (
    <g transform={`translate(${cx} ${cy}) scale(1 ${blink.toFixed(3)}) translate(${-cx} ${-cy})`}>
      <ellipse cx={cx} cy={cy} rx={27} ry={35} fill="#ffffff" stroke={OUTLINE} strokeWidth={6} />
      <ellipse cx={cx + gaze} cy={cy + 4} rx={irisR} ry={irisR + 6} fill="#3a2415" />
      <ellipse cx={cx + gaze} cy={cy + 6} rx={pupilR} ry={pupilR + 4} fill="#14100c" />
      {/* double glossy highlights */}
      <circle cx={cx + gaze - 7} cy={cy - 6} r={8} fill="#ffffff" />
      <circle cx={cx + gaze + 8} cy={cy + 12} r={4.5} fill="#ffffff" opacity={0.95} />
      {/* upper lash line / heavy lid */}
      <path d={`M ${cx - 28} ${lidY + 16} Q ${cx} ${lidY - 8} ${cx + 28} ${lidY + 16}`} fill="none" stroke={OUTLINE} strokeWidth={half ? 13 : 9} strokeLinecap="round" />
      {half && <path d={`M ${cx - 27} ${cy - 2} L ${cx + 27} ${cy - 2}`} stroke={OUTLINE} strokeWidth={5} strokeLinecap="round" opacity={0.55} />}
    </g>
  );
}

const BROWS = {
  neutral: ["M -72 -312 Q -44 -322 -16 -312", "M 16 -312 Q 44 -322 72 -312"],
  happy: ["M -72 -318 Q -44 -330 -16 -318", "M 16 -318 Q 44 -330 72 -318"],
  shocked: ["M -72 -330 Q -44 -342 -16 -330", "M 16 -330 Q 44 -342 72 -330"],
  sad: ["M -72 -306 Q -44 -326 -16 -318", "M 16 -318 Q 44 -326 72 -306"],
  angry: ["M -74 -326 L -14 -304", "M 74 -326 L 14 -304"],
  smug: ["M -72 -316 Q -44 -324 -16 -314", "M 16 -322 Q 44 -330 72 -320"],
  scared: ["M -72 -328 Q -44 -340 -16 -324", "M 16 -324 Q 44 -340 72 -328"],
  deadpan: ["M -72 -310 L -16 -310", "M 16 -310 L 72 -310"],
  worried: ["M -72 -304 Q -44 -328 -14 -322", "M 14 -322 Q 44 -328 72 -304"],
  determined: ["M -74 -322 L -14 -308", "M 74 -322 L 14 -308"],
  suspicious: ["M -72 -310 Q -44 -318 -16 -310", "M 16 -330 Q 44 -340 72 -328"],
  relieved: ["M -72 -316 Q -44 -328 -16 -316", "M 16 -316 Q 44 -328 72 -316"],
};

function Mouth({ emotion }) {
  const s = { fill: "none", stroke: OUTLINE, strokeWidth: 7, strokeLinecap: "round" };
  switch (emotion) {
    case "happy":
      return (<g><path d="M -26 -214 Q 0 -182 26 -214 Q 0 -198 -26 -214 Z" fill="#7a2e2e" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
        <path d="M -14 -196 Q 0 -188 14 -196 Q 0 -182 -14 -196 Z" fill="#ff8fa3" /></g>);
    case "shocked": case "scared":
      return <ellipse cx={0} cy={-202} rx={emotion === "shocked" ? 15 : 12} ry={emotion === "shocked" ? 19 : 15} fill="#7a2e2e" stroke={OUTLINE} strokeWidth={5} />;
    case "sad": return <path d="M -20 -192 Q 0 -210 20 -192" {...s} />;
    case "angry":
      return (<g><rect x={-24} y={-212} width={48} height={18} rx={7} fill="#ffffff" stroke={OUTLINE} strokeWidth={5} />
        <path d="M -24 -203 L 24 -203 M -8 -212 L -8 -194 M 8 -212 L 8 -194" stroke={OUTLINE} strokeWidth={3.5} /></g>);
    case "smug": return <path d="M -18 -206 Q 8 -192 28 -208" {...s} />;
    case "deadpan": case "suspicious": return <path d="M -18 -202 L 18 -202" {...s} />;
    case "worried": return <path d="M -24 -202 Q -12 -212 0 -202 Q 12 -212 24 -202" {...s} strokeWidth={6} />;
    case "determined": return <path d="M -20 -200 Q 0 -206 20 -200" {...s} strokeWidth={8} />;
    case "relieved": return <path d="M -22 -212 Q 0 -190 22 -212" {...s} />;
    default: return <path d="M -18 -210 Q 0 -196 18 -210" {...s} />;
  }
}

function Face({ emotion, t, phase, hair, role, lookX = 0 }) {
  const cycle = (t + phase) % 3.7;
  const blink = cycle < 0.14 ? Math.max(0.08, Math.abs(cycle - 0.07) / 0.07) : 1;
  const brows = BROWS[emotion] || BROWS.neutral;
  const cheekOpacity = emotion === "happy" || emotion === "relieved" ? 0.95 : 0.7;
  return (
    <g>
      <ellipse cx={-70} cy={-220} rx={21} ry={13} fill="#ff9db0" opacity={cheekOpacity} />
      <ellipse cx={70} cy={-220} rx={21} ry={13} fill="#ff9db0" opacity={cheekOpacity} />
      {role === "suspect" ? (
        <g>
          <path d="M -88 -286 L 88 -286 L 78 -228 Q 40 -214 8 -232 L 0 -240 L -8 -232 Q -40 -214 -78 -228 Z"
            fill="#141a2e" stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -70 -276 L -34 -240 M 22 -276 L 56 -242" stroke="#9fd8ef" strokeWidth={9} strokeLinecap="round" opacity={0.85} />
        </g>
      ) : (
        <g>
          <Eye cx={-43} cy={-262} emotion={emotion} blink={blink} lookX={lookX} />
          <Eye cx={43} cy={-262} emotion={emotion} blink={blink} lookX={lookX} />
          {brows.map((d, i) => <path key={i} d={d} fill="none" stroke={hair} strokeWidth={9} strokeLinecap="round" />)}
        </g>
      )}
      <path d="M -4 -234 Q 3 -228 -3 -222" fill="none" stroke={OUTLINE} strokeWidth={4.5} strokeLinecap="round" opacity={0.7} />
      <Mouth emotion={emotion} />
      {(emotion === "worried" || emotion === "scared") && (
        <path d="M 92 -318 Q 108 -292 92 -280 Q 76 -292 92 -318 Z" fill="#7fd4e8" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
      )}
      {emotion === "sad" && (
        <path d="M -66 -226 Q -54 -204 -66 -194 Q -78 -204 -66 -226 Z" fill="#7fd4e8" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
      )}
      {emotion === "relieved" && (
        <g fill="none" stroke="#9fc6d8" strokeWidth={5} strokeLinecap="round" opacity={0.9}>
          <path d="M 34 -196 Q 58 -188 66 -204" /><path d="M 38 -182 Q 56 -176 62 -188" />
        </g>
      )}
      {role === "survivor" && (
        <g transform="rotate(-14 62 -322)">
          <rect x={34} y={-334} width={56} height={24} rx={10} fill="#f7e3c3" stroke={OUTLINE} strokeWidth={4.5} />
          <path d="M 52 -328 L 52 -316 M 62 -330 L 62 -314 M 72 -328 L 72 -316" stroke="#d9b98a" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/* ---------------- hair & hats ---------------- */

function HairBack({ style, color }) {
  if (style === 3) { // long hair behind shoulders
    return <path d="M -100 -300 Q -108 -180 -80 -152 L 80 -152 Q 108 -180 100 -300 Q 58 -356 0 -356 Q -58 -356 -100 -300 Z"
      fill={color} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />;
  }
  return null;
}

function HairFront({ style, color, hat }) {
  if (hat === "wig" || hat === "hood") return null;
  if (hat && hat !== "headset") style = 4; // fringe only under hats
  const cap = "M -103 -256 Q -110 -358 0 -360 Q 110 -358 103 -256 Q 72 -304 32 -294 Q 2 -322 -36 -296 Q -80 -306 -103 -256 Z";
  if (style === 1) { // bun
    return (<g fill={color} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round">
      <circle cx={0} cy={-366} r={30} /><path d={cap} /></g>);
  }
  if (style === 2) { // spiky
    return <path d="M -103 -262 L -96 -330 L -64 -306 L -48 -356 L -18 -318 L 4 -362 L 26 -320 L 54 -352 L 66 -310 L 96 -332 L 103 -262 Q 66 -300 30 -292 Q 0 -316 -38 -294 Q -78 -302 -103 -262 Z"
      fill={color} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />;
  }
  if (style === 4) { // short fringe
    return <path d="M -102 -282 Q -104 -356 0 -358 Q 104 -356 102 -282 Q 60 -316 0 -312 Q -60 -316 -102 -282 Z"
      fill={color} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />;
  }
  return <path d={cap} fill={color} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />;
}

function CapDome({ color, accent, badge = true }) {
  return (
    <g stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round">
      <path d="M -92 -300 Q -88 -366 0 -368 Q 88 -366 92 -300 L 92 -292 L -92 -292 Z" fill={color} />
      <path d="M -104 -292 Q 0 -272 104 -292 Q 104 -272 84 -268 L -84 -268 Q -104 -272 -104 -292 Z" fill={accent === "#f2c230" ? "#1f3568" : color} />
      {badge && <polygon points={starPoints(0, -326, 17)} fill="#f2c230" strokeWidth={4} />}
    </g>
  );
}

function Hat({ role, style, hair }) {
  switch (style.hat) {
    case "fedora":
      return (<g stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round">
        <path d="M -66 -318 L -56 -384 Q 0 -398 56 -384 L 66 -318 Z" fill="#6e5136" />
        <path d="M -62 -342 L 62 -342 L 66 -318 L -66 -318 Z" fill="#3d2c1c" />
        <ellipse cx={0} cy={-314} rx={122} ry={21} fill="#7d5c3d" />
      </g>);
    case "police-cap": return <CapDome color="#2b4c9b" accent="#f2c230" />;
    case "guard-cap": return <CapDome color="#3d5a80" accent="#f2c230" />;
    case "driver-cap": return <CapDome color="#37493a" accent="#ffd23d" badge={false} />;
    case "press-cap":
      return (<g stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round">
        <path d="M -92 -302 Q -86 -364 0 -366 Q 86 -364 92 -302 L -92 -302 Z" fill="#c0392b" />
        <ellipse cx={-104} cy={-300} rx={34} ry={13} fill="#96281b" />
        <circle cx={0} cy={-368} r={9} fill="#96281b" />
      </g>);
    case "pillbox":
      return (<g transform="rotate(-10 40 -348)" stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round">
        <rect x={-6} y={-376} width={92} height={44} rx={16} fill="#6e2440" />
        <path d="M -6 -344 L 86 -344" stroke="#ffd23d" strokeWidth={8} />
      </g>);
    case "wig":
      return (<g fill="#e8e6df" stroke={OUTLINE} strokeWidth={5.5}>
        <path d="M -102 -268 Q -108 -362 0 -364 Q 108 -362 102 -268 Q 66 -312 0 -308 Q -66 -312 -102 -268 Z" strokeLinejoin="round" />
        {[-96, -100, -94].map((x, i) => <circle key={`l${i}`} cx={x} cy={-252 + i * 34} r={21} />)}
        {[96, 100, 94].map((x, i) => <circle key={`r${i}`} cx={x} cy={-252 + i * 34} r={21} />)}
      </g>);
    case "hairnet":
      return <path d="M -100 -284 Q -102 -360 0 -362 Q 102 -360 100 -284 Q 52 -320 0 -316 Q -52 -320 -100 -284 Z"
        fill="#bfe3f2" stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" opacity={0.95} />;
    case "headset":
      return (<g>
        <path d="M -104 -262 Q -104 -368 0 -370 Q 104 -368 104 -262" fill="none" stroke={OUTLINE} strokeWidth={13} strokeLinecap="round" />
        <rect x={-122} y={-292} width={34} height={58} rx={15} fill="#2b7a78" stroke={OUTLINE} strokeWidth={6} />
        <rect x={88} y={-292} width={34} height={58} rx={15} fill="#2b7a78" stroke={OUTLINE} strokeWidth={6} />
        <path d="M 104 -238 Q 92 -196 44 -190" fill="none" stroke={OUTLINE} strokeWidth={9} strokeLinecap="round" />
        <circle cx={38} cy={-190} r={13} fill="#e02b2b" stroke={OUTLINE} strokeWidth={5} />
      </g>);
    case "hood":
      return <path d="M -112 -210 Q -128 -368 0 -376 Q 128 -368 112 -210 Q 96 -238 92 -300 Q 60 -344 0 -344 Q -60 -344 -92 -300 Q -96 -238 -112 -210 Z"
        fill="#232936" stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />;
    default: return null;
  }
}

/* ---------------- props ---------------- */

export function PropDraw({ prop, x, y, t = 0, glow = false, scale = 1 }) {
  const o = { stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: "round", strokeLinecap: "round" };
  let body = null;
  switch (prop) {
    case "magnifier":
      body = (<g {...o}>
        <line x1={18} y1={18} x2={48} y2={52} stroke="#6e5136" strokeWidth={17} />
        <circle cx={-8} cy={-10} r={42} fill="#cfeef7" fillOpacity={0.55} stroke="#8a6a45" strokeWidth={11} />
        <path d="M -34 -30 Q -18 -44 -2 -42" fill="none" stroke="#ffffff" strokeWidth={8} />
      </g>); break;
    case "flashlight":
      body = (<g {...o}>
        {glow && <polygon points="26,-16 190,-72 190,58 26,20" fill="#ffe98a" opacity={0.4} stroke="none" />}
        <rect x={-42} y={-14} width={52} height={28} rx={9} fill="#37415c" />
        <path d="M 10 -22 L 34 -30 L 34 30 L 10 22 Z" fill="#f2c230" />
        <circle cx={30} cy={0} r={9} fill="#fff6c9" strokeWidth={4} />
      </g>); break;
    case "phone":
      body = (<g {...o} transform="rotate(-8)">
        <rect x={-24} y={-46} width={48} height={92} rx={11} fill="#232936" />
        <rect x={-17} y={-36} width={34} height={62} rx={5} fill="#a8dcf0" strokeWidth={4} />
        <circle cx={0} cy={36} r={6} fill="#ffffff" strokeWidth={3.5} />
        <path d="M -10 -22 L 10 -22 M -10 -8 L 6 -8" stroke="#ffffff" strokeWidth={5} />
      </g>); break;
    case "notebook":
      body = (<g {...o} transform="rotate(-6)">
        <rect x={-38} y={-48} width={76} height={96} rx={9} fill="#fdf6e0" />
        <rect x={-38} y={-48} width={16} height={96} rx={8} fill="#e02b2b" strokeWidth={4} />
        {[-26, -6, 14, 34].map((yy) => <line key={yy} x1={-12} y1={yy} x2={28} y2={yy} stroke="#8aa3b8" strokeWidth={5} />)}
        <path d="M 34 44 L 58 -34" stroke="#f2c230" strokeWidth={11} />
        <path d="M 58 -34 L 64 -50 L 48 -42 Z" fill="#f7e3c3" strokeWidth={4} />
      </g>); break;
    case "badge":
      body = (<g {...o}>
        <path d="M 0 -50 L 40 -34 L 40 8 Q 40 40 0 56 Q -40 40 -40 8 L -40 -34 Z" fill="#f2c230" />
        <polygon points={starPoints(0, 0, 24)} fill="#fff3c4" strokeWidth={4.5} />
      </g>); break;
    case "money-bag":
      body = (<g {...o}>
        <path d="M -12 -52 L 12 -52 L 6 -34 Q 52 -12 46 26 Q 40 60 0 60 Q -40 60 -46 26 Q -52 -12 -6 -34 Z" fill="#3fae5a" />
        <path d="M -14 -36 L 14 -36" stroke="#c0392b" strokeWidth={10} />
        <text x={0} y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={46} fill="#ffffff" stroke="none">$</text>
      </g>); break;
    case "camera": {
      const flash = (t % 2.4) < 0.16;
      body = (<g {...o}>
        {flash && <polygon points={starPoints(44, -44, 34, 12)} fill="#fff6a3" strokeWidth={4} />}
        <rect x={-52} y={-32} width={104} height={70} rx={14} fill="#37415c" />
        <rect x={-30} y={-48} width={38} height={20} rx={7} fill="#232936" />
        <circle cx={0} cy={4} r={27} fill="#141a2e" />
        <circle cx={0} cy={4} r={17} fill="#5bb8d9" strokeWidth={4} />
        <circle cx={-6} cy={-3} r={6} fill="#ffffff" stroke="none" />
        <circle cx={38} cy={-18} r={7} fill="#e02b2b" strokeWidth={4} />
      </g>); break;
    }
    case "map":
      body = (<g {...o}>
        <path d="M -62 -44 L -22 -56 L 20 -44 L 62 -56 L 62 44 L 20 56 L -22 44 L -62 56 Z" fill="#fdf3d0" />
        <path d="M -22 -56 L -22 44 M 20 -44 L 20 56" fill="none" stroke="#d9c48a" strokeWidth={5} />
        <path d="M -46 34 Q -18 -6 6 8 Q 28 20 42 -22" fill="none" stroke="#e02b2b" strokeWidth={6} strokeDasharray="9 8" />
        <path d="M 34 -32 L 52 -14 M 52 -32 L 34 -14" stroke="#e02b2b" strokeWidth={8} />
        <circle cx={-46} cy={34} r={7} fill="#2b8fd9" strokeWidth={4} />
      </g>); break;
    case "key":
      body = (<g {...o} transform="rotate(24)">
        <circle cx={-26} cy={0} r={27} fill="none" stroke="#e8a13d" strokeWidth={15} />
        <line x1={0} y1={0} x2={66} y2={0} stroke="#e8a13d" strokeWidth={15} />
        <path d="M 44 0 L 44 24 M 64 0 L 64 30" stroke="#e8a13d" strokeWidth={13} />
      </g>); break;
    case "briefcase":
      body = (<g {...o}>
        <path d="M -26 -34 Q -26 -58 0 -58 Q 26 -58 26 -34" fill="none" stroke="#5d4630" strokeWidth={11} />
        <rect x={-62} y={-36} width={124} height={88} rx={15} fill="#8a6a45" />
        <path d="M -62 -6 L 62 -6" stroke="#5d4630" strokeWidth={7} />
        <rect x={-17} y={-18} width={34} height={26} rx={7} fill="#f2c230" strokeWidth={5} />
      </g>); break;
    case "gavel": // judge role default (not in PROPS vocab)
      body = (<g {...o} transform="rotate(-32)">
        <line x1={-6} y1={8} x2={-40} y2={58} stroke="#8a6a45" strokeWidth={15} />
        <rect x={-52} y={-30} width={92} height={40} rx={13} fill="#a5764a" />
        <path d="M -38 -30 L -38 10 M 26 -30 L 26 10" stroke="#f2c230" strokeWidth={9} />
      </g>); break;
    case "mic": // reporter role default
      body = (<g {...o} transform="rotate(14)">
        <line x1={0} y1={6} x2={0} y2={58} stroke="#232936" strokeWidth={17} />
        <rect x={-24} y={-16} width={48} height={34} rx={9} fill="#e02b2b" />
        <circle cx={0} cy={-34} r={25} fill="#4a5568" />
        <path d="M -20 -44 Q 0 -34 20 -44 M -23 -30 Q 0 -20 23 -30" fill="none" stroke="#9fb2c8" strokeWidth={5} />
      </g>); break;
    case "kit": // forensic role default
      body = (<g {...o}>
        <path d="M -24 -30 Q -24 -52 0 -52 Q 24 -52 24 -30" fill="none" stroke="#37415c" strokeWidth={10} />
        <rect x={-56} y={-32} width={112} height={80} rx={14} fill="#eef2f5" />
        <path d="M -56 -4 L 56 -4" stroke="#b9c9d4" strokeWidth={6} />
        <path d="M 0 -22 L 0 30 M -16 -6 L 16 -6" stroke="#2b8fd9" strokeWidth={13} />
      </g>); break;
    default: return null;
  }
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>{body}</g>;
}

const ROLE_DEFAULT_PROP = { judge: "gavel", reporter: "mic", forensic: "kit", lawyer: "briefcase", guard: "flashlight" };

/* ---------------- poses ---------------- */

function poseFor(pose, t, phase) {
  const s = Math.sin(t * 2.2 + phase);
  const base = {
    bodyY: 0, lean: 0, headTilt: s * 1.6, headY: 0, legMode: "stand",
    handL: [-88, -104 + s * 4], handR: [88, -104 - s * 4],
    bobAmp: 4, bobFreq: 2.2, lookX: 0,
  };
  switch (pose) {
    case "point": return { ...base, lean: 4, handR: [138, -196], handL: [-80, -96], headTilt: 3 };
    case "hold": return { ...base, handL: [-36, -132], handR: [36, -132], headTilt: 0 };
    case "climb": {
      const a = Math.sin(t * 3.4 + phase);
      return { ...base, bodyY: -16 + a * 8, legMode: "climb", bobAmp: 2,
        handL: [-86, -330 + a * 34], handR: [86, -330 - a * 34], headTilt: -4, lookX: 0 };
    }
    case "sit": return { ...base, bodyY: 58, legMode: "sit", handL: [-70, -112], handR: [70, -112], bobAmp: 2 };
    case "run": {
      const a = Math.sin(t * 9 + phase);
      return { ...base, lean: 9, legMode: "run", bobAmp: 9, bobFreq: 9,
        handL: [-86, -150 + a * 42], handR: [86, -150 - a * 42], headTilt: 2 };
    }
    case "recoil": return { ...base, lean: -11, bodyY: 6, handL: [-116, -238], handR: [116, -238], headTilt: -6, bobAmp: 2 };
    case "wave": return { ...base, handR: [114 + Math.sin(t * 7 + phase) * 20, -322], handL: [-84, -100], headTilt: 5 };
    case "type": {
      const a = Math.sin(t * 13 + phase), b = Math.sin(t * 13 + phase + Math.PI);
      return { ...base, bodyY: 34, legMode: "sit", lean: 5, headY: 8, headTilt: 0, bobAmp: 1.5,
        handL: [-46, -104 + a * 7], handR: [46, -104 + b * 7] };
    }
    case "look": return { ...base, handR: [90, -324], handL: [-84, -98], headTilt: -5, lookX: 7 };
    case "search": {
      const sweep = Math.sin(t * 1.9 + phase);
      return { ...base, bodyY: 40, lean: 15, headY: 16, headTilt: sweep * 9, legMode: "crouch", bobAmp: 2.5,
        handR: [104 + sweep * 36, -64], handL: [-78, -70], lookX: sweep * 8 };
    }
    case "hide": return { ...base, bodyY: 52, lean: 3, headY: 22, headTilt: -3, legMode: "crouch", bobAmp: 1.5,
      handL: [-96, -252], handR: [96, -252] };
    default: return base; // stand
  }
}

function Legs({ mode, pants, t, phase, bodyY }) {
  const shoe = "#2b2f3a";
  const leg = (x1, y1, x2, y2, key) => (
    <g key={key}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={pants} strokeWidth={36} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={OUTLINE} strokeWidth={36} strokeLinecap="round" opacity={0} />
      <ellipse cx={x2 + 6} cy={y2 + 4} rx={27} ry={14} fill={shoe} stroke={OUTLINE} strokeWidth={5} />
    </g>
  );
  const hipY = -86 + bodyY;
  if (mode === "sit") {
    return (<g>
      <rect x={-88} y={-168} width={176} height={132} rx={20} fill="#a5764a" stroke={OUTLINE} strokeWidth={5} />
      <rect x={-80} y={-42} width={160} height={22} rx={10} fill="#8a6a45" stroke={OUTLINE} strokeWidth={5} />
      <path d="M -64 -20 L -64 0 M 64 -20 L 64 0" stroke="#6e5136" strokeWidth={13} strokeLinecap="round" />
      <path d={`M -32 ${hipY} L -58 -34 L -54 -12`} fill="none" stroke={pants} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M 32 ${hipY} L 58 -34 L 54 -12`} fill="none" stroke={pants} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={-46} cy={-6} rx={27} ry={14} fill={shoe} stroke={OUTLINE} strokeWidth={5} />
      <ellipse cx={62} cy={-6} rx={27} ry={14} fill={shoe} stroke={OUTLINE} strokeWidth={5} />
    </g>);
  }
  if (mode === "run") {
    const a = Math.sin(t * 9 + phase);
    return <g>{leg(-26, hipY, -26 + a * 58, -16 - Math.max(0, a) * 26, "l")}{leg(26, hipY, 26 - a * 58, -16 - Math.max(0, -a) * 26, "r")}</g>;
  }
  if (mode === "climb") {
    const a = Math.sin(t * 3.4 + phase);
    return <g>{leg(-28, hipY, -58, -30 + a * 18, "l")}{leg(28, hipY, 58, -30 - a * 18, "r")}</g>;
  }
  if (mode === "crouch") {
    return <g>{leg(-30, hipY, -64, -14, "l")}{leg(30, hipY, 64, -14, "r")}</g>;
  }
  return <g>{leg(-28, hipY, -34, -14, "l")}{leg(28, hipY, 34, -14, "r")}</g>;
}

function Arm({ side, hand, torso, skin, glove, bodyY }) {
  const shoulder = [side * 54, -168 + bodyY];
  const elbow = [(shoulder[0] + hand[0]) / 2 + side * 16, (shoulder[1] + hand[1]) / 2 + 20];
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M ${shoulder[0]} ${shoulder[1]} Q ${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`}
        stroke={OUTLINE} strokeWidth={40} />
      <path d={`M ${shoulder[0]} ${shoulder[1]} Q ${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`}
        stroke={torso} strokeWidth={30} />
      <circle cx={hand[0]} cy={hand[1]} r={19} fill={glove ? "#5bb8d9" : skin} stroke={OUTLINE} strokeWidth={5.5} />
    </g>
  );
}

function TorsoDetails({ role, style }) {
  const o = { stroke: OUTLINE, strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" };
  const badgeStar = <polygon points={starPoints(34, -142, 15)} fill="#f2c230" {...o} strokeWidth={4} />;
  switch (role) {
    case "detective": return (<g {...o}>
      <path d="M -30 -186 L 0 -138 L 30 -186 L 16 -190 L 0 -164 L -16 -190 Z" fill="#f7f3e8" />
      <path d="M 0 -166 L -9 -146 L 0 -108 L 9 -146 Z" fill="#c0392b" />
      <path d="M -52 -96 L 52 -96 L 52 -76 L -52 -76 Z" fill="#5d4630" />
      <rect x={-14} y={-94} width={28} height={16} rx={4} fill="#f2c230" />
      {badgeStar}</g>);
    case "officer": case "guard": return (<g {...o}>
      <path d="M -26 -186 L 0 -152 L 26 -186 L 12 -190 L 0 -170 L -12 -190 Z" fill="#f7f3e8" />
      <rect x={-46} y={-138} width={30} height={24} rx={6} fill="none" strokeWidth={4.5} />
      <path d="M -52 -94 L 52 -94 L 52 -74 L -52 -74 Z" fill="#1c2438" />
      <rect x={-13} y={-92} width={26} height={15} rx={4} fill="#f2c230" />
      {badgeStar}</g>);
    case "suspect": return (<g {...o}>
      <path d="M -14 -184 L -10 -148 M 14 -184 L 10 -148" fill="none" stroke="#e8e6df" strokeWidth={6} />
      <path d="M -34 -112 L 34 -112 L 26 -78 L -26 -78 Z" fill="#232936" /></g>);
    case "judge": return (<g {...o}>
      <path d="M -34 -188 L 0 -128 L 34 -188 L 18 -192 L 0 -156 L -18 -192 Z" fill="#f7f3e8" />
      <path d="M -52 -188 L -34 -188 L 0 -128 L -8 -76 L -50 -76 Z" fill="#17171f" strokeWidth={4} />
      <path d="M 52 -188 L 34 -188 L 0 -128 L 8 -76 L 50 -76 Z" fill="#17171f" strokeWidth={4} />
      <circle cx={0} cy={-118} r={9} fill="#f2c230" /></g>);
    case "lawyer": return (<g {...o}>
      <path d="M -30 -186 L 0 -134 L 30 -186 L 15 -190 L 0 -160 L -15 -190 Z" fill="#f7f3e8" />
      <path d="M 0 -162 L -9 -142 L 0 -102 L 9 -142 Z" fill="#2b4c9b" />
      <rect x={26} y={-150} width={20} height={14} rx={3} fill="#ffffff" transform="rotate(8 36 -143)" /></g>);
    case "reporter": return (<g {...o}>
      <path d="M -52 -188 L -16 -188 L -16 -76 L -52 -76 Z" fill="#c75b1d" strokeWidth={4} />
      <path d="M 52 -188 L 16 -188 L 16 -76 L 52 -76 Z" fill="#c75b1d" strokeWidth={4} />
      <rect x={-46} y={-128} width={26} height={22} rx={5} fill="#e8a13d" />
      <rect x={20} y={-128} width={26} height={22} rx={5} fill="#e8a13d" />
      <path d="M -12 -188 L 0 -150 L 12 -188" fill="none" stroke="#e02b2b" strokeWidth={7} />
      <rect x={-13} y={-150} width={26} height={34} rx={5} fill="#ffffff" />
      <path d="M -7 -138 L 7 -138 M -7 -128 L 7 -128" stroke="#8aa3b8" strokeWidth={4} /></g>);
    case "forensic": return (<g {...o}>
      <path d="M 0 -188 L 0 -76" stroke="#b9c9d4" strokeWidth={7} />
      <path d="M -30 -186 L 0 -156 L 30 -186" fill="none" stroke="#2b8fd9" strokeWidth={8} />
      <rect x={-48} y={-120} width={28} height={24} rx={6} fill="#dfe7ec" />
      <polygon points={starPoints(34, -142, 13)} fill="#2b8fd9" strokeWidth={4} /></g>);
    case "dispatcher": return (<g {...o}>
      <path d="M -24 -188 L 0 -158 L 24 -188 L 12 -192 L 0 -174 L -12 -192 Z" fill="#1f5a58" />
      <path d="M -12 -186 L 0 -146 L 12 -186" fill="none" stroke="#e02b2b" strokeWidth={6} />
      <rect x={-14} y={-146} width={28} height={36} rx={5} fill="#ffffff" />
      <circle cx={0} cy={-134} r={7} fill="#2b7a78" strokeWidth={3.5} />
      <path d="M -8 -120 L 8 -120" stroke="#8aa3b8" strokeWidth={4} /></g>);
    case "attendant": return (<g {...o}>
      <path d="M -26 -186 L 0 -148 L 26 -186 L 13 -190 L 0 -164 L -13 -190 Z" fill="#f7f3e8" />
      <path d="M -18 -178 Q 0 -162 18 -178 L 8 -146 L -4 -160 L -14 -142 Z" fill="#e02b2b" />
      <path d="M 22 -138 Q 38 -148 48 -138 Q 36 -130 22 -138 Z" fill="#f2c230" strokeWidth={4} /></g>);
    case "driver": return (<g {...o}>
      <path d="M 0 -188 L 0 -76" stroke="#2c3a2e" strokeWidth={7} />
      <path d="M -52 -150 L 52 -150" stroke="#ffd23d" strokeWidth={9} />
      <rect x={-46} y={-124} width={26} height={22} rx={5} fill="#3d5a3a" /></g>);
    case "survivor": return (<g {...o}>
      <path d="M -56 -192 Q 0 -168 56 -192 L 52 -96 Q 0 -78 -52 -96 Z" fill="#b5522f" />
      <path d="M -54 -160 Q 0 -140 54 -160 M -53 -128 Q 0 -110 53 -128" fill="none" stroke="#e8a13d" strokeWidth={9} />
      <path d="M -40 -92 L -40 -76 M -14 -86 L -14 -70 M 14 -86 L 14 -70 M 40 -92 L 40 -76" stroke="#8a3d20" strokeWidth={6} /></g>);
    case "family": return (<g {...o}>
      <path d="M -28 -186 L 0 -150 L 28 -186" fill="none" stroke="#f7e3c3" strokeWidth={10} />
      <path d="M 34 -110 C 16 -128 22 -148 34 -138 C 46 -148 52 -128 34 -110 Z" fill="#e02b2b" strokeWidth={4} />
      <circle cx={0} cy={-128} r={6} fill="#f2c230" strokeWidth={3.5} />
      <circle cx={0} cy={-104} r={6} fill="#f2c230" strokeWidth={3.5} /></g>);
    case "witness": return (<g {...o}>
      <path d="M -34 -190 Q 0 -172 34 -190 L 30 -162 Q 0 -148 -30 -162 Z" fill="#e2725b" />
      <path d="M 18 -164 L 34 -164 L 30 -118 L 14 -124 Z" fill="#c95b43" /></g>);
    default: return (<g {...o}>
      <path d="M -52 -152 L 52 -152" stroke="#ffffff" strokeWidth={11} opacity={0.85} />
      <circle cx={30} cy={-122} r={10} fill="#ffd23d" strokeWidth={4} /></g>);
  }
}

/* ---------------- main character ---------------- */

/**
 * character: { role, emotion, pose, flip, prop } (validated by spec.mjs).
 * t: seconds into the shot; phase: per-character animation offset;
 * seed: story seed (casting); night: flashlight glow etc.
 */
export function ChibiCharacter({ character = {}, t = 0, phase = 0, seed = 1, night = false }) {
  const role = ROLE_STYLES[character.role] ? character.role : "detective";
  const style = ROLE_STYLES[role];
  const emotion = character.emotion || "neutral";
  const pose = character.pose || "stand";
  const rng = rngFrom(hashStr(`${seed}:${role}`));
  const skin = pickSeeded(rng, SKIN_TONES);
  const hair = role === "judge" ? "#8a8f98" : pickSeeded(rng, HAIR_COLORS);
  const hairStyle = role === "attendant" ? 1 : Math.floor(rng() * 5);
  const torso = CIVILIAN_ROLES.has(role) ? pickSeeded(rng, CIVILIAN_COLORS) : style.torso;
  const p = poseFor(pose, t, phase);
  const bob = Math.sin(t * p.bobFreq + phase) * p.bobAmp;
  const prop = character.prop || ROLE_DEFAULT_PROP[role] || (pose === "search" ? "magnifier" : null);
  const propAtHold = pose === "hold" || prop === "map" || prop === "camera" || prop === "notebook";
  const propPos = propAtHold ? [0, (prop === "money-bag" ? -134 : -120) + p.bodyY] : [p.handR[0] + 14, p.handR[1] + (prop === "briefcase" || prop === "kit" || prop === "money-bag" ? 34 : -6)];
  const glove = role === "forensic";

  return (
    <g transform={`${character.flip ? "scale(-1 1) " : ""}translate(0 ${bob.toFixed(1)})`}>
      {pose === "run" && (
        <g stroke="#ffffff" strokeWidth={8} strokeLinecap="round" opacity={0.65}>
          <path d="M -128 -210 L -84 -210" /><path d="M -140 -160 L -88 -160" /><path d="M -124 -112 L -84 -112" />
        </g>
      )}
      {pose === "climb" && (
        <path d="M 0 -520 L 0 -120" stroke="#8a6a45" strokeWidth={11} strokeLinecap="round" strokeDasharray="16 10" />
      )}
      <HairBack style={hairStyle} color={hair} />
      {style.hat === "hood" && <Hat role={role} style={style} hair={hair} />}
      <Legs mode={p.legMode} pants={style.pants} t={t} phase={phase} bodyY={p.bodyY} />
      <g transform={`rotate(${p.lean} 0 ${-86 + p.bodyY})`}>
        <Arm side={-1} hand={[p.handL[0], p.handL[1] + p.bodyY]} torso={torso} skin={skin} glove={glove} bodyY={p.bodyY} />
        {/* torso */}
        <path d={`M -58 ${-188 + p.bodyY} Q 0 ${-202 + p.bodyY} 58 ${-188 + p.bodyY} L 50 ${-76 + p.bodyY} Q 0 ${-64 + p.bodyY} -50 ${-76 + p.bodyY} Z`}
          fill={torso} stroke={OUTLINE} strokeWidth={6.5} strokeLinejoin="round" />
        <g transform={`translate(0 ${p.bodyY})`}>
          <TorsoDetails role={role} style={style} />
        </g>
        {/* head */}
        <g transform={`translate(0 ${p.bodyY + p.headY}) rotate(${p.headTilt} 0 -262)`}>
          <circle cx={-102} cy={-250} r={20} fill={skin} stroke={OUTLINE} strokeWidth={6} />
          <circle cx={102} cy={-250} r={20} fill={skin} stroke={OUTLINE} strokeWidth={6} />
          <ellipse cx={0} cy={-262} rx={104} ry={94} fill={skin} stroke={OUTLINE} strokeWidth={6.5} />
          <Face emotion={emotion} t={t} phase={phase} hair={hair} role={role} lookX={p.lookX} />
          <HairFront style={hairStyle} color={hair} hat={style.hat} />
          {style.hat !== "hood" && <Hat role={role} style={style} hair={hair} />}
          {style.hat === "hood" && (
            <path d="M -104 -258 Q -110 -364 0 -366 Q 110 -364 104 -258 Q 86 -324 0 -328 Q -86 -324 -104 -258 Z"
              fill="#232936" stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />
          )}
        </g>
        {pose !== "hide" && (
          <Arm side={1} hand={[p.handR[0], p.handR[1] + p.bodyY]} torso={torso} skin={skin} glove={glove} bodyY={p.bodyY} />
        )}
        {pose === "hide" && (
          <g>
            <Arm side={1} hand={[p.handR[0], p.handR[1] + p.bodyY]} torso={torso} skin={skin} glove={glove} bodyY={p.bodyY} />
            {/* cardboard hiding box */}
            <g stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round">
              <path d="M -96 -118 L 96 -118 L 84 0 L -84 0 Z" fill="#c99a63" />
              <path d="M -96 -118 L -128 -146 L -20 -146 L -8 -118 Z" fill="#b5854f" />
              <path d="M 96 -118 L 128 -146 L 20 -146 L 8 -118 Z" fill="#b5854f" />
              <text x={0} y={-44} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={54} fill="#8a6238" stroke="none">?</text>
            </g>
          </g>
        )}
        {pose === "type" && (
          <g stroke={OUTLINE} strokeWidth={5.5} strokeLinejoin="round">
            <rect x={-84} y={-92 + p.bodyY} width={168} height={30} rx={10} fill="#37415c" />
            {[-58, -30, -2, 26, 54].map((x) => <rect key={x} x={x} y={-84 + p.bodyY} width={20} height={13} rx={4} fill="#dfe7ec" strokeWidth={3.5} />)}
          </g>
        )}
        {prop && pose !== "hide" && (
          <PropDraw prop={prop} x={propPos[0]} y={propPos[1]} t={t} glow={night || pose === "search"} scale={propAtHold ? 1.05 : 1} />
        )}
        {pose === "search" && (
          <g fill="#ffd23d" stroke={OUTLINE} strokeWidth={3.5}>
            <polygon points={starPoints(150 + Math.sin(t * 1.9 + phase) * 36, -18, 15, 6)} />
            <circle cx={96} cy={-8} r={6} /><circle cx={196} cy={-10} r={5} />
          </g>
        )}
      </g>
    </g>
  );
}
