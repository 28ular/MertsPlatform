import { Header } from "./Header.jsx";
import { TopBar } from "./TopBar.jsx";
import { Outlet } from "react-router-dom";
import { ScrollToTop } from "./ScrollToTop.jsx";
import { Footer } from "./Footer.jsx";

export const Layout = () => {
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
            <Outlet />
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
};
