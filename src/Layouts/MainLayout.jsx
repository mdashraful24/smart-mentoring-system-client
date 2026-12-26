import Footer from "../Shared/Footer/Footer";
import Navbar from "../Shared/Navbar/Navbar";
import { Outlet, useLocation } from "react-router-dom";
import ScrollToTop from "../Shared/ScrollToTop/ScrollToTop";
import SmoothScroll from "../Shared/SmoothScroll/SmoothScroll";

const MainLayout = () => {
  const location = useLocation();

  // Navbar don't show
  const noHeaderNavbar = location.pathname.includes('login') || location.pathname.includes('register') || location.pathname.includes('forgot-password') || location.pathname.includes('reset-password') || location.pathname.includes('mentorGroup') || location.pathname.includes('advisorAccess/my-mentoring-group') || location.pathname.includes('courses-group');

  // Footer don't show
  const noBottomFooter = location.pathname.includes('login') || location.pathname.includes('register') || location.pathname.includes('forgot-password') || location.pathname.includes('reset-password') || location.pathname.includes('open-discussion') || location.pathname.includes('mentorGroup') || location.pathname.includes('advisorAccess/my-mentoring-group') || location.pathname.includes('courses-group');

  return (
    <SmoothScroll>
      <ScrollToTop />
      <header>
        {noHeaderNavbar || <Navbar />}
      </header>
      <Outlet />
      <footer>
        {noBottomFooter || <Footer />}
      </footer>
    </SmoothScroll>
  );
};

export default MainLayout;
