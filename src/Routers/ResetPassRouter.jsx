import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../Hooks/useAuth";
import ResetPassword from "../Pages/ResetPassword";

function ResetPassRouter() {
    const navigate = useNavigate();
    const { logout } = useAuth();

    useEffect(() => {
        const token = sessionStorage.getItem("token"); // Changed from localStorage

        if (token) {
            (async () => {
                await logout();
                navigate("/login");
            })();
        }
    }, [navigate, logout]);

    return <ResetPassword />;
}

export default ResetPassRouter;




// import { useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import useAuth from "../Hooks/useAuth";
// import ResetPassword from "../Pages/ResetPassword";

// function ResetPassRouter() {
//     const navigate = useNavigate();
//     const { logout } = useAuth();

//     useEffect(() => {
//         const token = localStorage.getItem("token");

//         if (token) {
//             (async () => {
//                 await logout();
//                 navigate("/login");
//             })();
//         }
//     }, [navigate, logout]);

//     return <ResetPassword />;
// }

// export default ResetPassRouter;