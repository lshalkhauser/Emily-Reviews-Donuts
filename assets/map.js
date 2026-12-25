const assetUrl = document.currentScript.src;
const map = L.map("map", { minZoom: 2, maxZoom: 16, scrollWheelZoom: true, preferCanvas: true }).setView(
    [39, -96],
    4,
);
map.attributionControl.addAttribution("Natural Earth · U.S. Census Bureau");
map.createPane("land");
map.getPane("land").style.zIndex = 220;
const labels = L.layerGroup();
async function geography() {
    const [world, us] = await Promise.all(
        ["world", "states"].map((name) =>
            fetch(new URL(name + ".json", assetUrl)).then((response) => response.json()),
        ),
    );
    const style = { color: "#adb9a2", fillColor: "#fcf5df", fillOpacity: 1, weight: 1 };
    L.geoJSON(topojson.feature(world, world.objects.countries), {
        filter: (f) => Number(f.id) !== 840,
        pane: "land",
        style,
        interactive: false,
    }).addTo(map);
    L.geoJSON(topojson.feature(us, us.objects.states), {
        pane: "land",
        style,
        interactive: false,
        onEachFeature: (feature, layer) => {
            const name = feature.properties.name;
            if (name.length > 14) return;

            const label = document.createElement("span");
            label.textContent = name;
            L.marker(layer.getBounds().getCenter(), {
                interactive: false,
                keyboard: false,
                icon: L.divIcon({ className: "state-label", html: label, iconSize: [110, 20] }),
                zIndexOffset: -500,
            }).addTo(labels);
        },
    }).addTo(map);
    const counties = L.geoJSON(
        topojson.mesh(us, us.objects.counties, (a, b) => a !== b),
        {
            pane: "land",
            style: { color: "#b7ad99", weight: 0.85, dashArray: "5 4", opacity: 0.75 },
            interactive: false,
        },
    );
    function showLabels() {
        if (map.getZoom() >= 7) counties.addTo(map);
        else counties.remove();
        if (map.getZoom() >= 6 && map.getZoom() < 9) labels.addTo(map);
        else labels.remove();
    }
    showLabels();
    map.on("zoomend", showLabels);
}
geography().catch(() =>
    document
        .querySelector(".legend")
        .insertAdjacentHTML(
            "beforebegin",
            "<p>Map boundaries could not load. The shop list is available below.</p>",
        ),
);

// Each shop stays at its original coordinates, even at the widest zoom.
const pins = L.featureGroup().addTo(map);
const focusShop = new URLSearchParams(location.search).get("shop");
let initial = true;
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

// Hide only city captions that would cover another pin or caption.
function refreshLabels() {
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
window.plotShops = (rows) => {
    map.closePopup();
    pins.clearLayers();
    let target;
    for (const r of rows) {
        const bubble = document.createElement("span");
        bubble.textContent = r.score;
        bubble.style.backgroundColor = r.tier.color;
        const title = r.shop + " · " + r.score + "/100";
        const pin = L.marker([r.lat, r.lng], {
            icon: L.divIcon({ html: bubble, className: "marker", iconSize: [diameter, diameter] }),
            title,
            riseOnHover: true,
            review: r,
        });
        pin.bindPopup(reviewPopup, { offset: [0, -18], maxWidth: 230 });
        const caption = document.createElement("span");
        caption.textContent = r.city;
        pin.bindTooltip(caption, { direction: "bottom", offset: [0, 19], permanent: true });
        pin.addTo(pins);
        pin.getElement().setAttribute("aria-label", title);
        if (r.slug === focusShop) target = pin;
    }
    if (rows.length) map.fitBounds(pins.getBounds(), { padding: [55, 65], maxZoom: 8, animate: false });
    if (initial && target) {
        map.setView(target.getLatLng(), 10, { animate: false });
        target.openPopup();
    }
    refreshLabels();
    initial = false;
};
