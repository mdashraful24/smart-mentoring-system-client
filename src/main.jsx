import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import router from "./Routers/router";
import { RouterProvider } from "react-router-dom";
import AuthProvider from "./Providers/AuthProviders";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <div className="bg-gray-100 min-h-screen">
    <StrictMode>
      <HelmetProvider>
        <AuthProvider>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
            <ToastContainer position="top-right" autoClose={1700}></ToastContainer>
          </QueryClientProvider>
        </AuthProvider>
      </HelmetProvider>
    </StrictMode>
  </div>
);
