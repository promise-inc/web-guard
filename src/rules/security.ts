import type { PillarResult, Violation, WebGuardConfig } from "../types";
import { getHint } from "../hints";

const REQUIRED_HEADERS: Array<{ header: string; rule: string; severity: "critical" | "serious" | "moderate" | "minor" }> = [
  { header: "content-security-policy", rule: "security/csp-missing", severity: "serious" },
  { header: "strict-transport-security", rule: "security/hsts-missing", severity: "serious" },
  { header: "x-frame-options", rule: "security/x-frame-missing", severity: "moderate" },
  { header: "referrer-policy", rule: "security/referrer-missing", severity: "moderate" },
  { header: "permissions-policy", rule: "security/permissions-missing", severity: "moderate" },
];

export async function checkSecurity(config: WebGuardConfig): Promise<PillarResult> {
  const violations: Violation[] = [];
  const ignoreSeverities = config.security.ignoreSeverities ?? [];

  let headers: Headers;

  try {
    const response = await fetch(config.url, { method: "GET", redirect: "follow" });
    headers = response.headers;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      pillar: "security",
      passed: false,
      score: 0,
      violations: [{
        rule: "security/fetch-error",
        severity: "critical",
        message: `Could not fetch URL: ${message}`,
      }],
    };
  }

  let presentCount = 0;

  for (const check of REQUIRED_HEADERS) {
    const value = headers.get(check.header);

    if (!value) {
      if (!ignoreSeverities.includes(check.severity)) {
        violations.push({
          rule: check.rule,
          severity: check.severity,
          message: `Missing ${check.header} header`,
          hint: getHint(check.rule),
        });
      }
    } else {
      presentCount++;
    }
  }

  const score = Math.round((presentCount / REQUIRED_HEADERS.length) * 100);

  return { pillar: "security", passed: violations.length === 0, score, violations };
}
