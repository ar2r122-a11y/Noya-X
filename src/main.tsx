import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';
import './style.css';

// Apply the saved palette before the first paint so there is no flash.
const savedTheme = typeof localStorage !== "undefined" ? localStorage.getItem("nova-theme") : null;
const THEMES = ["aurora", "ember", "editorial", "character"];
document.documentElement.dataset.theme = savedTheme && THEMES.includes(savedTheme) ? savedTheme : "aurora";


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// The offline shell only makes sense against a built app; dev keeps HMR clean.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // registration failing only means no offline mode
    });
  });
}
