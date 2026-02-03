import { loadConfig as _loadConfig } from "./config";
import { runAudit as _runAudit } from "./runner";
import type { WebGuardConfig, WebGuardResult } from "./types";

export { loadConfig, resolvePreset } from "./config";
export { runAudit } from "./runner";
export { reportHuman, reportJSON } from "./reporter";
export { getHint, getHints } from "./hints";
export { presets, presetNames } from "./presets/registry";
export { launchBrowser, closeBrowser } from "./browser";
export { checkPerformance } from "./rules/performance";
export { checkA11y } from "./rules/a11y";
export { checkSeo } from "./rules/seo";
export { checkSchema } from "./rules/schema";
export { checkSecurity } from "./rules/security";
export { checkUx } from "./rules/ux";

export type {
  WebGuardConfig,
  WebGuardResult,
  PillarResult,
  Violation,
  PillarName,
  Severity,
  Device,
  PillarThresholds,
  PerformanceThresholds,
  Preset,
  CLIArgs,
} from "./types";

export async function runWebGuard(
  url: string,
  options: Partial<Omit<WebGuardConfig, "url">> = {}
): Promise<WebGuardResult> {
  const config = _loadConfig(process.cwd(), { url, ...options });
  return _runAudit(config);
}
