import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";

const useMentor = () => {
    const { user, loading } = useAuth();
    const axiosSecure = useAxiosSecure();

    const { data: isMentor, isLoading: isMentorLoading } = useQuery({
        queryKey: ["isMentor", user?.user_id],
        enabled: !loading && !!user?.user_id,
        queryFn: async () => {
            // console.log("Fetching users for mentor check...");
            const res = await axiosSecure.get("/users");
            // console.log("Users fetched:", res.data);

            const users = res.data;
            const mentorUser = users.find(u => String(u.mentor_id) === String(user.user_id));
            // console.log("Mentor match:", mentorUser);

            return !!mentorUser;
        },
    });

    // console.log("isMentor:", isMentor);
    return [isMentor, isMentorLoading];
};

export default useMentor;
