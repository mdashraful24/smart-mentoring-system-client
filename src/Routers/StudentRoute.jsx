import { Navigate, useLocation } from "react-router-dom";
import useDataFetch from "../Hooks/useDataFetch";
import useStudent from "../Hooks/useStudent";
import Swal from "sweetalert2";
import Loading from "../Shared/Loading/Loading";

const StudentRoute = ({ children }) => {
    const { user, isLoading } = useDataFetch();
    const [isStudent, isStudentLoading] = useStudent();
    const location = useLocation();

    if (isLoading || isStudentLoading) {
        return <Loading />;
    }

    if (user && isStudent) {
        return children;
    }

    if (user && !isStudent) {
        Swal.fire({
            icon: "error",
            title: "Access Denied",
            text: "Sorry! You do not have privileges to access this page.",
            showConfirmButton: false,
            timer: 2000
        });
    }

    return <Navigate to="/" state={{ from: location }} replace />;
};

export default StudentRoute;