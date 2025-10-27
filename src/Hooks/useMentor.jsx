import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";

const useMentor = () => {
    const { user, loading } = useAuth();
    const axiosSecure = useAxiosSecure();

    const { data: isMentor, isLoading: isMentorLoading, error } = useQuery({
        queryKey: ["isMentor", user?.user_id],
        enabled: !loading && !!user?.user_id && user?.role === "teacher",
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/mentor-check/${user.user_id}`);
            return res.data.isMentor;
        },
        staleTime: 30 * 60 * 1000,
        gcTime: 60 * 60 * 1000,
        retry: 2,
    });

    // If user is not a teacher, return false immediately
    if (user && user.role !== "teacher") {
        return [false, false, null];
    }

    return [isMentor, isMentorLoading, error];
};

export default useMentor;






// import { useQuery } from "@tanstack/react-query";
// import useAuth from "./useAuth";
// import useAxiosSecure from "./useAxiosSecure";

// const useMentor = () => {
//     const { user, loading } = useAuth();
//     const axiosSecure = useAxiosSecure();

//     const { data: isMentor, isLoading: isMentorLoading } = useQuery({
//         queryKey: ["isMentor", user?.user_id],
//         enabled: !loading && !!user?.user_id,
//         queryFn: async () => {
//             // console.log("Fetching users for mentor check...");
//             const res = await axiosSecure.get("/users");
//             // console.log("Users fetched:", res.data);

//             const users = res.data;
//             const mentorUser = users.find(u => String(u.mentor_id) === String(user.user_id));
//             // console.log("Mentor match:", mentorUser);

//             return !!mentorUser;
//         },
//     });

//     // console.log("isMentor:", isMentor);
//     return [isMentor, isMentorLoading];
// };

// export default useMentor;
