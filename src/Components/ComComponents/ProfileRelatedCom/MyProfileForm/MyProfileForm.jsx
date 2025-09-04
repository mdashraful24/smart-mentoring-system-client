import { Helmet } from "react-helmet-async";
import StudentForm from "./UserInfoForm/StudentForm";
import TeacherForm from "./UserInfoForm/TeacherForm";
import useHiddenFeatures from "../../../../Hooks/useHiddenFeatures";

const MyProfileForm = () => {
    const { isTeacher, isStudent } = useHiddenFeatures();

    return (
        <>
            <Helmet>
                <title>User Update Profile | Smart Mentoring System</title>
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
