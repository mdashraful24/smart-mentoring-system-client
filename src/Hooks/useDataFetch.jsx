import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";
import useAxiosSecure from "./useAxiosSecure";

const useDataFetch = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    // User profile fetch
    const { data: studentData, isLoading: studentLoading, error: studentError, isError: studentIsError } = useQuery({
        queryKey: ['user', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/${user?.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Under mentorship count
    const { data: underMentorshipData, isLoading: mentorshipLoading, error: mentorshipError, isError: mentorshipIsError } = useQuery({
        queryKey: ['underMentorship', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            const filtered = res.data.filter(
                (u) => u.mentor_email === user?.email || u.mentor_id === user?.id
            );
            return filtered.length;
        },
        enabled: !!user?.email && !!user?.id,
    });

    // Total user count
    const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
        queryKey: ['totalStudents'],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            const filtered = res.data.filter(user => user.role === 'student');
            return filtered.length;
        },
    });

    // Total Counselling
    const {
        data: lastMonthCounselledCount,
        isLoading: counsellingLoading,
        error: counsellingError,
        isError: counsellingIsError,
    } = useQuery({
        queryKey: ['lastMonthCounselled', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/counseling-history/${user?.email}`);
            const allCounselling = res.data;

            // Get today's date
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const filtered = allCounselling.filter((entry) => {
                const createdAt = new Date(entry.created_at);
                const mentorMatch = entry.mentor_email === user.email;

                return (
                    mentorMatch &&
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth
                );
            });

            return filtered.length;
        },
        enabled: !!user?.email,
    });

    // Sum up all unread counts from all conversations (existing code - DO NOT REMOVE!)
    const { data: unreadCount, isLoading: unreadLoading, error: unreadError, isError: unreadIsError } = useQuery({
        queryKey: ['unreadMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/conversations/${user?.email}`);
            const totalUnread = res.data.reduce((sum, conversation) => sum + Number(conversation.unread_count), 0);
            return totalUnread;
        },
        enabled: !!user?.email,
    });

    // Fetch unread messages for the logged-in user only
    const { data: unreadMessages, isLoading: unreadMessagesLoading, error: unreadMessagesError, isError: unreadMessagesIsError } = useQuery({
        queryKey: ['userUnreadMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/conversations-sms/unread/${user?.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Calculate total unread message count for the logged-in user
    const totalUnreadMessagesCount = unreadMessages ? unreadMessages.length : 0;

    return {
        user,
        student: studentData,
        isLoading: studentLoading || unreadLoading || unreadMessagesLoading || mentorshipLoading || studentsLoading || counsellingLoading,
        error: studentError || unreadError || unreadMessagesError || mentorshipError || studentsError || counsellingError,
        isError: studentIsError || unreadIsError || unreadMessagesIsError || mentorshipIsError || studentsIsError || counsellingIsError,
        profileImage: studentData?.reg_image_url || user?.image_url || "/default-avatar.png",
        unreadMessageCount: unreadCount || 0,
        totalUnreadMessagesCount,
        underMentorshipCount: underMentorshipData || 0,
        totalStudentsCount,
        lastMonthCounselledCount,
    };
};

export default useDataFetch;