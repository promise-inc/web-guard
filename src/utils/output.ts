import type { PillarResult, Violation, WebGuardResult } from "../types";

const COLORS = {
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  reset: "\x1b[0m",
};

let ciMode = false;

export function setCIMode(enabled: boolean): void {
  ciMode = enabled;
}

function c(color: keyof typeof COLORS, text: string): string {
  if (ciMode) return text;
  return `${COLORS[color]}${text}${COLORS.reset}`;
}

function bc(color: keyof typeof COLORS, text: string): string {
  if (ciMode) return text;
  return `${COLORS.bold}${COLORS[color]}${text}${COLORS.reset}`;
}

export function printHeader(url: string, device: string): void {
  console.log();
  console.log(bc("cyan", "web-guard"));
  console.log();
  console.log(`  URL:    ${c("cyan", url)}`);
  console.log(`  Device: ${c("cyan", device)}`);
  console.log();
}

export function printPillarHeader(pillar: string, passed: boolean, score: number): void {
  const icon = passed ? c("green", "✔") : c("red", "✖");
  const scoreStr = passed ? c("green", String(score)) : c("red", String(score));
  const pillarLabel = bc("cyan", pillar.toUpperCase());
  console.log(`  ${icon} ${pillarLabel}  Score: ${scoreStr}`);
}

export function printViolation(violation: Violation): void {
  const severityColors: Record<string, keyof typeof COLORS> = {
    critical: "red",
    serious: "red",
    moderate: "yellow",
    minor: "dim",
  };
  const color = severityColors[violation.severity] ?? "dim";
  const severityTag = c(color, `[${violation.severity}]`);
  console.log(`    ${severityTag} ${violation.message}`);
  if (violation.element) {
    console.log(`      ${c("dim", violation.element)}`);
  }
}

export function printHint(hint: string): void {
  console.log(`      ${c("yellow", "→")} ${c("dim", hint)}`);
}

export function printSummary(result: WebGuardResult): void {
  console.log();
  const passedPillars = result.pillarResults.filter((p) => p.passed).length;
  const totalPillars = result.pillarResults.length;

  if (result.passed) {
    console.log(`  ${bc("green", `✔ All ${totalPillars} pillars passed`)}  ${c("dim", `(score: ${result.score})`)}`);
  } else {
    const failedCount = totalPillars - passedPillars;
    console.log(
      `  ${bc("red", `✖ ${failedCount} of ${totalPillars} pillars failed`)}  ${c("dim", `(score: ${result.score})`)}`
    );
  }
  console.log();
}

export function printError(message: string): void {
  console.error(`\n  ${c("red", `✖ ${message}`)}\n`);
}
