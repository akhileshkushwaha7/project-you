// Renders public/icons/icon.svg into the PNG sizes the PWA manifest needs.
// Usage: npm run icons   (requires `playwright` with chromium available)
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const svg = await readFile(new URL("../public/icons/icon.svg", import.meta.url), "utf8");
const browser = await chromium.launch();
const page = await browser.newPage();

async function render(size, file, { padding = 0, bg = "transparent" } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - padding * 2;
  await page.setContent(
    `<html><body style="margin:0;background:${bg};display:grid;place-items:center;width:${size}px;height:${size}px">
       <div style="width:${inner}px;height:${inner}px">${svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `)}</div>
     </body></html>`
  );
  await page.screenshot({ path: new URL(`../public/icons/${file}`, import.meta.url).pathname, omitBackground: bg === "transparent" });
  console.log("✓", file);
}

await render(192, "icon-192.png");
await render(512, "icon-512.png");
await render(180, "apple-touch-icon.png", { bg: "#07080b" });
await render(512, "icon-maskable-512.png", { padding: 56, bg: "#07080b" });
await render(32, "favicon-32.png");
await browser.close();
