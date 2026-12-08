import { motion } from "framer-motion";
import { Header } from "./Header.jsx";
import { TopBar } from "./TopBar.jsx";
import { Outlet, useLocation } from "react-router-dom";
import { ScrollToTop } from "./ScrollToTop.jsx";
import { Footer } from "./Footer.jsx";
import { MOTION_EASE } from "./MotionPrimitives.jsx";

export const Layout = () => {
  const location = useLocation();

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
      <ScrollToTop />
      <div style={{ display: "flex", flex: 1, minWidth: 0 }}>
        <Header />
        <div style={{ marginLeft: "61px", flex: 1, minWidth: 0, overflowX: "clip", display: "flex", flexDirection: "column" }}>
          <TopBar />
          <main
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-start",
            }}
          >
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              style={{
                width: "100%",
                minWidth: 0,
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Outlet />
            </motion.div>
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
};
