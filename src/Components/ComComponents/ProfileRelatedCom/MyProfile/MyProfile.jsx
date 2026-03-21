import { Helmet } from "react-helmet-async";
import StudentProfile from "./UserRole/StudentProfile";
import TeachersProfile from "./UserRole/TeachersProfile";
import useHiddenFeatures from "../../../../Hooks/useHiddenFeatures";
import useDataFetch from "../../../../Hooks/useDataFetch";
import { useEffect } from "react";

const MyProfile = () => {
    const { isTeacher, isStudent } = useHiddenFeatures();
    const { profileName } = useDataFetch();

    // useEffect(() => {
    //     window.scrollTo(0, 0);
    // }, []);

    return (
        <>
            <Helmet>
                <title>{profileName}'s Profile | Smart Mentoring System</title>
                <meta name="description" content={`Update details for ${profileName}.`} />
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
