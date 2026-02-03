import type { WebGuardResult } from "./types";
import {
  printHeader,
  printPillarHeader,
  printViolation,
  printHint,
  printSummary,
} from "./utils/output";

export function reportHuman(result: WebGuardResult): void {
  printHeader(result.url, result.device);

  for (const pillar of result.pillarResults) {
    printPillarHeader(pillar.pillar, pillar.passed, pillar.score);

    for (const violation of pillar.violations) {
      printViolation(violation);
      if (violation.hint) {
        printHint(violation.hint);
      }
    }

    console.log();
  }

  printSummary(result);
}

export function reportJSON(result: WebGuardResult): void {
  console.log(JSON.stringify(result, null, 2));
}
