import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    mean,
    quantile,
    deviation,
    correlation,
    calculate,
    upgradeCategoryNames,
    validateConfig,
    validateReview,
    categories,
} from "./model.mjs";
import { statistics } from "./statistics.mjs";
const cfg = JSON.parse(readFileSync("config.json"));
const example = {
    ...JSON.parse(readFileSync("review-template.json")),
    shop: "Test", city: "Springfield", state: "OH", date: "2026-12-23",
    lat: 39.9, lng: -83.81, price: 1.65, donut: "Chocolate", verdict: "Test",
    storefrontPhoto: "shop.jpg",
    ratings: Object.fromEntries(categories.map((name, i) => [
        name, { score: [7, 10, 10, 8, 8][i], comment: name },
    ])),
};
test("valid review, settings and dynamic weights", () => {
    validateConfig(cfg);
    validateReview(example);
    const settings = structuredClone(cfg);
    settings.weights = Object.fromEntries(categories.map((c) => [c, 20]));
    assert.equal(calculate(example, settings).score, 86);
    settings.weights = Object.fromEntries(categories.map((c) => [c, c === "Price" ? 100 : 0]));
    assert.equal(calculate(example, settings).score, 100);
    settings.weights.Price = 101;
    assert.throws(() => validateConfig(settings));
});
test("rating boundaries and tier selection", () => {
    const r = structuredClone(example);
    for (const n of [0, 10]) {
        for (const c of categories) r.ratings[c].score = n;
        validateReview(r);
        assert.equal(calculate(r, cfg).score, 10 * n);
        assert.deepEqual(calculate(r, cfg).tier, n === 0 ? cfg.tiers.at(-1) : cfg.tiers[0]);
    }
});
test("invalid inputs fail", () => {
    for (const change of [
        { lat: 93 },
        { date: "2026-02-30" },
        { price: -1 },
        { website: "javascript:alert(1)" },
        { photos: ["a.jpg", "../b.png"] },
        { address: 123 },
    ]) {
        assert.throws(() => validateReview({ ...example, ...change }));
    }
    const r = structuredClone(example);
    r.ratings.Price.score = 10.01;
    assert.throws(() => validateReview(r));
});
test("summary measures and non-estimable correlations", () => {
    assert.equal(mean([]), null);
    assert.equal(quantile([7], 0.25), 7);
    assert.equal(quantile([1, 5, 3, 7], 0.25), 2.5);
    assert.equal(deviation([2, 4]), 1);
    assert.equal(correlation([2, 3], [3, 4]), null);
    assert.equal(correlation([3, 3, 3], [3, 4, 5]), null);
    assert.ok(Math.abs(correlation([1, 2, 3], [3, 2, 1]) + 1) < 1e-8);
});
test("one free donut renders without undefined numbers", () => {
    const html = statistics([{ ...example, price: 0, score: 86 }], {
        esc: String,
        money: String,
        link: () => ".",
        safeJson: JSON.stringify,
    });
    assert.doesNotMatch(html, /NaN|Infinity|undefined/);
    assert.match(html, /No paid purchases/);
    assert.match(html, /after three reviews/);
});
test("tier minimums are inclusive", () => {
    const r = structuredClone(example);
    for (const [index, tier] of cfg.tiers.entries()) {
        for (const c of categories) r.ratings[c].score = tier.min / 10;
        assert.equal(calculate(r, cfg).tier, tier);
        if (tier.min > 0) {
            for (const c of categories) r.ratings[c].score = (tier.min - 0.1) / 10;
            assert.equal(calculate(r, cfg).tier, cfg.tiers[index + 1]);
        }
    }
});
test("a storefront photo is optional and distinct from the two donut photos", () => {
    const { storefrontPhoto, ...legacy } = example;
    validateReview(legacy);
    validateReview({ ...legacy, storefrontPhoto: "" });
    validateReview({ ...legacy, storefrontPhoto: "shop.jpg" });
    for (const value of ["../shop.webp", legacy.photos[0], "shop.html", 5]) {
        assert.throws(() => validateReview({ ...legacy, storefrontPhoto: value }));
    }
});

test("legacy categories retain their ratings, comments and weights", () => {
    for (const original of [example.ratings, cfg.weights]) {
        const legacy = structuredClone(original);
        for (const name of ["Cream", "Frosting"]) {
            legacy[name + " Taste"] = legacy[name];
            delete legacy[name];
        }
        upgradeCategoryNames(legacy);
        assert.deepEqual(legacy, original);
    }
});
