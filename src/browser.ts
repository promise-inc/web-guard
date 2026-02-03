export interface BrowserPage {
  goto: (url: string, options?: Record<string, unknown>) => Promise<unknown>;
  evaluate: (fn: Function, ...args: unknown[]) => Promise<unknown>;
  content: () => Promise<string>;
  close: () => Promise<void>;
  setViewport: (viewport: { width: number; height: number }) => Promise<void>;
}

export interface BrowserInstance {
  page: BrowserPage;
  close: () => Promise<void>;
}

export async function launchBrowser(device: "mobile" | "desktop"): Promise<BrowserInstance> {
  const puppeteer = await import("puppeteer");
  const browser = await puppeteer.default.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
  });

  const page = await browser.newPage();

  const viewport = device === "mobile"
    ? { width: 375, height: 812 }
    : { width: 1280, height: 800 };
  await page.setViewport(viewport);

  return {
    page: page as unknown as BrowserPage,
    close: async () => {
      await browser.close();
    },
  };
}

export async function closeBrowser(instance: BrowserInstance): Promise<void> {
  await instance.close();
}
