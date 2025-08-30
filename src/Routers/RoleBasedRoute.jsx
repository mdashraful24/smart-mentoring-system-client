import useAuth from "../Hooks/useAuth";
import StudentRoute from "./StudentRoute";
import TeacherRoute from "./TeacherRoute";

const RoleBasedRoute = ({ children }) => {
    const { user } = useAuth();

    if (user.role === 'teacher') {
        return <TeacherRoute>{children}</TeacherRoute>;
    } else if (user.role === 'student') {
        return <StudentRoute>{children}</StudentRoute>;
    } else {
        return null;
    }
};

export default RoleBasedRoute;
