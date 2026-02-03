import type { BrowserInstance } from "../browser";
import type { PillarResult, Violation, WebGuardConfig } from "../types";
import { getHint } from "../hints";

interface UxData {
  hasViewport: boolean;
  imagesWithoutDimensions: string[];
  smallTouchTargets: string[];
  fontsWithoutDisplay: string[];
}

export async function checkUx(
  browser: BrowserInstance,
  config: WebGuardConfig,
): Promise<PillarResult> {
  await browser.page.goto(config.url, { waitUntil: "networkidle2", timeout: 30000 });

  const uxData = await browser.page.evaluate(() => {
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const hasViewport = viewportMeta !== null;

    const images = document.querySelectorAll("img");
    const imagesWithoutDimensions: string[] = [];
    images.forEach((img) => {
      const hasWidth = img.hasAttribute("width") || (img.style.width && img.style.width !== "auto");
      const hasHeight = img.hasAttribute("height") || (img.style.height && img.style.height !== "auto");
      if (!hasWidth || !hasHeight) {
        const src = img.getAttribute("src") ?? img.getAttribute("data-src") ?? "";
        const truncated = src.length > 80 ? src.substring(0, 80) + "..." : src;
        imagesWithoutDimensions.push(`<img src="${truncated}">`);
      }
    });

    const interactiveEls = document.querySelectorAll("a, button, input, select, textarea, [role='button']");
    const smallTouchTargets: string[] = [];
    interactiveEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)) {
        const tag = el.tagName.toLowerCase();
        const text = (el.textContent ?? "").trim().substring(0, 30);
        smallTouchTargets.push(`<${tag}>${text}</${tag}> (${Math.round(rect.width)}x${Math.round(rect.height)}px)`);
      }
    });

    const styleSheets = document.styleSheets;
    const fontsWithoutDisplay: string[] = [];
    try {
      for (let i = 0; i < styleSheets.length; i++) {
        try {
          const rules = styleSheets[i].cssRules;
          for (let j = 0; j < rules.length; j++) {
            const rule = rules[j];
            if (rule instanceof CSSFontFaceRule) {
              const display = rule.style.getPropertyValue("font-display");
              if (!display) {
                const family = rule.style.getPropertyValue("font-family");
                fontsWithoutDisplay.push(family);
              }
            }
          }
        } catch {
          // cross-origin stylesheet, skip
        }
      }
    } catch {
      // stylesheet access error, skip
    }

    return {
      hasViewport,
      imagesWithoutDimensions: imagesWithoutDimensions.slice(0, 10),
      smallTouchTargets: smallTouchTargets.slice(0, 10),
      fontsWithoutDisplay: fontsWithoutDisplay.slice(0, 5),
    };
  }) as UxData;

  const violations: Violation[] = [];
  const ignoreSeverities = config.ux.ignoreSeverities ?? [];

  if (!uxData.hasViewport && !ignoreSeverities.includes("serious")) {
    violations.push({
      rule: "ux/viewport-missing",
      severity: "serious",
      message: "Page is missing <meta name=\"viewport\">",
      hint: getHint("ux/viewport-missing"),
    });
  }

  for (const img of uxData.imagesWithoutDimensions) {
    if (ignoreSeverities.includes("moderate")) break;
    violations.push({
      rule: "ux/img-no-dimensions",
      severity: "moderate",
      message: `Image missing explicit width/height: ${img}`,
      hint: getHint("ux/img-no-dimensions"),
    });
  }

  if (config.device === "mobile") {
    for (const target of uxData.smallTouchTargets) {
      if (ignoreSeverities.includes("moderate")) break;
      violations.push({
        rule: "ux/touch-target-small",
        severity: "moderate",
        message: `Touch target too small: ${target}`,
        hint: getHint("ux/touch-target-small"),
      });
    }
  }

  for (const font of uxData.fontsWithoutDisplay) {
    if (ignoreSeverities.includes("minor")) break;
    violations.push({
      rule: "ux/font-display-missing",
      severity: "minor",
      message: `Font "${font}" missing font-display property`,
      hint: getHint("ux/font-display-missing"),
    });
  }

  const totalChecks = 4;
  const issueCategories = [
    !uxData.hasViewport,
    uxData.imagesWithoutDimensions.length > 0,
    uxData.smallTouchTargets.length > 0,
    uxData.fontsWithoutDisplay.length > 0,
  ].filter(Boolean).length;

  const score = Math.round(((totalChecks - issueCategories) / totalChecks) * 100);

  return { pillar: "ux", passed: violations.length === 0, score, violations };
}
