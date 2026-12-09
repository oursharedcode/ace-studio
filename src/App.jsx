import AceStudio from "./AceStudio";
import AdRail from "./AdRail";

// Layout: the studio fills the screen, so its toolbar sits at the top right.
// The visitor map is in the prose below (src/VisitorMap.jsx). Once AdSense
// IDs are set, AdRail takes the right third and the studio the rest; on
// narrow screens the rail drops below the studio.
export default function App() {
  return (
    <div className="app-shell">
      <style>{`
        .app-shell {
          display: flex;
          width: 100%;
          height: 100vh;
          overflow: hidden;
          background: #0A0E1A;
        }
        .app-main {
          flex: 1 1 0;
          min-width: 0;
          height: 100%;
          overflow: hidden;
        }
        @media (max-width: 900px) {
          .app-shell { flex-direction: column; height: auto; overflow: visible; }
          .app-main { flex: none; width: 100%; height: 100vh; }
          .app-shell > aside { flex: none !important; width: 100%; height: 480px; border-left: none !important; border-top: 1px solid #252D42; }
        }
      `}</style>
      <div className="app-main">
        <AceStudio />
      </div>
      <AdRail />
    </div>
  );
}
