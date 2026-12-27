const list = JSON.parse(document.getElementById("shops").textContent);
const form = document.querySelector(".filters");
const results = document.querySelector("#results");
const cards = results && new Map([...results.children].map((node) => [node.dataset.id, node]));
const leaderboard = document.querySelector("#leaderboard");
const leaders = document.querySelectorAll("#leaderboard li");
function searchText(text) {
    return text.normalize("NFD").toLowerCase()
        .replace(/[\p{M}'’]/gu, "")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
}
const searchable = list.map((r) => searchText([r.shop, r.donut, r.city, r.state].join(" ")));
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
    const terms = searchText(query).split(" ");
    const visible = list.filter(
        (r, index) =>
            (!type || r.type === type) &&
            (!state || r.state === state) &&
            r.score >= Number(min) &&
            terms.every((term) => searchable[index].includes(term)),
    );
    if (results) {
        visible.sort(sorts[sort || "new"]);
        results.replaceChildren(...visible.map((r) => cards.get(r.slug)));
        const matches = new Set(visible.map((r) => r.slug));
        for (const entry of leaders) entry.hidden = !matches.has(entry.dataset.id);
        leaderboard.hidden = visible.length === 0;
        leaderboard.querySelector(".note").hidden = visible.length === list.length;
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
