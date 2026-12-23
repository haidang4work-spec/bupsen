// Render one time slice: node tools/render_part.mjs <aspect> <start> <seconds> <out.mp4>
import path from "node:path";
const ROOT = process.env.EXPLAINER_ROOT || process.env.HOME + "/.cache/doorlessai/explainer-video";
const { renderExplainer } = await import(ROOT + "/core/render/render-video.mjs");
const [aspect, start, dur, out] = process.argv.slice(2);
await renderExplainer({ target: path.resolve(import.meta.dirname, "../index.html"), aspect, fps: 30, startTime: +start, duration: +dur, outMp4: out });
