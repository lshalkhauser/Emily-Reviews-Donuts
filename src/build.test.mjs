import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { categories } from "./model.mjs";

test("search metadata matches the published pages and visible review", (t) => {
    const cwd = fs.mkdtempSync(join(tmpdir(), "donut-build-"));
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    fs.symlinkSync(resolve("node_modules"), join(cwd, "node_modules"), "junction");
    for (const dir of ["assets", "photos", "reviews"]) fs.mkdirSync(join(cwd, dir));
    const home = "https://example.org/";
    const config = JSON.parse(fs.readFileSync("config.json"));
    fs.writeFileSync(join(cwd, "config.json"), JSON.stringify({ ...config, siteUrl: home }));
    const sample = {
        shop: "Flour & Sugar", city: "Springfield", state: "OH", type: "Independent",
        donut: 'The "Classic"', date: "2026-01-02", price: 1.65, website: "",
        lat: 39.9, lng: -83.8, photos: ["whole.webp", "inside.webp"],
        verdict: "Sweet </script> & soft.",
        ratings: Object.fromEntries(categories.map((c) => [c, { score: 8, comment: c }])),
    };
    fs.writeFileSync(join(cwd, "reviews/flour.json"), JSON.stringify(sample));
    for (const name of sample.photos) fs.writeFileSync(join(cwd, "photos", name), "sample");
    const build = (branch) => execFileSync(process.execPath, [resolve("src/build.mjs")], {
        cwd, env: { ...process.env, WORKERS_CI_BRANCH: branch },
    });
    build("main");

    const read = (path) => fs.readFileSync(join(cwd, "dist", path), "utf8");
    assert.match(read("robots.txt"), /User-agent: \*\nAllow: \/\n/);
    assert.ok(read("robots.txt").includes("Sitemap: " + home + "sitemap.xml"));
    const titles = {
        "": "Emily Reviews Donuts",
        "about/": "About",
        "map/": "Donut Map",
        "statistics/": "Donut Stats",
        "reviews/": "Donut Reviews",
        "reviews/flour/": "Flour &amp; Sugar",
    };
    const paths = Object.keys(titles);
    const urls = Array.from(read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
    assert.deepEqual(urls.sort(), paths.map((p) => home + p).sort());
    for (const path of paths) {
        const html = read(path + "index.html");
        const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (match) => match[1]);
        assert.equal(new Set(ids).size, ids.length, "Duplicate id on /" + path);
        assert.doesNotMatch(html, /preview-banner/);
        assert.ok(html.includes(`rel="canonical" href="${home + path}"`));
        assert.doesNotMatch(html, /noindex/i);
        assert.equal(html.match(/<title>(.+?)<\/title>/)[1], titles[path]);
        const footer = html.match(/<footer id="footer">(.*?)<\/footer>/s)[1];
        assert.match(footer, /© 2026 Emily Reviews Donuts/);
        assert.ok(footer.includes('href="mailto:emily@emilyreviewsdonuts.com"'));
        assert.doesNotMatch(footer, /<nav|<img|How scoring works/);
    }
    const schema = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(schema(read("index.html")).url, home);
    const map = read("map/index.html");
    assert.match(map, /id="map"/);
    assert.match(map, /id="shops"/);
    assert.doesNotMatch(map, /id="results"|class="card"/);
    const reviews = read("reviews/index.html");
    assert.match(reviews, /class="card" data-id="flour"/);
    assert.match(reviews, /<li data-id="flour">/);
    const shops = (html) => JSON.parse(html.match(/<script id="shops" type="application\/json">(.*?)<\/script>/s)[1]);
    assert.equal(shops(reviews)[0].price, sample.price);
    assert.equal(shops(reviews)[0].lat, undefined);
    assert.equal(shops(map)[0].lat, sample.lat);
    assert.equal(shops(map)[0].photos, undefined);
    assert.match(read("statistics/index.html"), /<section id="categories"><h2>Category records/);
    const html = read("reviews/flour/index.html");
    assert.match(html, /property="og:title" content="Flour &amp; Sugar.*Springfield, OH \| Emily Reviews Donuts"/);
    assert.match(html, /80<small>\/100/);
    const product = schema(html);
    assert.equal(product["@type"], "Product");
    assert.equal(product.name, sample.donut);
    assert.equal(product.brand.name, sample.shop);
    assert.deepEqual(product.image, sample.photos.map((p) => home + "photos/" + p));
    assert.equal(product.review.reviewBody, sample.verdict);
    assert.equal(product.review.url, home + "reviews/flour/");
    assert.equal(product.review.author.url, home + "about/");
    assert.deepEqual(product.review.reviewRating, {
        "@type": "Rating", ratingValue: 80, worstRating: 0, bestRating: 100,
    });
    build("dev");
    for (const path of paths) {
        assert.match(read(path + "index.html"), /<div class="preview-banner">You’re viewing the development preview<\/div>\s*<header>/);
    }
    build("feature");
    assert.doesNotMatch(read("index.html"), /preview-banner/);
});
