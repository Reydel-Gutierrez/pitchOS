/**
 * Renders the REYS brand files from src/components/brand.ts:
 *   src/app/icon.svg            favicon (compact mark)
 *   src/app/apple-icon.png      iPhone home-screen icon, 180x180
 *   src/app/opengraph-image.png link preview, 1200x630
 *   .brand-preview.png          contact sheet for checking the artwork (not committed)
 * Run: npx tsx scripts/brand.mts   (needs Playwright's Chromium and internet for the Jost font)
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { BRAND, crestSvg, markSvg } from "../src/components/brand";

const FONT = "Jost";
const head = `<link rel="preconnect" href="https://fonts.gstatic.com"><link href="https://fonts.googleapis.com/css2?family=Jost:wght@500;700&display=block" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{font-family:Jost,sans-serif}svg{display:block}</style>`;

writeFileSync("src/app/icon.svg", markSvg() + "\n");

// Uses an installed browser when Playwright's own Chromium isn't downloaded (BRAND_BROWSER=msedge|chrome).
const browser = await chromium.launch(process.env.BRAND_BROWSER ? { channel: process.env.BRAND_BROWSER } : {});
async function shot(html: string, w: number, h: number, out: string) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<!doctype html><html><head>${head}</head><body>${html}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: out });
  await page.close();
  console.log("wrote", out);
}

const crest = crestSvg({ font: FONT });

await shot(
  `<div style="width:180px;height:180px;background:${BRAND.ink};display:grid;place-items:center">
     <div style="width:150px;height:150px">${markSvg()}</div></div>`,
  180, 180, "src/app/apple-icon.png",
);

await shot(
  `<div style="width:1200px;height:630px;background:#fff;display:flex;align-items:center;gap:72px;padding:0 96px">
     <div style="width:430px;height:430px;flex:none">${crest}</div>
     <div>
       <div style="font-weight:700;font-size:136px;letter-spacing:.05em;line-height:1;color:${BRAND.ink}">REYS</div>
       <div style="width:120px;height:6px;background:${BRAND.gold};margin:28px 0 26px"></div>
       <div style="font-weight:500;font-size:34px;line-height:1.25;letter-spacing:.02em;color:${BRAND.ink}">Soccer League<br>Management System</div>
       <div style="font-weight:500;font-size:24px;margin-top:26px;color:#707072;letter-spacing:.08em">REYSLEAGUE.COM</div>
     </div></div>`,
  1200, 630, "src/app/opengraph-image.png",
);

const cell = (bg: string, inner: string) => `<div style="background:${bg};padding:20px;display:flex;align-items:center;gap:20px">${inner}</div>`;
const sized = (svg: string, s: number, color = "") => `<div style="width:${s}px;height:${s}px;${color}">${svg}</div>`;
await shot(
  `<div style="display:grid;grid-template-columns:1fr 1fr;width:1200px">
    ${cell("#fff", sized(crest, 512))}
    ${cell("#111", sized(crestSvg({ font: FONT, onDark: true }), 512))}
    ${cell("#fff", [128, 64, 32, 16].map((s) => sized(crest, s)).join("") + [64, 32, 16].map((s) => sized(markSvg(), s)).join(""))}
    ${cell("#111", [64, 32, 16].map((s) => sized(markSvg(), s)).join("") + [32, 16].map((s) => sized(markSvg({ mono: true }), s, "color:rgba(255,255,255,.8)")).join(""))}
  </div>`,
  1200, 800, ".brand-preview.png",
);

await browser.close();
