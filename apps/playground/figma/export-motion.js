// Returns the motion of a component set as the text of an export file
// (apps/playground/figma/<name>-motion.json). Read-only. The figma-flow skill's export-node reads
// neither, so this fills that gap until it does:
// - Prototype transitions: for each variant that changes to another one, the trigger, the duration
//   and the easing curve, keyed `<variant> -> <variant>`.
// - Keyframes: for each layer inside a variant that has manual keyframe tracks (Figma's motion
//   timeline), each track's keyframes as `ms` (the timeline position), `value` (a number; a scale
//   whose x and y differ is [x, y]) and the easing into it, keyed `<variant> > <layer>`.
//
// Run it with the Figma MCP's `use_figma`: paste this file and end with
// `return await exportMotion("39:15");`, then save the result exactly as returned. Its last line
// is a hash of the rest, the same check `loadFigmaNodes` in tests/figma.ts makes.
// oxlint-disable-next-line no-unused-vars -- called by the snippet pasted into `use_figma`, not here.
async function exportMotion(setId) {
  const set = await figma.getNodeByIdAsync(setId);
  if (set?.type !== "COMPONENT_SET") throw new Error(`${setId} is not a component set`);
  const names = Object.fromEntries(set.children.map((variant) => [variant.id, variant.name]));
  // Figma stores these as 32-bit floats (0.15 reads back as 0.15000000596…): round them.
  const round = (value, places) => Number(value.toFixed(places));

  const entries = [];
  for (const variant of set.children) {
    for (const reaction of variant.reactions) {
      for (const action of reaction.actions ?? []) {
        if (action.type !== "NODE" || action.navigation !== "CHANGE_TO" || !action.transition) continue;
        const { transition } = action;
        const curve = transition.easing.easingFunctionCubicBezier;
        const spring = transition.easing.easingFunctionSpring;
        // A cubic-bezier curve as its four numbers; a spring as its mass, stiffness and damping; a
        // named Figma easing as its name.
        let easing = transition.easing.type;
        if (curve) easing = [curve.x1, curve.y1, curve.x2, curve.y2].map((n) => round(n, 3));
        if (spring) {
          const { mass, stiffness, damping } = spring;
          easing = {
            spring: { mass: round(mass, 3), stiffness: round(stiffness, 3), damping: round(damping, 3) },
          };
        }
        entries.push([
          `${variant.name} -> ${names[action.destinationId]}`,
          {
            trigger: reaction.trigger.type,
            transition: transition.type,
            durationMs: round(transition.duration * 1000, 0),
            easing,
          },
        ]);
      }
    }
  }

  // Keyframe tracks on the layers inside each variant. A keyframe's easing is how it is reached from
  // the one before, so the first one's is left out.
  const easingOf = (easing) => {
    const curve = easing?.easingFunctionCubicBezier;
    if (curve) return [curve.x1, curve.y1, curve.x2, curve.y2].map((n) => round(n, 3));
    return easing?.type ?? null;
  };
  const valueOf = ({ value }) => {
    if (typeof value === "number") return round(value, 3);
    if (value.x === value.y) return round(value.x, 3);
    return [round(value.x, 3), round(value.y, 3)];
  };
  for (const variant of set.children) {
    for (const layer of variant.findAll(() => true)) {
      const tracks = layer.manualKeyframeTracks ?? {};
      for (const [field, track] of Object.entries(tracks)) {
        if (!track?.keyframes) continue;
        entries.push([
          `${variant.name} > ${layer.name}`,
          {
            track: field,
            keyframes: track.keyframes.map((keyframe, i) => ({
              ms: round(keyframe.timelinePosition * 1000, 0),
              value: valueOf(keyframe.value),
              ...(i > 0 && { easing: easingOf(keyframe.easing) }),
            })),
          },
        ]);
      }
    }
  }

  const lines = entries.map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
  const body = `{\n  "file": ${JSON.stringify(figma.fileKey ?? null)},\n  "node": ${JSON.stringify(setId)},\n  "variants": {\n${lines.join(",\n")}\n  },\n`;
  let hash = 5381;
  for (let i = 0; i < body.length; i++) hash = ((hash * 33) ^ body.charCodeAt(i)) >>> 0;
  return `${body}  "hash": "${hash.toString(16)}"\n}\n`;
}
