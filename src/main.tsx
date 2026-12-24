import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { onSessionExpired } from "./api/client";
import { forgetLocalSubscription } from "./features/notifications";
import "./index.css";
import App from "./app/App";

// A rejected token ends the session: this device stops getting its alerts.
onSessionExpired(forgetLocalSubscription);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

// A data router, so a page can ask before it is left with unsaved changes
// (useBlocker). App keeps its own <Routes> under the catch-all route.
const router = createBrowserRouter([{ path: "*", element: <App /> }]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
