/**
 * Christmas lights strung around a Sidecar card, cycling through the modes of
 * a cheap eight-function controller box: chase, flash, wave, twinkle,
 * alternate. Holiday redeems only, see its pinnedOnly entry in variants.ts.
 */
import { el, injectStylesheet } from "../dom.js";
import type { LayoutProps } from "../types.js";
import { Sidecar } from "./Sidecar.js";

const BULB_TONES = ["--magenta", "--acid", "--cyan", "--sun"];
const MODES = ["chase", "flash", "wave", "twinkle", "alternate"];
const MODE_MS = 1600;

const LIGHTS_CSS = `
@keyframes zwl-blink {
  0%, 49% { filter: brightness(1.15); box-shadow: 0 0 var(--glow) var(--spread) var(--c); }
  50%, 100% { filter: brightness(0.35) saturate(0.5); box-shadow: none; }
}
@keyframes zwl-chase {
  0%, 32% { filter: brightness(1.15); box-shadow: 0 0 var(--glow) var(--spread) var(--c); }
  33%, 100% { filter: brightness(0.35) saturate(0.5); box-shadow: none; }
}
@keyframes zwl-swell {
  0%, 100% { filter: brightness(0.35) saturate(0.5); box-shadow: none; }
  50% { filter: brightness(1.15); box-shadow: 0 0 var(--glow) var(--spread) var(--c); }
}
[data-lights="chase"] .zwl-glass { animation: zwl-chase 0.45s infinite; animation-delay: calc(var(--g3) * -0.15s); }
[data-lights="flash"] .zwl-glass { animation: zwl-blink 0.24s infinite; }
[data-lights="wave"] .zwl-glass { animation: zwl-swell 1.2s ease-in-out infinite; animation-delay: calc(var(--p) * -1.2s); }
[data-lights="twinkle"] .zwl-glass { animation: zwl-blink calc(0.4s + var(--r) * 0.9s) infinite; animation-delay: calc(var(--r) * -1.3s); }
[data-lights="alternate"] .zwl-glass { animation: zwl-blink 0.5s infinite; animation-delay: calc(var(--g2) * -0.25s); }
`;

function bulb(
  i: number,
  n: number,
  x: number,
  y: number,
  rotate: number,
  s: number,
): HTMLElement {
  const width = 14 * s;
  const socket = 7 * s;
  const glass = el("span", {
    style: {
      display: "block",
      width,
      height: 19 * s,
      background: "var(--c)",
      border: `${Math.max(1, Math.round(2 * s))}px solid var(--void)`,
      borderRadius: "50% 50% 50% 50% / 40% 40% 60% 60%",
    },
  });
  glass.className = "zwl-glass";
  return el(
    "span",
    {
      style: {
        position: "absolute",
        left: x - width / 2,
        top: y - socket / 2,
        width,
        transformOrigin: `50% ${socket / 2}px`,
        transform: `rotate(${rotate}deg)`,
        "--c": `var(${BULB_TONES[i % BULB_TONES.length]})`,
        "--g2": i % 2,
        "--g3": i % 3,
        "--p": (i / n).toFixed(3),
        "--r": Math.random().toFixed(3),
      },
    },
    el("span", {
      style: {
        display: "block",
        width: width * 0.55,
        height: socket,
        margin: "0 auto",
        background: "var(--void)",
        borderRadius: Math.round(2 * s),
      },
    }),
    glass,
  );
}

// Sockets sit on the centre line of the card's border, glass pointing outward,
// numbered clockwise from the top-left so chase and wave travel around the card.
function stringLights(layer: HTMLElement, card: HTMLElement, s: number): void {
  const inset = Math.round(4 * s) / 2;
  const w = card.offsetWidth - 2 * inset;
  const h = card.offsetHeight - 2 * inset;
  if (w <= 0 || h <= 0) {
    return;
  }
  const perimeter = 2 * (w + h);
  const n = Math.max(12, Math.round(perimeter / (32 * s)));
  const bulbs: HTMLElement[] = [];
  for (let i = 0; i < n; i++) {
    let d = ((i + 0.5) / n) * perimeter;
    let x = 0;
    let y = 0;
    let rotate = 0;
    if (d < w) {
      x = d;
      rotate = 180;
    } else if ((d -= w) < h) {
      x = w;
      y = d;
      rotate = -90;
    } else if ((d -= h) < w) {
      x = w - d;
      y = h;
    } else {
      y = h - (d - w);
      rotate = 90;
    }
    bulbs.push(bulb(i, n, x + inset, y + inset, rotate, s));
  }
  layer.replaceChildren(...bulbs);
}

/**
 * Builds a `Lights` layout element.
 */
export function Lights(props: LayoutProps): HTMLElement {
  injectStylesheet("zwl-lights", LIGHTS_CSS);
  const { s } = props;
  const card = Sidecar(props);
  const layer = el("div", {
    ariaHidden: true,
    style: {
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      "--glow": `${16 * s}px`,
      "--spread": `${3 * s}px`,
    },
  });
  const frame = el("div", { style: { position: "relative" } }, card, layer);
  frame.dataset.lights = MODES[0]!;

  // The card sizes to its text and Bungee can swap in after first layout, so
  // the bulbs are placed from the measured size and re-strung on every resize.
  const observer = new ResizeObserver(() => stringLights(layer, card, s));
  observer.observe(card);
  let mode = 0;
  const timer = window.setInterval(() => {
    if (!frame.isConnected) {
      window.clearInterval(timer);
      observer.disconnect();
      return;
    }
    mode = (mode + 1) % MODES.length;
    frame.dataset.lights = MODES[mode]!;
  }, MODE_MS);
  return frame;
}
