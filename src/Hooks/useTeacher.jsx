import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "./useAxiosSecure";
import useDataFetch from "./useDataFetch";

const useTeacher = () => {
    const { user, isLoading } = useDataFetch();
    const axiosSecure = useAxiosSecure();

    const {data: isTeacher, isPending: isTeacherLoading} = useQuery({
        queryKey: [user?.email, 'isTeacher'],
        enabled: !isLoading,
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/roles/${user.email}`);
            return res.data?.teacher;
        }
    })
    return [isTeacher, isTeacherLoading]
};

export default useTeacher;