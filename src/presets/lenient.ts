import type { Preset } from "../types";

export const lenient: Preset = {
  pillars: ["performance", "a11y", "seo"],
  device: "mobile",
  performance: {
    minScore: 60,
    lcp: 4000,
    cls: 0.25,
    inp: 500,
    ttfb: 1500,
    fcp: 3000,
    ignoreSeverities: ["minor", "moderate"],
  },
  a11y: {
    minScore: 60,
    ignoreSeverities: ["minor", "moderate"],
  },
  seo: {
    minScore: 60,
    ignoreSeverities: ["minor"],
  },
  schema: {
    minScore: 0,
  },
  security: {
    minScore: 0,
  },
  ux: {
    minScore: 0,
  },
};
