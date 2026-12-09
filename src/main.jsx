import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import VisitorMap from "./VisitorMap";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// The visitor map sits in the static prose under #root, in a box of its own
// beside the opening paragraph. A second root keeps the prose around it plain
// HTML.
const visitors = document.getElementById("visitors");
if (visitors) {
  createRoot(visitors).render(
    <React.StrictMode>
      <VisitorMap />
    </React.StrictMode>
  );
}
