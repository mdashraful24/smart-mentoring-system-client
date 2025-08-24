import { Helmet } from "react-helmet-async";
import useAuth from "../../../../Hooks/useAuth";
import EditStudentInfo from "./EditUserInfo/EditStudentInfo";
import TeacherInfoEdit from "./EditUserInfo/TeacherInfoEdit";

const MyProfileEdit = () => {
    const { user } = useAuth();

    const isTeacher = user?.role === 'teacher';
    const isStudent = user?.role === 'student';

    return (
        <>
            <Helmet>
                <title>User Edit Information | Smart Monitoring System</title>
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
