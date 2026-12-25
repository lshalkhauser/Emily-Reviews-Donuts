export const categories = ["Presentation", "Price", "Dough", "Cream", "Frosting"];

// Keep reviews and weights from earlier templates usable.
export function upgradeCategoryNames(values) {
    for (const name of ["Cream", "Frosting"]) {
        const previous = name + " Taste";
        if (values && Object.hasOwn(values, previous) && !Object.hasOwn(values, name)) {
            values[name] = values[previous];
            delete values[previous];
        }
    }
};
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);
export const deviation = (xs) => {
    const m = mean(xs);
    return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : null;
};
export function quantile(xs, p) {
    if (!xs.length) return null;
    const a = [...xs].sort((x, y) => x - y);
    const k = (a.length - 1) * p,
        i = Math.floor(k);
    return a[i] + (k - i) * (a[Math.ceil(k)] - a[i]);
}
export function correlation(a, b) {
    if (a.length < 3 || !deviation(a) || !deviation(b)) return null;
    const x = mean(a),
        y = mean(b);
    return mean(a.map((v, i) => (v - x) * (b[i] - y))) / (deviation(a) * deviation(b));
}
function check(test, reason) {
    if (!test) throw new Error(reason);
}
const filled = (s) => typeof s === "string" && s.trim().length > 0;
const within = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
const web = (s) => filled(s) && URL.canParse(s) && ["http:", "https:"].includes(new URL(s).protocol);
export function validateConfig({ siteUrl, weights, tiers }) {
    check(web(siteUrl), "Check siteUrl");
    check(
        Object.keys(weights).length === 5 &&
            categories.every((c) => within(weights[c], 0, 100)) &&
            Math.abs(sum(Object.values(weights)) - 100) < 1e-8,
        "Five weights must total 100",
    );
    check(
        tiers.at(-1)?.min === 0 &&
            tiers.every(
                (t, i) =>
                    within(t.min, 0, 100) &&
                    (i === 0 || tiers[i - 1].min > t.min) &&
                    filled(t.name) &&
                    /^#[0-9a-f]{6}$/i.test(t.color),
            ),
        "Use named tiers with hex colors and descending minimums ending in 0",
    );
}
const photoName = (f) => filled(f) && /^[\w-]+\.(webp|jpe?g|png|avif)$/i.test(f);
export function validateReview(r) {
    for (const field of ["shop", "city", "state", "date", "donut", "verdict"])
        check(filled(r[field]), "Missing " + field);
    check(r.address === undefined || typeof r.address === "string", "Invalid street address");
    check(["Chain", "Independent"].includes(r.type), "Invalid shop type");
    check(r.website === "" || web(r.website), "Expected an http(s) website or an empty string");
    check(within(r.lat, -90, 90) && within(r.lng, -180, 180), "Invalid coordinates");
    check(
        /^\d{4}-\d\d-\d\d$/.test(r.date) &&
            Number.isFinite(Date.parse(r.date)) &&
            new Date(r.date).toISOString().startsWith(r.date),
        "Invalid calendar date",
    );
    check(
        within(r.price, 0, Number.MAX_SAFE_INTEGER) &&
            Math.abs(r.price * 100 - Math.round(r.price * 100)) < 1e-6,
        "Use a nonnegative price in dollars and cents",
    );
    check(
        Array.isArray(r.photos) &&
            r.photos.length === 2 &&
            r.photos[0] !== r.photos[1] &&
            r.photos.every(photoName),
        "Expected two different photo filenames",
    );
    if (r.storefrontPhoto !== undefined && r.storefrontPhoto !== "") {
        check(
            photoName(r.storefrontPhoto) && !r.photos.includes(r.storefrontPhoto),
            "Expected a separate storefront photo filename or an empty string",
        );
    }
    for (const c of categories) {
        check(
            within(r.ratings?.[c]?.score, 0, 10) && filled(r.ratings[c].comment),
            c + " needs a score from 0 to 10 and a comment",
        );
    }
    check(Object.keys(r.ratings).length === categories.length, "Unknown category");
}
export function calculate(r, config) {
    const score = Math.round(sum(categories.map((c) => r.ratings[c].score * config.weights[c])) + 1e-9) / 10;
    return { score, tier: config.tiers.find((t) => score >= t.min) };
}
