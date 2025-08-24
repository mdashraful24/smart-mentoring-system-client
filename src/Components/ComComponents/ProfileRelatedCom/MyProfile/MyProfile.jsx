import { Helmet } from "react-helmet-async";
import useAuth from "../../../../Hooks/useAuth";
import StudentProfile from "./UserRole/StudentProfile";
import TeachersProfile from "./UserRole/TeachersProfile";

const MyProfile = () => {
    const { user } = useAuth();

    const isTeacher = user?.role === 'teacher';
    const isStudent = user?.role === 'student';

    return (
        <>
            <Helmet>
                <title>{user.first_name} {user.last_name} | Smart Monitoring System</title>
            </Helmet>

            {isStudent && <StudentProfile />}
            {isTeacher && <TeachersProfile />}
            {!isStudent && !isTeacher && (
                <div className="text-center text-red-500 mt-10">
                    No profile available for your role.
                </div>
            )}
        </>
    );
};

export default MyProfile;
