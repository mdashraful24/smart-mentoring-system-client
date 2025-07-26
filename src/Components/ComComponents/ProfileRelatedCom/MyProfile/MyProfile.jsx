import useAuth from "../../../../Hooks/useAuth";
import StudentProfile from "./UserRole/StudentProfile";
import TeachersProfile from "./UserRole/TeachersProfile";

const MyProfile = () => {
    const { user } = useAuth();

    const isTeacher = user?.role === 'teacher';
    const isStudent = user?.role === 'student';

    return (
        <>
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
