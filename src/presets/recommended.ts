import type { Preset } from "../types";

export const recommended: Preset = {
  pillars: ["performance", "a11y", "seo", "schema", "security"],
  device: "mobile",
  performance: {
    minScore: 80,
    lcp: 2500,
    cls: 0.1,
    inp: 200,
    ttfb: 800,
    fcp: 1800,
  },
  a11y: {
    minScore: 80,
    ignoreSeverities: ["minor"],
  },
  seo: {
    minScore: 80,
  },
  schema: {
    minScore: 50,
  },
  security: {
    minScore: 50,
  },
  ux: {
    minScore: 50,
  },
};
