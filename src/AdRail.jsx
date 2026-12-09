import { useEffect } from "react";
import { CONFIG } from "./config";

// ─── Right-hand rail: Google AdSense ─────────────────────────────────────────
// The rail exists only once both IDs are set in src/config.js. Until then it
// renders nothing, the studio takes the full width, and the page loads no ad
// code: an empty "Ad space" box looked like an unfinished site on the one page
// AdSense had just reviewed. Once the IDs are set, the rail takes the right
// third again and the studio narrows to two thirds. The visitor map no longer
// lives here; it is in the prose under the studio (src/VisitorMap.jsx).

const adsConfigured = Boolean(CONFIG.adsenseClient && CONFIG.adsenseSlot);

const railStyle = {
  flex: "0 0 33.3333%",
  minWidth: 0,
  height: "100%",
  display: "flex",
  flexDirection: "column",
  background: "#0C101E",
  borderLeft: "1px solid #252D42",
  fontFamily: "'IBM Plex Mono', 'Fira Code', monospace",
  overflow: "hidden",
};

const labelStyle = {
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: 1.5,
  color: "#374151",
  padding: "8px 12px 4px",
  userSelect: "none",
  flexShrink: 0,
};

function AdSenseUnit() {
  useEffect(() => {
    // Load the AdSense loader once per page
    const src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CONFIG.adsenseClient}`;
    if (!document.querySelector(`script[src="${src}"]`)) {
      const s = document.createElement("script");
      s.async = true;
      s.src = src;
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    }
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense not ready / blocked — the slot simply stays empty
    }
  }, []);

  return (
    <div style={{ flex: 1, margin: "4px 12px 12px", minHeight: 0, overflow: "hidden" }}>
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%", height: "100%" }}
        data-ad-client={CONFIG.adsenseClient}
        data-ad-slot={CONFIG.adsenseSlot}
        data-ad-format="auto"
        data-full-width-responsive="false"
      />
    </div>
  );
}

export default function AdRail() {
  if (!adsConfigured) return null;
  return (
    <aside style={railStyle}>
      <div style={labelStyle}>SPONSORED</div>
      <AdSenseUnit />
    </aside>
  );
}
