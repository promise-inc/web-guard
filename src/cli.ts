#!/usr/bin/env node

import { loadConfig } from "./config";
import { runAudit } from "./runner";
import { reportHuman, reportJSON } from "./reporter";
import { presetNames } from "./presets/registry";
import { setCIMode, printError } from "./utils/output";
import type { CLIArgs, PillarName } from "./types";

const VALID_PILLARS: PillarName[] = ["performance", "a11y", "seo", "schema", "security", "ux"];

function parseArgs(args: string[]): CLIArgs {
  let url: string | undefined;
  let preset: string | undefined;
  let device: "mobile" | "desktop" | undefined;
  let json = false;
  let ci = false;
  let help = false;
  let pillars: PillarName[] | undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === "--url") {
      url = args[i + 1];
      i++;
    } else if (arg === "--preset" || arg === "-p") {
      preset = args[i + 1];
      i++;
    } else if (arg === "--device") {
      const val = args[i + 1];
      if (val === "mobile" || val === "desktop") {
        device = val;
      }
      i++;
    } else if (arg === "--pillars") {
      const val = args[i + 1];
      if (val) {
        pillars = val.split(",").filter((p): p is PillarName =>
          VALID_PILLARS.includes(p as PillarName)
        );
      }
      i++;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--ci") {
      ci = true;
    } else if (arg === "--help" || arg === "-h") {
      help = true;
    }
  }

  return { url, preset, device, json, ci, help, pillars };
}

function printHelp(): void {
  console.log(`
  \x1b[1m\x1b[36mweb-guard\x1b[0m — All-in-one web quality guard

  \x1b[1mUsage:\x1b[0m
    npx web-guard --url https://example.com
    npx web-guard --url https://example.com --preset recommended
    npx web-guard --url https://example.com --pillars performance,seo

  \x1b[1mOptions:\x1b[0m
    --url <url>                URL to audit
    -p, --preset <name>        Use a built-in preset
    --device <mobile|desktop>  Device emulation (default: mobile)
    --pillars <list>           Comma-separated pillars to run
    --json                     Output results as JSON
    --ci                       CI mode (no colors, clean output)
    -h, --help                 Show this help message

  \x1b[1mPillars:\x1b[0m
    performance                Lighthouse performance score + Web Vitals
    a11y                       WCAG accessibility via axe-core
    seo                        Title, meta, headings, sitemap, robots
    schema                     JSON-LD structured data validation
    security                   Security response headers
    ux                         Viewport, image dimensions, touch targets

  \x1b[1mPresets:\x1b[0m
    ${presetNames.join(", ")}

  \x1b[1mConfig files:\x1b[0m
    web-guard.config.ts | web-guard.config.js | web-guard.config.json | package.json
`);
}

async function main(): Promise<void> {
  const parsed = parseArgs(process.argv.slice(2));

  if (parsed.help) {
    printHelp();
    return;
  }

  if (parsed.ci) {
    setCIMode(true);
  }

  try {
    const cwd = process.cwd();
    const config = loadConfig(cwd, {
      url: parsed.url,
      preset: parsed.preset,
      device: parsed.device,
      pillars: parsed.pillars,
    });

    const result = await runAudit(config);

    if (parsed.json) {
      reportJSON(result);
    } else {
      reportHuman(result);
    }

    if (!result.passed) {
      process.exit(1);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    printError(message);
    process.exit(2);
  }
}

main();
