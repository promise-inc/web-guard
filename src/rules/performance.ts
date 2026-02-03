import type { PillarResult, Violation, WebGuardConfig } from "../types";
import { getHint } from "../hints";

interface LighthouseRunResult {
  lhr: {
    categories: {
      performance?: { score: number | null };
    };
    audits: Record<string, { numericValue?: number }>;
  };
}

interface ChromeInstance {
  port: number;
  kill: () => void | Promise<void>;
}

function buildFlags(config: WebGuardConfig, port: number) {
  return {
    port,
    output: "json" as const,
    logLevel: "error" as const,
    formFactor: config.device === "mobile" ? ("mobile" as const) : ("desktop" as const),
    screenEmulation: config.device === "mobile"
      ? { mobile: true, width: 375, height: 812, deviceScaleFactor: 3, disabled: false }
      : { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
    throttling: config.device === "mobile"
      ? { cpuSlowdownMultiplier: 4, downloadThroughputKbps: 1600, uploadThroughputKbps: 750, rttMs: 150, requestLatencyMs: 150, throughputKbps: 1600 }
      : { cpuSlowdownMultiplier: 1, downloadThroughputKbps: 10240, uploadThroughputKbps: 10240, rttMs: 40, requestLatencyMs: 0, throughputKbps: 10240 },
  };
}

const LIGHTHOUSE_CONFIG = {
  extends: "lighthouse:default",
  settings: {
    onlyCategories: ["performance"],
  },
};

const METRIC_MAP: Record<string, { audit: string; unit: string }> = {
  lcp: { audit: "largest-contentful-paint", unit: "ms" },
  cls: { audit: "cumulative-layout-shift", unit: "" },
  inp: { audit: "experimental-interaction-to-next-paint", unit: "ms" },
  ttfb: { audit: "server-response-time", unit: "ms" },
  fcp: { audit: "first-contentful-paint", unit: "ms" },
};

export async function checkPerformance(config: WebGuardConfig): Promise<PillarResult> {
  const chromeLauncher = await import("chrome-launcher");
  const chrome: ChromeInstance = await chromeLauncher.launch({
    chromeFlags: ["--headless", "--no-sandbox", "--disable-gpu"],
  });

  try {
    const lighthouse = await import("lighthouse");
    const flags = buildFlags(config, chrome.port);
    const runFn = lighthouse.default ?? lighthouse;
    const result = await (runFn as Function)(config.url, flags, LIGHTHOUSE_CONFIG) as LighthouseRunResult;

    const rawScore = result.lhr.categories.performance?.score;
    const score = rawScore !== null && rawScore !== undefined ? Math.round(rawScore * 100) : 0;
    const violations: Violation[] = [];
    const thresholds = config.performance;

    if (score < thresholds.minScore) {
      violations.push({
        rule: "perf/score",
        severity: "critical",
        message: `Performance score ${score} is below minimum ${thresholds.minScore}`,
        hint: getHint("perf/score"),
      });
    }

    for (const [key, mapping] of Object.entries(METRIC_MAP)) {
      const limit = thresholds[key as keyof typeof thresholds];
      if (typeof limit !== "number") continue;

      const auditResult = result.lhr.audits[mapping.audit];
      const value = auditResult?.numericValue;
      if (value === undefined) continue;

      const rounded = key === "cls" ? Math.round(value * 1000) / 1000 : Math.round(value);

      if (rounded > limit) {
        violations.push({
          rule: `perf/${key}`,
          severity: "serious",
          message: `${key.toUpperCase()} is ${rounded}${mapping.unit} (max: ${limit}${mapping.unit})`,
          hint: getHint(`perf/${key}`),
        });
      }
    }

    const passed = violations.length === 0;

    return { pillar: "performance", passed, score, violations };
  } finally {
    await chrome.kill();
  }
}
