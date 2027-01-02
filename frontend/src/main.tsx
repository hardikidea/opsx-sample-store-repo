import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { createRouter } from "./router";
import { TokenStorage } from "./auth/storage";
import { ApiClient } from "./api/client";
import { createAuthState } from "./auth/auth-state";
import "./index.css";

const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:3000";

const storage = TokenStorage.create();
const client = ApiClient.create(BASE_URL, {
  storage,
  onRefreshFailure: () => {
    window.location.href = "/login";
  },
});
const auth = createAuthState({
  client,
  storage,
  onNavigate: (to) => {
    window.location.href = to;
  },
});

const router = createBrowserRouter(createRouter(client, auth));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
