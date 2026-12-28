import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';
import './style.css';

// Apply the saved palette before the first paint so there is no flash.
const savedTheme = typeof localStorage !== "undefined" ? localStorage.getItem("nova-theme") : null;
document.documentElement.dataset.theme = savedTheme === "ember" ? "ember" : "aurora";


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);