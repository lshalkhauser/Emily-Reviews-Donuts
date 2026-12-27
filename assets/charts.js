const charts = JSON.parse(document.querySelector("#data").textContent);
Chart.defaults.color = "#5e4638";
Chart.defaults.font.family = "DM Sans, sans-serif";
Chart.defaults.font.size = 13;
for (const [id, series] of Object.entries(charts)) {
    const scatter = id === "price",
        line = id === "trend",
        category = id === "categories";
    const datasets = [
        {
            label: category ? "Average" : scatter || line ? "Score" : "Reviews",
            data: series.values,
            backgroundColor: category ? "#be743d" : "#567558",
            borderColor: "#49684b",
            borderRadius: 5,
            pointRadius: 5,
        },
    ];
    if (line && series.values.length >= 3)
        datasets.push({
            label: "Last 3",
            data: series.rolling,
            borderColor: "#ad4a2c",
            borderDash: [6, 4],
            pointRadius: 2,
        });
    new Chart(document.getElementById("chart-" + id), {
        type: scatter ? "scatter" : line ? "line" : "bar",
        data: { labels: series.labels, datasets },
        options: {
            animation: false,
            maintainAspectRatio: false,
            indexAxis: category ? "y" : "x",
            plugins: {
                legend: { display: datasets.length > 1 },
                tooltip: {
                    callbacks: {
                        label: (ctx) =>
                            scatter
                                ? series.labels[ctx.dataIndex] +
                                  " · $" +
                                  ctx.parsed.x.toFixed(2) +
                                  " · " +
                                  ctx.parsed.y +
                                  " points"
                                : ctx.dataset.label + " · " + ctx.formattedValue,
                    },
                },
            },
            scales: {
                x: category
                    ? { min: 0, max: 10 }
                    : scatter
                      ? { min: 0, title: { display: true, text: "Price ($)" } }
                      : { grid: { display: false } },
                y: category
                    ? {}
                    : { min: 0, max: scatter || line ? 100 : undefined, ticks: { precision: 0 } },
            },
        },
    });
}
