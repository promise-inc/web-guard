import * as fs from "node:fs";
import * as path from "node:path";
import type { WebGuardConfig, PillarName, PerformanceThresholds, PillarThresholds } from "./types";
import { presets } from "./presets/registry";

const ALL_PILLARS: PillarName[] = ["performance", "a11y", "seo", "schema", "security", "ux"];

const DEFAULT_PERF: PerformanceThresholds = {
  minScore: 80,
  lcp: 2500,
  cls: 0.1,
  inp: 200,
  ttfb: 800,
  fcp: 1800,
};

const DEFAULT_PILLAR: PillarThresholds = {
  minScore: 80,
};

const DEFAULT_CONFIG: Omit<WebGuardConfig, "url"> = {
  device: "mobile",
  pillars: ALL_PILLARS,
  performance: DEFAULT_PERF,
  a11y: { ...DEFAULT_PILLAR },
  seo: { ...DEFAULT_PILLAR },
  schema: { ...DEFAULT_PILLAR },
  security: { ...DEFAULT_PILLAR },
  ux: { ...DEFAULT_PILLAR },
};

const CONFIG_FILES = [
  "web-guard.config.ts",
  "web-guard.config.js",
  "web-guard.config.json",
];

function loadConfigFile(cwd: string): Partial<WebGuardConfig> | undefined {
  for (const file of CONFIG_FILES) {
    const filePath = path.join(cwd, file);
    if (fs.existsSync(filePath)) {
      if (file.endsWith(".json")) {
        const content = fs.readFileSync(filePath, "utf-8");
        return JSON.parse(content) as Partial<WebGuardConfig>;
      }
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const loaded = require(filePath);
      return (loaded.default ?? loaded) as Partial<WebGuardConfig>;
    }
  }

  const pkgPath = path.join(cwd, "package.json");
  if (fs.existsSync(pkgPath)) {
    const content = fs.readFileSync(pkgPath, "utf-8");
    const pkg = JSON.parse(content) as Record<string, unknown>;
    if (pkg["web-guard"] && typeof pkg["web-guard"] === "object") {
      return pkg["web-guard"] as Partial<WebGuardConfig>;
    }
  }

  return undefined;
}

export function resolvePreset(name: string): Partial<WebGuardConfig> {
  const preset = presets[name];
  if (!preset) {
    throw new Error(
      `Unknown preset "${name}". Available: ${Object.keys(presets).join(", ")}`
    );
  }
  return {
    device: preset.device,
    pillars: preset.pillars,
    performance: { ...preset.performance },
    a11y: { ...preset.a11y },
    seo: { ...preset.seo },
    schema: { ...preset.schema },
    security: { ...preset.security },
    ux: { ...preset.ux },
  };
}

function mergePillarThresholds(
  base: PillarThresholds,
  ...overrides: (Partial<PillarThresholds> | undefined)[]
): PillarThresholds {
  let result = { ...base };
  for (const override of overrides) {
    if (override) {
      result = { ...result, ...override };
    }
  }
  return result;
}

function mergePerfThresholds(
  base: PerformanceThresholds,
  ...overrides: (Partial<PerformanceThresholds> | undefined)[]
): PerformanceThresholds {
  let result = { ...base };
  for (const override of overrides) {
    if (override) {
      result = { ...result, ...override };
    }
  }
  return result;
}

export function loadConfig(
  cwd: string,
  overrides: Partial<WebGuardConfig> = {}
): WebGuardConfig {
  const fileConfig = loadConfigFile(cwd) ?? {};

  let presetConfig: Partial<WebGuardConfig> = {};
  const presetName = overrides.preset ?? fileConfig.preset;
  if (presetName) {
    presetConfig = resolvePreset(presetName);
  }

  const url = overrides.url ?? fileConfig.url ?? "";

  const merged: WebGuardConfig = {
    url,
    device: overrides.device ?? fileConfig.device ?? presetConfig.device ?? DEFAULT_CONFIG.device,
    preset: presetName,
    pillars: overrides.pillars ?? fileConfig.pillars ?? presetConfig.pillars ?? DEFAULT_CONFIG.pillars,
    performance: mergePerfThresholds(
      DEFAULT_PERF,
      presetConfig.performance,
      fileConfig.performance,
      overrides.performance,
    ),
    a11y: mergePillarThresholds(
      DEFAULT_PILLAR,
      presetConfig.a11y,
      fileConfig.a11y,
      overrides.a11y,
    ),
    seo: mergePillarThresholds(
      DEFAULT_PILLAR,
      presetConfig.seo,
      fileConfig.seo,
      overrides.seo,
    ),
    schema: mergePillarThresholds(
      DEFAULT_PILLAR,
      presetConfig.schema,
      fileConfig.schema,
      overrides.schema,
    ),
    security: mergePillarThresholds(
      DEFAULT_PILLAR,
      presetConfig.security,
      fileConfig.security,
      overrides.security,
    ),
    ux: mergePillarThresholds(
      DEFAULT_PILLAR,
      presetConfig.ux,
      fileConfig.ux,
      overrides.ux,
    ),
  };

  if (!merged.url) {
    throw new Error("URL is required. Use --url <url>.");
  }

  return merged;
}
