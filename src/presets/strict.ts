import type { Preset } from "../types";

export const strict: Preset = {
  pillars: ["performance", "a11y", "seo", "schema", "security", "ux"],
  device: "mobile",
  performance: {
    minScore: 90,
    lcp: 2500,
    cls: 0.1,
    inp: 200,
    ttfb: 800,
    fcp: 1800,
  },
  a11y: {
    minScore: 90,
  },
  seo: {
    minScore: 90,
  },
  schema: {
    minScore: 80,
  },
  security: {
    minScore: 80,
  },
  ux: {
    minScore: 80,
  },
};
