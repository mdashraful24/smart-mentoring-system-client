import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../Hooks/useAuth";
import useStudent from "../Hooks/useStudent";
import useTeacher from "../Hooks/useTeacher";
import Loading from "../Shared/Loading/Loading";
import Swal from "sweetalert2";

const RoleRouter = ({ children }) => {
    const { user, loading } = useAuth();
    const [isStudent, isStudentLoading] = useStudent();
    const [isTeacher, isTeacherLoading] = useTeacher();
    const location = useLocation();

    if (loading || isStudentLoading || isTeacherLoading) {
        return <Loading />;
    }

    if (user && (isStudent || isTeacher)) {
        return children;
    }

    if (user && !isStudent && !isTeacher) {
        Swal.fire({
            icon: "error",
            title: "Access Denied",
            text: "Sorry! You do not have privileges to access this page.",
            showConfirmButton: false,
            timer: 2000,
        });
    }

    return <Navigate to="/" state={{ from: location }} replace />;
};

export default RoleRouter;
