import { Header } from "./Header.jsx";
import { Outlet } from "react-router-dom";
import { ScrollToTop } from "./ScrollToTop.jsx";
import { Footer } from "./Footer.jsx";

export function Layout() {
  return (
    <>
      <ScrollToTop />
      <a className="skip-link" href="#main-content">К содержимому</a>
      <div className="app-layout">
        <Header />
        <main id="main-content" className="app-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <Footer />
    </>
  );
}
