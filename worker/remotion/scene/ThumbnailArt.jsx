// ThumbnailArt.jsx — chibi thumbnail / Reel-cover art: huge cute chibi
// character, bold hook words, evidence-board backdrop with red string,
// brand pill and a red arrow. Pure SVG (no stick figures, no 3D).
import React from "react";
import { ChibiCharacter, ROLE_STYLES } from "./ChibiCharacter.jsx";
import { OUTLINE, FONT, BRAND, starPoints } from "./theme.js";

export const ACCENT_HEX = {
  red: "#e02b2b", yellow: "#f2c230", blue: "#2b6fe0", green: "#2fa84f",
  orange: "#f2762b", purple: "#7a3ae0", pink: "#e04a9a", cyan: "#1fb6c9",
};
export const accentHex = (accent) =>
  ACCENT_HEX[accent] || (/^#[0-9a-fA-F]{6}$/.test(accent || "") ? accent : ACCENT_HEX.red);
export const THUMB_BG = "#141a38";

const ROLE_PROP = {
  detective: "magnifier", officer: "badge", suspect: "money-bag", reporter: "camera",
  forensic: "flashlight", judge: null, lawyer: "briefcase", guard: "flashlight",
  driver: "key", attendant: "notebook", dispatcher: "phone",
};

function Backdrop({ width, height, accent }) {
  const cards = [
    [width * 0.06, height * 0.08, -6], [width * 0.3, height * 0.05, 5],
    [width * 0.06, height * 0.72, 4], [width * 0.86, height * 0.1, -5],
  ];
  return (
    <g>
      <rect x={0} y={0} width={width} height={height} fill={THUMB_BG} />
      <g opacity={0.1} fill="#ffffff">
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2, cx = width * 0.72, cy = height * 0.48, r = Math.max(width, height);
          return <polygon key={i} points={`${cx},${cy} ${cx + Math.cos(a) * r},${cy + Math.sin(a) * r} ${cx + Math.cos(a + 0.13) * r},${cy + Math.sin(a + 0.13) * r}`} />;
        })}
      </g>
      {cards.map(([x, y, rot], i) => (
        <g key={i}>
          <line x1={x + 40} y1={y + 8} x2={width * 0.72} y2={height * 0.3} stroke="#e02b2b" strokeWidth={4} opacity={0.85} />
          <g transform={`rotate(${rot} ${x + 40} ${y + 48})`} stroke={OUTLINE} strokeWidth={4.5} strokeLinejoin="round">
            <rect x={x} y={y} width={80} height={96} rx={8} fill="#fdf6e0" />
            <circle cx={x + 40} cy={y + 36} r={19} fill="#9fb2c8" />
            <path d={`M ${x + 14} ${y + 82} Q ${x + 40} ${y + 56} ${x + 66} ${y + 82}`} fill="#5d6b7a" />
            <circle cx={x + 40} cy={y + 6} r={7} fill="#e02b2b" strokeWidth={3.5} />
          </g>
        </g>
      ))}
      <polygon points={starPoints(width * 0.93, height * 0.82, 30, 13)} fill={accent} stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
      <polygon points={starPoints(width * 0.05, height * 0.42, 20, 9)} fill="#ffd23d" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}

function BrandPill({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={0} y={0} width={296} height={50} rx={25} fill="#c81e2b" stroke="#ffffff" strokeWidth={4.5} />
      <text x={148} y={34} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={24}
        fill="#ffffff" letterSpacing="0.5">{BRAND}</text>
    </g>
  );
}

function HookWords({ words, x, y, maxWidth, accent, align = "start", baseSize }) {
  const longest = Math.max(...words.map((w) => w.length), 1);
  const fontSize = Math.min(baseSize, maxWidth / (longest * 0.74));
  return (
    <g transform={`rotate(-2.5 ${x} ${y})`}>
      {words.map((w, i) => (
        <text key={i} x={x} y={y + i * fontSize * 1.04} textAnchor={align}
          fontFamily={FONT} fontWeight={900} fontSize={fontSize} letterSpacing="0.5"
          fill={i === words.length - 1 ? accent : "#ffffff"}
          stroke="#10142e" strokeWidth={fontSize * 0.17} paintOrder="stroke" strokeLinejoin="round">
          {w}
        </text>
      ))}
    </g>
  );
}

const wordsOf = (thumbnail, title) =>
  String(thumbnail?.text || title || "WHAT HAPPENED?").toUpperCase().split(/\s+/).filter(Boolean).slice(0, 4);

/** 1280x720 thumbnail art (SVG group; wrap in an <svg> or use Thumbnail). */
export function ThumbnailArt({ thumbnail = {}, title = "", role = "detective", seed = 1, width = 1280, height = 720 }) {
  const accent = accentHex(thumbnail.accent);
  const safeRole = ROLE_STYLES[role] ? role : "detective";
  const words = wordsOf(thumbnail, title);
  return (
    <g>
      <Backdrop width={width} height={height} accent={accent} />
      <circle cx={width * 0.74} cy={height * 0.5} r={height * 0.44} fill={accent} stroke={OUTLINE} strokeWidth={8} />
      <circle cx={width * 0.74} cy={height * 0.5} r={height * 0.375} fill="#fdf6e0" opacity={0.92} />
      <ellipse cx={width * 0.74} cy={height * 0.97} rx={width * 0.13} ry={height * 0.035} fill="#000000" opacity={0.35} />
      <g transform={`translate(${width * 0.74} ${height * 0.99}) scale(${(height / 720) * 1.62})`}>
        <ChibiCharacter seed={seed} t={0.4} phase={0.7}
          character={{ role: safeRole, emotion: thumbnail.emotion || "shocked", pose: "point", prop: ROLE_PROP[safeRole] || null }} />
      </g>
      <text x={width * 0.93} y={height * 0.24} textAnchor="middle" fontFamily={FONT} fontWeight={900}
        fontSize={height * 0.19} fill="#ffd23d" stroke="#10142e" strokeWidth={height * 0.02}
        paintOrder="stroke" strokeLinejoin="round" transform={`rotate(9 ${width * 0.93} ${height * 0.2})`}>?</text>
      <HookWords words={words} x={width * 0.045} y={height * (words.length >= 4 ? 0.3 : 0.38)}
        maxWidth={width * 0.52} accent={accent} baseSize={height * 0.21} />
      <path d={`M ${width * 0.3} ${height * 0.88} Q ${width * 0.46} ${height * 0.95} ${width * 0.58} ${height * 0.8}`}
        fill="none" stroke={accent} strokeWidth={height * 0.028} strokeLinecap="round" />
      <polygon points={`${width * 0.6},${height * 0.76} ${width * 0.545},${height * 0.79} ${width * 0.575},${height * 0.845}`}
        fill={accent} stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
      <BrandPill x={width * 0.04} y={height * 0.045} scale={height / 720} />
    </g>
  );
}

/** 720x1280 Reel/Shorts cover art: character up top, hook words lower. */
export function ReelCoverArt({ thumbnail = {}, title = "", role = "detective", seed = 1, width = 720, height = 1280 }) {
  const accent = accentHex(thumbnail.accent);
  const safeRole = ROLE_STYLES[role] ? role : "detective";
  const words = wordsOf(thumbnail, title);
  return (
    <g>
      <Backdrop width={width} height={height} accent={accent} />
      <circle cx={width / 2} cy={height * 0.34} r={width * 0.42} fill={accent} stroke={OUTLINE} strokeWidth={8} />
      <circle cx={width / 2} cy={height * 0.34} r={width * 0.355} fill="#fdf6e0" opacity={0.92} />
      <ellipse cx={width / 2} cy={height * 0.615} rx={width * 0.2} ry={height * 0.02} fill="#000000" opacity={0.35} />
      <g transform={`translate(${width / 2} ${height * 0.62}) scale(${(height / 1280) * 1.55})`}>
        <ChibiCharacter seed={seed} t={0.4} phase={0.7}
          character={{ role: safeRole, emotion: thumbnail.emotion || "shocked", pose: "point", prop: ROLE_PROP[safeRole] || null }} />
      </g>
      <text x={width * 0.86} y={height * 0.17} textAnchor="middle" fontFamily={FONT} fontWeight={900}
        fontSize={width * 0.2} fill="#ffd23d" stroke="#10142e" strokeWidth={width * 0.02}
        paintOrder="stroke" strokeLinejoin="round" transform={`rotate(9 ${width * 0.86} ${height * 0.14})`}>?</text>
      <HookWords words={words} x={width / 2} y={height * (words.length >= 4 ? 0.72 : 0.76)}
        maxWidth={width * 0.9} accent={accent} align="middle" baseSize={width * 0.17} />
      <BrandPill x={width * 0.05} y={height * 0.03} scale={width / 720} />
    </g>
  );
}
