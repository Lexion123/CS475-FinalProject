const CSV_PATH = "./roller coaster dataset/rollercoaster_clean.csv";

const margin = { top: 30, right: 155, bottom: 40, left: 68 };
const totalWidth = 940;
const totalHeight = 615;
const topHeight = 320;
const gapTop = topHeight + 84;
const barHeight = 104;
const width = totalWidth - margin.left - margin.right;

const svg = d3
  .select("#chart")
  .append("svg")
  .attr("viewBox", `0 0 ${totalWidth} ${totalHeight}`)
  .attr("width", "100%")
  .style("max-width", `${totalWidth}px`)
  .style("height", "auto");

const topG = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
const barG = svg.append("g").attr("transform", `translate(${margin.left},${gapTop})`);

// Draw dots first so summary lines sit cleanly on top
const dotsG = topG.append("g");
const xAxisG = topG.append("g").attr("class", "axis").attr("transform", `translate(0,${topHeight})`);
const yAxisG = topG.append("g").attr("class", "axis");

// Subtle white backing stroke makes the median line pop over dense dots
const medHaloPath = topG
  .append("path")
  .attr("fill", "none")
  .attr("stroke", "#ffffff")
  .attr("stroke-width", 5)
  .attr("stroke-linecap", "round");

const medLinePath = topG
  .append("path")
  .attr("fill", "none")
  .attr("stroke", "#1d4ed8")
  .attr("stroke-width", 2.8)
  .attr("stroke-linecap", "round");

const maxLinePath = topG
  .append("path")
  .attr("fill", "none")
  .attr("stroke", "#c05621")
  .attr("stroke-width", 2.6)
  .attr("stroke-linecap", "round");

const maxLabel = topG
  .append("text")
  .style("font-size", "11.5px")
  .style("font-weight", "600")
  .attr("fill", "#c05621");

const medLabel = topG
  .append("text")
  .style("font-size", "11.5px")
  .style("font-weight", "600")
  .attr("fill", "#1d4ed8");

const summaryNote = topG
  .append("text")
  .attr("x", 0)
  .attr("y", -10)
  .style("font-size", "12px")
  .style("fill", "#52606d");

const barTitle = barG
  .append("text")
  .attr("x", 0)
  .attr("y", -14)
  .style("font-size", "12px")
  .style("font-weight", "600")
  .style("fill", "#1f2933");

const barXAxisG = barG.append("g").attr("class", "axis").attr("transform", `translate(0,${barHeight})`);
const barYAxisG = barG.append("g").attr("class", "axis");

const tooltip = d3.select("#tooltip");

const metricConfig = {
  speed: {
    field: "speed",
    label: "Top Speed (mph)",
    format: (v) => `${v.toFixed(0)} mph`,
    deltaFormat: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(0)} mph`
  },
  height: {
    field: "height",
    label: "Max Height (ft)",
    format: (v) => `${v.toFixed(0)} ft`,
    deltaFormat: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(0)} ft`
  },
  inversions: {
    field: "inversions",
    label: "Inversions",
    format: (v) => `${v.toFixed(0)}`,
    deltaFormat: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(0)}`
  }
};

function parseNum(v) {
  const n = +String(v ?? "").trim();
  return Number.isFinite(n) && n >= 0 ? n : null;
}

d3.csv(CSV_PATH)
  .then((raw) => {
    const clean = raw
      .map((r) => {
        const year = +String(r.Year_Introduced ?? "").trim();
        const speed = parseNum(r.Speed_mph);
        const height = parseNum(r.Height_ft);
        const inversions = parseNum(r.Inversions);
        const type = String(r.Type_Main ?? "Other").trim();
        if (!Number.isFinite(year) || year < 1850 || year > 2026) return null;
        return {
          name: String(r.Coaster_Name ?? "Unknown").trim(),
          location: String(r.Location ?? "Unknown").trim(),
          manufacturer: String(r.Manufacturer ?? "Unknown").trim(),
          type,
          year,
          decade: Math.floor(year / 10) * 10,
          speed,
          height,
          inversions
        };
      })
      .filter(Boolean);

    let activeMetric = "speed";
    let activeType = "All";

    function render() {
      const cfg = metricConfig[activeMetric];
      const filtered = clean.filter((d) => {
        const typeOk = activeType === "All" || d.type.toLowerCase() === activeType.toLowerCase();
        const valOk = d[cfg.field] !== null;
        return typeOk && valOk;
      });

      if (!filtered.length) return;

      const xScale = d3
        .scaleLinear()
        .domain(d3.extent(filtered, (d) => d.year))
        .range([0, width]);

      const maxVal = d3.max(filtered, (d) => d[cfg.field]) || 1;
      const yScale = d3
        .scaleLinear()
        .domain([0, maxVal * 1.1])
        .nice()
        .range([topHeight, 0]);

      xAxisG.transition().duration(300).call(d3.axisBottom(xScale).tickFormat(d3.format("d")).ticks(10));
      yAxisG.transition().duration(300).call(d3.axisLeft(yScale).ticks(5));

      dotsG
        .selectAll("circle")
        .data(filtered, (d) => `${d.name}-${d.year}-${d.location}`)
        .join("circle")
        .attr("cx", (d) => xScale(d.year))
        .attr("cy", (d) => yScale(d[cfg.field]))
        .attr("r", 2.8)
        .attr("fill", "#475569")
        .attr("fill-opacity", 0.48)
        .on("mousemove", function (event, d) {
          d3.select(this).attr("r", 5.2).attr("fill", "#0f172a").attr("fill-opacity", 0.95);
          tooltip
            .style("left", `${event.clientX + 14}px`)
            .style("top", `${event.clientY - 14}px`)
            .attr("hidden", null)
            .html(`
              <strong>${d.name}</strong> (${d.year})<br/>
              ${d.location} · <em>${d.type}</em><br/>
              Speed: ${d.speed !== null ? `${d.speed} mph` : "N/A"} |
              Height: ${d.height !== null ? `${d.height} ft` : "N/A"} |
              Inversions: ${d.inversions !== null ? d.inversions : "N/A"}
            `);
        })
        .on("mouseleave", function () {
          d3.select(this).attr("r", 2.8).attr("fill", "#475569").attr("fill-opacity", 0.48);
          tooltip.attr("hidden", true);
        });

      const grouped = Array.from(
        d3.group(filtered, (d) => d.decade),
        ([decade, items]) => ({
          decade,
          label: `${decade}s`,
          peak: d3.max(items, (d) => d[cfg.field]),
          median: d3.median(items, (d) => d[cfg.field])
        })
      ).sort((a, b) => a.decade - b.decade);

      const linePeak = d3
        .line()
        .x((d) => xScale(d.decade + 5))
        .y((d) => yScale(d.peak));

      const lineMed = d3
        .line()
        .x((d) => xScale(d.decade + 5))
        .y((d) => yScale(d.median));

      medHaloPath.datum(grouped).transition().duration(300).attr("d", lineMed);
      medLinePath.datum(grouped).transition().duration(300).attr("d", lineMed);
      maxLinePath.datum(grouped).transition().duration(300).attr("d", linePeak);

      const lastDec = grouped[grouped.length - 1];
      maxLabel
        .transition()
        .duration(300)
        .attr("x", width + 8)
        .attr("y", yScale(lastDec.peak) - 4)
        .text(`Decade Peak (${cfg.format(lastDec.peak)})`);

      medLabel
        .transition()
        .duration(300)
        .attr("x", width + 8)
        .attr("y", yScale(lastDec.median) + 12)
        .text(`Decade Median (${cfg.format(lastDec.median)})`);

      const leaps = grouped.map((g, i) => {
        const prevPeak = i > 0 ? grouped[i - 1].peak : g.peak;
        const jump = i > 0 ? g.peak - prevPeak : 0;
        return { label: g.label, jump, isFirst: i === 0 };
      });

      const candidateLeaps = leaps.filter((l) => !l.isFirst);
      const biggestLeap =
        [...candidateLeaps].sort((a, b) => b.jump - a.jump)[0] || leaps[0];

      summaryNote.text(
        `Showing ${filtered.length.toLocaleString()} coasters (${activeType}) · Biggest peak leap: ${biggestLeap.label} (${cfg.deltaFormat(biggestLeap.jump)})`
      );
      barTitle.text(`Decade-over-Decade Change in ${cfg.label} Peak`);

      const barX = d3
        .scaleBand()
        .domain(leaps.map((l) => l.label))
        .range([0, width])
        .padding(0.25);

      const maxAbsJump = Math.max(1, d3.max(leaps, (l) => Math.abs(l.jump)) || 1);
      const barY = d3
        .scaleLinear()
        .domain([-maxAbsJump * 1.35, maxAbsJump * 1.3])
        .nice()
        .range([barHeight, 0]);

      barXAxisG.call(d3.axisBottom(barX));
      barYAxisG.call(d3.axisLeft(barY).ticks(3));

      barG
        .selectAll(".leap-bar")
        .data(leaps, (d) => d.label)
        .join("rect")
        .attr("class", "leap-bar")
        .attr("x", (d) => barX(d.label))
        .attr("width", barX.bandwidth())
        .attr("y", (d) => (d.jump >= 0 ? barY(d.jump) : barY(0)))
        .attr("height", (d) => Math.abs(barY(d.jump) - barY(0)))
        .attr("fill", (d) => (d.label === biggestLeap.label ? "#c05621" : "#9fb3c8"));

      barG
        .selectAll(".leap-val")
        .data(leaps, (d) => d.label)
        .join("text")
        .attr("class", "leap-val")
        .attr("x", (d) => barX(d.label) + barX.bandwidth() / 2)
        .attr("y", (d) => (d.jump >= 0 ? barY(d.jump) - 4 : barY(d.jump) + 12))
        .attr("text-anchor", "middle")
        .style("font-size", "10px")
        .style("font-weight", (d) => (d.label === biggestLeap.label ? "700" : "400"))
        .style("fill", "#1f2933")
        .text((d) => (d.isFirst ? "Base" : cfg.deltaFormat(d.jump)));
    }

    d3.selectAll(".metric-btn").on("click", function () {
      activeMetric = this.dataset.metric;
      d3.selectAll(".metric-btn").classed("active", false);
      d3.select(this).classed("active", true);
      render();
    });

    d3.selectAll(".type-btn").on("click", function () {
      activeType = this.dataset.type;
      d3.selectAll(".type-btn").classed("active", false);
      d3.select(this).classed("active", true);
      render();
    });

    render();
  })
  .catch((err) => {
    console.error("Failed to load CSV:", err);
    d3.select("#chart").append("p").text("Could not load rollercoaster_clean.csv. Check path and Live Server.");
  });