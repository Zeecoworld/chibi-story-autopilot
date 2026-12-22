// Environments.jsx — flat colourful 2D scenes for the chibi true-crime
// engine: 14 environments, day/sunset/night variants, seeded variation,
// rain + lightning for night storm scenes, signage and story props
// (POLICE / COURT signs, evidence corkboard with red string, vault, bars).
// Pure function of (kind, timeOfDay, seed, shotIndex, t, width, height).
import React from "react";
import { OUTLINE, FONT, hashStr, rngFrom, rangeSeeded, starPoints } from "./theme.js";

export const OUTDOOR = new Set(["street", "house", "forest", "city", "riverbank"]);

const SKIES = {
  day: ["#6fc3ee", "#dff4fd"],
  sunset: ["#7a5aa8", "#f9b26b"],
  night: ["#101736", "#2b3a6b"],
};
const GROUND = {
  "police-station": "#b9c9d4", courtroom: "#a5764a", street: "#5d6675", house: "#69a84f",
  forest: "#3f7d44", airport: "#d9dee6", "corkboard-office": "#8a6a45", prison: "#7d8590",
  bank: "#cfd8e3", hospital: "#cfe8e2", school: "#c9a86a", city: "#565f6e",
  riverbank: "#e8d29a", plane: "#8fa3bf",
};

export function envPalette(kind, timeOfDay = "day") {
  const [skyTop, skyBottom] = SKIES[timeOfDay] || SKIES.day;
  return {
    skyTop, skyBottom,
    ground: GROUND[kind] || "#69a84f",
    wall: timeOfDay === "night" ? "#4a5878" : "#f2e8d5",
    fog: skyBottom,
  };
}

/** Deterministic lightning flash strength 0..1 at time t. */
export function lightningOpacity(t, seed = 1) {
  const phase = (t * 0.42 + (Math.abs(seed) % 10) / 10) % 1;
  if (phase < 0.025) return 0.55;
  if (phase > 0.055 && phase < 0.085) return 0.35;
  return 0;
}

export function RainOverlay({ t = 0, width = 720, height = 1280, seed = 1, intensity = 1 }) {
  const rng = rngFrom(hashStr(`rain:${seed}`));
  const drops = Array.from({ length: Math.round(90 * intensity) }, () => [rng() * (width + 160) - 80, rng() * (height + 160), 26 + rng() * 30]);
  return (
    <g stroke="#bfe3f7" strokeWidth={3.5} strokeLinecap="round" opacity={0.55}>
      {drops.map(([x, y0, len], i) => {
        const y = ((y0 + t * 640) % (height + 160)) - 80;
        return <line key={i} x1={x} y1={y} x2={x - len * 0.28} y2={y + len} />;
      })}
    </g>
  );
}

export function LightningBolt({ x, y, scale = 1, opacity = 1 }) {
  return (
    <polygon
      points="0,0 -34,86 -6,86 -44,190 44,66 12,66 40,0"
      transform={`translate(${x} ${y}) scale(${scale})`}
      fill="#fff6a3" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" opacity={opacity}
    />
  );
}

/* ---------- shared bits ---------- */

const O = { stroke: OUTLINE, strokeLinejoin: "round", strokeLinecap: "round" };

function Sky({ c }) {
  const { W, H, time, rng, t, gid } = c;
  const [top, bottom] = SKIES[time] || SKIES.day;
  const stars = time === "night"
    ? Array.from({ length: 46 }, () => [rng() * W, rng() * H * 0.5, 1.6 + rng() * 2.6]) : [];
  const clouds = Array.from({ length: 4 }, (_, i) => [
    ((rng() * W + t * (9 + i * 4)) % (W + 260)) - 130, H * (0.07 + rng() * 0.16), 0.75 + rng() * 0.7,
  ]);
  return (
    <g>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} /><stop offset="100%" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill={`url(#${gid})`} />
      {stars.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" opacity={0.85} />)}
      {time === "day" && (
        <g {...O} strokeWidth={5}>
          <circle cx={W * 0.84} cy={H * 0.11} r={44 * c.u + 12} fill="#ffd23d" />
          <circle cx={W * 0.84 - 14} cy={H * 0.11 - 12} r={10} fill="#ffe98a" stroke="none" />
        </g>
      )}
      {time === "sunset" && <circle cx={W * 0.8} cy={H * 0.34} r={58 * c.u + 14} fill="#ff8a4b" stroke={OUTLINE} strokeWidth={5} />}
      {time === "night" && (
        <g>
          <circle cx={W * 0.84} cy={H * 0.11} r={40 * c.u + 10} fill="#f7f3d8" stroke={OUTLINE} strokeWidth={5} />
          <circle cx={W * 0.84 + 18} cy={H * 0.11 - 8} r={34 * c.u + 8} fill={top} opacity={0.92} />
        </g>
      )}
      {clouds.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s * c.u + 0.3})`} fill={time === "night" ? "#39477a" : "#ffffff"} opacity={time === "night" ? 0.8 : 0.95}>
          <ellipse cx={0} cy={0} rx={58} ry={27} /><ellipse cx={-38} cy={9} rx={38} ry={20} /><ellipse cx={40} cy={9} rx={42} ry={21} />
        </g>
      ))}
    </g>
  );
}

function Sign({ x, y, w, text, fill = "#fdf6e0", color = "#1d2547", u = 1, fontSize }) {
  const fs = fontSize || Math.min(52 * u + 14, (w * 0.92) / (text.length * 0.76));
  const h = fs * 1.65;
  return (
    <g {...O} strokeWidth={6}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={fill} />
      <text x={x} y={y + fs * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={900}
        fontSize={fs} fill={color} stroke="none" letterSpacing="1">{text}</text>
    </g>
  );
}

function WindowPane({ x, y, w, h, lit, time, blinds = false }) {
  const fill = lit ? "#ffe98a" : time === "night" ? "#22305c" : time === "sunset" ? "#f9c784" : "#bfe6f7";
  return (
    <g {...O} strokeWidth={5}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={fill} />
      <path d={`M ${x + w / 2} ${y} L ${x + w / 2} ${y + h} M ${x} ${y + h / 2} L ${x + w} ${y + h / 2}`} strokeWidth={4} />
      {blinds && [0.18, 0.36, 0.54, 0.72].map((f) => (
        <line key={f} x1={x + 4} y1={y + h * f} x2={x + w - 4} y2={y + h * f} stroke="#8aa3b8" strokeWidth={5} />
      ))}
    </g>
  );
}

function Pine({ x, y, s, color = "#2e7d46" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...O} strokeWidth={5}>
      <rect x={-9} y={-34} width={18} height={38} fill="#6e5136" />
      <polygon points="0,-210 -58,-96 58,-96" fill={color} />
      <polygon points="0,-168 -68,-48 68,-48" fill={color} />
      <polygon points="0,-118 -76,4 76,4" fill={color} />
    </g>
  );
}

function RoundTree({ x, y, s, color = "#4da35a" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...O} strokeWidth={5}>
      <path d="M -10 0 L -6 -84 L 6 -84 L 10 0 Z" fill="#6e5136" />
      <circle cx={0} cy={-128} r={62} fill={color} />
      <circle cx={-46} cy={-92} r={40} fill={color} />
      <circle cx={46} cy={-92} r={40} fill={color} />
      <circle cx={-22} cy={-140} r={9} fill="#e02b2b" strokeWidth={3.5} />
      <circle cx={28} cy={-112} r={9} fill="#e02b2b" strokeWidth={3.5} />
    </g>
  );
}

function Lamp({ x, y, s, time }) {
  const on = time !== "day";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...O} strokeWidth={5}>
      {on && <circle cx={0} cy={-196} r={52} fill="#ffe98a" opacity={0.32} stroke="none" />}
      <path d="M 0 0 L 0 -188" stroke="#2b3550" strokeWidth={11} />
      <circle cx={0} cy={-200} r={21} fill={on ? "#ffe98a" : "#dfe7ec"} />
      <path d="M -26 -214 Q 0 -238 26 -214" fill="none" stroke="#2b3550" strokeWidth={9} />
    </g>
  );
}

function Building({ x, baseY, w, h, color, rng, time, cols = 3 }) {
  const rows = Math.max(2, Math.floor(h / 92));
  const wins = [];
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    wins.push([x + 16 + col * ((w - 32) / cols), baseY - h + 26 + r * ((h - 52) / rows), rng() > 0.45]);
  }
  return (
    <g {...O} strokeWidth={5.5}>
      <rect x={x} y={baseY - h} width={w} height={h} rx={8} fill={color} />
      <rect x={x - 7} y={baseY - h - 16} width={w + 14} height={20} rx={8} fill="#37415c" />
      {wins.map(([wx, wy, lit], i) => (
        <rect key={i} x={wx} y={wy} width={(w - 32) / cols - 14} height={42}
          fill={lit && time !== "day" ? "#ffe98a" : time === "night" ? "#22305c" : "#bfe6f7"} strokeWidth={4} rx={5} />
      ))}
    </g>
  );
}

function Car({ x, y, s, color = "#e02b2b", taxi = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...O} strokeWidth={5.5}>
      <path d="M -118 -34 Q -112 -66 -70 -70 L -38 -108 Q -30 -118 -12 -118 L 44 -118 Q 60 -118 72 -104 L 96 -72 Q 122 -66 120 -34 L 116 -16 L -112 -16 Z" fill={color} />
      <path d="M -30 -106 L 2 -106 L 2 -74 L -52 -74 Z M 14 -106 L 42 -106 L 64 -74 L 14 -74 Z" fill="#bfe6f7" strokeWidth={4.5} />
      {taxi && <g><rect x={-24} y={-142} width={52} height={26} rx={7} fill="#ffd23d" />
        <text x={2} y={-122} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={19} fill="#1d2547" stroke="none">TAXI</text></g>}
      <circle cx={-68} cy={-14} r={24} fill="#232936" /><circle cx={-68} cy={-14} r={10} fill="#dfe7ec" strokeWidth={4} />
      <circle cx={70} cy={-14} r={24} fill="#232936" /><circle cx={70} cy={-14} r={10} fill="#dfe7ec" strokeWidth={4} />
      <circle cx={112} cy={-48} r={9} fill="#ffe98a" strokeWidth={4} />
    </g>
  );
}

function PlaneShape({ x, y, s, flip = false, bob = 0 }) {
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s})`} {...O} strokeWidth={5.5}>
      <path d="M -150 -18 L -196 -78 L -158 -82 L -112 -30 Z" fill="#2b6fe0" />
      <path d="M -196 8 L -150 8 L -128 44 L -168 44 Z" fill="#2b6fe0" />
      <path d="M -168 -26 Q 60 -44 168 -18 Q 196 -10 188 8 Q 178 26 120 28 L -150 28 Q -182 22 -180 0 Q -180 -20 -168 -26 Z" fill="#ffffff" />
      <path d="M -176 12 L 186 6 L 182 18 Q 60 30 -150 28 Q -172 24 -176 12 Z" fill="#2b6fe0" strokeWidth={4} />
      <path d="M 6 22 L -44 92 L -6 96 L 52 26 Z" fill="#2b6fe0" />
      {[-118, -78, -38, 2, 42, 82, 118].map((wx) => (
        <circle key={wx} cx={wx} cy={-6} r={12} fill="#a8dcf0" strokeWidth={4} />
      ))}
      <path d="M 146 -20 Q 172 -16 182 -4 L 142 -2 Z" fill="#a8dcf0" strokeWidth={4} />
    </g>
  );
}

function Corkboard({ x, y, w, h, rng, big = false }) {
  const s = Math.max(0.68, Math.min(1.15, h / 520)); // card scale
  const cards = [];
  const n = big ? 7 : 5;
  for (let i = 0; i < n; i++) {
    cards.push([x + 26 + rng() * Math.max(40, w - 130 * s - 40), y + 24 + rng() * Math.max(30, h - 130 * s - 36), rng() * 14 - 7]);
  }
  const centre = [x + w / 2, y + h / 2];
  return (
    <g {...O} strokeWidth={6}>
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#c99a63" />
      <rect x={x + 14} y={y + 14} width={w - 28} height={h - 28} rx={9} fill="#d9b07c" strokeWidth={4} />
      {cards.map(([cx, cy], i) => (
        <line key={`s${i}`} x1={cx + 40} y1={cy + 6} x2={centre[0]} y2={centre[1] - 30} stroke="#e02b2b" strokeWidth={4} />
      ))}
      {cards.map(([cx, cy, rot], i) => (
        <g key={i} transform={`translate(${cx} ${cy}) rotate(${rot} ${40 * s} ${48 * s}) scale(${s}) translate(${-cx} ${-cy})`}>
          <rect x={cx} y={cy} width={80} height={96} rx={7} fill="#fdf6e0" strokeWidth={4.5} />
          {i % 3 === 2 ? (
            <g><rect x={cx + 10} y={cy + 12} width={60} height={46} fill="#ffe98a" strokeWidth={3.5} />
              <path d={`M ${cx + 18} ${cy + 72} L ${cx + 62} ${cy + 72} M ${cx + 18} ${cy + 84} L ${cx + 48} ${cy + 84}`} stroke="#8aa3b8" strokeWidth={4.5} /></g>
          ) : (
            <g><circle cx={cx + 40} cy={cy + 36} r={19} fill="#9fb2c8" strokeWidth={4} />
              <path d={`M ${cx + 14} ${cy + 82} Q ${cx + 40} ${cy + 56} ${cx + 66} ${cy + 82}`} fill="#5d6b7a" strokeWidth={4} /></g>
          )}
          <circle cx={cx + 40} cy={cy + 6} r={7} fill="#e02b2b" strokeWidth={3.5} />
        </g>
      ))}
      <g transform={`translate(${centre[0]} ${centre[1]}) rotate(-3) scale(${s}) translate(${-centre[0]} ${-centre[1]})`}>
        <rect x={centre[0] - 56} y={centre[1] - 68} width={112} height={128} rx={8} fill="#ffffff" strokeWidth={5} />
        <text x={centre[0]} y={centre[1] + 34} textAnchor="middle" fontFamily={FONT} fontWeight={900}
          fontSize={92} fill="#e02b2b" stroke="none">?</text>
        <circle cx={centre[0]} cy={centre[1] - 62} r={8} fill="#e02b2b" strokeWidth={3.5} />
      </g>
    </g>
  );
}

function EvidenceMarkers({ c, count = 3 }) {
  const { W, H, rng } = c;
  return (
    <g {...O} strokeWidth={4.5}>
      {Array.from({ length: count }, (_, i) => {
        const x = W * (0.14 + rng() * 0.72), y = H * (0.84 + rng() * 0.09), s = 0.8 + rng() * 0.5;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <polygon points="0,-44 -30,8 30,8" fill="#ffd23d" />
            <text x={0} y={-2} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill="#1d2547" stroke="none">{i + 1}</text>
          </g>
        );
      })}
    </g>
  );
}

function PoliceTape({ c, y }) {
  const { W } = c;
  return (
    <g transform={`rotate(-2 ${W / 2} ${y})`}>
      <rect x={-30} y={y} width={W + 60} height={34} fill="#ffd23d" stroke={OUTLINE} strokeWidth={5} />
      {Array.from({ length: 5 }, (_, i) => (
        <text key={i} x={30 + i * (W / 4.4)} y={y + 25} fontFamily={FONT} fontWeight={900} fontSize={21}
          fill="#1d2547">POLICE LINE</text>
      ))}
    </g>
  );
}

function Interior({ c, wall, floor }) {
  const { W, H, groundY } = c;
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill={wall} />
      <rect x={0} y={groundY} width={W} height={H - groundY} fill={floor} />
      <path d={`M 0 ${groundY} L ${W} ${groundY}`} stroke={OUTLINE} strokeWidth={6} />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={(W / 6) * i + W * 0.04} y1={H} x2={(W / 6) * i + W * 0.1} y2={groundY}
          stroke={OUTLINE} strokeWidth={3.5} opacity={0.16} />
      ))}
    </g>
  );
}

function Clock({ x, y, r, t }) {
  const a = (t * 0.5) % (Math.PI * 2);
  return (
    <g {...O} strokeWidth={5}>
      <circle cx={x} cy={y} r={r} fill="#ffffff" />
      <path d={`M ${x} ${y} L ${x + Math.sin(a) * r * 0.62} ${y - Math.cos(a) * r * 0.62} M ${x} ${y} L ${x + r * 0.4} ${y + r * 0.3}`}
        strokeWidth={6} fill="none" />
      <circle cx={x} cy={y} r={5} fill="#e02b2b" strokeWidth={3} />
    </g>
  );
}

/* ---------- the 14 scenes ---------- */

function ScenePoliceStation(c) {
  const { W, H, groundY, rng, time, t } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#3d4a70" : "#d7e6f2"} floor="#9fb2c8" />
    <Sign x={W / 2} y={H * 0.15} w={W * 0.56} text="POLICE" fill="#2b4c9b" color="#ffffff" u={c.u} />
    <polygon points={starPoints(W * 0.13, H * 0.15, 34 * c.u + 12)} fill="#f2c230" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
    <Clock x={W * 0.87} y={H * 0.15} r={36 * c.u + 12} t={t} />
    <WindowPane x={W * 0.05} y={H * 0.24} w={W * 0.24} h={H * 0.2} time={time} blinds />
    <Corkboard x={W * 0.62} y={H * 0.23} w={W * 0.34} h={H * 0.24} rng={rng} />
    {/* wanted poster */}
    <g {...O} strokeWidth={5} transform={`rotate(-3 ${W * 0.17} ${H * 0.58})`}>
      <rect x={W * 0.06} y={H * 0.48} width={W * 0.22} height={H * 0.17} rx={8} fill="#fdf6e0" />
      <text x={W * 0.17} y={H * 0.53} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={19 * c.u + 8} fill="#c0392b" stroke="none">WANTED</text>
      <circle cx={W * 0.17} cy={H * 0.585} r={30 * c.u + 10} fill="#9fb2c8" />
      <text x={W * 0.17} y={H * 0.6} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44 * c.u + 14} fill="#1d2547" stroke="none">?</text>
    </g>
    {/* front desk */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.3} y={groundY - H * 0.07} width={W * 0.62} height={H * 0.1} rx={12} fill="#5d7ea6" />
      <rect x={W * 0.27} y={groundY - H * 0.085} width={W * 0.68} height={H * 0.028} rx={10} fill="#37415c" />
      <polygon points={starPoints(W * 0.61, groundY - H * 0.02, 24 * c.u + 8)} fill="#f2c230" strokeWidth={4} />
      <rect x={W * 0.78} y={groundY - H * 0.14} width={W * 0.09} height={H * 0.055} rx={7} fill="#232936" />
      <rect x={W * 0.79} y={groundY - H * 0.133} width={W * 0.07} height={H * 0.04} rx={5} fill="#a8dcf0" strokeWidth={4} />
    </g>
  </g>);
}

function SceneCourtroom(c) {
  const { W, H, groundY, time } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#4a3d33" : "#e8d5b5"} floor="#8a6238" />
    {[0.08, 0.3, 0.52, 0.74].map((f) => (
      <rect key={f} x={W * f} y={H * 0.2} width={W * 0.16} height={H * 0.5} fill={time === "night" ? "#3d322a" : "#d9bd8f"} opacity={0.7} />
    ))}
    <Sign x={W / 2} y={H * 0.14} w={W * 0.5} text="COURT" fill="#5d4630" color="#f7e3c3" u={c.u} />
    {/* scales of justice */}
    <g {...O} strokeWidth={6} transform={`translate(${W / 2} ${H * 0.24}) scale(${c.u + 0.35})`}>
      <path d="M 0 -52 L 0 42 M -72 -34 L 72 -34" fill="none" stroke="#8a6a45" strokeWidth={10} />
      <circle cx={0} cy={-60} r={13} fill="#f2c230" />
      <path d="M -72 -34 L -96 14 M -72 -34 L -48 14 M 72 -34 L 48 14 M 72 -34 L 96 14" fill="none" stroke="#8a6a45" strokeWidth={5} />
      <path d="M -104 14 Q -72 44 -40 14 Z" fill="#f2c230" />
      <path d="M 40 14 Q 72 44 104 14 Z" fill="#f2c230" />
      <rect x={-34} y={42} width={68} height={15} rx={7} fill="#5d4630" />
    </g>
    {/* flags */}
    {[0.09, 0.91].map((f, i) => (
      <g key={f} {...O} strokeWidth={5}>
        <path d={`M ${W * f} ${H * 0.2} L ${W * f} ${groundY}`} stroke="#5d4630" strokeWidth={9} />
        <path d={`M ${W * f} ${H * 0.21} L ${W * f + (i ? -1 : 1) * W * 0.13} ${H * 0.25} L ${W * f} ${H * 0.3} Z`}
          fill={i ? "#2b4c9b" : "#c0392b"} />
      </g>
    ))}
    {/* judge bench + railing */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.2} y={groundY - H * 0.16} width={W * 0.6} height={H * 0.16} rx={12} fill="#6e5136" />
      <rect x={W * 0.17} y={groundY - H * 0.185} width={W * 0.66} height={H * 0.032} rx={10} fill="#4a3520" />
      {[0.3, 0.42, 0.54, 0.66].map((f) => (
        <rect key={f} x={W * f} y={groundY - H * 0.13} width={W * 0.07} height={H * 0.1} rx={8} fill="#8a6238" strokeWidth={4.5} />
      ))}
      <path d={`M ${W * 0.04} ${groundY + H * 0.045} L ${W * 0.96} ${groundY + H * 0.045}`} stroke="#5d4630" strokeWidth={13} />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={W * (0.08 + i * 0.105)} y1={groundY + H * 0.045} x2={W * (0.08 + i * 0.105)} y2={groundY + H * 0.11}
          stroke="#5d4630" strokeWidth={9} />
      ))}
    </g>
  </g>);
}

function SceneStreet(c) {
  const { W, H, groundY, rng, time, mood } = c;
  const shops = ["#f2b8c6", "#a8dcf0", "#f9d976", "#b5e0b8"];
  return (<g>
    <Sky c={c} />
    {shops.map((color, i) => (
      <Building key={i} x={W * (0.02 + i * 0.25)} baseY={groundY} w={W * 0.23}
        h={H * rangeSeeded(rng, 0.34, 0.46)} color={color} rng={rng} time={time} cols={2} />
    ))}
    {/* shop awnings */}
    {[0.06, 0.56].map((f, i) => (
      <g key={f} {...O} strokeWidth={5}>
        <path d={`M ${W * f} ${groundY - H * 0.13} L ${W * (f + 0.3)} ${groundY - H * 0.13} L ${W * (f + 0.27)} ${groundY - H * 0.085} L ${W * (f + 0.03)} ${groundY - H * 0.085} Z`}
          fill={i ? "#2b8fd9" : "#e02b2b"} />
        <rect x={W * (f + 0.04)} y={groundY - H * 0.085} width={W * 0.22} height={H * 0.085} fill={time === "night" ? "#ffe98a" : "#bfe6f7"} />
      </g>
    ))}
    <rect x={0} y={groundY} width={W} height={H - groundY} fill="#8d99a8" />
    <rect x={0} y={groundY + H * 0.07} width={W} height={H - groundY - H * 0.07} fill="#4c5563" />
    {Array.from({ length: 6 }, (_, i) => (
      <rect key={i} x={W * (0.04 + i * 0.17)} y={groundY + H * 0.145} width={W * 0.09} height={10} rx={5} fill="#ffd23d" />
    ))}
    <Car x={W * 0.82} y={groundY + H * 0.055} s={c.u * 0.85 + 0.25} color="#2b6fe0" />
    <Lamp x={W * 0.07} y={groundY + H * 0.06} s={c.u + 0.3} time={time} />
    {/* traffic light */}
    <g {...O} strokeWidth={5} transform={`translate(${W * 0.93} ${groundY + H * 0.06}) scale(${c.u + 0.3})`}>
      <path d="M 0 0 L 0 -210" stroke="#2b3550" strokeWidth={11} />
      <rect x={-24} y={-292} width={48} height={96} rx={14} fill="#232936" />
      <circle cx={0} cy={-266} r={14} fill="#e02b2b" strokeWidth={4} />
      <circle cx={0} cy={-232} r={14} fill="#5d4630" strokeWidth={4} />
      <circle cx={0} cy={-198} r={14} fill="#2e7d46" strokeWidth={4} />
    </g>
    {mood === "tense" && <PoliceTape c={c} y={groundY - H * 0.02} />}
  </g>);
}

function SceneHouse(c) {
  const { W, H, groundY, time, rng } = c;
  const lit = time !== "day";
  return (<g>
    <Sky c={c} />
    <rect x={0} y={groundY} width={W} height={H - groundY} fill={time === "night" ? "#2e5d3a" : "#69a84f"} />
    <RoundTree x={W * 0.9} y={groundY + H * 0.02} s={c.u + 0.55} color={time === "night" ? "#2e6b3e" : "#4da35a"} />
    <RoundTree x={W * 0.06} y={groundY + H * 0.03} s={c.u * 0.8 + 0.35} color={time === "night" ? "#2e6b3e" : "#57b368"} />
    {/* house */}
    <g {...O} strokeWidth={6.5}>
      <rect x={W * 0.18} y={H * 0.42} width={W * 0.56} height={groundY - H * 0.42} rx={10} fill={time === "night" ? "#8d99b8" : "#fdf0d8"} />
      <polygon points={`${W * 0.12},${H * 0.44} ${W * 0.46},${H * 0.24} ${W * 0.8},${H * 0.44}`} fill="#c0392b" />
      <rect x={W * 0.62} y={H * 0.27} width={W * 0.07} height={H * 0.1} fill="#a5764a" />
      <circle cx={W * 0.46} cy={H * 0.385} r={30 * c.u + 10} fill={lit ? "#ffe98a" : "#bfe6f7"} />
      <rect x={W * 0.4} y={H * 0.58} width={W * 0.13} height={groundY - H * 0.58} rx={10} fill="#6e5136" />
      <circle cx={W * 0.505} cy={H * 0.7} r={8} fill="#f2c230" strokeWidth={4} />
      <rect x={W * 0.36} y={H * 0.53} width={W * 0.21} height={H * 0.03} rx={9} fill="#96281b" />
    </g>
    <WindowPane x={W * 0.22} y={H * 0.5} w={W * 0.13} h={H * 0.13} lit={lit} time={time} />
    <WindowPane x={W * 0.58} y={H * 0.5} w={W * 0.13} h={H * 0.13} lit={lit && rng() > 0.4} time={time} />
    {/* path + fence + mailbox */}
    <polygon points={`${W * 0.42},${groundY} ${W * 0.52},${groundY} ${W * 0.6},${H} ${W * 0.34},${H}`} fill="#d9c9a8" />
    <g {...O} strokeWidth={4.5} fill="#fdf6e0">
      {Array.from({ length: 5 }, (_, i) => (
        <path key={`l${i}`} d={`M ${W * (0.03 + i * 0.075)} ${groundY + H * 0.075} L ${W * (0.03 + i * 0.075)} ${groundY + H * 0.01} L ${W * (0.055 + i * 0.075)} ${groundY - H * 0.008} L ${W * (0.08 + i * 0.075)} ${groundY + H * 0.01} L ${W * (0.08 + i * 0.075)} ${groundY + H * 0.075} Z`} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <path key={`r${i}`} d={`M ${W * (0.68 + i * 0.075)} ${groundY + H * 0.075} L ${W * (0.68 + i * 0.075)} ${groundY + H * 0.01} L ${W * (0.705 + i * 0.075)} ${groundY - H * 0.008} L ${W * (0.73 + i * 0.075)} ${groundY + H * 0.01} L ${W * (0.73 + i * 0.075)} ${groundY + H * 0.075} Z`} />
      ))}
    </g>
    <g {...O} strokeWidth={5} transform={`translate(${W * 0.82} ${groundY + H * 0.09}) scale(${c.u + 0.3})`}>
      <path d="M 0 0 L 0 -64" stroke="#6e5136" strokeWidth={10} />
      <path d="M -34 -64 L 30 -64 Q 46 -64 46 -84 Q 46 -104 28 -104 L -34 -104 Z" fill="#2b6fe0" />
      <path d="M 34 -104 L 34 -132 L 52 -124 L 34 -116" fill="#e02b2b" strokeWidth={4} />
    </g>
  </g>);
}

function SceneForest(c) {
  const { W, H, groundY, rng, time, mood } = c;
  const back = Array.from({ length: 8 }, (_, i) => [W * (0.01 + i * 0.14) + rng() * 24, groundY - H * 0.15, 0.95 + rng() * 0.35]);
  const mid = Array.from({ length: 6 }, (_, i) => [W * (-0.02 + i * 0.2) + rng() * 30, groundY + H * 0.015, 1.2 + rng() * 0.4]);
  const dark = time === "night";
  return (<g>
    <Sky c={c} />
    <rect x={0} y={groundY - H * 0.18} width={W} height={H - groundY + H * 0.18} fill={dark ? "#1f4630" : "#57a05e"} />
    {back.map(([x, y, s], i) => <Pine key={`b${i}`} x={x} y={y} s={s * (c.u + 0.25)} color={dark ? "#173d2a" : "#3f8a52"} />)}
    <polygon points={`${W * 0.4},${groundY - H * 0.1} ${W * 0.58},${groundY - H * 0.1} ${W * 0.74},${H} ${W * 0.26},${H}`}
      fill={dark ? "#4a3d2c" : "#c9a86a"} opacity={0.9} />
    {mid.map(([x, y, s], i) => <Pine key={`m${i}`} x={x} y={y} s={s * (c.u + 0.25)} color={dark ? "#1f5236" : "#2e7d46"} />)}
    <rect x={0} y={groundY + H * 0.05} width={W} height={H - groundY - H * 0.05} fill={dark ? "#265238" : "#4c9455"} opacity={0.85} />
    {dark && (
      <g fill="#ffe98a">
        <circle cx={W * 0.16} cy={H * 0.4} r={6} /><circle cx={W * 0.16 + 26} cy={H * 0.4} r={6} />
        <circle cx={W * 0.84} cy={H * 0.34} r={5} /><circle cx={W * 0.84 + 22} cy={H * 0.34} r={5} />
      </g>
    )}
    <g {...O} strokeWidth={4.5}>
      {Array.from({ length: 5 }, (_, i) => {
        const x = W * (0.08 + rng() * 0.84), y = H * (0.86 + rng() * 0.1);
        return <ellipse key={i} cx={x} cy={y} rx={17 + rng() * 15} ry={9 + rng() * 6} fill="#7d8ea3" />;
      })}
      <g transform={`translate(${W * 0.12} ${H * 0.9}) scale(${c.u + 0.3})`}>
        <path d="M -26 0 Q 0 -44 26 0 Z" fill="#e02b2b" />
        <circle cx={-10} cy={-16} r={5} fill="#ffffff" strokeWidth={3} /><circle cx={12} cy={-10} r={4} fill="#ffffff" strokeWidth={3} />
        <rect x={-8} y={0} width={16} height={18} fill="#fdf6e0" />
      </g>
    </g>
    {(mood === "tense" || mood === "dark") && <EvidenceMarkers c={c} count={3} />}
    {mood === "tense" && <PoliceTape c={c} y={groundY - H * 0.04} />}
  </g>);
}

function SceneAirport(c) {
  const { W, H, groundY, time, t } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#46557a" : "#f2e3c9"} floor="#c3ccd8" />
    <Sign x={W / 2} y={H * 0.135} w={W * 0.52} text="AIRPORT" fill="#fdf6e0" u={c.u} />
    {/* big windows with a plane outside */}
    <g {...O} strokeWidth={6}>
      {[0.05, 0.36, 0.67].map((f) => (
        <rect key={f} x={W * f} y={H * 0.19} width={W * 0.28} height={H * 0.3} rx={26}
          fill={time === "night" ? "#22305c" : time === "sunset" ? "#f9c784" : "#bfe6f7"} />
      ))}
    </g>
    <PlaneShape x={W * 0.5} y={H * 0.33} s={(c.u + 0.3) * (W / 720) * 1.15} bob={Math.sin(t * 1.4) * 7} />
    {/* departure board */}
    <g {...O} strokeWidth={5}>
      <rect x={W * 0.06} y={H * 0.54} width={W * 0.34} height={H * 0.16} rx={12} fill="#1c2438" />
      {Array.from({ length: 4 }, (_, i) => (
        <g key={i}>
          <rect x={W * 0.09} y={H * (0.565 + i * 0.032)} width={W * 0.13} height={H * 0.016} rx={5} fill="#7fd4e8" stroke="none" />
          <rect x={W * 0.25} y={H * (0.565 + i * 0.032)} width={W * 0.11} height={H * 0.016} rx={5}
            fill={i === 1 ? "#ff5a4e" : "#ffd23d"} stroke="none" />
        </g>
      ))}
    </g>
    {/* seats + suitcases */}
    <g {...O} strokeWidth={5.5}>
      {[0.52, 0.66, 0.8].map((f) => (
        <g key={f}>
          <rect x={W * f} y={groundY - H * 0.075} width={W * 0.12} height={H * 0.075} rx={14} fill="#e2762b" />
          <rect x={W * f} y={groundY - H * 0.02} width={W * 0.12} height={H * 0.028} rx={10} fill="#c75b1d" />
        </g>
      ))}
      <g transform={`translate(${W * 0.14} ${groundY + H * 0.055}) scale(${c.u + 0.3})`}>
        <rect x={-42} y={-92} width={84} height={92} rx={16} fill="#c95b8f" />
        <path d="M -18 -92 L -18 -128 M 18 -92 L 18 -128 M -18 -128 L 18 -128" fill="none" stroke="#37415c" strokeWidth={9} />
        <path d="M -42 -60 L 42 -60" stroke="#a84372" strokeWidth={8} />
        <circle cx={-26} cy={8} r={11} fill="#232936" /><circle cx={26} cy={8} r={11} fill="#232936" />
      </g>
      <g transform={`translate(${W * 0.3} ${groundY + H * 0.06}) scale(${c.u * 0.8 + 0.25})`}>
        <rect x={-42} y={-92} width={84} height={92} rx={16} fill="#2b8fd9" />
        <path d="M -42 -60 L 42 -60" stroke="#1f6da8" strokeWidth={8} />
        <circle cx={-26} cy={8} r={11} fill="#232936" /><circle cx={26} cy={8} r={11} fill="#232936" />
      </g>
    </g>
  </g>);
}

function SceneCorkboardOffice(c) {
  const { W, H, groundY, rng, time, t } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#3d4460" : "#e6dcc4"} floor="#8a6a45" />
    <Corkboard x={W * 0.07} y={H * 0.14} w={W * 0.86} h={H * 0.44} rng={rng} big />
    <WindowPane x={W * 0.04} y={H * 0.62} w={W * 0.2} h={H * 0.15} time={time} blinds />
    <Clock x={W * 0.9} y={H * 0.66} r={34 * c.u + 12} t={t} />
    {/* desk with lamp + files */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.34} y={groundY - H * 0.055} width={W * 0.6} height={H * 0.085} rx={12} fill="#6e5136" />
      <rect x={W * 0.31} y={groundY - H * 0.078} width={W * 0.66} height={H * 0.028} rx={10} fill="#4a3520" />
      <g transform={`translate(${W * 0.84} ${groundY - H * 0.078}) scale(${c.u + 0.3})`}>
        <path d="M 0 0 L 26 -72" stroke="#37415c" strokeWidth={10} />
        <polygon points="6,-96 52,-80 34,-52 0,-66" fill="#2e7d46" />
        {time !== "day" && <circle cx={26} cy={-58} r={40} fill="#ffe98a" opacity={0.35} stroke="none" />}
        <ellipse cx={0} cy={2} rx={26} ry={9} fill="#37415c" />
      </g>
      <rect x={W * 0.42} y={groundY - H * 0.115} width={Math.min(W * 0.16, 118)} height={H * 0.038} rx={6} fill="#fdf6e0" transform={`rotate(-4 ${W * 0.5} ${groundY - H * 0.1})`} />
      <rect x={W * 0.44} y={groundY - H * 0.128} width={Math.min(W * 0.16, 118)} height={H * 0.038} rx={6} fill="#ffe98a" transform={`rotate(3 ${W * 0.52} ${groundY - H * 0.11})`} />
    </g>
    {/* filing cabinet */}
    <g {...O} strokeWidth={5.5}>
      <rect x={W * 0.05} y={groundY - H * 0.16} width={W * 0.17} height={H * 0.19} rx={10} fill="#7d8ea3" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={W * 0.07} y={groundY - H * (0.145 - i * 0.058)} width={W * 0.13} height={H * 0.045} rx={7} fill="#93a7bd" strokeWidth={4.5} />
          <rect x={W * 0.115} y={groundY - H * (0.132 - i * 0.058)} width={W * 0.04} height={9} rx={4} fill="#37415c" strokeWidth={3.5} />
        </g>
      ))}
    </g>
  </g>);
}

function ScenePrison(c) {
  const { W, H, groundY, time } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#46557a" : "#aab4c2"} floor="#6b7686" />
    {Array.from({ length: 5 }, (_, i) => (
      <line key={i} x1={0} y1={H * (0.16 + i * 0.13)} x2={W} y2={H * (0.16 + i * 0.13)} stroke={OUTLINE} strokeWidth={3.5} opacity={0.14} />
    ))}
    <Sign x={W / 2} y={H * 0.14} w={W * 0.62} text="CELL BLOCK" fill="#37415c" color="#f7e3c3" u={c.u} />
    {/* barred window with light shaft */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.68} y={H * 0.19} width={W * 0.24} height={H * 0.17} rx={12}
        fill={time === "night" ? "#22305c" : "#ffe9a8"} />
      {[0.735, 0.8, 0.865].map((f) => (
        <line key={f} x1={W * f} y1={H * 0.19} x2={W * f} y2={H * 0.36} stroke="#2b3550" strokeWidth={11} />
      ))}
      {time !== "night" && <polygon points={`${W * 0.68},${H * 0.36} ${W * 0.92},${H * 0.36} ${W * 0.78},${groundY} ${W * 0.44},${groundY}`} fill="#ffe98a" opacity={0.22} stroke="none" />}
    </g>
    {/* bunk */}
    <g {...O} strokeWidth={6}>
      <path d={`M ${W * 0.06} ${groundY + H * 0.03} L ${W * 0.06} ${H * 0.46} M ${W * 0.36} ${groundY + H * 0.03} L ${W * 0.36} ${H * 0.46}`} stroke="#37415c" strokeWidth={12} />
      <rect x={W * 0.05} y={H * 0.5} width={W * 0.32} height={H * 0.045} rx={12} fill="#7d8ea3" />
      <rect x={W * 0.05} y={groundY - H * 0.055} width={W * 0.32} height={H * 0.045} rx={12} fill="#7d8ea3" />
      <rect x={W * 0.07} y={H * 0.478} width={W * 0.1} height={H * 0.03} rx={12} fill="#fdf6e0" />
      <rect x={W * 0.07} y={groundY - H * 0.08} width={W * 0.1} height={H * 0.03} rx={12} fill="#fdf6e0" />
      <path d={`M ${W * 0.2} ${H * 0.5} L ${W * 0.37} ${H * 0.5} L ${W * 0.37} ${H * 0.545} L ${W * 0.2} ${H * 0.545} Z`} fill="#5d7ea6" />
    </g>
    {/* cell bars gate, right side */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.56} y={H * 0.42} width={W * 0.4} height={groundY - H * 0.42 + H * 0.03} fill="#2b3550" opacity={0.24} />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={W * (0.59 + i * 0.068)} y1={H * 0.42} x2={W * (0.59 + i * 0.068)} y2={groundY + H * 0.03}
          stroke="#9fb2c8" strokeWidth={13} />
      ))}
      <line x1={W * 0.56} y1={H * 0.42} x2={W * 0.96} y2={H * 0.42} stroke="#9fb2c8" strokeWidth={15} />
      <line x1={W * 0.56} y1={H * 0.62} x2={W * 0.96} y2={H * 0.62} stroke="#9fb2c8" strokeWidth={11} />
      <rect x={W * 0.7} y={H * 0.585} width={W * 0.075} height={H * 0.055} rx={10} fill="#f2c230" />
      <circle cx={W * 0.737} cy={H * 0.608} r={9} fill="#1d2547" strokeWidth={3.5} />
    </g>
  </g>);
}

function SceneBank(c) {
  const { W, H, groundY, time, t } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#46557a" : "#eef0e6"} floor="#b9c9d4" />
    <Sign x={W * 0.36} y={H * 0.14} w={W * 0.46} text="BANK" fill="#1f5a58" color="#f7e3c3" u={c.u} />
    <Clock x={W * 0.72} y={H * 0.14} r={34 * c.u + 12} t={t} />
    {[0.07, 0.3].map((f) => (
      <g key={f} {...O} strokeWidth={6}>
        <rect x={W * f} y={H * 0.2} width={W * 0.09} height={groundY - H * 0.2} fill="#dfe3da" />
        <rect x={W * f - 8} y={H * 0.185} width={W * 0.09 + 16} height={H * 0.03} rx={8} fill="#c9cfc0" />
        <rect x={W * f - 8} y={groundY - H * 0.03} width={W * 0.09 + 16} height={H * 0.03} rx={8} fill="#c9cfc0" />
      </g>
    ))}
    {/* giant vault door */}
    <g {...O} strokeWidth={7}>
      <circle cx={W * 0.72} cy={H * 0.47} r={W * 0.24} fill="#7d8ea3" />
      <circle cx={W * 0.72} cy={H * 0.47} r={W * 0.19} fill="#93a7bd" />
      <circle cx={W * 0.72} cy={H * 0.47} r={W * 0.075} fill="#5d6b7a" />
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3 + t * 0.06;
        return <line key={i} x1={W * 0.72} y1={H * 0.47}
          x2={W * 0.72 + Math.cos(a) * W * 0.13} y2={H * 0.47 + Math.sin(a) * W * 0.13}
          stroke="#37415c" strokeWidth={13} />;
      })}
      <circle cx={W * 0.72} cy={H * 0.47} r={W * 0.035} fill="#f2c230" strokeWidth={5} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <circle key={`b${i}`} cx={W * 0.72 + Math.cos(a) * W * 0.215} cy={H * 0.47 + Math.sin(a) * W * 0.215}
          r={10} fill="#37415c" strokeWidth={4} />;
      })}
    </g>
    {/* counter + money bags */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.04} y={groundY - H * 0.06} width={W * 0.44} height={H * 0.09} rx={12} fill="#5d4630" />
      <rect x={W * 0.02} y={groundY - H * 0.082} width={W * 0.48} height={H * 0.028} rx={10} fill="#3d2c1c" />
      {[0.12, 0.3].map((f, i) => (
        <g key={f} transform={`translate(${W * f} ${groundY - H * 0.115}) scale(${(c.u + 0.3) * (i ? 0.85 : 1)})`}>
          <path d="M -12 -40 L 12 -40 L 6 -24 Q 44 -4 38 26 Q 32 52 0 52 Q -32 52 -38 26 Q -44 -4 -6 -24 Z" fill="#3fae5a" />
          <text x={0} y={26} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={38} fill="#ffffff" stroke="none">$</text>
        </g>
      ))}
    </g>
  </g>);
}

function SceneHospital(c) {
  const { W, H, groundY, time, t } = c;
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#33505e" : "#e2f2ec"} floor="#bfe0d4" />
    <Sign x={W * 0.44} y={H * 0.14} w={W * 0.56} text="HOSPITAL" fill="#ffffff" color="#c0392b" u={c.u} />
    <g {...O} strokeWidth={6} transform={`translate(${W * 0.87} ${H * 0.14}) scale(${pulse * (c.u + 0.3)})`}>
      <circle cx={0} cy={0} r={42} fill="#ffffff" />
      <path d="M 0 -26 L 0 26 M -26 0 L 26 0" stroke="#e02b2b" strokeWidth={20} />
    </g>
    <WindowPane x={W * 0.05} y={H * 0.22} w={W * 0.26} h={H * 0.22} time={time} />
    {/* heart monitor */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.58} y={H * 0.24} width={W * 0.36} height={H * 0.17} rx={14} fill="#1c2438" />
      <path d={`M ${W * 0.61} ${H * 0.325} L ${W * 0.68} ${H * 0.325} L ${W * 0.715} ${H * 0.275} L ${W * 0.75} ${H * 0.365} L ${W * 0.785} ${H * 0.325} L ${W * 0.91} ${H * 0.325}`}
        fill="none" stroke="#3fe08a" strokeWidth={7} />
    </g>
    {/* double doors */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.36} y={H * 0.48} width={W * 0.14} height={groundY - H * 0.48} fill="#9fd4c0" />
      <rect x={W * 0.5} y={H * 0.48} width={W * 0.14} height={groundY - H * 0.48} fill="#9fd4c0" />
      <circle cx={W * 0.43} cy={H * 0.58} r={24 * c.u + 8} fill="#bfe6f7" />
      <circle cx={W * 0.57} cy={H * 0.58} r={24 * c.u + 8} fill="#bfe6f7" />
      <path d={`M ${W * 0.485} ${H * 0.68} L ${W * 0.485} ${H * 0.74} M ${W * 0.515} ${H * 0.68} L ${W * 0.515} ${H * 0.74}`} stroke="#37415c" strokeWidth={9} />
    </g>
    {/* waiting chairs + IV stand */}
    <g {...O} strokeWidth={5.5}>
      {[0.06, 0.19].map((f) => (
        <g key={f}>
          <rect x={W * f} y={groundY - H * 0.07} width={W * 0.11} height={H * 0.07} rx={13} fill="#2b8fd9" />
          <rect x={W * f} y={groundY - H * 0.018} width={W * 0.11} height={H * 0.026} rx={9} fill="#1f6da8" />
        </g>
      ))}
      <g transform={`translate(${W * 0.86} ${groundY + H * 0.04}) scale(${c.u + 0.35})`}>
        <path d="M 0 0 L 0 -240 M -34 -240 L 34 -240" fill="none" stroke="#7d8ea3" strokeWidth={9} />
        <rect x={8} y={-238} width={42} height={64} rx={13} fill="#cfeef7" />
        <path d="M 29 -174 Q 29 -120 6 -96" fill="none" stroke="#7fd4e8" strokeWidth={5} />
        <path d="M -30 0 L 30 0" stroke="#7d8ea3" strokeWidth={10} />
      </g>
    </g>
  </g>);
}

function SceneSchool(c) {
  const { W, H, groundY, time, t } = c;
  return (<g>
    <Interior c={c} wall={time === "night" ? "#4a4460" : "#f7ecd2"} floor="#c9a86a" />
    {/* bunting */}
    <g {...O} strokeWidth={4}>
      <path d={`M 0 ${H * 0.06} Q ${W / 2} ${H * 0.13} ${W} ${H * 0.06}`} fill="none" stroke="#8a6a45" strokeWidth={5} />
      {Array.from({ length: 8 }, (_, i) => {
        const x = W * (0.06 + i * 0.125), y = H * (0.085 + Math.sin((i / 7) * Math.PI) * 0.028);
        const colors = ["#e02b2b", "#f2c230", "#2b8fd9", "#3fae5a", "#c95b8f"];
        return <polygon key={i} points={`${x},${y} ${x + W * 0.07},${y} ${x + W * 0.035},${y + H * 0.05}`} fill={colors[i % 5]} />;
      })}
    </g>
    {/* blackboard */}
    <g {...O} strokeWidth={7}>
      <rect x={W * 0.14} y={H * 0.17} width={W * 0.62} height={H * 0.3} rx={14} fill="#2e5d4b" />
      <rect x={W * 0.14} y={H * 0.17} width={W * 0.62} height={H * 0.3} rx={14} fill="none" stroke="#8a6a45" strokeWidth={13} />
      <text x={W * 0.45} y={H * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={900}
        fontSize={110 * c.u + 34} fill="#ffffff" opacity={0.92} stroke="none">?</text>
      <path d={`M ${W * 0.2} ${H * 0.24} L ${W * 0.36} ${H * 0.24} M ${W * 0.2} ${H * 0.28} L ${W * 0.32} ${H * 0.28} M ${W * 0.56} ${H * 0.24} L ${W * 0.7} ${H * 0.24} M ${W * 0.56} ${H * 0.42} L ${W * 0.7} ${H * 0.42}`}
        stroke="#ffffff" strokeWidth={7} opacity={0.75} />
    </g>
    <Clock x={W * 0.88} y={H * 0.24} r={36 * c.u + 12} t={t} />
    <WindowPane x={W * 0.8} y={H * 0.36} w={W * 0.16} h={H * 0.18} time={time} />
    {/* globe + desks */}
    <g {...O} strokeWidth={5.5}>
      <g transform={`translate(${W * 0.12} ${groundY - H * 0.02}) scale(${c.u + 0.3})`}>
        <circle cx={0} cy={-96} r={52} fill="#5bb8d9" />
        <path d="M -34 -122 Q -6 -140 12 -118 Q -14 -100 -34 -122 Z M 6 -84 Q 34 -96 40 -70 Q 16 -58 6 -84 Z" fill="#3fae5a" strokeWidth={4} />
        <path d="M 0 -44 L 0 -12 M -34 0 L 34 0" fill="none" stroke="#6e5136" strokeWidth={10} />
      </g>
      {[0.34, 0.58, 0.8].map((f, i) => (
        <g key={f}>
          <rect x={W * f} y={groundY - H * 0.045} width={W * 0.17} height={H * 0.028} rx={9} fill="#a5764a" />
          <path d={`M ${W * (f + 0.02)} ${groundY - H * 0.017} L ${W * (f + 0.02)} ${groundY + H * 0.04} M ${W * (f + 0.15)} ${groundY - H * 0.017} L ${W * (f + 0.15)} ${groundY + H * 0.04}`}
            stroke="#6e5136" strokeWidth={9} />
          <rect x={W * (f + 0.04)} y={groundY - H * 0.068} width={W * 0.08} height={H * 0.024} rx={5}
            fill={["#e02b2b", "#2b8fd9", "#f2c230"][i]} transform={`rotate(${-6 + i * 5} ${W * (f + 0.08)} ${groundY - H * 0.055})`} />
        </g>
      ))}
    </g>
  </g>);
}

function SceneCity(c) {
  const { W, H, groundY, rng, time } = c;
  const palette = ["#7d8ea3", "#5d7ea6", "#93a7bd", "#6b7fa3", "#8496b0"];
  return (<g>
    <Sky c={c} />
    {Array.from({ length: 5 }, (_, i) => (
      <Building key={`back${i}`} x={W * (-0.04 + i * 0.22)} baseY={groundY} w={W * 0.2}
        h={H * rangeSeeded(rng, 0.44, 0.62)} color={palette[i % 5]} rng={rng} time={time} cols={3} />
    ))}
    {/* billboard */}
    <g {...O} strokeWidth={6}>
      <path d={`M ${W * 0.72} ${groundY} L ${W * 0.72} ${H * 0.34}`} stroke="#37415c" strokeWidth={13} />
      <rect x={W * 0.52} y={H * 0.2} width={W * 0.42} height={H * 0.15} rx={14} fill="#fdf6e0" />
      <text x={W * 0.73} y={H * 0.315} textAnchor="middle" fontFamily={FONT} fontWeight={900}
        fontSize={86 * c.u + 28} fill="#e02b2b" stroke="none">?</text>
    </g>
    <rect x={0} y={groundY} width={W} height={H - groundY} fill="#8d99a8" />
    <rect x={0} y={groundY + H * 0.065} width={W} height={H - groundY - H * 0.065} fill="#454f5e" />
    {Array.from({ length: 6 }, (_, i) => (
      <rect key={i} x={W * (0.04 + i * 0.17)} y={groundY + H * 0.14} width={W * 0.09} height={10} rx={5} fill="#ffffff" opacity={0.85} />
    ))}
    <Car x={W * 0.18} y={groundY + H * 0.05} s={c.u * 0.85 + 0.25} color="#f2c230" taxi />
    <Lamp x={W * 0.94} y={groundY + H * 0.055} s={c.u + 0.3} time={time} />
    <Lamp x={W * 0.46} y={groundY + H * 0.055} s={c.u + 0.3} time={time} />
  </g>);
}

function SceneRiverbank(c) {
  const { W, H, groundY, rng, time, t, mood } = c;
  const waterY = H * 0.52;
  return (<g>
    <Sky c={c} />
    {/* far bank trees */}
    <rect x={0} y={waterY - H * 0.045} width={W} height={H * 0.05} fill={time === "night" ? "#1f4630" : "#3f8a52"} />
    {Array.from({ length: 8 }, (_, i) => (
      <Pine key={i} x={W * (0.02 + i * 0.14) + rng() * 24} y={waterY - H * 0.03} s={(0.68 + rng() * 0.3) * (c.u + 0.3)}
        color={time === "night" ? "#173d2a" : "#2e7d46"} />
    ))}
    {/* river */}
    <rect x={0} y={waterY} width={W} height={groundY - waterY + H * 0.02} fill={time === "night" ? "#1f3a6b" : "#4db3e8"} />
    <g fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.75}>
      {Array.from({ length: 14 }, (_, i) => {
        const x = rng() * W, y = waterY + H * 0.03 + rng() * (groundY - waterY - H * 0.05);
        const drift = Math.sin(t * 1.6 + i) * 10;
        return <path key={i} d={`M ${x + drift} ${y} Q ${x + 22 + drift} ${y - 9} ${x + 44 + drift} ${y}`} />;
      })}
    </g>
    {time !== "day" && <ellipse cx={W * 0.82} cy={waterY + H * 0.1} rx={W * 0.07} ry={12} fill="#ffe98a" opacity={0.5} />}
    {/* sandy bank */}
    <path d={`M 0 ${groundY + H * 0.02} Q ${W * 0.5} ${groundY - H * 0.045} ${W} ${groundY + H * 0.02} L ${W} ${H} L 0 ${H} Z`}
      fill={time === "night" ? "#8a7a52" : "#eed9a4"} />
    {/* reeds + rocks */}
    <g {...O} strokeWidth={4.5}>
      {[0.06, 0.9].map((f) => (
        <g key={f} transform={`translate(${W * f} ${groundY + H * 0.05}) scale(${c.u + 0.35})`}>
          {[-26, -8, 12, 30].map((x, i) => (
            <path key={i} d={`M ${x} 0 Q ${x + (i - 1.5) * 9} -72 ${x + (i - 1.5) * 16} -118`} fill="none" stroke="#3f8a52" strokeWidth={9} />
          ))}
          <ellipse cx={12} cy={-122} rx={10} ry={26} fill="#8a6238" />
        </g>
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <ellipse key={i} cx={W * (0.16 + rng() * 0.68)} cy={H * (0.88 + rng() * 0.08)}
          rx={16 + rng() * 17} ry={9 + rng() * 6} fill="#8d99a8" />
      ))}
      {/* half-buried money bundle sparkle */}
      <g transform={`translate(${W * 0.8} ${H * 0.9}) rotate(-8) scale(${c.u + 0.3})`}>
        <rect x={-52} y={-26} width={104} height={52} rx={10} fill="#7fc97f" />
        <rect x={-14} y={-26} width={28} height={52} fill="#fdf6e0" strokeWidth={4} />
        <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#1f5a38" stroke="none">$</text>
        <polygon points={starPoints(66, -40, 17, 7)} fill="#ffd23d" strokeWidth={3.5} />
      </g>
    </g>
    {(mood === "tense" || mood === "dark") && <EvidenceMarkers c={c} count={2} />}
  </g>);
}

function ScenePlane(c) {
  const { W, H, groundY, time, t, mood } = c;
  const storm = time === "night" && (mood === "tense" || mood === "dark");
  return (<g>
    <Interior c={c} wall={time === "night" ? "#46557a" : "#cfe0f2"} floor="#7d8ea3" />
    {/* overhead bins */}
    <g {...O} strokeWidth={6}>
      <rect x={W * 0.03} y={H * 0.07} width={W * 0.94} height={H * 0.075} rx={26} fill="#eef2f5" />
      {[0.26, 0.5, 0.74].map((f) => (
        <line key={f} x1={W * f} y1={H * 0.075} x2={W * f} y2={H * 0.14} stroke="#b9c9d4" strokeWidth={6} />
      ))}
      {[0.14, 0.38, 0.62, 0.86].map((f) => (
        <circle key={f} cx={W * f} cy={H * 0.108} r={9} fill="#ffd23d" strokeWidth={4} />
      ))}
    </g>
    <Sign x={W * 0.5} y={H * 0.185} w={W * 0.3} text="EXIT" fill="#c0392b" color="#ffffff" u={c.u} />
    {/* oval windows: sky, clouds, storm rain outside */}
    {[0.14, 0.38, 0.62, 0.86].map((f, i) => (
      <g key={f} {...O} strokeWidth={7}>
        <rect x={W * f - W * 0.085} y={H * 0.24} width={W * 0.17} height={H * 0.17} rx={W * 0.085}
          fill={time === "night" ? "#16224a" : time === "sunset" ? "#f9b26b" : "#a8dcf0"} />
        <ellipse cx={W * f - 14 + Math.sin(t * 0.9 + i * 2) * 12} cy={H * 0.35} rx={W * 0.05} ry={H * 0.022}
          fill="#ffffff" opacity={time === "night" ? 0.35 : 0.95} stroke="none" />
        {storm && (
          <g stroke="#bfe3f7" strokeWidth={4} strokeLinecap="round" opacity={0.8}>
            {[-0.04, 0, 0.04].map((df, j) => {
              const y = H * 0.26 + ((t * 300 + j * 70 + i * 40) % (H * 0.13));
              return <line key={j} x1={W * (f + df)} y1={y} x2={W * (f + df) - 9} y2={y + 30} />;
            })}
          </g>
        )}
      </g>
    ))}
    {/* seat backs */}
    <g {...O} strokeWidth={6}>
      {[0.05, 0.3, 0.58, 0.82].map((f, i) => (
        <g key={f}>
          <rect x={W * f} y={groundY - H * 0.1} width={W * 0.17} height={H * 0.14} rx={30}
            fill={i % 2 ? "#2b6fe0" : "#3d7fe8"} />
          <rect x={W * (f + 0.025)} y={groundY - H * 0.085} width={W * 0.12} height={H * 0.045} rx={16} fill="#fdf6e0" strokeWidth={4.5} />
        </g>
      ))}
    </g>
    <polygon points={`${W * 0.44},${groundY + H * 0.02} ${W * 0.56},${groundY + H * 0.02} ${W * 0.66},${H} ${W * 0.34},${H}`}
      fill="#5d6b7a" opacity={0.8} />
  </g>);
}

const SCENES = {
  "police-station": ScenePoliceStation,
  courtroom: SceneCourtroom,
  street: SceneStreet,
  house: SceneHouse,
  forest: SceneForest,
  airport: SceneAirport,
  "corkboard-office": SceneCorkboardOffice,
  prison: ScenePrison,
  bank: SceneBank,
  hospital: SceneHospital,
  school: SceneSchool,
  city: SceneCity,
  riverbank: SceneRiverbank,
  plane: ScenePlane,
};

/**
 * One environment backdrop. kind: one of the 14 ENVIRONMENTS (unknown
 * kinds fall back to street). mood drives storm/evidence dressing:
 * night + tense/dark outdoors = rain + lightning.
 */
export function Environment({ kind = "street", timeOfDay = "day", seed = 1, shotIndex = 0, t = 0, width = 720, height = 1280, mood = "tense" }) {
  const sceneKind = SCENES[kind] ? kind : "street";
  const c = {
    W: width, H: height, time: timeOfDay, t, mood, seed,
    groundY: height * 0.8, u: height / 1280,
    rng: rngFrom(hashStr(`${seed}:${shotIndex}:${sceneKind}`)),
    gid: `sky-${sceneKind}-${shotIndex}-${width}x${height}`,
  };
  const storm = timeOfDay === "night" && (mood === "tense" || mood === "dark") && OUTDOOR.has(sceneKind);
  const flash = storm ? lightningOpacity(t, seed + shotIndex) : 0;
  return (
    <g>
      {SCENES[sceneKind](c)}
      {timeOfDay === "sunset" && <rect x={0} y={0} width={width} height={height} fill="#ff7a3d" opacity={0.13} />}
      {timeOfDay === "night" && <rect x={0} y={0} width={width} height={height} fill="#101736" opacity={OUTDOOR.has(sceneKind) ? 0.16 : 0.22} />}
      {storm && <RainOverlay t={t} width={width} height={height} seed={seed + shotIndex} />}
      {flash > 0 && (
        <g>
          <rect x={0} y={0} width={width} height={height} fill="#ffffff" opacity={flash * 0.55} />
          <LightningBolt x={width * 0.78} y={height * 0.04} scale={c.u + 0.5} opacity={Math.min(1, flash * 1.8)} />
        </g>
      )}
    </g>
  );
}
