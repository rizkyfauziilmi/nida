import React from "react";
import ReactDOM from "react-dom/client";
import { installLogHandlers } from "@/lib/log-handlers";
import App from "./App";
import "./index.css";

installLogHandlers();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
