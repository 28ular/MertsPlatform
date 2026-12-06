import { Header } from "./Header.jsx";
import { Outlet } from "react-router-dom";
import { ScrollToTop } from "./ScrollToTop.jsx";
import { Footer } from "./Footer.jsx";

export const Layout = () => {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
      <ScrollToTop />
      <div style={{ display: "flex" }}>
        <Header />
        <main
          style={{
            marginLeft: "80px",
            flex: 1,
            minWidth: 0,
            overflowX: "clip",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Outlet />
        </main>
      </div>


      <Footer />
    </div>
  );
};
