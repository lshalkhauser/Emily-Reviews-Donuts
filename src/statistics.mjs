import { categories, mean, sum, deviation, quantile, correlation } from "./model.mjs";
const fmt = (x) => (x == null ? "—" : Number(x.toFixed(2)).toString());
const distinct = (xs) => new Set(xs).size;
const scores = (rows) => rows.map((r) => r.score);
const prices = (rows) => rows.map((r) => r.price);
const table = (cols, rows) =>
    `<div class="scroll" tabindex="0"><table><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((v, i) => (i ? `<td>${v}</td>` : `<th scope="row">${v}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
export function statistics(rows, { esc, money, link, safeJson }) {
    const shop = (r) => `<a href="${link(r)}">${esc(r.shop)}</a>`;
    const xs = scores(rows),
        ps = prices(rows);
    const distribution = (values) => [
        mean(values),
        quantile(values, 0.5),
        quantile(values, 0),
        quantile(values, 0.25),
        quantile(values, 0.75),
        quantile(values, 1),
        deviation(values),
    ];
    const groups = (key) => {
        const grouped = new Map();
        for (const r of rows) {
            const k = key(r);
            if (!grouped.has(k)) grouped.set(k, []);
            grouped.get(k).push(r);
        }
        return [...grouped.entries()];
    };
    const cities = distinct(rows.map((r) => r.city + "," + r.state));
    const states = distinct(rows.map((r) => r.state));
    const overview = [
        [rows.length === 1 ? "Donut reviewed" : "Donuts reviewed", rows.length],
        [cities === 1 ? "City" : "Cities", cities],
        [states === 1 ? "State" : "States", states],
        ["Total spent", money(sum(ps))],
        ["Average score", fmt(mean(xs))],
        ["Average price", money(mean(ps))],
    ];
    const overviewHTML = overview.map(([k, v]) => `<div><strong>${v}</strong>${k}</div>`).join("");
    const cat = categories.map((c) => rows.map((r) => r.ratings[c].score));
    const compare = (key) =>
        table(
            ["Group", "Reviews", "Avg. score", "Avg. price"],
            groups(key)
                .sort((a, b) => mean(scores(b[1])) - mean(scores(a[1])))
                .map(([name, list]) => [
                    esc(name),
                    list.length,
                    fmt(mean(scores(list))),
                    money(mean(prices(list))),
                ]),
        );
    const ordered = [...rows].reverse();
    const hist = Array(10).fill(0);
    xs.forEach((x) => hist[Math.min(9, Math.floor(x / 10))]++);
    const bands = hist.map((_, i) => (i === 9 ? "90–100" : i * 10 + "–<" + (i + 1) * 10));
    const trend = ordered.map((r, i) => (i >= 2 ? mean(scores(ordered.slice(i - 2, i + 1))) : null));
    const months = new Map(groups((r) => r.date.slice(0, 7)).map(([key, list]) => [key, list.length]));
    const dates = [];
    for (
        let d = new Date(ordered[0].date.slice(0, 7) + "-01");
        d <= new Date(rows[0].date);
        d.setUTCMonth(d.getUTCMonth() + 1)
    )
        dates.push(d.toISOString().slice(0, 7));
    const charts = {
        distribution: { labels: bands, values: hist },
        categories: { labels: categories, values: cat.map(mean) },
        trend: { labels: ordered.map((r) => r.date), values: scores(ordered), rolling: trend },
        frequency: { labels: dates, values: dates.map((d) => months.get(d) || 0) },
        price: { labels: rows.map((r) => r.shop), values: rows.map((r) => ({ x: r.price, y: r.score })) },
    };
    const chart = (
        id,
        title,
        summary = "",
    ) => `<section class="plot"><h3>${title}</h3>${summary ? `<p>${summary}</p>` : ""}<div><canvas aria-label="${title}" role="img" id="chart-${id}"></canvas></div>
    <details><summary>View chart data</summary>${table(
        id === "price"
            ? ["Shop", "Price", "Score"]
            : id === "trend"
              ? ["Date", "Score", "Last 3"]
              : ["Group", id === "categories" ? "Average" : "Reviews"],
        charts[id].labels.map((label, i) => [
            esc(label),
            ...(id === "price"
                ? [money(ps[i]), xs[i]]
                : id === "trend"
                  ? [ordered[i].score, fmt(trend[i])]
                  : [fmt(charts[id].values[i])]),
        ]),
    )}</details></section>`;
    const value = rows.filter((r) => r.price > 0).sort((a, b) => b.score / b.price - a.score / a.price);
    const priceCorrelation = correlation(ps, xs);
    return `<div class="overview">${overviewHTML}</div>
    <nav class="jump" aria-label="Statistics sections">${["Scores", "Categories", "Value", "Trends", "Locations"].map((name) => `<a href="#${name.toLowerCase()}">${name}</a>`).join("")}</nav>
    <section id="scores"><h2>Scores &amp; prices</h2>
    ${table(
        ["Measure", "Mean", "Median", "Min", "Q1", "Q3", "Max", "Std. dev."],
        [
            ["Score / 100", ...distribution(xs).map(fmt)],
            ["Price", ...distribution(ps).map(money)],
        ],
    )}
    <p class="note">Quartiles use linear interpolation. Standard deviations describe the full set of reviews.</p>
    <div class="plots">${chart("distribution", "Score distribution", "Number of donuts in each 10-point range.")}${chart("categories", "Average category scores", "Each category is scored out of 10.")}</div></section>
    <section id="categories"><h2>Category records</h2>
    ${table(
        ["Category", "Mean", "Std. dev.", "Best", "Top shops"],
        ["Overall", ...categories].map((name, i) => {
            const series = i ? cat[i - 1] : xs;
            const best = Math.max(...series);
            const shops = rows.filter((r, j) => series[j] === best).map(shop).join(", ");
            return [name, fmt(mean(series)), fmt(deviation(series)), best, shops];
        }),
    )}</section>
    <section id="value"><h2>Value for money</h2><p>Points per dollar uses the purchase price. The Price rating reflects how good a deal it felt like.</p>
    ${
        value.length
            ? table(
                  ["Shop", "Price", "Score", "Points / $", "Price rating / 10"],
                  value.map((r) => [
                      shop(r),
                      money(r.price),
                      r.score,
                      fmt(r.score / r.price),
                      r.ratings.Price.score,
                  ]),
              )
            : "<p>No paid purchases yet.</p>"
    }
    ${value.length < rows.length ? "<p>Free donuts are excluded from points per dollar.</p>" : ""}
    ${chart("price", "Price vs. score", "Pearson correlation of price and score is " + (priceCorrelation == null ? "unavailable for this sample." : fmt(priceCorrelation) + "."))}</section>
    <section id="trends"><h2>Over time</h2><div class="plots">${chart("trend", "Score by visit", rows.length < 3 ? "The rolling average starts after three reviews." : "The dashed line averages the last three reviews.")}${chart("frequency", "Reviews per month")}</div></section>
    <section id="locations"><h2>Chains &amp; independent bakeries</h2>${compare((r) => r.type)}<h2>By state</h2>${compare((r) => r.state)}<h2>By city</h2>${compare((r) => r.city + ", " + r.state)}</section>
    <script id="data" type="application/json">${safeJson(charts)}</script>`;
}
