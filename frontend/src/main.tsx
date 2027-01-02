import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { createRouter } from "./router";
import { TokenStorage } from "./auth/storage";
import { ApiClient } from "./shared/lib/client";
import { AuthProvider } from "./auth/auth-context";
import { ErrorBoundary } from "./shared/ui";
import { registerUnhandledRejectionHandler } from "./infrastructure/unhandled-rejection";
import "./assets/index.css";

const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:3000";

const storage = TokenStorage.create();
const client = ApiClient.create(BASE_URL, {
  storage,
  onRefreshFailure: () => {
    window.location.href = "/login";
  },
});
const router = createBrowserRouter(createRouter(client));

// Global handler for unhandled promise rejections so the user is never left
// on a broken UI with no path to recover.
registerUnhandledRejectionHandler();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider client={client} storage={storage} onNavigate={(to) => {
        window.location.href = to;
      }}>
        <RouterProvider router={router} />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
