import type { Locator } from "@playwright/test";

// What the motion specs (button.motion.spec.ts, tabs.motion.spec.ts) share: Figma's prototype
// transitions as figma/export-motion.js writes them, the spring they describe, and the CSS
// transition an element is drawn with.
export type Spring = { mass: number; stiffness: number; damping: number };
export type Motion = {
  trigger: string;
  transition: string;
  durationMs: number;
  easing: number[] | { spring: Spring };
};

/**
 * Where a spring released from 0 is at `t` seconds, heading for 1: the analytic solution of
 * m·x'' + c·x' + k·(x - 1) = 0 with x(0) = 0 and x'(0) = 0, in each damping regime.
 */
export function springAt({ mass, stiffness, damping }: Spring, t: number) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const root = w0 * Math.sqrt(zeta * zeta - 1);
  const [r1, r2] = [-zeta * w0 + root, -zeta * w0 - root];
  return 1 - (r1 * Math.exp(r2 * t) - r2 * Math.exp(r1 * t)) / (r1 - r2);
}

/** The time after which the spring stays within `tolerance` of rest, in seconds (to 0.1ms). */
export function settleTime(spring: Spring, tolerance: number) {
  let settled = 0;
  for (let t = 0; t < 10; t += 0.0001) if (Math.abs(springAt(spring, t) - 1) > tolerance) settled = t;
  return settled;
}

/**
 * A CSS `linear()` easing as [input progress, output] points, both 0–1. A stop's missing position
 * is filled in as CSS does: the first is 0, the last 1, and a run between two known ones is spread
 * evenly. (A stop with two positions is two points.)
 */
export function linearPoints(easing: string): [number, number][] {
  const stops = easing
    .replace(/^linear\((.*)\)$/s, "$1")
    .split(",")
    .flatMap((stop) => {
      const [value, ...positions] = stop.trim().split(/\s+/);
      if (positions.length === 0) return [[null, Number(value)] as [number | null, number]];
      return positions.map((p) => [parseFloat(p) / 100, Number(value)] as [number | null, number]);
    });
  stops[0]![0] ??= 0;
  stops.at(-1)![0] ??= 1;
  for (let i = 1; i < stops.length; i++) {
    if (stops[i]![0] !== null) {
      stops[i]![0] = Math.max(stops[i]![0]!, stops[i - 1]![0]!);
      continue;
    }
    let next = i;
    while (stops[next]![0] === null) next++;
    const [from, to] = [stops[i - 1]![0]!, stops[next]![0]!];
    for (let j = i; j < next; j++) stops[j]![0] = from + ((to - from) * (j - i + 1)) / (next - i + 1);
  }
  return stops as [number, number][];
}

/** The output of piecewise-linear points at input progress `p`. */
export function along(points: [number, number][], p: number) {
  let i = points.findIndex(([x]) => x >= p);
  if (i <= 0) i = 1;
  const [[x0, y0], [x1, y1]] = [points[i - 1]!, points[i]!];
  if (x1 === x0) return y1;
  return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0);
}

/** The duration and curve the element's CSS transitions `property` with, or null when it doesn't. */
export async function transitionOf(element: Locator, property: string) {
  return element.evaluate((el, property) => {
    const style = getComputedStyle(el);
    const list = (value: string) => value.split(/,(?![^(]*\))/).map((part) => part.trim());
    const properties = list(style.transitionProperty);
    let i = properties.indexOf(property);
    if (i === -1) i = properties.indexOf("all");
    if (i === -1) return null;
    const durations = list(style.transitionDuration);
    const curves = list(style.transitionTimingFunction);
    return { duration: durations[i % durations.length]!, curve: curves[i % curves.length]! };
  }, property);
}
