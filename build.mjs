import assert from "node:assert/strict";
import fs from "node:fs";

const home = "https://emilyreviewsdonuts.com/";
const files = {
    "index.html": "index.html",
    "assets/style.css": "assets/style.css",
    "assets/awning.svg": "assets/awning.svg",
    "assets/bow-donut.svg": "assets/bow-donut.svg",
    "assets/display.woff2": "node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2",
    "assets/sans.woff2": "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
    "assets/caprasimo-license.txt": "node_modules/@fontsource/caprasimo/LICENSE",
    "assets/dm-sans-license.txt": "node_modules/@fontsource-variable/dm-sans/LICENSE",
};

const html = fs.readFileSync("index.html", "utf8");
assert.ok(html.includes(`rel="canonical" href="${home}"`));
assert.match(html, /coming soon/i);
assert.doesNotMatch(html, /noindex/i);
for (const source of Object.values(files)) assert.ok(fs.statSync(source).size > 0, source);
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (url.startsWith("#")) {
        assert.ok(html.includes(`id="${url.slice(1)}"`), `Missing SVG reference: ${url}`);
        continue;
    }
    assert.ok(url === home || Object.hasOwn(files, url), `Unexpected link: ${url}`);
}

if (!process.argv.includes("--check")) {
    fs.rmSync("dist", { recursive: true, force: true });
    fs.mkdirSync("dist/assets", { recursive: true });
    for (const [out, source] of Object.entries(files)) fs.copyFileSync(source, "dist/" + out);
    fs.writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${home}sitemap.xml\n`);
    fs.writeFileSync("dist/sitemap.xml",
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${home}</loc></url></urlset>\n`);
}
