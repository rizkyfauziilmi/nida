import React from "react";
import ReactDOM from "react-dom/client";
import App from "@/App";
import { installLogHandlers } from "@/lib/browser/log-handlers";
import "./index.css";

installLogHandlers();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
