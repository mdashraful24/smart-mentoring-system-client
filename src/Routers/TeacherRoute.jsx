import { Navigate, useLocation } from "react-router-dom";
import useDataFetch from "../Hooks/useDataFetch";
import useTeacher from "../Hooks/useTeacher";
import Swal from "sweetalert2";
import Loading from "../Shared/Loading/Loading";

const TeacherRoute = ({ children }) => {
    const { user, isLoading } = useDataFetch();
    const [isTeacher, isTeacherLoading] = useTeacher();
    const location = useLocation();

    if (isLoading || isTeacherLoading) {
        return <Loading />;
    }

    if (user && isTeacher) {
        return children;
    }

    if (user && !isTeacher) {
        Swal.fire({
            icon: "error",
            title: "Access Denied",
            text: "Sorry! You do not have teacher privileges to access this page.",
            showConfirmButton: false,
            timer: 2000
        });
    }

    return <Navigate to="/" state={{ from: location }} replace />;
};

export default TeacherRoute;