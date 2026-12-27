const map = L.map("map", { maxZoom: 19, worldCopyJump: true, zoomControl: false }).setView([39, -96], 4);
L.control.zoom({ position: "bottomleft" }).addTo(map);
const streets = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
});
const mapWarning = document.getElementById("map-warning");
const failedTiles = new Set();
streets.on("tileerror", ({ tile }) => {
    failedTiles.add(tile);
    mapWarning.hidden = false;
});
streets.on("tileunload", ({ tile }) => {
    if (failedTiles.delete(tile)) mapWarning.hidden = failedTiles.size === 0;
});

// Each shop stays at its original coordinates, even at the widest zoom.
const pins = L.featureGroup().addTo(map);
const focusShop = new URLSearchParams(location.search).get("shop");
const diameter = 40;

function point(pin) {
    return map.latLngToLayerPoint(pin.getLatLng());
}

function reviewPopup(selected) {
    const center = point(selected);
    const behind = pins.getLayers().filter(
        (pin) => pin !== selected && center.distanceTo(point(pin)) < diameter,
    );
    const content = document.createElement("div");
    content.className = "pin-reviews";
    if (behind.length) content.classList.add("overlap");
    for (const pin of [selected, ...behind]) {
        const r = pin.options.review;
        const reviewUrl = "../reviews/" + r.slug + "/";
        const entry = document.createElement("div");
        if (r.storefrontPhoto) {
            const photo = document.createElement("a");
            photo.className = "storefront";
            photo.href = reviewUrl;
            const image = document.createElement("img");
            image.src = "../photos/" + r.storefrontPhoto;
            image.alt = "Read Emily’s review of " + r.shop;
            photo.append(image);
            entry.append(photo);
        }
        const name = document.createElement("strong");
        name.textContent = r.shop;
        const description = document.createElement("p");
        description.textContent = r.address || r.city + ", " + r.state;
        const date = document.createElement("time");
        date.dateTime = r.date;
        date.textContent = new Date(r.date).toLocaleDateString("en-US", {
            timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
        });
        const details = document.createElement("p");
        details.append(date, " · " + r.score + "/100");
        const anchor = document.createElement("a");
        anchor.href = reviewUrl;
        anchor.textContent = "Read review";
        anchor.setAttribute("aria-label", "Read review of " + r.shop);
        entry.append(name, description, details, anchor);
        content.append(entry);
    }
    return content;
}

// Street tiles already label cities at closer zoom levels.
function refreshLabels() {
    if (map.getZoom() >= 10) {
        pins.eachLayer((pin) => pin.closeTooltip());
        return;
    }
    const positions = pins.getLayers().map((pin) => ({ pin, pos: point(pin) }));
    for (const { pin, pos } of positions) {
        const crowded = positions.some((other) =>
            other.pin !== pin && Math.abs(other.pos.x - pos.x) < 106 && Math.abs(other.pos.y - pos.y) < 67,
        );
        if (crowded) pin.closeTooltip();
        else pin.openTooltip();
    }
}
map.on("zoomend", refreshLabels);
function frameShops() {
    const bounds = pins.getBounds();
    if (!bounds.isValid()) return;
    // Leave space for the score circles, captions and bottom-left zoom controls.
    map.fitBounds(bounds, {
        padding: [72, 72],
        maxZoom: bounds.getNorthEast().equals(bounds.getSouthWest()) ? 8 : 18,
        animate: false,
    });
}
map.on("resize", frameShops);
window.plotShops = (rows) => {
    map.closePopup();
    pins.clearLayers();
    for (const r of rows) {
        const bubble = document.createElement("span");
        bubble.textContent = r.score;
        bubble.style.backgroundColor = r.tier.color;
        const title = r.shop + " · " + r.score + "/100";
        // Highlight a linked shop without panning away from the other shops.
        const linked = r.slug === focusShop;
        const pin = L.marker([r.lat, r.lng], {
            icon: L.divIcon({ html: bubble, className: linked ? "marker linked" : "marker", iconSize: [diameter, diameter] }),
            zIndexOffset: linked ? 1000 : 0,
            title,
            riseOnHover: true,
            review: r,
        });
        pin.bindPopup(reviewPopup, { offset: [0, -18], maxWidth: 230, autoPanPadding: [10, 24] });
        const caption = document.createElement("span");
        caption.textContent = r.city;
        pin.bindTooltip(caption, { direction: "bottom", offset: [0, 19], permanent: true });
        pin.addTo(pins);
        pin.getElement().setAttribute("aria-label", title);
    }
    frameShops();
    // Request tiles only after the initial shop or search bounds are known.
    if (!map.hasLayer(streets)) streets.addTo(map);
    refreshLabels();
};
