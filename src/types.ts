export type Device = "mobile" | "desktop";

export type Severity = "critical" | "serious" | "moderate" | "minor";

export type PillarName = "performance" | "a11y" | "seo" | "schema" | "security" | "ux";

export interface Violation {
  rule: string;
  severity: Severity;
  message: string;
  element?: string;
  hint?: string;
}

export interface PillarResult {
  pillar: PillarName;
  passed: boolean;
  score: number;
  violations: Violation[];
}

export interface WebGuardResult {
  passed: boolean;
  url: string;
  device: Device;
  score: number;
  pillarResults: PillarResult[];
  timestamp: string;
}

export interface PillarThresholds {
  minScore: number;
  maxViolations?: number;
  ignoreSeverities?: Severity[];
}

export interface PerformanceThresholds extends PillarThresholds {
  lcp?: number;
  cls?: number;
  inp?: number;
  ttfb?: number;
  fcp?: number;
}

export interface WebGuardConfig {
  url: string;
  device: Device;
  preset?: string;
  pillars: PillarName[];
  performance: PerformanceThresholds;
  a11y: PillarThresholds;
  seo: PillarThresholds;
  schema: PillarThresholds;
  security: PillarThresholds;
  ux: PillarThresholds;
}

export interface Preset {
  pillars: PillarName[];
  device: Device;
  performance: PerformanceThresholds;
  a11y: PillarThresholds;
  seo: PillarThresholds;
  schema: PillarThresholds;
  security: PillarThresholds;
  ux: PillarThresholds;
}

export interface CLIArgs {
  url?: string;
  preset?: string;
  device?: Device;
  json: boolean;
  ci: boolean;
  help: boolean;
  pillars?: PillarName[];
}
