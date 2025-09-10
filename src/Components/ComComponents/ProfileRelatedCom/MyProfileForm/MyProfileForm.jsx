import { Helmet } from "react-helmet-async";
import StudentForm from "./UserInfoForm/StudentForm";
import TeacherForm from "./UserInfoForm/TeacherForm";
import useHiddenFeatures from "../../../../Hooks/useHiddenFeatures";
import useDataFetch from "../../../../Hooks/useDataFetch";

const MyProfileForm = () => {
    const { isTeacher, isStudent } = useHiddenFeatures();
    const { profileName } = useDataFetch();

    return (
        <>
            <Helmet>
                <title>Update {profileName}'s Profile | Smart Mentoring System</title>
                <meta name="description" content={`Update details for ${profileName}.`} />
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
