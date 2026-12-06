import { createRoot } from "react-dom/client";
import "./styles/global.scss";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { router } from "./components/router.jsx";
import AOS from "aos";
import "aos/dist/aos.css";
import { ToastContainer } from "react-toastify";

const queryClient = new QueryClient();

AOS.init({ disable: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches });

if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

createRoot(document.getElementById("root")).render(
  <>
    <ToastContainer theme="dark" autoClose={5000} position="top-right" />
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </>,
);
