import Footer from "../Shared/Footer/Footer";
import Navbar from "../Shared/Navbar/Navbar";
import { Outlet, useLocation } from "react-router-dom";
import ScrollToTop from "../Shared/ScrollToTop/ScrollToTop";

const MainLayout = () => {
  const location = useLocation();

  const noHeaderNavbar = location.pathname.includes('login') || location.pathname.includes('register') || location.pathname.includes('forgot-password') || location.pathname.includes('reset-password') || location.pathname.includes('mentorGroup') || location.pathname.includes('advisorAccess/my-mentoring-group') || location.pathname.includes('courses-group');

  const noHeaderFooter = location.pathname.includes('login') || location.pathname.includes('register') || location.pathname.includes('forgot-password') || location.pathname.includes('reset-password') || location.pathname.includes('open-discussion') || location.pathname.includes('mentorGroup') || location.pathname.includes('advisorAccess/my-mentoring-group') || location.pathname.includes('courses-group');

  return (
    <>
      <ScrollToTop />
      <header>
        {noHeaderNavbar || <Navbar />}
      </header>
      <Outlet />
      <footer>
        {noHeaderFooter || <Footer />}
      </footer>
    </>
  );
};

export default MainLayout;
