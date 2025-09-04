import useAuth from "./useAuth";

const useHiddenFeatures = () => {
    const { user } = useAuth();

    const isTeacher = user?.role === "teacher";
    const isStudent = user?.role === "student";
    const isHead = user?.designation?.toLowerCase().includes("head");
    const isNotShow = user?.designation?.toLowerCase().includes("professor");
    const isAssociateHead = user?.designation?.toLowerCase().includes("associate head");

    // Check if any of the required profile fields are missing
    const isProfileIncomplete = !user?.date_of_birth && !user?.fathers_number && !user?.mothers_number && !user?.local_guardian_number && !user?.present_address && !user?.permanent_address && !user?.id_card_issue_date;

    
    return { isTeacher, isStudent, isHead, isNotShow, isAssociateHead, isProfileIncomplete };
};

export default useHiddenFeatures;
