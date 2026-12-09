import { useEffect, useRef, useState } from "react";
import { CONFIG } from "./config";

// ─── Visitors around the world ───────────────────────────────────────────────
// A small card in the prose under the studio, beside the opening paragraph.
// src/main.jsx mounts it into <div id="visitors"> in index.html, and
// src/page-notes.css places and sizes that box. Counts come from the Worker
// of Prompt Engineering Studio (deploy/visitor-stats-worker.js in that repo);
// the map is a Google Charts GeoChart (free, no API key) fed with ISO country
// codes, so nothing here needs a geocoding round-trip.

const LOADER_SRC = "https://www.gstatic.com/charts/loader.js";
const SESSION_KEY = "pes.visitCounted";

const regionNames =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

const countryName = (code) => {
  try {
    return regionNames?.of(code) || code;
  } catch {
    return code;
  }
};

const flag = (code) =>
  String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

let chartsReady = null;
function loadGeoChart() {
  if (chartsReady) return chartsReady;
  chartsReady = new Promise((resolve, reject) => {
    const start = () => {
      window.google.charts.load("current", { packages: ["geochart"] });
      window.google.charts.setOnLoadCallback(() => resolve(window.google));
    };
    if (window.google?.charts) return start();
    const s = document.createElement("script");
    s.src = LOADER_SRC;
    s.async = true;
    s.onload = start;
    s.onerror = () => reject(new Error("charts blocked"));
    document.head.appendChild(s);
  });
  return chartsReady;
}

function sessionFlag() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markCounted() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // private mode / storage blocked — the worker dedupes server-side anyway
  }
}

const cardStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  padding: "8px 12px 10px",
  background: "#0C101E",
  border: "1px solid #252D42",
  borderRadius: 12,
  fontFamily: "'IBM Plex Mono', 'Fira Code', monospace",
  lineHeight: "normal",
};

const labelStyle = {
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: 1.5,
  color: "#374151",
  userSelect: "none",
};

// The map's box. Placeholders take the same shape, so the card keeps its size
// when the tally arrives.
const mapBoxStyle = {
  position: "relative",
  aspectRatio: "16 / 10",
  borderRadius: 10,
  overflow: "hidden",
};

function Placeholder({ children }) {
  return (
    <div
      style={{
        ...mapBoxStyle,
        border: "1px dashed #252D42",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        color: "#374151",
        fontSize: 11,
        lineHeight: 1.7,
        padding: 16,
      }}
    >
      {children}
    </div>
  );
}

function GeoChart({ countries }) {
  const hostRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let observer;

    loadGeoChart()
      .then((google) => {
        if (cancelled || !hostRef.current) return;
        const data = google.visualization.arrayToDataTable([
          ["Country", "Visitors"],
          ...countries.map((c) => [c.code, c.count]),
        ]);
        const options = {
          region: "world",
          displayMode: "regions",
          resolution: "countries",
          backgroundColor: "transparent",
          datalessRegionColor: "#161B2E",
          defaultColor: "#252D42",
          legend: "none",
          colorAxis: { colors: ["#2A3355", "#5B47D6", "#A78BFA"] },
          tooltip: { textStyle: { fontName: "monospace", fontSize: 11 } },
          chartArea: { left: 0, top: 0, width: "100%", height: "100%" },
        };
        chartRef.current = new google.visualization.GeoChart(hostRef.current);
        const draw = () => chartRef.current.draw(data, options);
        draw();
        observer = new ResizeObserver(draw);
        observer.observe(hostRef.current);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [countries]);

  return <div ref={hostRef} style={{ position: "absolute", inset: 0 }} />;
}

// Below this many total visits the card shows the shaded map and a plain label
// instead of the tally. A page that advertises "11 visitors" is making the case
// against itself; counting continues regardless, so nothing is lost by waiting.
const REVEAL_AT = 250;

function Tally({ stats }) {
  const top = stats.countries.slice(0, 6);
  const revealed = stats.total >= REVEAL_AT;

  return (
    <>
      <div style={mapBoxStyle}>
        <GeoChart countries={stats.countries} />
      </div>

      <div
        style={{
          fontSize: 10,
          color: "#6B7280",
          letterSpacing: 0.5,
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid #252D42",
          paddingTop: 6,
        }}
      >
        {revealed ? (
          <>
            <span>{stats.total.toLocaleString()} VISITORS</span>
            <span>{stats.countries.length} COUNTRIES</span>
          </>
        ) : (
          <span>VISITORS BY COUNTRY</span>
        )}
      </div>

      {revealed && (
        <div>
          {top.map((c) => (
            <div
              key={c.code}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11,
                color: "#9CA3AF",
                padding: "2px 0",
              }}
            >
              <span style={{ width: 18 }}>{flag(c.code)}</span>
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {countryName(c.code)}
              </span>
              <span style={{ color: "#A78BFA" }}>{c.count.toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function VisitorMap() {
  const [stats, setStats] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const base = CONFIG.visitorStatsUrl?.replace(/\/$/, "");
    if (!base) return;
    const counted = sessionFlag();
    const controller = new AbortController();

    fetch(`${base}/${counted ? "stats" : "hit"}`, {
      method: counted ? "GET" : "POST",
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((data) => {
        if (!counted) markCounted();
        setStats(data);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setFailed(true);
      });

    return () => controller.abort();
  }, []);

  let body;
  if (!CONFIG.visitorStatsUrl) {
    body = (
      <Placeholder>
        Visitor map
        <br />
        Set visitorStatsUrl in src/config.js
      </Placeholder>
    );
  } else if (failed) {
    body = <Placeholder>Visitor stats unavailable</Placeholder>;
  } else if (!stats) {
    body = <Placeholder>Loading visitors…</Placeholder>;
  } else {
    body = <Tally stats={stats} />;
  }

  return (
    <div style={cardStyle}>
      <div style={labelStyle}>VISITORS AROUND THE WORLD</div>
      {body}
    </div>
  );
}
