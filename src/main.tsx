import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles/tw.css";
import "./styles/tarus-masaustu-ayarlar.css";
import "./styles/app.css";
import marka from "./marka.json";
import { platformSinifi } from "./components/ayarlar";

// Uygulama rengi marka kaydından gelir (kit: yalnız --uygulama-renk).
document.documentElement.style.setProperty("--uygulama-renk", marka.renk);
platformSinifi();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
