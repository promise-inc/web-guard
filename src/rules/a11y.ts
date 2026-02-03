import type { BrowserInstance } from "../browser";
import type { PillarResult, Violation, WebGuardConfig, Severity } from "../types";

interface AxeViolation {
  id: string;
  impact: string;
  description: string;
  nodes: Array<{
    html: string;
  }>;
}

interface AxeResults {
  violations: AxeViolation[];
  passes: Array<unknown>;
}

function mapImpactToSeverity(impact: string): Severity {
  switch (impact) {
    case "critical": return "critical";
    case "serious": return "serious";
    case "moderate": return "moderate";
    default: return "minor";
  }
}

export async function checkA11y(
  browser: BrowserInstance,
  config: WebGuardConfig,
): Promise<PillarResult> {
  const axeCore = await import("axe-core");
  const axeSource = axeCore.source;

  await browser.page.goto(config.url, { waitUntil: "networkidle2", timeout: 30000 });

  await browser.page.evaluate((src: unknown) => {
    const script = document.createElement("script");
    script.textContent = src as string;
    document.head.appendChild(script);
  }, axeSource);

  const axeResults = await browser.page.evaluate(() => {
    return new Promise<AxeResults>((resolve, reject) => {
      const win = window as unknown as Record<string, unknown>;
      const axe = win["axe"] as { run: () => Promise<AxeResults> } | undefined;
      if (!axe) {
        reject(new Error("axe-core not loaded"));
        return;
      }
      axe.run().then(resolve).catch(reject);
    });
  }) as AxeResults;

  const ignoreSeverities = config.a11y.ignoreSeverities ?? [];
  const violations: Violation[] = [];

  for (const v of axeResults.violations) {
    const severity = mapImpactToSeverity(v.impact);
    if (ignoreSeverities.includes(severity)) continue;

    const element = v.nodes.length > 0 ? v.nodes[0].html : undefined;

    violations.push({
      rule: "a11y/violation",
      severity,
      message: `${v.id}: ${v.description}`,
      element,
      hint: "Run axe DevTools in your browser for detailed element-level guidance.",
    });
  }

  const totalChecks = axeResults.violations.length + (Array.isArray(axeResults.passes) ? axeResults.passes.length : 0);
  const passedChecks = totalChecks - axeResults.violations.length;
  const score = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 100;

  const passed = violations.length === 0 && score >= config.a11y.minScore;

  if (score < config.a11y.minScore && !violations.some((v) => v.rule === "a11y/score")) {
    violations.push({
      rule: "a11y/score",
      severity: "serious",
      message: `A11y score ${score} is below minimum ${config.a11y.minScore}`,
    });
  }

  return { pillar: "a11y", passed: violations.length === 0, score, violations };
}
