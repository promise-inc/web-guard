const RULE_HINTS: Record<string, string> = {
  "perf/lcp": "Optimize the largest image/video. Use <link rel=\"preload\"> for critical resources.",
  "perf/cls": "Set explicit width/height on images and videos. Avoid inserting content dynamically.",
  "perf/inp": "Break up long tasks (>50ms). Use Web Workers for heavy computation.",
  "perf/ttfb": "Use a CDN. Optimize server-side rendering or database queries.",
  "perf/fcp": "Eliminate render-blocking resources. Inline critical CSS.",
  "perf/score": "Run Lighthouse locally to identify the biggest opportunities.",

  "a11y/violation": "Run axe DevTools in your browser for detailed element-level guidance.",

  "seo/title-missing": "Add a unique <title> tag to every page.",
  "seo/title-length": "Keep <title> under 60 characters for search result display.",
  "seo/description-missing": "Add <meta name=\"description\"> with a compelling summary.",
  "seo/description-length": "Keep meta description under 160 characters.",
  "seo/h1-missing": "Every page should have exactly one <h1> element.",
  "seo/h1-multiple": "Use only one <h1> per page. Use <h2>-<h6> for sub-sections.",
  "seo/heading-hierarchy": "Headings should follow a logical order (h1 > h2 > h3). Don't skip levels.",
  "seo/canonical-missing": "Add <link rel=\"canonical\"> to prevent duplicate content issues.",
  "seo/robots-meta-missing": "Add <meta name=\"robots\"> to control search engine indexing.",
  "seo/viewport-missing": "Add <meta name=\"viewport\"> for proper mobile rendering.",
  "seo/sitemap-missing": "Create a /sitemap.xml so search engines can discover all pages.",
  "seo/robots-txt-missing": "Create a /robots.txt to guide search engine crawlers.",

  "schema/missing": "Add JSON-LD structured data for better search result appearance.",
  "schema/invalid-json": "Fix the JSON syntax in your <script type=\"application/ld+json\"> block.",
  "schema/no-type": "Every JSON-LD block must have an @type property.",
  "schema/missing-field": "Add the required field to improve structured data completeness.",

  "security/csp-missing": "Add Content-Security-Policy header to prevent XSS attacks.",
  "security/hsts-missing": "Add Strict-Transport-Security header to enforce HTTPS.",
  "security/x-frame-missing": "Add X-Frame-Options header to prevent clickjacking.",
  "security/referrer-missing": "Add Referrer-Policy header to control referrer information.",
  "security/permissions-missing": "Add Permissions-Policy header to restrict browser features.",

  "ux/viewport-missing": "Add <meta name=\"viewport\"> for responsive design.",
  "ux/img-no-dimensions": "Add explicit width and height to <img> tags to prevent layout shifts.",
  "ux/touch-target-small": "Make interactive elements at least 44x44px for comfortable touch interaction.",
  "ux/font-display-missing": "Use font-display: swap or optional on @font-face to avoid invisible text.",
};

export function getHint(rule: string): string | undefined {
  return RULE_HINTS[rule];
}

export function getHints(rules: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rule of rules) {
    const hint = RULE_HINTS[rule];
    if (hint) {
      result[rule] = hint;
    }
  }
  return result;
}
