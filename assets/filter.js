const list = JSON.parse(document.getElementById("shops").textContent);
const form = document.querySelector(".filters");
const results = document.querySelector("#results");
const cards = results && new Map([...results.children].map((node) => [node.dataset.id, node]));
const sorts = {
    new: (a, b) => b.date.localeCompare(a.date),
    old: (a, b) => a.date.localeCompare(b.date),
    high: (a, b) => b.score - a.score,
    low: (a, b) => a.score - b.score,
    price: (a, b) => a.price - b.price,
    shop: (a, b) => a.shop.localeCompare(b.shop),
};
function filterReviews() {
    const { query, type, state, min, sort } = Object.fromEntries(new FormData(form));
    const visible = list.filter(
        (r) =>
            (!type || r.type === type) &&
            (!state || r.state === state) &&
            r.score >= Number(min) &&
            [r.shop, r.donut, r.city, r.state]
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
    );
    if (results) {
        visible.sort(sorts[sort || "new"]);
        results.replaceChildren(...visible.map((r) => cards.get(r.slug)));
    }
    document.getElementById("count").textContent = visible.length
        ? visible.length + (visible.length === 1 ? " review" : " reviews")
        : "No matches. Try a different search or reset the filters.";
    window.plotShops?.(visible);
}
form.addEventListener("input", filterReviews);
form.addEventListener("reset", () => setTimeout(filterReviews, 0));
form.addEventListener("submit", (e) => e.preventDefault());
filterReviews();
