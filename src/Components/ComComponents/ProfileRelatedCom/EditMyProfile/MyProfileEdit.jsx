import { Helmet } from "react-helmet-async";
import useAuth from "../../../../Hooks/useAuth";
import EditStudentInfo from "./EditUserInfo/EditStudentInfo";
import TeacherInfoEdit from "./EditUserInfo/TeacherInfoEdit";
import useHiddenFeatures from "../../../../Hooks/useHiddenFeatures";

const MyProfileEdit = () => {
    const { isTeacher, isStudent } = useHiddenFeatures();

    return (
        <>
            <Helmet>
                <title>User Edit Information | Smart Mentoring System</title>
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
