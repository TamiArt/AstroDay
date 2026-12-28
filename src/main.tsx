import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(<App />);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(registration => {
      if (registration.waiting) {
        window.dispatchEvent(new CustomEvent('astroday:update-ready', { detail: registration }));
      }
      registration.update().catch(() => undefined);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            window.dispatchEvent(new CustomEvent("astroday:update-ready", { detail: registration }));
          }
        });
      });
    }).catch(error => console.warn("AstroDay offline mode could not be enabled:", error));
  });
}
