import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";
import useAxiosSecure from "./useAxiosSecure";
import avatar from "../assets/Users/default-avatar.jpg"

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

    // Profile image: use uploaded one if available, else UI Avatars
    const userProfileImage =
        studentData?.image_mimetype?.startsWith("image/")
            ? `data:${studentData.image_mimetype};base64,${studentData.image_data}`
            : `https://ui-avatars.com/api/?name=${studentData?.first_name || user?.first_name || "U"}+${studentData?.last_name || user?.last_name || ""}&background=0D8ABC&color=fff`;

    // Full profile name
    const profileName = `${studentData?.first_name || user?.first_name || ""} ${studentData?.last_name || user?.last_name || ""}`.trim();

    // Initials fallback
    const firstInitial = (studentData?.first_name || user?.first_name || "U")?.[0] || "U";
    const lastInitial = (studentData?.last_name || user?.last_name || "")?.[0] || "";
    const profileInitials = (firstInitial + lastInitial).toUpperCase();

    // // Total user count
    // const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
    //     queryKey: ['totalStudents'],
    //     queryFn: async () => {
    //         const res = await axiosSecure.get('/users');
    //         const filtered = res.data.filter(user => user.role === 'student');
    //         return filtered.length;
    //     },
    // });

    // Total students count
    // const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
    //     queryKey: ['totalStudents'],  // cache by full University
    //     queryFn: async () => {
    //         const res = await axiosSecure.get('/total-student-count');
    //         return res.data.count;
    //     },
    // });
    // const { data: totalStudentsCount, studentsLoading, studentsError, studentsIsError } = useQuery({
    //     queryKey: ['totalStudents', user?.department],  // cache by department
    //     enabled: !!user?.department,  // only run if department exists
    //     queryFn: async () => {
    //         const res = await axiosSecure.get('/student-count', {
    //             params: { department: user.department }
    //         });
    //         return res.data.count;
    //     },
    // });
    const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
        queryKey: ['totalStudents', user?.department],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            const filtered = res.data.filter(
                userData => userData.role === 'student' &&
                    userData.department === user?.department
            );
            return filtered.length;
        },
        enabled: !!user?.department
    });

    // Total mentor count using the API endpoint
    const { data: totalMentorsCount, isLoading: mentorsLoading, error: mentorsError, isError: mentorsIsError } = useQuery({
        queryKey: ['totalMentors', user?.department],
        queryFn: async () => {
            const res = await axiosSecure.get('/mentor-count', {
                params: { department: user?.department }
            });
            return res.data.count;
        },
        enabled: !!user?.department,
    });

    // Under mentorship count
    const { data: underMentorshipData, isLoading: mentorshipLoading, error: mentorshipError, isError: mentorshipIsError } = useQuery({
        queryKey: ['underMentorship', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            const filtered = res.data.filter(
                (u) => u.mentor_email === user?.email || u.mentor_id === user?.user_id
            );
            return filtered.length;
        },
        enabled: !!user?.email && !!user?.user_id
    });

    // Total Counselling
    const { data: lastMonthCounselledCount, isLoading: counsellingLoading, error: counsellingError, isError: counsellingIsError } = useQuery({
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

    // Last month's guardian meetings count
    const { data: lastMonthGuardianMeetingsCount, isLoading: guardianMeetingsLoading, error: guardianMeetingsError, isError: guardianMeetingsIsError } = useQuery({
        queryKey: ['lastMonthGuardianMeetings', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/guardian-meetings');
            const allMeetings = res.data.data || res.data;

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const filtered = allMeetings.filter((meeting) => {
                const createdAt = new Date(meeting.created_at);
                const isMentorMeeting =
                    meeting.mentor_id === user?.user_id ||
                    meeting.mentor_email === user?.email;

                return (
                    isMentorMeeting &&
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth
                );
            });

            return filtered.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Last month's mentor request counseling count
    const { data: lastMonthRequestsCount, isLoading: requestsLoading, error: requestsError, isError: requestsIsError } = useQuery({
        queryKey: ['lastMonthRequests', user?.email, user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
            const allRequests = res.data;

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const filtered = allRequests.filter((request) => {
                const createdAt = new Date(request.request_date || request.updated_at);
                const isRequesterMatch =
                    request.requester_id === user?.user_id ||
                    request.requester_email === user?.email;
                const isLastMonth =
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth;
                const isPendingOrApproved =
                    request.status === 'pending' ||
                    request.status === 'approved';

                return isRequesterMatch && isLastMonth && isPendingOrApproved;
            });

            return filtered.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Last month's mentor response counseling count
    const { data: lastMonthMentorResponsesCount, isLoading: mentorResponsesLoading, error: mentorResponsesError, isError: mentorResponsesIsError } = useQuery({
        queryKey: ['lastMonthMentorResponses', user?.email, user?.user_id],
        queryFn: async () => {
            // First get all requests where this user is the requester
            const requestsRes = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
            const userRequests = requestsRes.data.filter(request =>
                request.requester_id === user?.user_id ||
                request.requester_email === user?.email
            );

            // Then get all responses to these requests
            const responsesPromises = userRequests.map(request =>
                axiosSecure.get(`/requests-from-mentor/${request.id}`)
            );
            const responsesResults = await Promise.all(responsesPromises);
            const allResponses = responsesResults.flatMap(res => res.data);

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            // Filter responses
            const filtered = allResponses.filter((response) => {
                const createdAt = new Date(response.created_at || response.updated_at);
                const isLastMonth =
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth;
                const isApproved = response.status === 'approved';
                const isRequesterMatch =
                    response.requester_id === user?.user_id ||
                    response.requester_email === user?.email;

                return isRequesterMatch && isLastMonth && isApproved;
            });

            return filtered.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Unread messages queries
    const { data: unreadCount, isLoading: unreadLoading } = useQuery({
        queryKey: ['unreadMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/messages/${user?.email}`);
            const totalUnread = res.data.reduce((sum, conversation) => sum + Number(conversation.unread_count), 0);
            return totalUnread;
        },
        enabled: !!user?.email,
        staleTime: 1000,
        refetchInterval: 1000,
    });

    // Fetch unread messages for the logged-in user only
    const { data: unreadMessages, isLoading: unreadMessagesLoading, error: unreadMessagesError, isError: unreadMessagesIsError } = useQuery({
        queryKey: ['userUnreadMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/open-discussion/unread/${user?.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Calculate total unread message count for the logged-in user
    const totalUnreadMessagesCount = unreadMessages ? unreadMessages.length : 0;

    // Fetch pending request to/from mentor for the logged-in user only
    const { data: pendingRequestsCount, isLoading: pendingRequestsLoading, error: pendingRequestsError, isError: pendingRequestsIsError } = useQuery({
        queryKey: ['pendingRequests', user?.email, user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
            const allRequests = res.data;

            const filtered = allRequests.filter((request) => {
                const isRequesterMatch =
                    request.requester_id === user?.user_id ||
                    request.requester_email === user?.email;

                return isRequesterMatch && request.status === 'pending';
            });

            return filtered.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Last month's sent messages count (Open discussion)
    const { data: lastMonthSentMessagesCount, isLoading: sentMessagesLoading } = useQuery({
        queryKey: ['lastMonthSentMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/open-discussion');
            const allMessages = res.data;

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const sentMessages = allMessages.filter((message) => {
                const createdAt = new Date(message.created_at);
                return (
                    (message.sender_email === user?.email || message.sender_id === user?.user_id) &&
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth
                );
            });

            return sentMessages.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Last month's received messages count (Open discussion)
    const { data: lastMonthReceivedMessagesCount, isLoading: receivedMessagesLoading } = useQuery({
        queryKey: ['lastMonthReceivedMessages', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/open-discussion');
            const allMessages = res.data;

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const receivedMessages = allMessages.filter((message) => {
                const createdAt = new Date(message.created_at);
                return (
                    (message.receiver_email === user?.email || message.receiver_id === user?.user_id) &&
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth
                );
            });

            return receivedMessages.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Last month's sent counseling messages count
    const { data: lastMonthSentCounselingCount, isLoading: sentCounselingLoading } = useQuery({
        queryKey: ['lastMonthSentCounseling', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/messages');
            const allMessages = res.data;

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const sentMessages = allMessages.filter((message) => {
                const createdAt = new Date(message.created_at);
                return (
                    (message.sender_email === user?.email) &&
                    message.counseling_id &&
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth
                );
            });

            return sentMessages.length;
        },
        enabled: !!user?.email,
    });

    // Last month's received counseling messages count
    const { data: lastMonthReceivedCounselingCount, isLoading: receivedCounselingLoading } = useQuery({
        queryKey: ['lastMonthReceivedCounseling', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get('/messages');
            const allMessages = res.data;

            // Calculate date range for last month
            const today = new Date();
            const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

            const receivedMessages = allMessages.filter((message) => {
                const createdAt = new Date(message.created_at);
                return (
                    (message.receiver_email === user?.email) &&
                    message.counseling_id &&
                    createdAt >= lastMonth &&
                    createdAt <= lastDayOfLastMonth
                );
            });

            return receivedMessages.length;
        },
        enabled: !!user?.email,
    });

    // Fetch groupId using useQuery
    const { data: groupId, isLoading: groupIdLoading, error: groupIdError } = useQuery({
        queryKey: ['mentorGroupId', user?.user_id, user?.role, user?.mentor_id],
        queryFn: async () => {
            if (user?.role === 'teacher' && user?.user_id) {
                const response = await axiosSecure.get(`/mentor-group/${user.user_id}`);
                return response.data.id;
            } else if (user?.role === 'student' && user?.mentor_id) {
                const response = await axiosSecure.get(`/mentor-group/${user.mentor_id}`);
                return response.data.id;
            }
            return null;
        },
        enabled: !!user && ((user.role === 'teacher' && !!user.user_id) || (user.role === 'student' && !!user.mentor_id)),
        staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh for 5 minutes
    });

    // Unread mentor group messages
    const { data: unreadGroupMessagesCount, isLoading: groupUnreadLoading, error: groupUnreadError, isError: groupUnreadIsError } = useQuery({
        queryKey: ['unreadGroupMessages', user?.user_id, groupId],
        queryFn: async () => {
            if (!groupId || !user?.user_id) return 0;

            const res = await axiosSecure.get(
                `/mentor-group-messages/${groupId}/unread/${user.user_id}`
            );
            return res.data.unread_count || 0;
        },
        enabled: !!user?.user_id && !!groupId,
    });

    // Fetch course group ID using useQuery
    const { data: courseGroupId, isLoading: courseGroupIdLoading, error: courseGroupIdError } = useQuery({
        queryKey: ['courseGroupId', user?.user_id, user?.role, user?.mentor_id],
        queryFn: async () => {
            let targetTeacherId = null;

            // Determine which course group to access
            if (user?.role === 'teacher' && user?.user_id) {
                targetTeacherId = user.user_id;
            } else if (user?.role === 'student' && user?.mentor_id) {
                targetTeacherId = user.mentor_id;
            }

            if (!targetTeacherId) return null;

            const response = await axiosSecure.get(`/course-group/${targetTeacherId}`);
            return response.data.id;
        },
        enabled: !!user && ((user.role === 'teacher' && !!user.user_id) || (user.role === 'student' && !!user.mentor_id)),
        staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh for 5 minutes
    });

    // Unread course group messages
    const { data: unreadCourseGroupMessagesCount, isLoading: courseGroupUnreadLoading, error: courseGroupUnreadError, isError: courseGroupUnreadIsError } = useQuery({
        queryKey: ['unreadCourseGroupMessages', user?.user_id, courseGroupId],
        queryFn: async () => {
            if (!courseGroupId || !user?.user_id) return 0;

            const res = await axiosSecure.get(
                `/course-group-messages/${courseGroupId}/unread/${user.user_id}`
            );
            return res.data.unread_count || 0;
        },
        enabled: !!user?.user_id && !!courseGroupId,
    });

    return {
        user,
        // student: studentData,
        profileName,
        profileInitials,
        profileImage: userProfileImage || avatar,
        totalStudentsCount: totalStudentsCount || 0,
        totalMentorsCount: totalMentorsCount || 0,
        underMentorshipCount: underMentorshipData || 0,
        lastMonthCounselledCount: lastMonthCounselledCount || 35,
        lastMonthGuardianMeetingsCount: lastMonthGuardianMeetingsCount || 7,
        lastMonthMentorRequestsToCounselCount: lastMonthRequestsCount || 17,
        lastMonthMentorResponsesFromCounselCount: lastMonthMentorResponsesCount || 13,
        lastMonthCounselingMessagesSentCount: lastMonthSentCounselingCount || 50,
        lastMonthCounselingMessagesReceivedCount: lastMonthReceivedCounselingCount || 43,
        lastMonthOpenDiscussionMessagesSentCount: lastMonthSentMessagesCount || 30,
        lastMonthOpenDiscussionMessagesReceivedCount: lastMonthReceivedMessagesCount || 27,

        // Unread Notifications
        unreadMessageCount: unreadCount || 0,
        totalUnreadMessagesCount: totalUnreadMessagesCount || 0,
        pendingRequest: pendingRequestsCount || 0,
        unreadGroupMessagesCount: unreadGroupMessagesCount || 0,
        unreadCoursesGroupMessagesCount: unreadCourseGroupMessagesCount || 0,

        // Handle Loading, error
        isProfileLoading: studentLoading,

        // Updated isLoading to include mentorsLoading
        isLoading: unreadLoading || unreadMessagesLoading ||
            mentorshipLoading || studentsLoading || mentorsLoading || counsellingLoading ||
            guardianMeetingsLoading || sentMessagesLoading || receivedMessagesLoading ||
            sentCounselingLoading || receivedCounselingLoading || requestsLoading ||
            mentorResponsesLoading || pendingRequestsLoading || groupUnreadLoading ||
            groupIdLoading || courseGroupIdLoading || courseGroupUnreadLoading,

        // Updated error to include mentorsError
        error: unreadMessagesError ||
            mentorshipError || studentsError || mentorsError || counsellingError ||
            guardianMeetingsError || requestsError || mentorResponsesError ||
            pendingRequestsError || studentError || groupUnreadError ||
            groupIdError || courseGroupIdError || courseGroupUnreadError,

        // Updated isError to include mentorsIsError
        isError: unreadMessagesIsError ||
            mentorshipIsError || studentsIsError || mentorsIsError || counsellingIsError ||
            guardianMeetingsIsError || requestsIsError || mentorResponsesIsError ||
            pendingRequestsIsError || studentIsError || groupUnreadIsError ||
            !!groupIdError || !!courseGroupIdError || courseGroupUnreadIsError,
    };
};

export default useDataFetch;






// // 🔴 Count unread mentor group message using useEffect, useState
// import { useQuery } from "@tanstack/react-query";
// import { useContext, useEffect, useState } from "react"; // Add useState import
// import { AuthContext } from "../Providers/AuthProviders";
// import useAxiosSecure from "./useAxiosSecure";
// import avatar from "../assets/Users/default-avatar.jpg"

// const useDataFetch = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [groupId, setGroupId] = useState(null); // Add useState for groupId

//     // User profile fetch
//     const { data: studentData, isLoading: studentLoading, error: studentError, isError: studentIsError } = useQuery({
//         queryKey: ['user', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/users/${user?.email}`);
//             return res.data;
//         },
//         enabled: !!user?.email,
//     });

//     // Profile image: use uploaded one if available, else UI Avatars
//     const userProfileImage =
//         studentData?.image_mimetype?.startsWith("image/")
//             ? `data:${studentData.image_mimetype};base64,${studentData.image_data}`
//             : `https://ui-avatars.com/api/?name=${studentData?.first_name || user?.first_name || "U"}+${studentData?.last_name || user?.last_name || ""}&background=0D8ABC&color=fff`;

//     // Full profile name
//     const profileName = `${studentData?.first_name || user?.first_name || ""} ${studentData?.last_name || user?.last_name || ""}`.trim();

//     // Initials fallback
//     const firstInitial = (studentData?.first_name || user?.first_name || "U")?.[0] || "U";
//     const lastInitial = (studentData?.last_name || user?.last_name || "")?.[0] || "";
//     const profileInitials = (firstInitial + lastInitial).toUpperCase();

//     // Total students count
//     const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
//         queryKey: ['totalStudents', user?.department],  // cache by department
//         queryFn: async () => {
//             const res = await axiosSecure.get('/users');
//             const filtered = res.data.filter(
//                 userData => userData.role === 'student' &&
//                     userData.department === user?.department
//             );
//             return filtered.length;
//         },
//         enabled: !!user?.department
//     });

//     // Under mentorship count
//     const { data: underMentorshipData, isLoading: mentorshipLoading, error: mentorshipError, isError: mentorshipIsError } = useQuery({
//         queryKey: ['underMentorship', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/users');
//             const filtered = res.data.filter(
//                 (u) => u.mentor_email === user?.email || u.mentor_id === user?.user_id
//             );
//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id
//     });

//     // Total Counselling
//     const { data: lastMonthCounselledCount, isLoading: counsellingLoading, error: counsellingError, isError: counsellingIsError } = useQuery({
//         queryKey: ['lastMonthCounselled', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/counseling-history/${user?.email}`);
//             const allCounselling = res.data;

//             // Get today's date
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const filtered = allCounselling.filter((entry) => {
//                 const createdAt = new Date(entry.created_at);
//                 const mentorMatch = entry.mentor_email === user.email;

//                 return (
//                     mentorMatch &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email,
//     });

//     // Last month's guardian meetings count
//     const { data: lastMonthGuardianMeetingsCount, isLoading: guardianMeetingsLoading, error: guardianMeetingsError, isError: guardianMeetingsIsError } = useQuery({
//         queryKey: ['lastMonthGuardianMeetings', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/guardian-meetings');
//             const allMeetings = res.data.data || res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const filtered = allMeetings.filter((meeting) => {
//                 const createdAt = new Date(meeting.created_at);
//                 const isMentorMeeting =
//                     meeting.mentor_id === user?.user_id ||
//                     meeting.mentor_email === user?.email;

//                 return (
//                     isMentorMeeting &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's mentor request counseling count
//     const { data: lastMonthRequestsCount, isLoading: requestsLoading, error: requestsError, isError: requestsIsError } = useQuery({
//         queryKey: ['lastMonthRequests', user?.email, user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const allRequests = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const filtered = allRequests.filter((request) => {
//                 const createdAt = new Date(request.request_date || request.updated_at);
//                 const isRequesterMatch =
//                     request.requester_id === user?.user_id ||
//                     request.requester_email === user?.email;
//                 const isLastMonth =
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth;
//                 const isPendingOrApproved =
//                     request.status === 'pending' ||
//                     request.status === 'approved';

//                 return isRequesterMatch && isLastMonth && isPendingOrApproved;
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's mentor response counseling count
//     const { data: lastMonthMentorResponsesCount, isLoading: mentorResponsesLoading, error: mentorResponsesError, isError: mentorResponsesIsError } = useQuery({
//         queryKey: ['lastMonthMentorResponses', user?.email, user?.user_id],
//         queryFn: async () => {
//             // First get all requests where this user is the requester
//             const requestsRes = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const userRequests = requestsRes.data.filter(request =>
//                 request.requester_id === user?.user_id ||
//                 request.requester_email === user?.email
//             );

//             // Then get all responses to these requests
//             const responsesPromises = userRequests.map(request =>
//                 axiosSecure.get(`/requests-from-mentor/${request.id}`)
//             );
//             const responsesResults = await Promise.all(responsesPromises);
//             const allResponses = responsesResults.flatMap(res => res.data);

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             // Filter responses
//             const filtered = allResponses.filter((response) => {
//                 const createdAt = new Date(response.created_at || response.updated_at);
//                 const isLastMonth =
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth;
//                 const isApproved = response.status === 'approved';
//                 const isRequesterMatch =
//                     response.requester_id === user?.user_id ||
//                     response.requester_email === user?.email;

//                 return isRequesterMatch && isLastMonth && isApproved;
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // NOT SHOW STATS

//     // Unread Notification
//     const { data: unreadCount, isLoading: unreadLoading, error: unreadError, isError: unreadIsError } = useQuery({
//         queryKey: ['unreadMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/messages/${user?.email}`);
//             const totalUnread = res.data.reduce((sum, conversation) => sum + Number(conversation.unread_count), 0);
//             return totalUnread;
//         },
//         enabled: !!user?.email,
//     });

//     // Fetch unread messages for the logged-in user only
//     const { data: unreadMessages, isLoading: unreadMessagesLoading, error: unreadMessagesError, isError: unreadMessagesIsError } = useQuery({
//         queryKey: ['userUnreadMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/open-discussion/unread/${user?.email}`);
//             return res.data;
//         },
//         enabled: !!user?.email,
//     });
//     // Calculate total unread message count for the logged-in user
//     const totalUnreadMessagesCount = unreadMessages ? unreadMessages.length : 0;

//     // Fetch pending request to/from mentor for the logged-in user only
//     const { data: pendingRequestsCount, isLoading: pendingRequestsLoading, error: pendingRequestsError, isError: pendingRequestsIsError } = useQuery({
//         queryKey: ['pendingRequests', user?.email, user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const allRequests = res.data;

//             const filtered = allRequests.filter((request) => {
//                 const isRequesterMatch =
//                     request.requester_id === user?.user_id ||
//                     request.requester_email === user?.email;

//                 return isRequesterMatch && request.status === 'pending';
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's sent messages count (Open discussion)
//     const { data: lastMonthSentMessagesCount, isLoading: sentMessagesLoading } = useQuery({
//         queryKey: ['lastMonthSentMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/open-discussion');
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const sentMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.sender_email === user?.email || message.sender_id === user?.user_id) &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return sentMessages.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's received messages count (Open discussion)
//     const { data: lastMonthReceivedMessagesCount, isLoading: receivedMessagesLoading } = useQuery({
//         queryKey: ['lastMonthReceivedMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/open-discussion');
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const receivedMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.receiver_email === user?.email || message.receiver_id === user?.user_id) &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return receivedMessages.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's sent counseling messages count
//     const { data: lastMonthSentCounselingCount, isLoading: sentCounselingLoading } = useQuery({
//         queryKey: ['lastMonthSentCounseling', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/messages');
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const sentMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.sender_email === user?.email) &&
//                     message.counseling_id &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return sentMessages.length;
//         },
//         enabled: !!user?.email,
//     });

//     // Last month's received counseling messages count
//     const { data: lastMonthReceivedCounselingCount, isLoading: receivedCounselingLoading } = useQuery({
//         queryKey: ['lastMonthReceivedCounseling', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/messages');
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const receivedMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.receiver_email === user?.email) &&
//                     message.counseling_id &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return receivedMessages.length;
//         },
//         enabled: !!user?.email,
//     });

//     // Fetch groupId for mentor users - FIXED VERSION
//     useEffect(() => {
//         if (user?.role === 'teacher' && user?.user_id) {
//             const fetchGroupId = async () => {
//                 try {
//                     const response = await axiosSecure.get(`/mentor-group/${user.user_id}`);
//                     setGroupId(response.data.id);
//                 } catch (error) {
//                     console.error('Error fetching group ID:', error);
//                     setGroupId(null);
//                 }
//             };
//             fetchGroupId();
//         } else if (user?.role === 'student' && user?.mentor_id) {
//             // For students, fetch their mentor's group
//             const fetchGroupId = async () => {
//                 try {
//                     const response = await axiosSecure.get(`/mentor-group/${user.mentor_id}`);
//                     setGroupId(response.data.id);
//                 } catch (error) {
//                     console.error('Error fetching mentor group ID:', error);
//                     setGroupId(null);
//                 }
//             };
//             fetchGroupId();
//         } else {
//             setGroupId(null);
//         }
//     }, [user, axiosSecure]);

//     // Unread mentor group messages - FIXED VERSION
//     const {
//         data: unreadGroupMessagesCount,
//         isLoading: groupUnreadLoading,
//         error: groupUnreadError,
//         isError: groupUnreadIsError
//     } = useQuery({
//         queryKey: ['unreadGroupMessages', user?.user_id, groupId],
//         queryFn: async () => {
//             if (!groupId || !user?.user_id) return 0;

//             const res = await axiosSecure.get(
//                 `/mentor-group-messages/${groupId}/unread/${user.user_id}`
//             );
//             return res.data.unread_count || 0;
//         },
//         enabled: !!user?.user_id && !!groupId,
//     });

//     return {
//         user,
//         profileName,
//         profileInitials,
//         profileImage: userProfileImage || avatar,
//         totalStudentsCount: totalStudentsCount || 0,
//         underMentorshipCount: underMentorshipData || 0,
//         lastMonthCounselledCount: lastMonthCounselledCount || 35,
//         lastMonthGuardianMeetingsCount: lastMonthGuardianMeetingsCount || 7,
//         lastMonthMentorRequestsToCounselCount: lastMonthRequestsCount || 17,
//         lastMonthMentorResponsesFromCounselCount: lastMonthMentorResponsesCount || 13,
//         lastMonthCounselingMessagesSentCount: lastMonthSentCounselingCount || 50,
//         lastMonthCounselingMessagesReceivedCount: lastMonthReceivedCounselingCount || 43,
//         lastMonthOpenDiscussionMessagesSentCount: lastMonthSentMessagesCount || 30,
//         lastMonthOpenDiscussionMessagesReceivedCount: lastMonthReceivedMessagesCount || 27,

//         // Unread Notifications
//         unreadMessageCount: unreadCount || 0,
//         totalUnreadMessagesCount: totalUnreadMessagesCount || 0,
//         pendingRequest: pendingRequestsCount || 0,
//         unreadGroupMessagesCount: unreadGroupMessagesCount || 0,

//         // Handle Loading, error
//         isProfileLoading: studentLoading,

//         isLoading: unreadLoading || unreadMessagesLoading ||
//             mentorshipLoading || studentsLoading || counsellingLoading ||
//             guardianMeetingsLoading || sentMessagesLoading || receivedMessagesLoading ||
//             sentCounselingLoading || receivedCounselingLoading || requestsLoading ||
//             mentorResponsesLoading || pendingRequestsLoading || groupUnreadLoading,

//         error: unreadError || unreadMessagesError ||
//             mentorshipError || studentsError || counsellingError ||
//             guardianMeetingsError || requestsError || mentorResponsesError ||
//             pendingRequestsError || studentError || groupUnreadError,

//         isError: unreadIsError || unreadMessagesIsError ||
//             mentorshipIsError || studentsIsError || counsellingIsError ||
//             guardianMeetingsIsError || requestsIsError || mentorResponsesIsError ||
//             pendingRequestsIsError || studentIsError || groupUnreadIsError,
//     };
// };

// export default useDataFetch;







// // 🔴 Old
// import { useQuery } from "@tanstack/react-query";
// import { useContext } from "react";
// import { AuthContext } from "../Providers/AuthProviders";
// import useAxiosSecure from "./useAxiosSecure";
// import avatar from "../assets/Users/default-avatar.jpg"

// const useDataFetch = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();

//     // User profile fetch
//     const { data: studentData, isLoading: studentLoading, error: studentError, isError: studentIsError } = useQuery({
//         queryKey: ['user', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/users/${user?.email}`);
//             return res.data;
//         },
//         enabled: !!user?.email,
//     });

//     // Profile image: use uploaded one if available, else UI Avatars
//     const userProfileImage =
//         studentData?.image_mimetype?.startsWith("image/")
//             ? `data:${studentData.image_mimetype};base64,${studentData.image_data}`
//             : `https://ui-avatars.com/api/?name=${studentData?.first_name || user?.first_name || "U"}+${studentData?.last_name || user?.last_name || ""}&background=0D8ABC&color=fff`;

//     // Full profile name
//     const profileName = `${studentData?.first_name || user?.first_name || ""} ${studentData?.last_name || user?.last_name || ""}`.trim();

//     // Initials fallback
//     const firstInitial = (studentData?.first_name || user?.first_name || "U")?.[0] || "U";
//     const lastInitial = (studentData?.last_name || user?.last_name || "")?.[0] || "";
//     const profileInitials = (firstInitial + lastInitial).toUpperCase();

//     // // Total user count
//     // const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
//     //     queryKey: ['totalStudents'],
//     //     queryFn: async () => {
//     //         const res = await axiosSecure.get('/users');
//     //         const filtered = res.data.filter(user => user.role === 'student');
//     //         return filtered.length;
//     //     },
//     // });

//     // Total students count
//     // const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
//     //     queryKey: ['totalStudents'],  // cache by full University
//     //     queryFn: async () => {
//     //         const res = await axiosSecure.get('/total-student-count');
//     //         return res.data.count;
//     //     },
//     // });
//     // const { data: totalStudentsCount, studentsLoading, studentsError, studentsIsError } = useQuery({
//     //     queryKey: ['totalStudents', user?.department],  // cache by department
//     //     enabled: !!user?.department,  // only run if department exists
//     //     queryFn: async () => {
//     //         const res = await axiosSecure.get('/student-count', {
//     //             params: { department: user.department }
//     //         });
//     //         return res.data.count;
//     //     },
//     // });
//     const { data: totalStudentsCount, isLoading: studentsLoading, error: studentsError, isError: studentsIsError } = useQuery({
//         queryKey: ['totalStudents', user?.department],  // cache by department
//         queryFn: async () => {
//             const res = await axiosSecure.get('/users');
//             const filtered = res.data.filter(
//                 userData => userData.role === 'student' &&
//                     userData.department === user?.department
//             );
//             return filtered.length;
//         },
//         enabled: !!user?.department
//     });

//     // Under mentorship count
//     const { data: underMentorshipData, isLoading: mentorshipLoading, error: mentorshipError, isError: mentorshipIsError } = useQuery({
//         queryKey: ['underMentorship', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/users');
//             const filtered = res.data.filter(
//                 (u) => u.mentor_email === user?.email || u.mentor_id === user?.user_id //user to user_id
//             );
//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id //user to user_id
//     });

//     // Total Counselling
//     const { data: lastMonthCounselledCount, isLoading: counsellingLoading, error: counsellingError, isError: counsellingIsError } = useQuery({
//         queryKey: ['lastMonthCounselled', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/counseling-history/${user?.email}`);
//             const allCounselling = res.data;

//             // Get today's date
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const filtered = allCounselling.filter((entry) => {
//                 const createdAt = new Date(entry.created_at);
//                 const mentorMatch = entry.mentor_email === user.email;

//                 return (
//                     mentorMatch &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email,
//     });

//     // Last month's guardian meetings count
//     const { data: lastMonthGuardianMeetingsCount, isLoading: guardianMeetingsLoading, error: guardianMeetingsError, isError: guardianMeetingsIsError } = useQuery({
//         queryKey: ['lastMonthGuardianMeetings', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/guardian-meetings');
//             const allMeetings = res.data.data || res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const filtered = allMeetings.filter((meeting) => {
//                 const createdAt = new Date(meeting.created_at);
//                 const isMentorMeeting =
//                     meeting.mentor_id === user?.user_id ||
//                     meeting.mentor_email === user?.email;

//                 return (
//                     isMentorMeeting &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's mentor request counseling count
//     const { data: lastMonthRequestsCount, isLoading: requestsLoading, error: requestsError, isError: requestsIsError } = useQuery({
//         queryKey: ['lastMonthRequests', user?.email, user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const allRequests = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const filtered = allRequests.filter((request) => {
//                 const createdAt = new Date(request.request_date || request.updated_at);
//                 const isRequesterMatch =
//                     request.requester_id === user?.user_id ||
//                     request.requester_email === user?.email;
//                 const isLastMonth =
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth;
//                 const isPendingOrApproved =
//                     request.status === 'pending' ||
//                     request.status === 'approved';

//                 return isRequesterMatch && isLastMonth && isPendingOrApproved;
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's mentor response counseling count
//     const { data: lastMonthMentorResponsesCount, isLoading: mentorResponsesLoading, error: mentorResponsesError, isError: mentorResponsesIsError } = useQuery({
//         queryKey: ['lastMonthMentorResponses', user?.email, user?.user_id],
//         queryFn: async () => {
//             // First get all requests where this user is the requester
//             const requestsRes = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const userRequests = requestsRes.data.filter(request =>
//                 request.requester_id === user?.user_id ||
//                 request.requester_email === user?.email
//             );

//             // Then get all responses to these requests
//             const responsesPromises = userRequests.map(request =>
//                 axiosSecure.get(`/requests-from-mentor/${request.id}`)
//             );
//             const responsesResults = await Promise.all(responsesPromises);
//             const allResponses = responsesResults.flatMap(res => res.data);

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             // Filter responses
//             const filtered = allResponses.filter((response) => {
//                 const createdAt = new Date(response.created_at || response.updated_at);
//                 const isLastMonth =
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth;
//                 const isApproved = response.status === 'approved';
//                 const isRequesterMatch =
//                     response.requester_id === user?.user_id ||
//                     response.requester_email === user?.email;

//                 return isRequesterMatch && isLastMonth && isApproved;
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });


//     // NOT SHOW STATS

//     // Unread Notification
//     // Sum up all unread counts from all conversations
//     const { data: unreadCount, isLoading: unreadLoading, error: unreadError, isError: unreadIsError } = useQuery({
//         queryKey: ['unreadMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/messages/${user?.email}`); // /conversations/ {if any problem then use this api}
//             const totalUnread = res.data.reduce((sum, conversation) => sum + Number(conversation.unread_count), 0);
//             return totalUnread;
//         },
//         enabled: !!user?.email,
//     });

//     // Fetch unread messages for the logged-in user only
//     const { data: unreadMessages, isLoading: unreadMessagesLoading, error: unreadMessagesError, isError: unreadMessagesIsError } = useQuery({
//         queryKey: ['userUnreadMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/open-discussion/unread/${user?.email}`); // /conversations-sms {if any problem then use this api}
//             return res.data;
//         },
//         enabled: !!user?.email,
//     });
//     // Calculate total unread message count for the logged-in user
//     const totalUnreadMessagesCount = unreadMessages ? unreadMessages.length : 0;

//     // Fetch pending request to/from mentor for the logged-in user only
//     const { data: pendingRequestsCount, isLoading: pendingRequestsLoading, error: pendingRequestsError, isError: pendingRequestsIsError } = useQuery({
//         queryKey: ['pendingRequests', user?.email, user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const allRequests = res.data;

//             const filtered = allRequests.filter((request) => {
//                 const isRequesterMatch =
//                     request.requester_id === user?.user_id ||
//                     request.requester_email === user?.email;

//                 return isRequesterMatch && request.status === 'pending';
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });


//     // Last month's sent messages count (Open discussion)
//     const { data: lastMonthSentMessagesCount, isLoading: sentMessagesLoading } = useQuery({
//         queryKey: ['lastMonthSentMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/open-discussion'); // /conversations-sms {if any problem then use this api}
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const sentMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.sender_email === user?.email || message.sender_id === user?.user_id) &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return sentMessages.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's received messages count (Open discussion)
//     const { data: lastMonthReceivedMessagesCount, isLoading: receivedMessagesLoading } = useQuery({
//         queryKey: ['lastMonthReceivedMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/open-discussion'); // /conversations-sms {if any problem then use this api}
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const receivedMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.receiver_email === user?.email || message.receiver_id === user?.user_id) &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return receivedMessages.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Last month's sent counseling messages count
//     const { data: lastMonthSentCounselingCount, isLoading: sentCounselingLoading } = useQuery({
//         queryKey: ['lastMonthSentCounseling', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/messages');
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const sentMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.sender_email === user?.email) &&
//                     message.counseling_id &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return sentMessages.length;
//         },
//         enabled: !!user?.email,
//     });

//     // Last month's received counseling messages count
//     const { data: lastMonthReceivedCounselingCount, isLoading: receivedCounselingLoading } = useQuery({
//         queryKey: ['lastMonthReceivedCounseling', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/messages');
//             const allMessages = res.data;

//             // Calculate date range for last month
//             const today = new Date();
//             const firstDayOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
//             const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
//             const lastDayOfLastMonth = new Date(firstDayOfThisMonth - 1);

//             const receivedMessages = allMessages.filter((message) => {
//                 const createdAt = new Date(message.created_at);
//                 return (
//                     (message.receiver_email === user?.email) &&
//                     message.counseling_id &&
//                     createdAt >= lastMonth &&
//                     createdAt <= lastDayOfLastMonth
//                 );
//             });

//             return receivedMessages.length;
//         },
//         enabled: !!user?.email,
//     });

//     return {
//         user,
//         // student: studentData,
//         profileName,
//         profileInitials,
//         profileImage: userProfileImage || avatar,
//         totalStudentsCount: totalStudentsCount || 0,
//         underMentorshipCount: underMentorshipData || 0,
//         lastMonthCounselledCount: lastMonthCounselledCount || 35,
//         lastMonthGuardianMeetingsCount: lastMonthGuardianMeetingsCount || 7,
//         lastMonthMentorRequestsToCounselCount: lastMonthRequestsCount || 17,
//         lastMonthMentorResponsesFromCounselCount: lastMonthMentorResponsesCount || 13,
//         lastMonthCounselingMessagesSentCount: lastMonthSentCounselingCount || 50,
//         lastMonthCounselingMessagesReceivedCount: lastMonthReceivedCounselingCount || 43,
//         lastMonthOpenDiscussionMessagesSentCount: lastMonthSentMessagesCount || 30,
//         lastMonthOpenDiscussionMessagesReceivedCount: lastMonthReceivedMessagesCount || 27,

//         // Unread Notifications
//         unreadMessageCount: unreadCount || 0,
//         totalUnreadMessagesCount: totalUnreadMessagesCount || 0,
//         pendingRequest: pendingRequestsCount || 0,

//         // Handle Loading, error
//         isProfileLoading: studentLoading,

//         isLoading: unreadLoading || unreadMessagesLoading ||
//             mentorshipLoading || studentsLoading || counsellingLoading ||
//             guardianMeetingsLoading || sentMessagesLoading || receivedMessagesLoading ||
//             sentCounselingLoading || receivedCounselingLoading || requestsLoading ||
//             mentorResponsesLoading || pendingRequestsLoading,

//         error: unreadError || unreadMessagesError ||
//             mentorshipError || studentsError || counsellingError ||
//             guardianMeetingsError || requestsError || mentorResponsesError ||
//             pendingRequestsError || studentError,

//         isError: unreadIsError || unreadMessagesIsError ||
//             mentorshipIsError || studentsIsError || counsellingIsError ||
//             guardianMeetingsIsError || requestsIsError || mentorResponsesIsError ||
//             pendingRequestsIsError || studentIsError,
//     };
// };

// export default useDataFetch;