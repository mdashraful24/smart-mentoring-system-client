import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../Hooks/useAuth";
import ForgotPassword from "../Pages/ForgotPassword";

function ForgotPassRouter() {
    const navigate = useNavigate();
    const { logout } = useAuth();

    useEffect(() => {
        const token = localStorage.getItem("token");

        if (token) {
            (async () => {
                await logout();
                navigate("/login");
            })();
        }
    }, [navigate, logout]);

    return <ForgotPassword />;
}

export default ForgotPassRouter;