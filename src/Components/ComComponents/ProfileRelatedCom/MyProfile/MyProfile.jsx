import { Helmet } from "react-helmet-async";
import StudentProfile from "./UserRole/StudentProfile";
import TeachersProfile from "./UserRole/TeachersProfile";
import useHiddenFeatures from "../../../../Hooks/useHiddenFeatures";

const MyProfile = () => {
    const { isTeacher, isStudent } = useHiddenFeatures();

    return (
        <>
            <Helmet>
                <title>User Profile | Smart Mentoring System</title>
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
