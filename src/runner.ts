import type { WebGuardConfig, WebGuardResult, PillarResult, PillarName } from "./types";
import { launchBrowser, closeBrowser } from "./browser";
import { checkPerformance } from "./rules/performance";
import { checkA11y } from "./rules/a11y";
import { checkSeo } from "./rules/seo";
import { checkSchema } from "./rules/schema";
import { checkSecurity } from "./rules/security";
import { checkUx } from "./rules/ux";

export async function runAudit(config: WebGuardConfig): Promise<WebGuardResult> {
  const pillarResults: PillarResult[] = [];
  const enabledPillars = new Set<PillarName>(config.pillars);

  const needsBrowser = enabledPillars.has("a11y") ||
    enabledPillars.has("seo") ||
    enabledPillars.has("schema") ||
    enabledPillars.has("ux");

  const browser = needsBrowser ? await launchBrowser(config.device) : null;

  try {
    if (enabledPillars.has("performance")) {
      const result = await checkPerformance(config);
      pillarResults.push(result);
    }

    if (browser) {
      if (enabledPillars.has("a11y")) {
        const result = await checkA11y(browser, config);
        pillarResults.push(result);
      }

      if (enabledPillars.has("seo")) {
        const result = await checkSeo(browser, config);
        pillarResults.push(result);
      }

      if (enabledPillars.has("schema")) {
        const result = await checkSchema(browser, config);
        pillarResults.push(result);
      }

      if (enabledPillars.has("ux")) {
        const result = await checkUx(browser, config);
        pillarResults.push(result);
      }
    }

    if (enabledPillars.has("security")) {
      const result = await checkSecurity(config);
      pillarResults.push(result);
    }

    const totalScore = pillarResults.length > 0
      ? Math.round(pillarResults.reduce((sum, p) => sum + p.score, 0) / pillarResults.length)
      : 0;

    const passed = pillarResults.every((p) => p.passed);

    return {
      passed,
      url: config.url,
      device: config.device,
      score: totalScore,
      pillarResults,
      timestamp: new Date().toISOString(),
    };
  } finally {
    if (browser) {
      await closeBrowser(browser);
    }
  }
}
