import { useQuery } from "@tanstack/react-query";
import useDataFetch from "./useDataFetch";
import useAxiosSecure from "./useAxiosSecure";

const useStudent = () => {
    const { user, isLoading } = useDataFetch();
    const axiosSecure = useAxiosSecure();

    const { data: isStudent, isPending: isStudentLoading } = useQuery({
        queryKey: [user?.email, 'isStudent'],
        enabled: !isLoading,
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/roles/${user.email}`);
            console.log(res.data);
            return res.data?.student;
        }
    })
    return [isStudent, isStudentLoading]
};

export default useStudent;