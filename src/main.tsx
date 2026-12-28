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