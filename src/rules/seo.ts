import type { BrowserInstance } from "../browser";
import type { PillarResult, Violation, WebGuardConfig } from "../types";
import { getHint } from "../hints";

interface SeoData {
  title: string | null;
  description: string | null;
  h1Count: number;
  headings: number[];
  hasCanonical: boolean;
  hasRobotsMeta: boolean;
  hasViewport: boolean;
}

export async function checkSeo(
  browser: BrowserInstance,
  config: WebGuardConfig,
): Promise<PillarResult> {
  await browser.page.goto(config.url, { waitUntil: "networkidle2", timeout: 30000 });

  const seoData = await browser.page.evaluate(() => {
    const titleEl = document.querySelector("title");
    const descEl = document.querySelector('meta[name="description"]');
    const h1s = document.querySelectorAll("h1");
    const headingEls = document.querySelectorAll("h1, h2, h3, h4, h5, h6");
    const headings: number[] = [];
    headingEls.forEach((el) => {
      headings.push(parseInt(el.tagName.charAt(1), 10));
    });

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    const robotsEl = document.querySelector('meta[name="robots"]');
    const viewportEl = document.querySelector('meta[name="viewport"]');

    return {
      title: titleEl ? titleEl.textContent : null,
      description: descEl ? descEl.getAttribute("content") : null,
      h1Count: h1s.length,
      headings,
      hasCanonical: canonicalEl !== null,
      hasRobotsMeta: robotsEl !== null,
      hasViewport: viewportEl !== null,
    };
  }) as SeoData;

  const violations: Violation[] = [];
  const ignoreSeverities = config.seo.ignoreSeverities ?? [];

  function addViolation(rule: string, severity: "critical" | "serious" | "moderate" | "minor", message: string): void {
    if (ignoreSeverities.includes(severity)) return;
    violations.push({ rule, severity, message, hint: getHint(rule) });
  }

  if (!seoData.title) {
    addViolation("seo/title-missing", "critical", "Page is missing a <title> tag");
  } else if (seoData.title.length > 60) {
    addViolation("seo/title-length", "moderate", `Title is ${seoData.title.length} chars (max: 60)`);
  }

  if (!seoData.description) {
    addViolation("seo/description-missing", "serious", "Page is missing <meta name=\"description\">");
  } else if (seoData.description.length > 160) {
    addViolation("seo/description-length", "moderate", `Meta description is ${seoData.description.length} chars (max: 160)`);
  }

  if (seoData.h1Count === 0) {
    addViolation("seo/h1-missing", "serious", "Page has no <h1> element");
  } else if (seoData.h1Count > 1) {
    addViolation("seo/h1-multiple", "moderate", `Page has ${seoData.h1Count} <h1> elements (expected: 1)`);
  }

  if (seoData.headings.length > 1) {
    for (let i = 1; i < seoData.headings.length; i++) {
      if (seoData.headings[i] > seoData.headings[i - 1] + 1) {
        addViolation("seo/heading-hierarchy", "moderate", `Heading hierarchy skips level: h${seoData.headings[i - 1]} -> h${seoData.headings[i]}`);
        break;
      }
    }
  }

  if (!seoData.hasCanonical) {
    addViolation("seo/canonical-missing", "moderate", "Page is missing <link rel=\"canonical\">");
  }

  if (!seoData.hasRobotsMeta) {
    addViolation("seo/robots-meta-missing", "minor", "Page is missing <meta name=\"robots\">");
  }

  if (!seoData.hasViewport) {
    addViolation("seo/viewport-missing", "serious", "Page is missing <meta name=\"viewport\">");
  }

  const baseUrl = new URL(config.url);
  const origin = baseUrl.origin;

  try {
    const sitemapRes = await fetch(`${origin}/sitemap.xml`);
    if (!sitemapRes.ok) {
      addViolation("seo/sitemap-missing", "moderate", "No /sitemap.xml found (HTTP " + sitemapRes.status + ")");
    }
  } catch {
    addViolation("seo/sitemap-missing", "moderate", "Could not fetch /sitemap.xml");
  }

  try {
    const robotsRes = await fetch(`${origin}/robots.txt`);
    if (!robotsRes.ok) {
      addViolation("seo/robots-txt-missing", "moderate", "No /robots.txt found (HTTP " + robotsRes.status + ")");
    }
  } catch {
    addViolation("seo/robots-txt-missing", "moderate", "Could not fetch /robots.txt");
  }

  const totalChecks = 10;
  const passedChecks = totalChecks - violations.length;
  const score = Math.round((passedChecks / totalChecks) * 100);
  const passed = violations.length === 0 && score >= config.seo.minScore;

  return { pillar: "seo", passed: violations.length === 0, score, violations };
}
