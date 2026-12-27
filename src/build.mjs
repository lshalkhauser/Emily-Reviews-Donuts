import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import { categories, upgradeCategoryNames, validateConfig, validateReview, calculate, mean, sum } from "./model.mjs";
import { icon, art, doodles } from "./art.mjs";
import { statistics } from "./statistics.mjs";

const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
const config = read("config.json");
upgradeCategoryNames(config.weights);
validateConfig(config);
const esc = (value) =>
    String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
const money = (n) => "$" + n.toFixed(2);
const formatDate = (r, month = "short") =>
    new Date(r.date).toLocaleDateString("en-US", {
        timeZone: "UTC",
        month,
        day: "numeric",
        year: "numeric",
    });
const when = (r, month) => `<time datetime="${r.date}">${formatDate(r, month)}</time>`;
const location = (r) => r.city + ", " + r.state;
const place = (r) => esc(location(r));
const title = "Emily Reviews Donuts";
const contactEmail = "emily@emilyreviewsdonuts.com";
// Workers Builds supplies the branch even in a detached checkout.
const branch = process.env.WORKERS_CI_BRANCH ??
    spawnSync("git", ["branch", "--show-current"], { encoding: "utf8" }).stdout?.trim();
const previewBanner = branch === "dev"
    ? '<div class="preview-banner">You’re viewing the development preview</div>'
    : "";
const homeUrl = config.siteUrl.replace(/\/$/, "") + "/";
const author = { "@type": "Person", name: "Emily", url: homeUrl + "about/" };
function donutReview(r, canonical) {
    return {
        "@type": "Product",
        name: r.donut,
        brand: { "@type": "Brand", name: r.shop },
        image: r.photos.map((photo) => homeUrl + "photos/" + photo),
        review: {
            "@type": "Review",
            url: canonical,
            author,
            dateCreated: r.date,
            contentLocation: {
                "@type": "Bakery",
                name: r.shop,
                address: r.address || location(r),
                ...(r.website && { url: r.website }),
            },
            reviewBody: r.verdict,
            reviewRating: { "@type": "Rating", ratingValue: r.score, worstRating: 0, bestRating: 100 },
        },
    };
}
const wink = `<svg class="wink" aria-hidden="true" viewBox="0 15 1200 1140" focusable="false">
        <ellipse cx="792" cy="806" rx="68" ry="85" fill="#f4c393"/>
        <path d="M720 819 Q784 737 863 810" fill="none" stroke="#402a22" stroke-width="43" stroke-linecap="round"/>
    </svg>`;
const pages = { home: "Home", reviews: "Reviews", map: "Map", statistics: "Statistics", about: "About" };
const tabTitles = { home: title, reviews: "Donut Reviews", map: "Donut Map", statistics: "Donut Stats", about: "About" };
const safeJson = (obj) => JSON.stringify(obj).replaceAll("<", "\\u003c");
const reviewPhotos = (r) => r.storefrontPhoto ? [...r.photos, r.storefrontPhoto] : r.photos;
function load() {
    const shops = new Set();
    return fs
        .readdirSync("reviews")
        .filter((f) => f.endsWith(".json"))
        .sort()
        .map((file) => {
            try {
                if (!/^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(file))
                    throw Error("Use a lowercase slug for the filename");
                const review = read("reviews/" + file);
                upgradeCategoryNames(review.ratings);
                validateReview(review);
                const name = review.shop.trim().toLowerCase();
                if (shops.has(name)) throw Error("Duplicate shop or chain");
                shops.add(name);
                for (const photo of reviewPhotos(review)) {
                    if (!fs.statSync("photos/" + photo).size) throw Error("Empty photo " + photo);
                }
                return { ...review, slug: file.slice(0, -5), ...calculate(review, config) };
            } catch (err) {
                throw Error("reviews/" + file + " — " + err.message);
            }
        })
        .sort((a, b) => b.date.localeCompare(a.date));
}
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("assets", "dist/assets", { recursive: true });
const copy = (src, out) => fs.copyFileSync(src, "dist/assets/" + out);
const vendor = {
    "leaflet/dist/leaflet.css": "leaflet.css",
    "leaflet/dist/leaflet.js": "leaflet.js",
    "chart.js/dist/chart.umd.min.js": "chart.js",
    "@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2": "sans.woff2",
    "@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2": "title.woff2",
    "@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2": "display.woff2",
};
for (const [source, dest] of Object.entries(vendor)) copy("node_modules/" + source, dest);
for (const name of [
    "leaflet",
    "chart.js",
    "@kurkle/color",
    "@fontsource-variable/dm-sans",
    "@fontsource-variable/fraunces",
    "@fontsource/caprasimo",
]) {
    const folder = "node_modules/" + name + "/";
    const lic = fs.readdirSync(folder).find((f) => /LICEN[CS]E/.test(f));
    if (lic) copy(folder + lic, name.split("/").at(-1) + "-license.txt");
}
const urls = [];
function build(rows) {
    const ranked = [...rows].sort((a, b) => b.score - a.score);
    const ranks = new Map();
    ranked.forEach(({ score }, index) => {
        if (!ranks.has(score)) ranks.set(score, index + 1);
    });
    const rank = (r) => ranks.get(r.score);
    for (const r of rows)
        for (const photo of reviewPhotos(r)) {
            fs.mkdirSync("dist/photos", { recursive: true });
            fs.copyFileSync("photos/" + photo, "dist/photos/" + photo);
        }
    function page(route, tab, heading, description, body, { scripts = [], review } = {}) {
        const root = "../".repeat(route.split("/").filter(Boolean).length) || "./";
        const a = root + "assets/";
        const path = "dist/" + route + "index.html";
        const canonical = homeUrl + route;
        urls.push(canonical);
        const tabTitle = review?.shop ?? tabTitles[tab];
        const shareTitle = heading ? heading + " | " + title : title;
        const schema = review ? donutReview(review, canonical)
            : tab === "home" ? { "@type": "WebSite", name: title, url: homeUrl, author }
            : null;
        const photo = review ?? (tab === "home" ? rows[0] : null);
        const brand = `<a class="brand" href="${root}"><span class="brand-mascot" aria-hidden="true">
            <img src="${a}bow-donut.svg" width="400" height="380" alt="">
            ${wink}
        </span>${title}</a>`;
        const nav = Object.entries(pages)
            .map(
                ([key, name]) =>
                    `<a ${tab === key ? 'aria-current="page"' : ""} href="${root}${key === "home" ? "" : key + "/"}">${name}</a>`,
            )
            .join("");
        fs.mkdirSync(dirname(path), { recursive: true });
        fs.writeFileSync(
            path,
            `<!doctype html>
<html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(tabTitle)}</title><meta name="description" content="${esc(description)}">
    <link rel="canonical" href="${esc(canonical)}">
    <meta property="og:url" content="${esc(canonical)}"><meta property="og:site_name" content="${title}">
    <meta property="og:type" content="${review ? "article" : "website"}">
    <meta property="og:title" content="${esc(shareTitle)}"><meta property="og:description" content="${esc(description)}">
    ${photo ? `<meta property="og:image" content="${esc(homeUrl)}photos/${photo.photos[0]}">
    <meta property="og:image:alt" content="${esc(photo.donut + " from " + photo.shop)}">` : ""}
    ${schema ? `<script type="application/ld+json">${safeJson({ "@context": "https://schema.org", ...schema })}</script>` : ""}
    <link rel="icon" href="${a}bow-donut.svg"><meta name="theme-color" content="#fff8e9">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="${a}title.woff2">
    ${scripts.includes("map") ? `<link rel="stylesheet" href="${a}leaflet.css">` : ""}
    <link rel="stylesheet" href="${a}style.css">
    ${["site", ...scripts].map((f) => `<script defer src="${a}${f}.js"></script>`).join("")}
</head><body>
    <a class="skip" href="#main">Skip to content</a>
    ${previewBanner}
    <header><div class="wrap mast">${brand}
        <button aria-controls="nav" aria-expanded="false" aria-label="Menu" id="menu">${icon("menu")}</button>
        <nav id="nav" aria-label="Main">${nav}</nav>
    </div></header>
    <main id="main">${body}</main>
    <footer id="footer">
        <div class="wrap">
            <small>© 2026 ${title}. All rights reserved.</small>
            <a href="mailto:${contactEmail}">${contactEmail}</a>
        </div>
    </footer>
</body></html>`,
        );
    }
    const score = (r) =>
        `<strong class="badge" style="--tier:${r.tier.color}">${r.score}<small>/100</small></strong>`;
    const link = (r) => "../reviews/" + r.slug + "/";
    const card = (r, home = false) => {
        const photos = home ? "photos/" : "../photos/";
        const storefront = r.storefrontPhoto
            ? `<img class="card-storefront" loading="lazy" src="${photos}${r.storefrontPhoto}" alt="Storefront of ${esc(r.shop)}">`
            : "";
        return `<a class="card" data-id="${r.slug}" href="${home ? "reviews/" + r.slug + "/" : link(r)}">
        <span class="card-photo">
            ${storefront}
            <img class="card-donut" loading="lazy" src="${photos}${r.photos[0]}" alt="${esc(r.donut)}">
            ${score(r)}
        </span>
        <div><small>${when(r)} · ${money(r.price)}</small><h3>${esc(r.shop)}</h3>
        <span>${place(r)}</span><p>${esc(r.donut)}</p></div></a>`;
    };
    const leaders = (list, home = false) =>
        `<ol class="leaders">${list
            .map(
                (r) => `<li data-id="${r.slug}"><a href="${home ? "reviews/" + r.slug + "/" : link(r)}">
        <b>#${rank(r)}</b><span>${esc(r.shop)}<small>${place(r)} · ${when(r)}</small></span>${score(r)}</a></li>`,
            )
            .join("")}</ol>`;
    function empty(kind, head, message) {
        return `<div class="empty">${art(kind)}<h3>${head}</h3><p>${message}</p></div>`;
    }
    const cities = new Set(rows.map((r) => place(r))).size;
    const metrics = [
        ["donut", rows.length, rows.length === 1 ? "Donut reviewed" : "Donuts reviewed"],
        ["pin", cities, cities === 1 ? "City visited" : "Cities visited"],
        ["star", rows.length ? mean(rows.map((r) => r.score)).toFixed(1) : "—", "Average score"],
        ["coin", money(sum(rows.map((r) => r.price))), "Total spent"],
    ];
    page(
        "",
        "home",
        "",
        "Follow Emily’s search for the perfect chocolate-frosted donut with vanilla cream. See bakery photos, prices and scores for dough, cream and frosting.",
        `
    <section class="wrap hero">
        <div><h1>Finding the perfect donut.<br><em>One data point at a time.<svg viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 17Q132-10 385 7Q410 11 386 14Q156 4 5 20Z"/></svg></em></h1>
        <p>I’m Emily, and I’m on the hunt for the perfect <strong>Chocolate Frosted Vanilla Cream</strong> donut.</p>
        <div class="actions"><a class="button" href="reviews/">${icon("book")}Browse reviews</a>
        <a class="button outline" href="map/">${icon("map")}Explore map</a></div></div>
        <div class="portrait">${doodles}<span class="hero-mascot"><img src="assets/bow-donut.svg" width="400" height="380" alt="A smiling donut with chocolate frosting, rosy cheeks and a lavender bow"></span></div>
    </section>
    <div class="strip"><div class="wrap metrics">${metrics.map(([key, v, s]) => `<a href="${key === "pin" ? "map" : "statistics"}/">${art(key)}<div><strong>${v}</strong><span>${s}</span></div></a>`).join("")}</div></div>
    <div class="wrap highlights">
        <section><div class="section-head"><h2>${rows.length === 1 ? "Latest review" : "Latest reviews"}</h2><a href="reviews/">All reviews</a></div>
        ${
            rows.length
                ? `<div class="recent">${rows
                      .slice(0, 2)
                      .map((r) => card(r, true))
                      .join("")}</div>`
                : empty("box", "The box is empty for now", "My first review will go right here.")
        }</section>
        <section><div class="section-head"><h2>${art("trophy")}Top rated</h2><a href="reviews/#leaderboard">Leaderboard</a></div>
        ${rows.length ? leaders(ranked.slice(0, 4), true) : empty("star", "No scores yet", "The highest-scoring donuts will earn a spot here.")}</section>
    </div>`,
    );
    const intro = (h, p) => `<div class="intro"><h1>${h}</h1><p>${p}</p></div>`;
    const select = (key, label, choices) =>
        `<select aria-label="${label}" name="${key}">${Object.entries(choices)
            .sort(([a], [b]) => (key === "min" ? Number(b || 101) - Number(a || 101) : 0))
            .map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`)
            .join("")}</select>`;
    const states = [...new Set(rows.map((r) => r.state))].sort();
    function filterData(withSort) {
        return rows.map(({ slug, shop, donut, city, state, type, score, date, price, address, lat, lng, tier, storefrontPhoto }) => ({
            slug, shop, donut, city, state, type, score, date,
            ...(withSort ? { price } : { address, lat, lng, tier, storefrontPhoto }),
        }));
    }
    const filters = (
        sort,
    ) => `<form class="filters" role="search"><label>${icon("search")}<input type="search" aria-label="Search shops, donuts or cities" placeholder="Search shops, donuts or cities" name="query"></label>
        ${select("state", "State", { "": "All states", ...Object.fromEntries(states.map((s) => [s, s])) })}
        ${select("type", "Shop type", { "": "All shops", Chain: "Chains", Independent: "Independent" })}
        ${select("min", "Minimum score", { "": "All scores", ...Object.fromEntries(config.tiers.filter((t) => t.min > 0).map((t) => [t.min, t.min + " and up"])) })}
        ${sort ? select("sort", "Sort reviews", { new: "Newest first", old: "Oldest first", high: "Highest score", low: "Lowest score", price: "Lowest price", shop: "Shop A–Z" }) : ""}
        <button type="reset">Reset</button></form>
        <p role="status" id="count"></p><script id="shops" type="application/json">${safeJson(filterData(sort))}</script>`;
    const reviewTitle = intro(
        "Donut reviews",
        "Chocolate on top, vanilla in the middle. Here’s how each one stacks up.",
    );
    page(
        "reviews/",
        "reviews",
        "Donut Reviews and Rankings",
        "Compare Emily’s chocolate cream donut reviews by bakery, city, price and score. See photos of each donut cut open and how it ranks out of 100.",
        `<div class="wrap page">${reviewTitle}
        ${rows.length ? filters(true) + `<div class="cards" id="results">${rows.map((r) => card(r)).join("")}</div>` : empty("box", "No reviews yet", "The first stop on my donut hunt will show up here.")}
        <section id="leaderboard"><h2>${art("trophy")}Leaderboard</h2>
        <p class="note" hidden>Matching shops keep their overall ranks.</p>
        ${rows.length ? leaders(ranked) : "<p>Rankings begin with the first review. Tied scores share a rank.</p>"}</section>
        </div>`,
        { scripts: rows.length ? ["filter"] : [] },
    );
    page(
        "map/",
        "map",
        "Donut Shop Map",
        "Find bakeries Emily has visited on the map. Select a shop to see its chocolate cream donut, price, score and full review.",
        `<div class="wrap page">
        ${intro("Donut map", "Every stop on my hunt for the perfect donut.")}
        ${
            rows.length
                ? filters(false) +
                  `<div id="map" aria-label="Map of reviewed shops"><noscript>Enable JavaScript to use the map or <a href="../reviews/">browse the reviews</a>.</noscript></div>
        <p id="map-warning" role="status" hidden>Some map details couldn’t load. Select a score or <a href="../reviews/">browse the reviews</a>.</p>
        <div class="legend">${config.tiers.map((t, i) => `<span><i style="background:${t.color}"></i>${t.min}+ ${esc(t.name)}</span>`).join("")}</div>
        <p class="note">Select a score to see the shop and open its review. If pins overlap, you can choose any of those shops.</p>`
                : empty("pin", "No stops yet", "Each reviewed shop will get a pin with its score.")
        }
        </div>`,
        { scripts: rows.length ? ["leaflet", "map", "filter"] : [] },
    );
    page(
        "statistics/",
        "statistics",
        "Donut Prices and Score Statistics",
        "Explore donut scores, prices, category records and trends.",
        `<div class="wrap page">
        ${intro("Donut statistics", "Every score, every dollar, every bite.")}
        ${rows.length ? statistics(rows, { esc, money, link, safeJson }) : empty("star", "Waiting for the first score", "The first review starts the tally. Charts and comparisons will grow with each visit.")}
        </div>`,
        { scripts: rows.length ? ["chart", "charts"] : [] },
    );
    const criteria = {
        Presentation: "How tempting does it look when I open the box?",
        Price: "Was it worth what I paid? This is a judgment of value, separate from the dollar amount.",
        Dough: "Is the dough fresh and flavorful? Is the density just right?",
        Cream: "Does the vanilla cream taste good, and is there just the right amount?",
        Frosting: "Does the chocolate frosting taste good, and is there just the right amount?",
    };
    page(
        "about/",
        "about",
        "About Emily and How She Scores Donuts",
        "Meet Emily and learn which donuts qualify and how they’re scored.",
        `<article class="wrap page narrow">
        <img class="mini" src="../assets/bow-donut.svg" alt=""><h1>Hi, I’m Emily!</h1>
        <p>I’m looking for the perfect Chocolate Frosted Vanilla Cream donut. I do all the tasting and all the scoring, one bakery at a time.</p>
        <h2>What counts?</h2><p>Chocolate frosting on top and vanilla cream inside. The name on the little card in the case can be anything. A custard center or a plain chocolate ring doesn’t qualify.</p>
        <p>I review one donut per shop or chain. If a bakery doesn’t make one that qualifies, it stays off the list.</p>
        <h2 id="scoring">How I score a donut</h2><p>I give each category a score from 0 to 10. I multiply each score by its weight, add them up and scale the result to 100. Tied scores share a rank.</p>
        ${categories.map((c) => `<section class="criterion"><h3>${c} <span>${config.weights[c]}%</span></h3><p>${criteria[c]}</p></section>`).join("")}
        <h2>Rating tiers</h2><p>Each donut earns the highest tier it qualifies for.</p>
        ${config.tiers.map((t) => `<p class="tier"><i style="background:${t.color}"></i>${esc(t.name)} <b>${t.min}+ points</b></p>`).join("")}
    </article>`,
    );
    const figure = (photo, caption, alt) =>
        `<figure><a href="../../photos/${photo}"><img src="../../photos/${photo}" alt="${esc(alt)}"></a><figcaption>${caption}</figcaption></figure>`;
    for (const r of rows)
        page(
            "reviews/" + r.slug + "/",
            "reviews",
            `${r.shop} Donut Review in ${location(r)}`,
            `Emily rated the ${r.donut} from ${r.shop} in ${location(r)} ${r.score}/100. She paid ${money(r.price)} on ${formatDate(r, "long")}. See photos and tasting notes.`,
            `<article class="wrap page">
        <a href="../">All reviews</a><div class="detail"><div>
        <h1>${esc(r.shop)}</h1>
        <p class="review-place">${r.address ? esc(r.address) : place(r)}</p>
        <p class="review-date">Reviewed by <a rel="author" href="../../about/">Emily</a> on ${when(r, "long")}</p>
        <h2>${esc(r.donut)} · ${money(r.price)}</h2>
        <div class="result">${score(r)} <strong>${esc(r.tier.name)}</strong> · Rank #${rank(r)}</div>
        <h3>My verdict</h3><p>${esc(r.verdict)}</p>
        <div class="actions"><a href="../../map/?shop=${r.slug}">View on map</a><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(r.address || r.lat + "," + r.lng)}">Street map</a>${r.website ? `<a href="${esc(r.website)}">Shop website</a>` : ""}</div>
        </div><div class="photos">
            ${figure(r.photos[1], "Inside", r.donut + " from " + r.shop + " cut open to show the vanilla cream")}
            ${figure(r.photos[0], "Whole donut", r.donut + " from " + r.shop)}
            ${r.storefrontPhoto ? figure(r.storefrontPhoto, "Storefront", "Storefront of " + r.shop) : ""}
        </div></div>
        <h2>Score breakdown</h2>${categories
            .map(
                (
                    c,
                ) => `<section class="criterion"><h3>${c} <small>${config.weights[c]}% weight</small> <span>${r.ratings[c].score}/10</span></h3>
        <p>${esc(r.ratings[c].comment)}</p></section>`,
            )
            .join("")}<a href="../../about/#scoring">How scoring works</a></article>`,
            { review: r },
        );
    console.log("Reviews published in this build: " + rows.length);
}
build(load());
fs.writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${homeUrl}sitemap.xml\n`);
fs.writeFileSync(
    "dist/sitemap.xml",
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => "<url><loc>" + esc(u) + "</loc></url>").join("")}</urlset>`,
);
