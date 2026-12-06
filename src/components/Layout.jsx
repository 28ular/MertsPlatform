import { Header } from "./Header.jsx";
import { Outlet } from "react-router-dom";
import { ScrollToTop } from "./ScrollToTop.jsx";
import { Footer } from "./Footer.jsx";
import cls from "./header.module.scss";

export const Layout = () => {
  return (
    <>
      <ScrollToTop />
      <a href="#main-content" className={cls.skipLink}>К содержимому</a>
      <div style={{ display: "flex" }}>
        <Header />
        <main
          id="main-content"
          tabIndex={-1}
          style={{
            marginLeft: "80px",
            flex: 1,
            minWidth: 0,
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
    </>
  );
};
