import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        // Only scroll on route change
        // window.scrollTo({ top: 0, behavior: "smooth" });
        window.scrollTo(0, 0);
    }, [pathname]);

    return null;
}
