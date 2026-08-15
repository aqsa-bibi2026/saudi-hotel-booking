import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import "./index.css";
import App from "./App.jsx";

import AuthProvider from "./context/AuthProvider";

const savedTheme =
  localStorage.getItem("hotel-theme") || "green";

document.documentElement.setAttribute(
  "data-theme",
  savedTheme
);

createRoot(
  document.getElementById("root")
).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);