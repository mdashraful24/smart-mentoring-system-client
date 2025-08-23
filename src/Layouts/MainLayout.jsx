import Footer from "../Shared/Footer/Footer";
import Navbar from "../Shared/Navbar/Navbar";
import { Outlet, useLocation } from "react-router-dom";
import ScrollToTop from "../Shared/ScrollToTop/ScrollToTop";

const MainLayout = () => {
  const location = useLocation();
  const noHeaderFooter = location.pathname.includes('login') || location.pathname.includes('register') || location.pathname.includes('open-discussion') || location.pathname.includes('reset-password');

  return (
    <>
      <ScrollToTop />
      <header>
        <Navbar />
      </header>
      <Outlet />
      <footer>
        {noHeaderFooter || <Footer />}
      </footer>
    </>
  );
};

export default MainLayout;
