import { Helmet } from "react-helmet-async";
import useAuth from "../../../../Hooks/useAuth";
import StudentForm from "./UserInfoForm/StudentForm";
import TeacherForm from "./UserInfoForm/TeacherForm";

const MyProfileForm = () => {
    const { user } = useAuth();

    const isTeacher = user?.role === 'teacher';
    const isStudent = user?.role === 'student';

    return (
        <>
            <Helmet>
                <title>User Update Profile | Smart Monitoring System</title>
            </Helmet>

            {isStudent && <StudentForm />}
            {isTeacher && <TeacherForm />}
            {!isStudent && !isTeacher && (
                <div className="text-center text-red-500 mt-10">
                    No form available for your role.
                </div>
            )}
        </>
    );
};

export default MyProfileForm;
