import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { createRouter } from "./router";
import { TokenStorage } from "./auth/storage";
import { ApiClient } from "./api/client";
import { createAuthState } from "./auth/auth-state";
import { AuthProvider } from "./auth/auth-context";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { registerUnhandledRejectionHandler } from "./infrastructure/unhandled-rejection";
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

// Global handler for unhandled promise rejections so the user is never left
// on a broken UI with no path to recover.
registerUnhandledRejectionHandler();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider client={client} storage={storage}>
        <RouterProvider router={router} />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
