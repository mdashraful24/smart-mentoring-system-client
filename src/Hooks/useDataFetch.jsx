import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { AuthContext } from "../Providers/AuthProviders";
import useAxiosSecure from "./useAxiosSecure";

const useDataFetch = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    const {
        data: student,
        isLoading,
        isError,
        error
    } = useQuery({
        queryKey: ['student', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/students/email/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Extract reg_image_url from student data
    const reg_image_url = student?.reg_image_url || null;

    return {
        reg_image_url,
        isLoading,
        isError,
        error,
        student
    };
};

export default useDataFetch;