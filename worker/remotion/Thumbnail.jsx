// Thumbnail.jsx — Remotion composition, 1280x720 still.
// Props: { thumbnail: {text, emotion, accent}, spec?, title?, role?, seed? }
import React from "react";
import { AbsoluteFill } from "remotion";
import { ThumbnailArt, THUMB_BG } from "./scene/ThumbnailArt.jsx";

export const Thumbnail = ({ thumbnail, spec, title = "", role = "detective", seed = 1 }) => {
  const thumb = thumbnail || spec || { text: "WHAT HAPPENED?", emotion: "shocked", accent: "red" };
  return (
    <AbsoluteFill style={{ backgroundColor: THUMB_BG }}>
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ display: "block" }}>
        <ThumbnailArt thumbnail={thumb} title={title} role={role} seed={seed} width={1280} height={720} />
      </svg>
    </AbsoluteFill>
  );
};
