import { Helmet } from "react-helmet-async";
import useAuth from "../../../../Hooks/useAuth";
import EditStudentInfo from "./EditUserInfo/EditStudentInfo";
import TeacherInfoEdit from "./EditUserInfo/TeacherInfoEdit";
import useHiddenFeatures from "../../../../Hooks/useHiddenFeatures";
import useDataFetch from "../../../../Hooks/useDataFetch";

const MyProfileEdit = () => {
    const { isTeacher, isStudent } = useHiddenFeatures();
    const { profileName } = useDataFetch();

    return (
        <>
            <Helmet>
                <title>Edit {profileName}'s Profile | Smart Mentoring System</title>
                <meta name="description" content={`Update details for ${profileName}.`} />
            </Helmet>

            {isStudent && <EditStudentInfo />}
            {isTeacher && <TeacherInfoEdit />}
            {!isStudent && !isTeacher && (
                <div className="text-center text-red-500 mt-10">
                    No form available for your role.
                </div>
            )}
        </>
    );
};

export default MyProfileEdit;
