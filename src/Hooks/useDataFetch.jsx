import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";
import useAxiosSecure from "./useAxiosSecure";

const useDataFetch = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    // USer profile fetch
    const { data: studentData, isLoading: studentLoading, error: studentError, isError: studentIsError } = useQuery({
        queryKey: ['user', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/${user?.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Sum up all unread counts from all conversations
    const { data: unreadCount, isLoading: unreadLoading, error: unreadError, isError: unreadIsError } = useQuery({
        queryKey: ['unreadMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/conversations/${user?.email}`);
            const totalUnread = res.data.reduce((sum, conversation) => sum + Number(conversation.unread_count), 0);
            return totalUnread;
        },
        enabled: !!user?.email,
    });

    return {
        user,
        student: studentData,
        isLoading: studentLoading || unreadLoading,
        error: studentError || unreadError,
        isError: studentIsError || unreadIsError,
        profileImage: studentData?.reg_image_url || user?.image_url || "/default-avatar.png",
        unreadMessageCount: unreadCount || 0
    };
};

export default useDataFetch;