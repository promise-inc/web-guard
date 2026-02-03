import type { BrowserInstance } from "../browser";
import type { PillarResult, Violation, WebGuardConfig } from "../types";
import { getHint } from "../hints";

const REQUIRED_FIELDS: Record<string, string[]> = {
  Organization: ["name", "url"],
  WebSite: ["name", "url"],
  Product: ["name"],
  Article: ["headline", "author"],
  BlogPosting: ["headline", "author"],
  LocalBusiness: ["name", "address"],
  Person: ["name"],
  BreadcrumbList: ["itemListElement"],
  FAQPage: ["mainEntity"],
  WebPage: ["name"],
  Event: ["name", "startDate", "location"],
  Recipe: ["name", "recipeIngredient"],
  VideoObject: ["name", "uploadDate"],
  ImageObject: ["contentUrl"],
  Service: ["name"],
  SoftwareApplication: ["name"],
  Course: ["name", "provider"],
  Review: ["reviewBody", "author"],
  HowTo: ["name", "step"],
};

export async function checkSchema(
  browser: BrowserInstance,
  config: WebGuardConfig,
): Promise<PillarResult> {
  await browser.page.goto(config.url, { waitUntil: "networkidle2", timeout: 30000 });

  const jsonLdBlocks = await browser.page.evaluate(() => {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    const blocks: string[] = [];
    scripts.forEach((s) => {
      if (s.textContent) {
        blocks.push(s.textContent);
      }
    });
    return blocks;
  }) as string[];

  const violations: Violation[] = [];
  const ignoreSeverities = config.schema.ignoreSeverities ?? [];

  if (jsonLdBlocks.length === 0) {
    if (!ignoreSeverities.includes("moderate")) {
      violations.push({
        rule: "schema/missing",
        severity: "moderate",
        message: "No JSON-LD structured data found on the page",
        hint: getHint("schema/missing"),
      });
    }

    return { pillar: "schema", passed: violations.length === 0, score: 0, violations };
  }

  let validBlocks = 0;

  for (let i = 0; i < jsonLdBlocks.length; i++) {
    const raw = jsonLdBlocks[i];
    let parsed: Record<string, unknown>;

    try {
      parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      if (!ignoreSeverities.includes("serious")) {
        violations.push({
          rule: "schema/invalid-json",
          severity: "serious",
          message: `JSON-LD block #${i + 1} contains invalid JSON`,
          hint: getHint("schema/invalid-json"),
        });
      }
      continue;
    }

    const schemas = Array.isArray(parsed["@graph"])
      ? (parsed["@graph"] as Record<string, unknown>[])
      : [parsed];

    for (const schema of schemas) {
      const schemaType = schema["@type"];
      if (!schemaType) {
        if (!ignoreSeverities.includes("serious")) {
          violations.push({
            rule: "schema/no-type",
            severity: "serious",
            message: `JSON-LD block #${i + 1} is missing @type property`,
            hint: getHint("schema/no-type"),
          });
        }
        continue;
      }

      const typeName = Array.isArray(schemaType) ? String(schemaType[0]) : String(schemaType);
      const requiredFields = REQUIRED_FIELDS[typeName];

      if (requiredFields) {
        for (const field of requiredFields) {
          if (schema[field] === undefined) {
            if (!ignoreSeverities.includes("moderate")) {
              violations.push({
                rule: "schema/missing-field",
                severity: "moderate",
                message: `${typeName} is missing required field "${field}"`,
                hint: getHint("schema/missing-field"),
              });
            }
          }
        }
      }

      validBlocks++;
    }
  }

  const totalBlocks = jsonLdBlocks.length;
  const score = totalBlocks > 0 ? Math.round((validBlocks / totalBlocks) * 100) : 0;

  return { pillar: "schema", passed: violations.length === 0, score, violations };
}
