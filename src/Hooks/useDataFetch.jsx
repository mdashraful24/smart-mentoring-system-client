import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";
import useAxiosSecure from "./useAxiosSecure";
import avatar from "../assets/Users/default-avatar.jpg"
import courseLoad from '../data/courseLoad.json'

// Priority configuration
const PRIORITY_BADGE_CONFIG = {
    showHigh: true,
    showMedium: false,
    showLow: false
};

const useDataFetch = (priorityConfig = PRIORITY_BADGE_CONFIG) => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    // Convert priority config to query string
    const getPriorityQuery = (config) => {
        const priorities = [];
        if (config.showHigh) priorities.push('high');
        if (config.showMedium) priorities.push('medium');
        if (config.showLow) priorities.push('low');
        return priorities.join(',');
    };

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

    // Total students count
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

    // Total pending meetings count for student
    const { data: totalPendingMeetingsCount, isLoading: pendingMeetingsLoading, error: pendingMeetingsError, isError: pendingMeetingsIsError } = useQuery({
        queryKey: ['totalPendingMeetings', user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/student-meetings/${user?.user_id}/pending-count`);
            return res.data.pending_count;
        },
        enabled: !!user?.user_id && user?.role === 'student',
    });

    // Total pending next meetings count for student
    const { data: totalPendingNextMeetingsCount, isLoading: pendingNextMeetingsLoading, error: pendingNextMeetingsError, isError: pendingNextMeetingsIsError } = useQuery({
        queryKey: ['totalPendingNextMeetings', user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/student-next-meetings/${user?.user_id}/pending-count`);
            return res.data.pending_count;
        },
        enabled: !!user?.user_id && user?.role === 'student',
    });

    // Total pending meetings count for teacher
    const { data: totalPendingMeetingsWithCourseTeacherCount, isLoading: pendingMeetingsWithCourseTeacherLoading, error: pendingMeetingsWithCourseTeacherError, isError: pendingMeetingsWithCourseTeacherIsError } = useQuery({
        queryKey: ['totalPendingMeetingsWithCourseTeacher', user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/course-teacher-meetings/teacher/${user?.user_id}/pending-count`);
            return res.data.pending_count;
        },
        enabled: !!user?.user_id && user?.role === 'teacher',
    });

    // Total pending counselling reports count for student
    const { data: totalPendingCounsellingReportsCount, isLoading: pendingCounsellingReportsLoading, error: pendingCounsellingReportsError, isError: pendingCounsellingReportsIsError } = useQuery({
        queryKey: ['totalPendingCounsellingReports', user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/student-counseling-history/${user?.user_id}/pending-count`);
            return res.data.pendingCount;
        },
        enabled: !!user?.user_id && user?.role === 'student',
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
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
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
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

    // Fetch pending request to mentor for the logged-in user only
    const { data: pendingRequestsCount, isLoading: pendingRequestsLoading, error: pendingRequestsError, isError: pendingRequestsIsError } = useQuery({
        queryKey: ['pendingRequests', user?.email, user?.user_id],
        queryFn: async () => {
            const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
            const allRequests = res.data;

            const filtered = allRequests.filter((request) => {
                const isRequesterMatch =
                    request.mentor_id === user?.user_id ||
                    request.mentor_email === user?.email;

                return isRequesterMatch && request.status === 'pending';
            });

            return filtered.length;
        },
        enabled: !!user?.email && !!user?.user_id,
    });

    // Total unread notifications count
    const { data: totalUnreadNotificationsCount, isLoading: unreadNotificationsLoading, error: unreadNotificationsError, isError: unreadNotificationsIsError } = useQuery({
        queryKey: ['totalUnreadNotifications', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return 0;

            const res = await axiosSecure.get(`/requests-from-mentor/unread-count/${user.user_id}`);
            return res.data.unread_count || 0;
        },
        enabled: !!user?.user_id,
        staleTime: 1000,
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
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

    // Course group unread counts - Individual groups + Total count
    const { data: courseGroupUnreadData = {}, isLoading: courseGroupUnreadCountsLoading, error: courseGroupUnreadCountsError, isError: courseGroupUnreadCountsIsError } = useQuery({
        queryKey: ['course-group-unread-counts', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return { groupCounts: {}, totalCount: 0 };

            try {
                // Get user's courses from courseLoad.json
                const userCourses = [];
                const seenCourses = new Set();

                courseLoad.forEach(course => {
                    const courseKey = `${course.courseCode}-${course.courseTeacherId}`;
                    if (seenCourses.has(courseKey)) return;
                    seenCourses.add(courseKey);

                    // For teachers - they teach this course
                    if (user.user_id === course.courseTeacherId) {
                        userCourses.push({
                            ...course,
                            cId: course.cId,
                            group_name: `${course.courseCode} - ${course.courseTitle}`,
                            role: 'teacher'
                        });
                    }
                    // For students - they're enrolled in this course
                    else if (course.studentIds && course.studentIds.includes(user.user_id)) {
                        userCourses.push({
                            ...course,
                            cId: course.cId,
                            group_name: `${course.courseCode} - ${course.courseTitle}`,
                            role: 'student'
                        });
                    }
                });

                if (userCourses.length === 0) return { groupCounts: {}, totalCount: 0 };

                const groupCounts = {};
                let totalCount = 0;

                // Use Promise.all for parallel API calls
                await Promise.all(
                    userCourses.map(async (course) => {
                        try {
                            // Get or create course group
                            const groupResponse = await axiosSecure.get(
                                `/course-group/${course.courseTeacherId}/${course.courseCode}`
                            );

                            if (groupResponse.data) {
                                const group = groupResponse.data;

                                // Get unread count for this specific group
                                const unreadResponse = await axiosSecure.get(
                                    `/course-group-messages/${group.id}/unread/${user.user_id}`
                                );

                                const groupUnreadCount = unreadResponse.data.unread_count || 0;

                                // Store unread count by group ID
                                groupCounts[group.id] = groupUnreadCount;

                                // Add to total count
                                totalCount += groupUnreadCount;
                            }
                        } catch (error) {
                            console.error(`Error fetching unread count for course ${course.courseCode}:`, error);
                            // Don't fail the entire operation for one group error
                        }
                    })
                );

                return {
                    groupCounts,
                    totalCount
                };
            } catch (error) {
                console.error('Error fetching course group unread counts:', error);
                return { groupCounts: {}, totalCount: 0 };
            }
        },
        enabled: !!user?.user_id,
        refetchInterval: 3000,
        refetchOnWindowFocus: true,

        retry: (failureCount, error) => {
            const isNetworkError =
                error?.code === 'ERR_NETWORK' || !error?.response;

            if (isNetworkError && failureCount < 2) {
                return true;
            }
            return false;
        },
        retryOnMount: false,
    });

    // Total unread announcements count
    const { data: totalUnreadAnnouncementsCount, isLoading: unreadAnnouncementsLoading, error: unreadAnnouncementsError, isError: unreadAnnouncementsIsError } = useQuery({
        queryKey: ['totalUnreadAnnouncements', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return 0;

            const res = await axiosSecure.get(`/announcements/unread/${user.user_id}`);
            return res.data.unread_count || 0;
        },
        enabled: !!user?.user_id,
        staleTime: 1000,
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
    });

    // Total pending course teacher requests count (for teachers)
    const { data: totalPendingCourseTeacherRequestsCount, isLoading: pendingCourseTeacherRequestsLoading, error: pendingCourseTeacherRequestsError, isError: pendingCourseTeacherRequestsIsError } = useQuery({
        queryKey: ['totalPendingCourseTeacherRequests', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id || user?.role !== 'teacher') return 0;

            const res = await axiosSecure.get(`/requests-from-course-teacher/mentor/${user.user_id}/pending-count`);
            return res.data.pending_count || 0;
        },
        enabled: !!user?.user_id && user?.role === 'teacher',
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
    });

    // Course teacher response counts (accepted and rejected) for mentors
    const { data: courseTeacherResponseCounts, isLoading: courseTeacherResponseCountsLoading, error: courseTeacherResponseCountsError, isError: courseTeacherResponseCountsIsError } = useQuery({
        queryKey: ['courseTeacherResponseCounts', user?.user_id],
        queryFn: async () => {
            if (!user?.user_id) return { accepted_count: 0, rejected_count: 0 };

            const res = await axiosSecure.get(`/requests-from-course-teacher/course-teacher/${user.user_id}/response-counts`);
            return {
                accepted_count: res.data.accepted_count || 0,
                rejected_count: res.data.rejected_count || 0
            };
        },
        enabled: !!user?.user_id && user?.role === 'teacher',
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
    });

    // AI Recommendations - Pending unresolved recommendations count for mentors with priority control
    const { data: pendingAiRecommendationsCount, isLoading: aiRecommendationsLoading, error: aiRecommendationsError, isError: aiRecommendationsIsError } = useQuery({
        queryKey: ['pendingAiRecommendations', user?.user_id, priorityConfig],
        queryFn: async () => {
            if (!user?.user_id || user?.role !== 'teacher') return 0;

            const priorities = getPriorityQuery(priorityConfig);
            const res = await axiosSecure.get(`/ai-recommendations/mentor/${user.user_id}/pending-resolved`, {
                params: { priorities }
            });
            return res.data.is_resolved || 0;
        },
        enabled: !!user?.user_id && user?.role === 'teacher',
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
    });

    // Last month's AI recommendations count
    const { data: lastMonthAiRecommendationsCount, isLoading: lastMonthAiRecommendationsLoading, error: lastMonthAiRecommendationsError, isError: lastMonthAiRecommendationsIsError } = useQuery({
        queryKey: ['lastMonthAiRecommendations', user?.user_id],
        queryFn: async () => {
            // Check if user exists and has user_id
            if (!user?.user_id) {
                throw new Error('User ID is required');
            }

            // Fetch last month's recommendation count from API with mentorId parameter
            const res = await axiosSecure.get(`/ai-recommendations/last-months/${user.user_id}/counts`);
            return res.data.total_recommendations || 0;
        },
        enabled: !!user?.user_id,
    });

    return {
        user,
        // student: studentData,
        profileName,
        profileInitials,
        profileImage: userProfileImage || avatar,
        totalStudentsCount: totalStudentsCount || 1250,
        totalMentorsCount: totalMentorsCount || 85,
        underMentorshipCount: underMentorshipData || 100,
        lastMonthCounselledCount: lastMonthCounselledCount || 88,
        lastMonthGuardianMeetingsCount: lastMonthGuardianMeetingsCount || 52,
        lastMonthMentorRequestsToCounselCount: lastMonthRequestsCount || 77,
        lastMonthMentorResponsesFromCounselCount: lastMonthMentorResponsesCount || 59,
        lastMonthCounselingMessagesSentCount: lastMonthSentCounselingCount || 115,
        lastMonthCounselingMessagesReceivedCount: lastMonthReceivedCounselingCount || 157,
        lastMonthOpenDiscussionMessagesSentCount: lastMonthSentMessagesCount || 107,
        lastMonthOpenDiscussionMessagesReceivedCount: lastMonthReceivedMessagesCount || 135,
        lastMonthAiRecommendationsCount: lastMonthAiRecommendationsCount || 47,

        // Unread Notifications
        unreadMessageCount: unreadCount || 0,
        totalUnreadMessagesCount: totalUnreadMessagesCount || 0,
        pendingRequest: pendingRequestsCount || 0,
        totalUnreadRequestFromMentorCount: totalUnreadNotificationsCount || 0,
        unreadGroupMessagesCount: unreadGroupMessagesCount || 0,

        // Course group unread counts
        courseGroupUnreadCounts: courseGroupUnreadData.groupCounts || {}, // Individual group counts
        unreadCoursesGroupMessagesCount: courseGroupUnreadData.totalCount || 0, // Total count across all groups

        // Meetings
        totalPendingMeetingsCount: totalPendingMeetingsCount || 0,
        totalPendingNextMeetingsCount: totalPendingNextMeetingsCount || 0,
        totalPendingMeetingsWithCourseTeacherCount: totalPendingMeetingsWithCourseTeacherCount || 0,
        totalPendingCounsellingReportsCount: totalPendingCounsellingReportsCount || 0,
        totalUnreadAnnouncementsCount: totalUnreadAnnouncementsCount || 0,

        // Course teacher requests
        totalPendingCourseTeacherRequestsCount: totalPendingCourseTeacherRequestsCount || 0,
        totalAcceptedCourseTeacherRequestsCount: courseTeacherResponseCounts?.accepted_count || 0,
        totalRejectedCourseTeacherRequestsCount: courseTeacherResponseCounts?.rejected_count || 0,

        // AI Recommendations
        pendingAiRecommendationsCount: pendingAiRecommendationsCount || 0,

        // Handle Loading, error
        isProfileLoading: studentLoading,

        // Updated isLoading
        isLoading: unreadLoading || unreadMessagesLoading ||
            mentorshipLoading || studentsLoading || mentorsLoading || counsellingLoading ||
            guardianMeetingsLoading || sentMessagesLoading || receivedMessagesLoading ||
            sentCounselingLoading || receivedCounselingLoading || requestsLoading ||
            mentorResponsesLoading || pendingRequestsLoading || groupUnreadLoading ||
            groupIdLoading || courseGroupUnreadCountsLoading || unreadNotificationsLoading ||
            pendingMeetingsLoading || pendingNextMeetingsLoading || pendingCounsellingReportsLoading ||
            unreadAnnouncementsLoading || pendingCourseTeacherRequestsLoading || courseTeacherResponseCountsLoading ||
            pendingMeetingsWithCourseTeacherLoading || aiRecommendationsLoading ||
            lastMonthAiRecommendationsLoading,

        // Updated error
        error: unreadMessagesError || mentorshipError || studentsError || mentorsError ||
            counsellingError || guardianMeetingsError || requestsError || mentorResponsesError ||
            pendingRequestsError || studentError || groupUnreadError || groupIdError || courseGroupUnreadCountsError ||
            unreadNotificationsError || pendingMeetingsError || pendingNextMeetingsError ||
            pendingCounsellingReportsError || unreadAnnouncementsError || pendingCourseTeacherRequestsError ||
            courseTeacherResponseCountsError || pendingMeetingsWithCourseTeacherError || aiRecommendationsError ||
            lastMonthAiRecommendationsError,

        // Updated isError
        isError: unreadMessagesIsError ||
            mentorshipIsError || studentsIsError || mentorsIsError || counsellingIsError ||
            guardianMeetingsIsError || requestsIsError || mentorResponsesIsError ||
            pendingRequestsIsError || studentIsError || groupUnreadIsError || !!groupIdError ||
            unreadNotificationsIsError || pendingMeetingsIsError || courseGroupUnreadCountsIsError ||
            pendingNextMeetingsIsError || pendingCounsellingReportsIsError || unreadAnnouncementsIsError ||
            pendingCourseTeacherRequestsIsError || courseTeacherResponseCountsIsError ||
            pendingMeetingsWithCourseTeacherIsError || aiRecommendationsIsError ||
            lastMonthAiRecommendationsIsError,
    };
};

export default useDataFetch;









// // 🔴 Final another version (DON"T REMOVE)
// import { useQuery } from "@tanstack/react-query";
// import { useContext } from "react";
// import { AuthContext } from "../Providers/AuthProviders";
// import useAxiosSecure from "./useAxiosSecure";
// import avatar from "../assets/Users/default-avatar.jpg"
// import courseLoad from '../data/courseLoad.json'

// // Priority configuration
// const PRIORITY_BADGE_CONFIG = {
//     showHigh: true,
//     showMedium: false,
//     showLow: false
// };

// const useDataFetch = (priorityConfig = PRIORITY_BADGE_CONFIG) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();

//     // Convert priority config to query string
//     const getPriorityQuery = (config) => {
//         const priorities = [];
//         if (config.showHigh) priorities.push('high');
//         if (config.showMedium) priorities.push('medium');
//         if (config.showLow) priorities.push('low');
//         return priorities.join(',');
//     };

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
//         queryKey: ['totalStudents', user?.department],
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

//     // Total mentor count using the API endpoint
//     const { data: totalMentorsCount, isLoading: mentorsLoading, error: mentorsError, isError: mentorsIsError } = useQuery({
//         queryKey: ['totalMentors', user?.department],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/mentor-count', {
//                 params: { department: user?.department }
//             });
//             return res.data.count;
//         },
//         enabled: !!user?.department,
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

//     // Total pending meetings count for student
//     const { data: totalPendingMeetingsCount, isLoading: pendingMeetingsLoading, error: pendingMeetingsError, isError: pendingMeetingsIsError } = useQuery({
//         queryKey: ['totalPendingMeetings', user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/student-meetings/${user?.user_id}/pending-count`);
//             return res.data.pending_count;
//         },
//         enabled: !!user?.user_id && user?.role === 'student',
//     });

//     // Total pending next meetings count for student
//     const { data: totalPendingNextMeetingsCount, isLoading: pendingNextMeetingsLoading, error: pendingNextMeetingsError, isError: pendingNextMeetingsIsError } = useQuery({
//         queryKey: ['totalPendingNextMeetings', user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/student-next-meetings/${user?.user_id}/pending-count`);
//             return res.data.pending_count;
//         },
//         enabled: !!user?.user_id && user?.role === 'student',
//     });

//     // Total pending meetings count for teacher
//     const { data: totalPendingMeetingsWithCourseTeacherCount, isLoading: pendingMeetingsWithCourseTeacherLoading, error: pendingMeetingsWithCourseTeacherError, isError: pendingMeetingsWithCourseTeacherIsError } = useQuery({
//         queryKey: ['totalPendingMeetingsWithCourseTeacher', user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/course-teacher-meetings/teacher/${user?.user_id}/pending-count`);
//             return res.data.pending_count;
//         },
//         enabled: !!user?.user_id && user?.role === 'teacher',
//     });

//     // Total pending counselling reports count for student
//     const { data: totalPendingCounsellingReportsCount, isLoading: pendingCounsellingReportsLoading, error: pendingCounsellingReportsError, isError: pendingCounsellingReportsIsError } = useQuery({
//         queryKey: ['totalPendingCounsellingReports', user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/student-counseling-history/${user?.user_id}/pending-count`);
//             return res.data.pendingCount;
//         },
//         enabled: !!user?.user_id && user?.role === 'student',
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
//     });

//     // Unread messages queries
//     const { data: unreadCount, isLoading: unreadLoading } = useQuery({
//         queryKey: ['unreadMessages', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/messages/${user?.email}`);
//             const totalUnread = res.data.reduce((sum, conversation) => sum + Number(conversation.unread_count), 0);
//             return totalUnread;
//         },
//         enabled: !!user?.email,
//         staleTime: 1000,
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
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

//     // Fetch pending request to mentor for the logged-in user only
//     const { data: pendingRequestsCount, isLoading: pendingRequestsLoading, error: pendingRequestsError, isError: pendingRequestsIsError } = useQuery({
//         queryKey: ['pendingRequests', user?.email, user?.user_id],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/requests-to-mentor/${user?.email}`);
//             const allRequests = res.data;

//             const filtered = allRequests.filter((request) => {
//                 const isRequesterMatch =
//                     request.mentor_id === user?.user_id ||
//                     request.mentor_email === user?.email;

//                 return isRequesterMatch && request.status === 'pending';
//             });

//             return filtered.length;
//         },
//         enabled: !!user?.email && !!user?.user_id,
//     });

//     // Total unread notifications count
//     const { data: totalUnreadNotificationsCount, isLoading: unreadNotificationsLoading, error: unreadNotificationsError, isError: unreadNotificationsIsError } = useQuery({
//         queryKey: ['totalUnreadNotifications', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id) return 0;

//             const res = await axiosSecure.get(`/requests-from-mentor/unread-count/${user.user_id}`);
//             return res.data.unread_count || 0;
//         },
//         enabled: !!user?.user_id,
//         staleTime: 1000,
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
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

//     // Fetch groupId using useQuery
//     const { data: groupId, isLoading: groupIdLoading, error: groupIdError } = useQuery({
//         queryKey: ['mentorGroupId', user?.user_id, user?.role, user?.mentor_id],
//         queryFn: async () => {
//             if (user?.role === 'teacher' && user?.user_id) {
//                 const response = await axiosSecure.get(`/mentor-group/${user.user_id}`);
//                 return response.data.id;
//             } else if (user?.role === 'student' && user?.mentor_id) {
//                 const response = await axiosSecure.get(`/mentor-group/${user.mentor_id}`);
//                 return response.data.id;
//             }
//             return null;
//         },
//         enabled: !!user && ((user.role === 'teacher' && !!user.user_id) || (user.role === 'student' && !!user.mentor_id)),
//         staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh for 5 minutes
//     });

//     // Unread mentor group messages
//     const { data: unreadGroupMessagesCount, isLoading: groupUnreadLoading, error: groupUnreadError, isError: groupUnreadIsError } = useQuery({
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

//     // Course group unread counts - Individual groups + Total count
//     const { data: courseGroupUnreadData = {}, isLoading: courseGroupUnreadCountsLoading, error: courseGroupUnreadCountsError, isError: courseGroupUnreadCountsIsError } = useQuery({
//         queryKey: ['course-group-unread-counts', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id) return { groupCounts: {}, totalCount: 0 };

//             try {
//                 // Get user's courses from courseLoad.json
//                 const userCourses = [];
//                 const seenCourses = new Set();

//                 courseLoad.forEach(course => {
//                     const courseKey = `${course.courseCode}-${course.courseTeacherId}`;
//                     if (seenCourses.has(courseKey)) return;
//                     seenCourses.add(courseKey);

//                     // For teachers - they teach this course
//                     if (user.user_id === course.courseTeacherId) {
//                         userCourses.push({
//                             ...course,
//                             cId: course.cId,
//                             group_name: `${course.courseCode} - ${course.courseTitle}`,
//                             role: 'teacher'
//                         });
//                     }
//                     // For students - they're enrolled in this course
//                     else if (course.studentIds && course.studentIds.includes(user.user_id)) {
//                         userCourses.push({
//                             ...course,
//                             cId: course.cId,
//                             group_name: `${course.courseCode} - ${course.courseTitle}`,
//                             role: 'student'
//                         });
//                     }
//                 });

//                 if (userCourses.length === 0) return { groupCounts: {}, totalCount: 0 };

//                 const groupCounts = {};
//                 let totalCount = 0;

//                 // Use Promise.all for parallel API calls
//                 await Promise.all(
//                     userCourses.map(async (course) => {
//                         try {
//                             // Get or create course group
//                             const groupResponse = await axiosSecure.get(
//                                 `/course-group/${course.courseTeacherId}/${course.courseCode}`
//                             );

//                             if (groupResponse.data) {
//                                 const group = groupResponse.data;

//                                 // Get unread count for this specific group
//                                 const unreadResponse = await axiosSecure.get(
//                                     `/course-group-messages/${group.id}/unread/${user.user_id}`
//                                 );

//                                 const groupUnreadCount = unreadResponse.data.unread_count || 0;

//                                 // Store unread count by group ID
//                                 groupCounts[group.id] = groupUnreadCount;

//                                 // Add to total count
//                                 totalCount += groupUnreadCount;
//                             }
//                         } catch (error) {
//                             console.error(`Error fetching unread count for course ${course.courseCode}:`, error);
//                             // Don't fail the entire operation for one group error
//                         }
//                     })
//                 );

//                 return {
//                     groupCounts,
//                     totalCount
//                 };
//             } catch (error) {
//                 console.error('Error fetching course group unread counts:', error);
//                 return { groupCounts: {}, totalCount: 0 };
//             }
//         },
//         enabled: !!user?.user_id,
//         refetchInterval: 3000,
//         refetchOnWindowFocus: true,

//         retry: (failureCount, error) => {
//             const isNetworkError =
//                 error?.code === 'ERR_NETWORK' || !error?.response;

//             if (isNetworkError && failureCount < 2) {
//                 return true;
//             }
//             return false;
//         },
//         retryOnMount: false,
//     });

//     // Total unread announcements count
//     const { data: totalUnreadAnnouncementsCount, isLoading: unreadAnnouncementsLoading, error: unreadAnnouncementsError, isError: unreadAnnouncementsIsError } = useQuery({
//         queryKey: ['totalUnreadAnnouncements', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id) return 0;

//             const res = await axiosSecure.get(`/announcements/unread/${user.user_id}`);
//             return res.data.unread_count || 0;
//         },
//         enabled: !!user?.user_id,
//         staleTime: 1000,
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
//     });

//     // Total pending course teacher requests count (for teachers)
//     const { data: totalPendingCourseTeacherRequestsCount, isLoading: pendingCourseTeacherRequestsLoading, error: pendingCourseTeacherRequestsError, isError: pendingCourseTeacherRequestsIsError } = useQuery({
//         queryKey: ['totalPendingCourseTeacherRequests', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id || user?.role !== 'teacher') return 0;

//             const res = await axiosSecure.get(`/requests-from-course-teacher/mentor/${user.user_id}/pending-count`);
//             return res.data.pending_count || 0;
//         },
//         enabled: !!user?.user_id && user?.role === 'teacher',
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
//     });

//     // Course teacher response counts (accepted and rejected) for mentors
//     const { data: courseTeacherResponseCounts, isLoading: courseTeacherResponseCountsLoading, error: courseTeacherResponseCountsError, isError: courseTeacherResponseCountsIsError } = useQuery({
//         queryKey: ['courseTeacherResponseCounts', user?.user_id],
//         queryFn: async () => {
//             if (!user?.user_id) return { accepted_count: 0, rejected_count: 0 };

//             const res = await axiosSecure.get(`/requests-from-course-teacher/course-teacher/${user.user_id}/response-counts`);
//             return {
//                 accepted_count: res.data.accepted_count || 0,
//                 rejected_count: res.data.rejected_count || 0
//             };
//         },
//         enabled: !!user?.user_id && user?.role === 'teacher',
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
//     });

//     // AI Recommendations - Pending unresolved recommendations count for mentors with priority control
//     const { data: pendingAiRecommendationsCount, isLoading: aiRecommendationsLoading, error: aiRecommendationsError, isError: aiRecommendationsIsError } = useQuery({
//         queryKey: ['pendingAiRecommendations', user?.user_id, priorityConfig],
//         queryFn: async () => {
//             if (!user?.user_id || user?.role !== 'teacher') return 0;

//             const priorities = getPriorityQuery(priorityConfig);
//             const res = await axiosSecure.get(`/ai-recommendations/mentor/${user.user_id}/pending-resolved`, {
//                 params: { priorities }
//             });
//             return res.data.is_resolved || 0;
//         },
//         enabled: !!user?.user_id && user?.role === 'teacher',
//         refetchInterval: 5000,
//         refetchOnWindowFocus: true,
//     });

//     return {
//         user,
//         // student: studentData,
//         profileName,
//         profileInitials,
//         profileImage: userProfileImage || avatar,
//         totalStudentsCount: totalStudentsCount || 0,
//         totalMentorsCount: totalMentorsCount || 0,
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
//         totalUnreadRequestFromMentorCount: totalUnreadNotificationsCount || 0,
//         unreadGroupMessagesCount: unreadGroupMessagesCount || 0,

//         // Course group unread counts
//         courseGroupUnreadCounts: courseGroupUnreadData.groupCounts || {}, // Individual group counts
//         unreadCoursesGroupMessagesCount: courseGroupUnreadData.totalCount || 0, // Total count across all groups

//         // Meetings
//         totalPendingMeetingsCount: totalPendingMeetingsCount || 0,
//         totalPendingNextMeetingsCount: totalPendingNextMeetingsCount || 0,
//         totalPendingMeetingsWithCourseTeacherCount: totalPendingMeetingsWithCourseTeacherCount || 0,
//         totalPendingCounsellingReportsCount: totalPendingCounsellingReportsCount || 0,
//         totalUnreadAnnouncementsCount: totalUnreadAnnouncementsCount || 0,

//         // Course teacher requests
//         totalPendingCourseTeacherRequestsCount: totalPendingCourseTeacherRequestsCount || 0,
//         totalAcceptedCourseTeacherRequestsCount: courseTeacherResponseCounts?.accepted_count || 0,
//         totalRejectedCourseTeacherRequestsCount: courseTeacherResponseCounts?.rejected_count || 0,

//         // AI Recommendations
//         pendingAiRecommendationsCount: pendingAiRecommendationsCount || 0,

//         // Handle Loading, error
//         isProfileLoading: studentLoading,

//         // Updated isLoading
//         isLoading: unreadLoading || unreadMessagesLoading ||
//             mentorshipLoading || studentsLoading || mentorsLoading || counsellingLoading ||
//             guardianMeetingsLoading || sentMessagesLoading || receivedMessagesLoading ||
//             sentCounselingLoading || receivedCounselingLoading || requestsLoading ||
//             mentorResponsesLoading || pendingRequestsLoading || groupUnreadLoading ||
//             groupIdLoading || courseGroupUnreadCountsLoading || unreadNotificationsLoading ||
//             pendingMeetingsLoading || pendingNextMeetingsLoading || pendingCounsellingReportsLoading ||
//             unreadAnnouncementsLoading || pendingCourseTeacherRequestsLoading || courseTeacherResponseCountsLoading ||
//             pendingMeetingsWithCourseTeacherLoading || aiRecommendationsLoading,

//         // Updated error
//         error: unreadMessagesError || mentorshipError || studentsError || mentorsError ||
//             counsellingError || guardianMeetingsError || requestsError || mentorResponsesError ||
//             pendingRequestsError || studentError || groupUnreadError || groupIdError || courseGroupUnreadCountsError ||
//             unreadNotificationsError || pendingMeetingsError || pendingNextMeetingsError ||
//             pendingCounsellingReportsError || unreadAnnouncementsError || pendingCourseTeacherRequestsError ||
//             courseTeacherResponseCountsError || pendingMeetingsWithCourseTeacherError || aiRecommendationsError,

//         // Updated isError
//         isError: unreadMessagesIsError ||
//             mentorshipIsError || studentsIsError || mentorsIsError || counsellingIsError ||
//             guardianMeetingsIsError || requestsIsError || mentorResponsesIsError ||
//             pendingRequestsIsError || studentIsError || groupUnreadIsError || !!groupIdError ||
//             unreadNotificationsIsError || pendingMeetingsIsError || courseGroupUnreadCountsIsError ||
//             pendingNextMeetingsIsError || pendingCounsellingReportsIsError || unreadAnnouncementsIsError ||
//             pendingCourseTeacherRequestsIsError || courseTeacherResponseCountsIsError ||
//             pendingMeetingsWithCourseTeacherIsError || aiRecommendationsIsError,
//     };
// };

// export default useDataFetch;