import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from "framer-motion";
import { FaUserFriends, FaSearch } from "react-icons/fa";
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import { IoIosSend } from 'react-icons/io';
import { MdGroups } from 'react-icons/md';
import { format, isToday } from "date-fns";
import { toast } from 'react-hot-toast';
import { ArrowBigLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import avatar from "../../../assets/Users/default-avatar.jpg";
import useAuth from '../../../Hooks/useAuth';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import useDataFetch from '../../../Hooks/useDataFetch';
import Notification from '../../../Shared/Notification/Notification';
import MessageSkeleton from '../OpenDiscussion/MessageSkeleton';
import courseLoad from '../../../data/courseLoad.json';

// Debounce utility function
const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Enhanced error handling with retry logic
const queryFnWithRetry = async (apiCall, maxRetries = 2) => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await apiCall();
        } catch (error) {
            if (error.code === 'ERR_NETWORK' && attempt < maxRetries) {
                console.log(`Retrying API call, attempt ${attempt + 1}`);
                await new Promise(resolve =>
                    setTimeout(resolve, Math.pow(2, attempt) * 1000)
                );
                continue;
            }
            throw error;
        }
    }
};

// Enhanced function to group consecutive messages from the same user including optimistic messages
const groupConsecutiveMessages = (messages) => {
    if (!messages || messages.length === 0) return [];

    const grouped = [];
    let currentGroup = [];

    // Sort messages by creation time to ensure proper grouping
    const sortedMessages = [...messages].sort((a, b) =>
        new Date(a.created_at) - new Date(b.created_at)
    );

    sortedMessages.forEach((message, index) => {
        if (message.type === 'date') {
            if (currentGroup.length > 0) {
                grouped.push({
                    type: 'message-group',
                    messages: currentGroup,
                    sender_id: currentGroup[0].sender_id,
                    sender_name: currentGroup[0].sender_name,
                    sender_image: currentGroup[0].sender_image
                });
                currentGroup = [];
            }
            grouped.push(message);
        } else {
            const isSameSender = currentGroup.length > 0 &&
                currentGroup[currentGroup.length - 1].sender_id === message.sender_id;

            const previousMessage = currentGroup[currentGroup.length - 1];
            const timeGap = previousMessage ?
                (new Date(message.created_at) - new Date(previousMessage.created_at)) / (1000 * 60) :
                Infinity;

            // For optimistic messages, always group with same sender regardless of time gap
            const shouldStartNewGroup = message.isOptimistic ?
                !isSameSender :
                (!isSameSender || timeGap > 5);

            if (shouldStartNewGroup && currentGroup.length > 0) {
                grouped.push({
                    type: 'message-group',
                    messages: currentGroup,
                    sender_id: currentGroup[0].sender_id,
                    sender_name: currentGroup[0].sender_name,
                    sender_image: currentGroup[0].sender_image
                });
                currentGroup = [];
            }

            currentGroup.push(message);
        }
    });

    if (currentGroup.length > 0) {
        grouped.push({
            type: 'message-group',
            messages: currentGroup,
            sender_id: currentGroup[0].sender_id,
            sender_name: currentGroup[0].sender_name,
            sender_image: currentGroup[0].sender_image
        });
    }

    return grouped;
};

// Function to merge optimistic messages when they're confirmed by the server
const mergeOptimisticMessages = (realMessages, optimisticMessages) => {
    const realMessageIds = new Set(realMessages.map(msg => msg.id));

    // Filter out optimistic messages that have been confirmed by the server
    const remainingOptimistic = optimisticMessages.filter(optMsg =>
        !realMessageIds.has(optMsg.id) && !optMsg.failed
    );

    return [
        ...realMessages.map(msg => ({ ...msg, isOptimistic: false })),
        ...remainingOptimistic
    ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
};

const CoursesGroup = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { profileImage, profileInitials } = useDataFetch();
    const queryClient = useQueryClient();
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const sidebarRef = useRef(null);

    // State
    const [newMessage, setNewMessage] = useState('');
    const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [currentGroupId, setCurrentGroupId] = useState(null);
    const [optimisticMessages, setOptimisticMessages] = useState([]);
    const [sendNotice, setSendNotice] = useState(null);
    const [hasShownNoMentorToast, setHasShownNoMentorToast] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [screenSize, setScreenSize] = useState({
        isMobile: window.innerWidth < 768,
        isTablet: window.innerWidth >= 768 && window.innerWidth < 1024,
        isDesktop: window.innerWidth >= 1024
    });
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [isTransitioning, setIsTransitioning] = useState(false);

    // New state for mobile/tablet sidebar
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);

    // Skeleton loading state
    const [showSkeleton, setShowSkeleton] = useState(true);
    const [hasDataLoaded, setHasDataLoaded] = useState(false);

    // State for tracking read status
    const [readStatus, setReadStatus] = useState({});

    // Fetch all users
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['all-users'],
        queryFn: async () => {
            try {
                const response = await axiosSecure.get('/users');
                return response.data;
            } catch (error) {
                console.error('Error fetching users:', error);
                toast.error('Error fetching users data');
                return [];
            }
        },
        staleTime: 2 * 60 * 1000,
    });

    // Helper function to parse read_by field
    const parseReadBy = (readBy) => {
        if (Array.isArray(readBy)) return readBy;
        if (typeof readBy === 'string') {
            const clean = readBy.replace(/[{}]/g, '');
            return clean.split(',').filter(Boolean);
        }
        return [];
    };

    // Safe message parser with error handling
    const safeParseReadBy = (readBy) => {
        try {
            return parseReadBy(readBy);
        } catch (error) {
            console.error('Error parsing read_by:', error, readBy);
            return [];
        }
    };

    // Helper function to get user avatar
    const getImageSrc = (userItem) => {
        if (userItem?.image_data && userItem?.image_mimetype) {
            return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
        }
        const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
    };

    // Format date for grouping
    const formatMessageGroupDate = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const messageDate = new Date(date);
        messageDate.setHours(0, 0, 0, 0);

        if (messageDate.getTime() === today.getTime()) return 'Today';
        if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

        return messageDate.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
            year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
        });
    };

    // Group messages by date
    const groupMessagesByDate = (messages) => {
        if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };
        const grouped = [];
        let currentDate = null;
        let currentDateId = null;
        const dateMessageMap = {};

        messages.forEach((message) => {
            const messageDate = formatMessageGroupDate(message.created_at);

            if (messageDate !== currentDate) {
                currentDateId = `date-${messageDate}-${message.id}`;
                grouped.push({
                    type: 'date',
                    date: message.created_at,
                    id: currentDateId,
                    dateString: messageDate
                });
                currentDate = messageDate;

                dateMessageMap[currentDateId] = [];
            }

            const messageWithGroup = {
                ...message,
                type: 'message',
                dateGroupId: currentDateId
            };

            grouped.push(messageWithGroup);
            dateMessageMap[currentDateId].push(messageWithGroup.id);
        });

        return { grouped, dateMessageMap };
    };

    // Enhanced message grouping with optimistic message handling
    const groupMessagesWithOptimistic = useCallback((messages) => {
        if (!messages || messages.length === 0) return [];

        const { grouped, dateMessageMap } = groupMessagesByDate(messages);
        return groupConsecutiveMessages(grouped);
    }, []);

    // Get course groups for the current user
    const { data: courseGroup = [], isLoading: groupsLoading } = useQuery({
        queryKey: ['course-groups', user?.user_id, user?.role, allUsers],
        queryFn: async () => {
            if (!user || allUsers.length === 0) return [];

            try {
                return await queryFnWithRetry(async () => {
                    // Get user's courses from courseLoad.json
                    const userCourses = getUserCourses();

                    if (userCourses.length === 0) {
                        return [];
                    }

                    const groupsWithDetails = [];

                    for (const course of userCourses) {
                        let targetTeacherId = course.courseTeacherId;
                        let courseCode = course.courseCode;

                        try {
                            // Use the new endpoint that includes course_code
                            const groupRes = await axiosSecure.get(`/course-group/${targetTeacherId}/${courseCode}`);

                            if (groupRes.data) {
                                const group = {
                                    ...groupRes.data,
                                    cId: course.cId,
                                    group_name: course.group_name,
                                    course_code: course.courseCode,
                                    course_title: course.courseTitle,
                                    course_teacher_id: course.courseTeacherId,
                                    role: course.role,
                                    teacher: course.teacher
                                };

                                if (course.student) {
                                    group.student = course.student;
                                }

                                // Get students for this course from allUsers based on studentIds
                                const courseStudents = allUsers.filter(u =>
                                    course.studentIds.includes(u.user_id) && u.role === 'student'
                                );
                                group.members = [...courseStudents, course.teacher];

                                // Fetch last message
                                try {
                                    const messagesRes = await axiosSecure.get(`/course-group-messages/${group.id}?limit=10&sort=created_at&order=desc`);
                                    if (messagesRes.data && messagesRes.data.length > 0) {
                                        const messages = messagesRes.data;
                                        const sortedMessages = messages.sort((a, b) =>
                                            new Date(b.created_at) - new Date(a.created_at)
                                        );
                                        group.last_message = sortedMessages[0];
                                    } else {
                                        group.last_message = null;
                                    }
                                } catch (error) {
                                    console.error('Error fetching last message for group', group.id, ':', error);
                                    group.last_message = null;
                                }

                                groupsWithDetails.push(group);
                            }
                        } catch (error) {
                            console.error(`Error creating/fetching group for ${course.courseCode}:`, error);
                        }
                    }

                    return groupsWithDetails;
                });
            } catch (error) {
                console.error('Error fetching course groups:', error);
                toast.error('Error fetching course groups');
                return [];
            }
        },
        enabled: !!user && allUsers.length > 0,
        retry: 1,
        staleTime: 30000,
    });

    // Update the getUserCourses function to be more robust
    const getUserCourses = useCallback(() => {
        if (!user || allUsers.length === 0) return [];

        const userCourses = [];
        const seenCourses = new Set();

        courseLoad.forEach(course => {
            const courseKey = `${course.courseCode}-${course.courseTeacherId}`;

            if (seenCourses.has(courseKey)) return;
            seenCourses.add(courseKey);

            // Check if user is the course teacher
            if (user.user_id === course.courseTeacherId) {
                const teacherData = allUsers.find(u => u.user_id === course.courseTeacherId && u.role === 'teacher');
                userCourses.push({
                    ...course,
                    cId: course.cId,
                    group_name: `${course.courseCode} - ${course.courseTitle}`,
                    role: 'teacher',
                    teacher: teacherData || {
                        user_id: course.courseTeacherId,
                        first_name: course.tIni || 'Teacher',
                        last_name: '',
                        email: course.courseTeacherEmail,
                        role: 'teacher'
                    }
                });
            }
            // Check if user is a student in this course
            else if (course.studentIds && course.studentIds.includes(user.user_id)) {
                const studentData = allUsers.find(u => u.user_id === user.user_id && u.role === 'student');
                if (studentData) {
                    const teacherData = allUsers.find(u => u.user_id === course.courseTeacherId && u.role === 'teacher');
                    userCourses.push({
                        ...course,
                        cId: course.cId,
                        group_name: `${course.courseCode} - ${course.courseTitle}`,
                        role: 'student',
                        student: studentData,
                        teacher: teacherData || {
                            user_id: course.courseTeacherId,
                            first_name: course.tIni || 'Teacher',
                            last_name: '',
                            email: course.courseTeacherEmail,
                            role: 'teacher'
                        }
                    });
                }
            }
        });

        return userCourses;
    }, [user, allUsers]);

    // Get individual unread counts for each course group
    const { data: groupUnreadCounts = {}, isLoading: unreadCountsLoading } = useQuery({
        queryKey: ['course-group-unread-counts', user?.user_id, courseGroup],
        queryFn: async () => {
            if (!user?.user_id || !courseGroup || courseGroup.length === 0) return {};

            try {
                const unreadCounts = {};

                for (const group of courseGroup) {
                    try {
                        const res = await axiosSecure.get(
                            `/course-group-messages/${group.id}/unread/${user.user_id}`
                        );
                        unreadCounts[group.id] = res.data.unread_count || 0;
                    } catch (error) {
                        console.error(`Error fetching unread count for group ${group.id}:`, error);
                        unreadCounts[group.id] = 0;
                    }
                }

                return unreadCounts;
            } catch (error) {
                console.error('Error fetching group unread counts:', error);
                return {};
            }
        },
        enabled: !!user?.user_id && !!courseGroup && courseGroup.length > 0,
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
    });

    // Get group members for selected group
    const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
        queryKey: ['group-members', selectedGroup?.cId, allUsers, courseLoad],
        queryFn: async () => {
            if (!selectedGroup || !user || allUsers.length === 0) return [];

            try {
                return await queryFnWithRetry(async () => {
                    const targetTeacherId = selectedGroup.course_teacher_id;

                    // Find the course from courseLoad
                    const course = courseLoad.find(c =>
                        c.courseTeacherId === targetTeacherId &&
                        c.courseCode === selectedGroup.course_code
                    );

                    if (!course) return [];

                    // Get teacher data from allUsers
                    const teacher = allUsers.find(u => u.user_id === targetTeacherId && u.role === 'teacher') || {
                        user_id: targetTeacherId,
                        first_name: selectedGroup.tIni || 'Teacher',
                        last_name: '',
                        email: selectedGroup.courseTeacherEmail || '',
                        role: 'teacher'
                    };

                    // Get student data for this course from allUsers based on studentIds
                    const students = allUsers.filter(u =>
                        course.studentIds.includes(u.user_id) && u.role === 'student'
                    );

                    return [...students, teacher];
                });
            } catch (error) {
                console.error('Error fetching group members:', error);
                toast.error('Error fetching group members');
                return [];
            }
        },
        enabled: !!selectedGroup && !!user && allUsers.length > 0,
        staleTime: 30000,
    });

    // Fetch group messages for selected group
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['course-group-messages', selectedGroup?.cId],
        queryFn: async () => {
            if (!selectedGroup) return [];

            try {
                return await queryFnWithRetry(async () => {
                    const res = await axiosSecure.get(`/course-group-messages/${selectedGroup.id}`);

                    const transformedMessages = res.data.map(message => ({
                        ...message,
                        read_by: safeParseReadBy(message.read_by)
                    }));

                    setOptimisticMessages(prev =>
                        prev.filter(optMsg =>
                            !transformedMessages.some(realMsg => realMsg.id === optMsg.id)
                        )
                    );

                    return transformedMessages;
                });
            } catch (error) {
                console.error('Error fetching group messages:', error);
                if (!error.config?._retry) {
                    toast.error('Error fetching group messages');
                }
                return [];
            }
        },
        refetchInterval: selectedGroup ? 10000 : false,
        refetchOnWindowFocus: true,
        retry: 2,
        retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
        enabled: !!selectedGroup,
        staleTime: 5000,
    });

    // MEMOIZED CALCULATIONS - Fix for typing delay
    const allMessages = useMemo(() =>
        mergeOptimisticMessages(messages || [], optimisticMessages || []),
        [messages, optimisticMessages]
    );

    const { grouped, dateMessageMap } = useMemo(() =>
        groupMessagesByDate(allMessages),
        [allMessages]
    );

    // Group consecutive messages from the same user using enhanced grouping
    const groupedMessages = useMemo(() =>
        groupMessagesWithOptimistic(allMessages),
        [allMessages, groupMessagesWithOptimistic]
    );

    // Correct unread count function
    const getUnreadCount = useCallback((groupId) => {
        // First try to get from API data
        if (groupUnreadCounts[groupId] !== undefined) {
            return groupUnreadCounts[groupId];
        }

        // Fallback to client-side calculation
        if (!user || !allMessages || allMessages.length === 0) return 0;

        const unreadMessages = allMessages.filter(message => {
            if (message.group_id !== groupId) return false;
            if (message.sender_id === user.user_id) return false;

            const readBy = safeParseReadBy(message.read_by);
            const userIdStr = user.user_id.toString();
            const readByStrings = readBy.map(id => id.toString());

            return !readByStrings.includes(userIdStr);
        });

        return unreadMessages.length;
    }, [user, allMessages, groupUnreadCounts]);

    // Improved message status function with optimistic handling
    const getMessageStatus = (message, currentUserId) => {
        if (message.sending) return 'sending';
        if (message.failed) return 'failed';
        if (message.isOptimistic) return 'sending'; // Treat all optimistic as sending

        const readByArray = safeParseReadBy(message.read_by);
        const totalMembers = groupMembers.length;

        const readByStrings = readByArray.map(id => id.toString());
        const currentUserIdStr = currentUserId.toString();

        const readCount = readByStrings.length;

        if (readCount >= totalMembers) return 'seen';
        if (readCount > 1 || (readCount === 1 && !readByStrings.includes(currentUserIdStr))) return 'delivered';

        return 'sent';
    };

    // Mark messages as read function
    const markMessagesAsRead = async (messageIds = []) => {
        if (!user || !selectedGroup || messageIds.length === 0) return;

        try {
            await queryFnWithRetry(async () => {
                await axiosSecure.patch('/course-group-messages/mark-read', {
                    message_ids: messageIds,
                    user_id: user.user_id,
                    group_id: selectedGroup.id
                });
            });

            setOptimisticMessages(prev =>
                prev.map(msg => {
                    if (messageIds.includes(msg.id)) {
                        const currentReadBy = safeParseReadBy(msg.read_by);
                        const userIdStr = user.user_id.toString();
                        const currentReadByStrings = currentReadBy.map(id => id.toString());

                        if (!currentReadByStrings.includes(userIdStr)) {
                            return {
                                ...msg,
                                read_by: [...currentReadBy, user.user_id]
                            };
                        }
                    }
                    return msg;
                })
            );

            queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
            queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
            queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

        } catch (error) {
            console.error('Error marking messages as read:', error);
            if (!error.code === 'ERR_NETWORK') {
                toast.error('Error marking messages as read');
            }
        }
    };

    // Debounced mark all messages as read function
    const markAllMessagesAsRead = useRef(
        debounce(async (userId, selectedGroup, allMessages) => {
            if (!userId || !selectedGroup || !allMessages || allMessages.length === 0) return;

            const unreadMessages = allMessages.filter(message => {
                if (message.sender_id === userId) return false;

                const readBy = safeParseReadBy(message.read_by);
                const userIdStr = userId.toString();
                const readByStrings = readBy.map(id => id.toString());

                return !readByStrings.includes(userIdStr);
            });

            if (unreadMessages.length > 0) {
                const messageIds = unreadMessages.map(msg => msg.id);
                await markMessagesAsRead(messageIds);
            }
        }, 500)
    ).current;

    // MEMOIZED: Derive groups with last messages from actual messages data
    const groupsWithLastMessages = useMemo(() =>
        courseGroup.map(group => {
            const groupMessages = allMessages.filter(msg => msg.group_id === group.id);
            const sortedMessages = groupMessages.sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            );
            const lastMessageFromData = sortedMessages.length > 0 ? sortedMessages[0] : null;

            return {
                ...group,
                derived_last_message: lastMessageFromData,
                display_last_message: lastMessageFromData || group.last_message,
                unread_count: getUnreadCount(group.id) // This now uses the API-based unread count
            };
        }),
        [courseGroup, allMessages, getUnreadCount]
    );

    // MEMOIZED: Filtered groups based on search term
    const filteredGroups = useMemo(() =>
        groupsWithLastMessages.filter(group =>
            group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
        ),
        [groupsWithLastMessages, searchTerm]
    );

    // Handle responsive layout
    useEffect(() => {
        const handleResize = () => {
            const width = window.innerWidth;
            const newScreenSize = {
                isMobile: width < 768,
                isTablet: width >= 768 && width < 1024,
                isDesktop: width >= 1024
            };
            setScreenSize(newScreenSize);

            if (width >= 1024 && (isSidebarOpen || isTabletSidebarOpen)) {
                setIsSidebarOpen(false);
                setIsTabletSidebarOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isSidebarOpen, isTabletSidebarOpen]);

    // Effect to control skeleton display
    useEffect(() => {
        if ((!groupsLoading && !usersLoading && !unreadCountsLoading) && !hasDataLoaded) {
            const timer = setTimeout(() => {
                setShowSkeleton(false);
                setHasDataLoaded(true);
            }, 600);

            return () => clearTimeout(timer);
        }
    }, [groupsLoading, usersLoading, unreadCountsLoading, hasDataLoaded]);

    // Resource cleanup
    useEffect(() => {
        return () => {
            queryClient.cancelQueries(['course-group-messages']);
            queryClient.cancelQueries(['course-groups']);
            queryClient.cancelQueries(['group-members']);
            queryClient.cancelQueries(['all-users']);
            queryClient.cancelQueries(['course-group-unread-counts']);

            setOptimisticMessages([]);
            setIsSending(false);
            setSendNotice(null);
        };
    }, [queryClient]);

    // Reset skeleton when component mounts
    useEffect(() => {
        setShowSkeleton(true);
        setHasDataLoaded(false);

        return () => {
            setShowSkeleton(false);
            setHasDataLoaded(false);
        };
    }, []);

    // Auto-mark messages as read when group is selected or messages change
    useEffect(() => {
        if (selectedGroup && allMessages && allMessages.length > 0 && user) {
            markAllMessagesAsRead(user.user_id, selectedGroup, allMessages);
        }
    }, [selectedGroup, allMessages, user, markAllMessagesAsRead]);

    // Auto-scroll for messages
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && allMessages && allMessages.length > 0) {
            const scrollContainer = messagesContainerRef.current;
            scrollContainer.scrollTop = scrollContainer.scrollHeight;
        }
    }, [allMessages, isAutoScrollEnabled]);

    const handleMessagesScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 100);
        }
    };

    // Send message function
    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

        // Check if user is allowed to send messages in this group
        const userCourses = getUserCourses();
        const canSendMessage = userCourses.some(course =>
            course.courseTeacherId === selectedGroup.course_teacher_id &&
            course.courseCode === selectedGroup.course_code &&
            (user.user_id === course.courseTeacherId || course.studentIds.includes(user.user_id))
        );

        if (!canSendMessage) {
            toast.error('You are not authorized to send messages in this group');
            return;
        }

        setIsSending(true);
        setSendNotice("Sending message...");

        const tempId = Date.now();
        const optimisticMessage = {
            id: tempId,
            sender_id: user.user_id,
            sender_email: user.email,
            sender_role: user.role,
            sender_image: getImageSrc(user),
            sender_name: `${user.first_name} ${user.last_name}`,
            message_content: newMessage.trim(),
            group_id: selectedGroup.id,
            created_at: new Date().toISOString(),
            read_by: [user.user_id],
            isOptimistic: true,
            sending: true
        };

        setOptimisticMessages(prev => [...prev, optimisticMessage]);
        setNewMessage('');
        setIsAutoScrollEnabled(true);

        try {
            const messageData = {
                sender_id: user.user_id,
                sender_email: user.email,
                sender_role: user.role,
                sender_image: getImageSrc(user),
                sender_name: `${user.first_name} ${user.last_name}`,
                message_content: optimisticMessage.message_content,
                group_id: selectedGroup.id,
                read_by: [user.user_id]
            };

            const res = await axiosSecure.post('/course-group-messages', messageData);

            setOptimisticMessages(prev =>
                prev.map(msg =>
                    msg.id === tempId
                        ? { ...res.data, isOptimistic: false, sending: false }
                        : msg
                )
            );

            setSendNotice("Message sent!");
            setTimeout(() => setSendNotice(null), 1200);

            queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
            queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
            queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

        } catch (error) {
            console.error('Error sending message:', error);
            toast.error('Failed to send message');

            setOptimisticMessages(prev =>
                prev.map(msg =>
                    msg.id === tempId
                        ? { ...msg, failed: true, sending: false, error: error.message }
                        : msg
                )
            );

            setSendNotice("Failed to send message");
            setTimeout(() => setSendNotice(null), 2000);
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // Handle group selection
    const handleGroupSelect = (group) => {
        setSelectedGroup(group);
        setCurrentGroupId(group.cId);
        setOptimisticMessages([]);
        if (screenSize.isMobile) {
            setIsSidebarOpen(false);
        }
        if (screenSize.isTablet) {
            setIsTabletSidebarOpen(false);
        }

        if (user && allMessages && allMessages.length > 0) {
            markAllMessagesAsRead(user.user_id, group, allMessages);
        }
    };

    // Check if user has any courses
    const hasCourses = courseGroup.length > 0;
    const isLoading = groupsLoading || usersLoading || unreadCountsLoading;

    // Updated visibility conditions
    const isMobileOrTablet = screenSize.isMobile || screenSize.isTablet;
    const shouldShowSidebar = (!selectedGroup && !screenSize.isTablet) ||
        !isMobileOrTablet ||
        (screenSize.isMobile && isSidebarOpen) ||
        (screenSize.isTablet && isTabletSidebarOpen);
    const shouldShowChatArea = !isMobileOrTablet ||
        (screenSize.isMobile && (!isSidebarOpen || selectedGroup)) ||
        (screenSize.isTablet && (!isTabletSidebarOpen || selectedGroup));

    // Text constants
    const text = "Select a Course Group";
    const subtext = "Choose a course group from the sidebar to start chatting";
    const textMessArea = selectedGroup ? `Welcome to ${selectedGroup.group_name}` : "Welcome to Courses Group";
    const subtextMessArea = selectedGroup
        ? user?.role === "teacher"
            ? "This is your course group where you can communicate with your students. Start the conversation!"
            : "This is your course group where you can communicate with your teacher and fellow students. Start the conversation!"
        : "Select a course group to start chatting";
    const textNoCourses = "No Course Groups Available";
    const subtextNoCourses = "You don't have any courses assigned yet. Please contact your administrator or wait until you are assigned to courses.";

    // Show skeleton loading first when component opens
    if (showSkeleton) {
        return (
            <div>
                <Helmet>
                    <title>Courses Group | Smart Mentoring System</title>
                </Helmet>

                <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
                    {/* Skeleton content remains the same */}
                    <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center">
                            <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
                            <div className="ml-3">
                                <div className="h-4 w-40 bg-gray-300 rounded animate-pulse mb-2"></div>
                                <div className="h-3 w-32 bg-gray-400 rounded animate-pulse"></div>
                            </div>
                        </div>
                        <div className='flex justify-between items-center gap-2'>
                            <div className="w-[2.2rem] h-[2.2rem] rounded-full bg-gray-300 animate-pulse"></div>
                            <div className="hidden md:block" ><Notification /></div>
                            <button
                                onClick={() => window.history.back()}
                                className="p-1.5 rounded-full hover:bg-teal-700"
                                title='Go Back'
                            >
                                <ArrowBigLeft />
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 flex bg-white">
                        {/* Sidebar Skeleton */}
                        <div className={`${screenSize.isMobile || screenSize.isTablet ? 'w-full' : 'w-1/5'} border-r border-gray-200 bg-white flex flex-col`}>
                            <div className="p-3 border-b border-gray-200">
                                <div className="h-10 bg-gray-300 rounded animate-pulse"></div>
                                <div className="w-20 h-6 bg-gray-300 rounded animate-pulse mt-3"></div>
                            </div>
                            <div className="flex-1 p-3 overflow-hidden">
                                {[...Array(9)].map((_, i) => (
                                    <div key={`sidebar-skeleton-${i}`} className="flex items-center p-3 mb-2 bg-gray-100 rounded-lg animate-pulse">
                                        <div className="w-11 h-11 rounded-full bg-gray-300 mr-3"></div>
                                        <div className="flex-1">
                                            <div className="h-8 bg-gray-300 rounded"></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {/* Chat Area Skeleton */}
                        <div className={`${isMobileOrTablet ? 'hidden' : 'flex'} flex-1 flex-col bg-gray-50`}>
                            <div className="flex items-center gap-3 p-3 border-b border-gray-200 bg-white">
                                <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
                                <div className="h-10 bg-gray-300 rounded w-1/4 animate-pulse"></div>
                            </div>
                            <div className="flex-1 overflow-hidden px-3">
                                {[...Array(3)].map((_, i) => (
                                    <MessageSkeleton key={`message-skeleton-${i}`} isIncoming={i % 2 === 0} />
                                ))}
                            </div>
                            <div className="flex gap-2 p-3 border-t border-gray-200">
                                <div className="w-full h-10 rounded-full bg-gray-300 animate-pulse"></div>
                                <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Show no courses assigned message
    if (!hasCourses && !isLoading) {
        return (
            <div>
                <Helmet>
                    <title>Courses Group | Smart Mentoring System</title>
                </Helmet>

                <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
                    <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-3">
                            <MdGroups className="text-4xl" />
                            <h3 className="text-lg font-semibold">Courses Group</h3>
                        </div>
                        <div className='flex justify-between items-center gap-2'>
                            <img
                                src={profileImage}
                                alt={profileInitials}
                                className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = avatar;
                                }}
                                title={`${user?.first_name}`}
                            />
                            <Notification />
                            <button
                                onClick={() => window.history.back()}
                                className="p-1.5 rounded-full hover:bg-teal-700"
                                title='Go Back'
                            >
                                <ArrowBigLeft />
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 flex items-center justify-center bg-[#f8f8f8] p-6">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center"
                        >
                            <div className="w-16 h-16 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-4">
                                <MdGroups className="text-4xl" />
                            </div>
                            <motion.div>
                                <h3 className="text-lg md:text-2xl font-medium mb-2">
                                    {textNoCourses.split("").map((char, i) => (
                                        <motion.span
                                            key={`no-courses-char-${i}`}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ duration: 0.1, delay: i * 0.05 }}
                                        >
                                            {char}
                                        </motion.span>
                                    ))}
                                </h3>
                                <p className="max-w-md">
                                    {subtextNoCourses.split("").map((char, i) => (
                                        <motion.span
                                            key={`no-courses-subtext-char-${i}`}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
                                        >
                                            {char}
                                        </motion.span>
                                    ))}
                                </p>
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <Helmet>
                <title>Courses Group | Smart Mentoring System</title>
            </Helmet>

            {/* Show send popup */}
            <AnimatePresence>
                {sendNotice && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="fixed top-32 left-36 transform md:top-20 md:left-1/2 md:-translate-x-1/2 bg-gradient-to-b from-teal-800 to-gray-950 text-sm text-white p-2 rounded shadow-lg z-50"
                    >
                        {sendNotice}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden bg-white">
                {/* Main header */}
                <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
                    <div className="flex items-center">
                        {/* <Link
                            to={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
                            className="hover:text-teal-300 transition-colors"
                            title={user?.role === 'teacher' ? "Back to Advisor Access" : "Dashboard"}
                        >
                            <MdGroups className="text-4xl mr-3" />
                        </Link> */}
                        <MdGroups className="text-4xl mr-3" />

                        <div>
                            <h3 className="font-semibold">Courses Group</h3>
                            <p className="text-xs">
                                {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
                            </p>
                        </div>
                    </div>
                    <div className='flex justify-between items-center gap-2'>
                        <img
                            src={profileImage}
                            alt={profileInitials}
                            className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2"
                            onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = avatar;
                            }}
                            title={`${user?.first_name}`}
                        />
                        <div className="hidden md:block" ><Notification /></div>
                        <button
                            onClick={() => window.history.back()}
                            className="p-1.5 rounded-full hover:bg-teal-700"
                            title='Go Back'
                        >
                            <ArrowBigLeft />
                        </button>
                    </div>
                </div>

                <div className="flex-1 flex min-h-0 relative">
                    {/* Overlay for mobile/tablet sidebar */}
                    {(isSidebarOpen || isTabletSidebarOpen) && isMobileOrTablet && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
                            onClick={() => {
                                if (screenSize.isMobile) setIsSidebarOpen(false);
                                if (screenSize.isTablet) setIsTabletSidebarOpen(false);
                            }}
                        />
                    )}

                    {/* Sidebar */}
                    <AnimatePresence mode="wait">
                        {shouldShowSidebar && (
                            <motion.div
                                key="sidebar"
                                ref={sidebarRef}
                                className={`flex flex-col bg-white lg:bg-none customized-shadow ${isMobileOrTablet
                                    ? 'fixed inset-y-0 left-0 z-50 w-80 shadow-xl'
                                    : 'w-1/5'
                                    }`}
                                initial={isMobileOrTablet ? { x: -320, opacity: 0 } : { opacity: 0 }}
                                animate={isMobileOrTablet ? { x: 0, opacity: 1 } : { opacity: 1 }}
                                exit={isMobileOrTablet ? { x: -320, opacity: 0 } : { opacity: 0 }}
                                transition={{ duration: 0.3 }}
                            >
                                {/* Mobile/Tablet sidebar header */}
                                {isMobileOrTablet && (
                                    <div className="flex items-center justify-between p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white">
                                        <div className='drop-shadow'>
                                            <h3 className="font-semibold">Courses Groups</h3>
                                            <p className="text-xs">
                                                {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => {
                                                if (screenSize.isMobile) setIsSidebarOpen(false);
                                                if (screenSize.isTablet) setIsTabletSidebarOpen(false);
                                            }}
                                            className="rounded-full hover:bg-teal-900 hidden lg:hidden md:block"
                                            title='Collapse menu'
                                        >
                                            <PanelLeftClose />
                                        </button>
                                        <div className="block md:hidden" ><Notification /></div>
                                    </div>
                                )}

                                {/* Search Bar */}
                                <div className="p-3 border-b border-gray-300 shadow-md flex-shrink-0">
                                    <div className="relative">
                                        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
                                        <input
                                            type="text"
                                            placeholder="Search course groups..."
                                            className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-600"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>

                                    <h1 className='mt-3 font-semibold'>My Course Groups</h1>
                                </div>

                                {/* Groups List */}
                                <div className="flex-1 overflow-y-auto min-h-0">
                                    {filteredGroups.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                                            <MdGroups className="text-4xl text-gray-700" />
                                            <p>
                                                {isLoading ? 'Loading course groups...' : 'No course groups found'}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="p-2">
                                            {filteredGroups.map((group) => {
                                                const unreadCount = group.unread_count;
                                                const lastMessage = group.display_last_message;
                                                const isOwnMessage = lastMessage && lastMessage.sender_id === user?.user_id;

                                                const getSenderDisplayName = (message) => {
                                                    if (!message) return '';
                                                    if (message.sender_id === user?.user_id) {
                                                        return 'You';
                                                    }
                                                    return message.sender_name || 'User';
                                                };

                                                return (
                                                    <motion.div
                                                        key={`group-${group.cId}`}
                                                        className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.cId === group.cId
                                                            ? 'bg-teal-50 border border-teal-300 customized-shadow'
                                                            : 'hover:bg-teal-50'
                                                            }`}
                                                        onClick={() => handleGroupSelect(group)}
                                                    >
                                                        <motion.div className="relative flex items-center justify-between w-full min-w-0">
                                                            <div className="flex items-center w-full min-w-0">
                                                                <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
                                                                    <FaUserFriends
                                                                        className={`text-2xl ${selectedGroup?.cId === group.cId
                                                                            ? 'text-teal-600'
                                                                            : 'none'
                                                                            }`}
                                                                    />
                                                                </div>
                                                                <div className="flex-1 min-w-0 overflow-hidden">
                                                                    <div className='flex justify-between items-center gap-2'>
                                                                        <h4 className="font-semibold truncate">
                                                                            {group.group_name}
                                                                        </h4>

                                                                        {lastMessage && (
                                                                            <div className="flex-shrink-0 text-xs font-medium">
                                                                                {isToday(new Date(lastMessage.created_at))
                                                                                    ? format(new Date(lastMessage.created_at), 'h:mm a')
                                                                                    : format(new Date(lastMessage.created_at), 'dd/MM/yyyy')}
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    <div className="flex items-center text-sm truncate">
                                                                        {lastMessage ? (
                                                                            <>
                                                                                {isOwnMessage && (
                                                                                    <span className="font-medium flex-shrink-0">
                                                                                        You <span className='-ml-1 mr-1 font-bold'>:</span>
                                                                                    </span>
                                                                                )}

                                                                                {!isOwnMessage && lastMessage.sender_name && (
                                                                                    <span className="flex-shrink-0">
                                                                                        {getSenderDisplayName(lastMessage)} <span className='-ml-1 mr-1 font-bold'>:</span>
                                                                                    </span>
                                                                                )}

                                                                                <span className="font-medium truncate">
                                                                                    {lastMessage.message_content || 'No message content'}
                                                                                </span>
                                                                            </>
                                                                        ) : (
                                                                            <span>
                                                                                No messages yet
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {unreadCount > 0 && (
                                                                <motion.span
                                                                    initial={{ scale: 0 }}
                                                                    animate={{ scale: 1 }}
                                                                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                                                                    className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md"
                                                                >
                                                                    {unreadCount > 9 ? "9+" : unreadCount}
                                                                </motion.span>
                                                            )}
                                                        </motion.div>
                                                    </motion.div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Chat Area */}
                    <AnimatePresence mode="wait">
                        {shouldShowChatArea && (
                            <motion.div
                                key="chat-area"
                                className={`flex-1 flex flex-col`}
                                initial={{ opacity: 0, x: 0 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                            >
                                {selectedGroup ? (
                                    <>
                                        {/* Chat Header */}
                                        <div className="p-3 border-b border-gray-300 flex items-center justify-between shadow-md flex-shrink-0">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3">
                                                    <FaUserFriends className="text-2xl text-teal-600" />
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold">
                                                        {selectedGroup?.group_name || "Course Group"}
                                                    </h3>
                                                    <p className="text-xs font-medium">
                                                        {user?.role === "teacher"
                                                            ? `${groupMembers.length} members • Your Course Group`
                                                            : "Your course group"}
                                                    </p>
                                                </div>
                                            </div>
                                            <div>
                                                {isMobileOrTablet && (
                                                    <button
                                                        onClick={() => {
                                                            if (screenSize.isMobile) setIsSidebarOpen(true);
                                                            if (screenSize.isTablet) setIsTabletSidebarOpen(true);
                                                        }}
                                                        className="p-2 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
                                                        title='Open menu'
                                                    >
                                                        <PanelLeftOpen className="text-3xl" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Messages Area with proper scrolling */}
                                        <motion.div
                                            ref={messagesContainerRef}
                                            onScroll={handleMessagesScroll}
                                            className="flex-1 overflow-y-auto min-h-0 px-3"
                                            style={{
                                                height: isMobileOrTablet ? 'calc(100vh - 180px)' : 'auto'
                                            }}
                                        >
                                            {messagesLoading && allMessages.length === 0 ? (
                                                <div className="space-y-4">
                                                    {[...Array(3)].map((_, i) => (
                                                        <MessageSkeleton key={`loading-skeleton-${i}`} isIncoming={i % 2 === 0} />
                                                    ))}
                                                </div>
                                            ) : groupedMessages && groupedMessages.length > 0 ? (
                                                <AnimatePresence>
                                                    <div>
                                                        {groupedMessages.map((item, groupIndex) => {
                                                            if (item.type === 'date') {
                                                                return (
                                                                    <div
                                                                        key={`date-${item.id}-${groupIndex}`}
                                                                        className="w-[8.4rem] mx-auto flex justify-center my-4"
                                                                    >
                                                                        <motion.div
                                                                            initial={{ y: 20, opacity: 0 }}
                                                                            animate={{ y: 0, opacity: 1 }}
                                                                            transition={{ delay: 0.05 }}
                                                                        >
                                                                            <div
                                                                                className="bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300"
                                                                            >
                                                                                {item.dateString}
                                                                            </div>
                                                                        </motion.div>
                                                                    </div>
                                                                );
                                                            } else if (item.type === 'message-group') {
                                                                const isCurrentUser = item.sender_id === user.user_id;
                                                                const showAvatar = !isCurrentUser;

                                                                return (
                                                                    <motion.div
                                                                        key={`message-group-${groupIndex}-${item.sender_id}`}
                                                                        initial={{ y: 20, opacity: 0 }}
                                                                        animate={{ y: 0, opacity: 1 }}
                                                                        transition={{ delay: 0.05 }}
                                                                        className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
                                                                            } mx-auto mb-2 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
                                                                    >
                                                                        {showAvatar && (
                                                                            <div className="flex flex-col items-center gap-1 flex-shrink-0">
                                                                                <img
                                                                                    src={item.sender_image || getImageSrc({ user_id: item.sender_id })}
                                                                                    alt={item.sender_name}
                                                                                    className="w-8 h-8 rounded-full object-cover border-2 border-gray-300"
                                                                                    onError={(e) => {
                                                                                        e.target.src = getImageSrc({ user_id: item.sender_id });
                                                                                    }}
                                                                                />
                                                                            </div>
                                                                        )}

                                                                        {isCurrentUser && <div className="w-8 flex-shrink-0" />}

                                                                        <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
                                                                            {item.messages.map((message, messageIndex) => {
                                                                                const isOptimistic = message.isOptimistic;
                                                                                const messageStatus = getMessageStatus(message, user.user_id);
                                                                                const isFirstInGroup = messageIndex === 0;
                                                                                const isLastInGroup = messageIndex === item.messages.length - 1;

                                                                                // Show timestamp only for the last message in the group
                                                                                const showTimestamp = isLastInGroup;

                                                                                return (
                                                                                    <motion.div
                                                                                        key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
                                                                                        className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
                                                                                        onViewportEnter={() => {
                                                                                            const readByArray = safeParseReadBy(message.read_by);
                                                                                            const userIdStr = user.user_id.toString();
                                                                                            const readByStrings = readByArray.map(id => id.toString());
                                                                                            const isUnread = !isCurrentUser && !readByStrings.includes(userIdStr);
                                                                                            if (isUnread && !isOptimistic) {
                                                                                                markMessagesAsRead([message.id]);
                                                                                            }
                                                                                        }}
                                                                                    >
                                                                                        <motion.div
                                                                                            className={`p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
                                                                                                ? isOptimistic
                                                                                                    ? 'bg-gray-200 rounded-br-none'
                                                                                                    : 'bg-gray-100 border rounded-br-none'
                                                                                                : isOptimistic
                                                                                                    ? 'bg-gray-100 rounded-tl-none border border-gray-200'
                                                                                                    : 'bg-white rounded-tl-none border border-gray-200'
                                                                                                } ${message.failed ? 'border border-red-300' : ''}`}
                                                                                            style={{
                                                                                                boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
                                                                                            }}
                                                                                        >
                                                                                            {!isCurrentUser && isFirstInGroup && (
                                                                                                <span className="font-medium text-xs text-teal-700 block">
                                                                                                    {message.sender_name}
                                                                                                </span>
                                                                                            )}

                                                                                            <p className="text-sm whitespace-pre-wrap break-words">
                                                                                                <span className='font-semibold'>{message.message_content}</span>
                                                                                                {message.failed && (
                                                                                                    <span className="text-red-500 text-xs ml-1"> (failed)</span>
                                                                                                )}
                                                                                            </p>

                                                                                            {/* Show timestamp and status only for the last message in the group */}
                                                                                            {showTimestamp && (
                                                                                                <div className="flex justify-end items-center mt-1 gap-2">
                                                                                                    <p className="text-[11px] font-medium">
                                                                                                        {format(new Date(message.created_at), 'h:mm a')}
                                                                                                    </p>

                                                                                                    {isCurrentUser && (
                                                                                                        <div className="flex items-center gap-1">
                                                                                                            {message.sending && (
                                                                                                                <span className="text-[10px]">(sending...)</span>
                                                                                                            )}

                                                                                                            {message.failed && (
                                                                                                                <span className="text-[10px] text-red-500">(failed)</span>
                                                                                                            )}

                                                                                                            {!message.sending && !message.failed && (
                                                                                                                <>
                                                                                                                    {messageStatus === 'sent' && (
                                                                                                                        <PiCheckBold className="text-gray-600 text-sm -ml-1" />
                                                                                                                    )}

                                                                                                                    {messageStatus === 'delivered' && (
                                                                                                                        <span className="text-[10px] font-medium">
                                                                                                                            Seen by {safeParseReadBy(message.read_by).length - 1}
                                                                                                                        </span>
                                                                                                                    )}

                                                                                                                    {messageStatus === 'seen' && (
                                                                                                                        <div className="flex items-center">
                                                                                                                            <PiChecksBold className="text-green-600 -ml-1" />
                                                                                                                        </div>
                                                                                                                    )}
                                                                                                                </>
                                                                                                            )}
                                                                                                        </div>
                                                                                                    )}
                                                                                                </div>
                                                                                            )}
                                                                                        </motion.div>
                                                                                    </motion.div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    </motion.div>
                                                                );
                                                            }
                                                            return null;
                                                        })}
                                                    </div>
                                                </AnimatePresence>
                                            ) : (
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="flex flex-col items-center justify-center h-full text-center p-6 drop-shadow"
                                                >
                                                    <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4 drop-shadow">
                                                        <FaUserFriends className="text-3xl text-teal-700" />
                                                    </div>
                                                    <motion.div>
                                                        <h3 className="text-lg md:text-xl font-medium mb-2">
                                                            {textMessArea.split("").map((char, i) => (
                                                                <motion.span
                                                                    key={`welcome-char-${i}`}
                                                                    initial={{ opacity: 0 }}
                                                                    animate={{ opacity: 1 }}
                                                                // transition={{ duration: 0.1, delay: i * 0.05 }}
                                                                >
                                                                    {char}
                                                                </motion.span>
                                                            ))}
                                                        </h3>
                                                        <p className="max-w-lg mx-auto">
                                                            {subtextMessArea.split("").map((char, i) => (
                                                                <motion.span
                                                                    key={`welcome-subtext-char-${i}`}
                                                                    initial={{ opacity: 0 }}
                                                                    animate={{ opacity: 1 }}
                                                                // transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
                                                                >
                                                                    {char}
                                                                </motion.span>
                                                            ))}
                                                        </p>
                                                    </motion.div>
                                                </motion.div>
                                            )}
                                            <div ref={messagesEndRef} />
                                        </motion.div>

                                        {/* Message Input */}
                                        <motion.div
                                            initial={{ y: 20, opacity: 0 }}
                                            animate={{ y: 0, opacity: 1 }}
                                            className="p-3 border-t border-gray-300 shadow-inner flex-shrink-0"
                                        >
                                            <form onSubmit={sendMessage} className="flex items-center gap-2">
                                                <div className="flex-1 relative">
                                                    <input
                                                        type="text"
                                                        placeholder="Type your message..."
                                                        className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-500"
                                                        value={newMessage}
                                                        onChange={(e) => setNewMessage(e.target.value)}
                                                        onKeyPress={handleKeyPress}
                                                        disabled={!selectedGroup}
                                                    />
                                                </div>
                                                <motion.button
                                                    type="submit"
                                                    disabled={!newMessage.trim() || isSending || !selectedGroup}
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    className={`p-2.5 rounded-full ${newMessage.trim() && !isSending && selectedGroup
                                                        ? 'bg-gradient-to-b from-teal-800 to-gray-950 text-white hover:bg-gradient-to-br'
                                                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                                        } transition-colors shadow-md`}
                                                >
                                                    {isSending ? (
                                                        <motion.div
                                                            animate={{ rotate: 360 }}
                                                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                            className="h-5 w-5 border-2 border-white border-t-transparent rounded-full"
                                                        />
                                                    ) : (
                                                        <IoIosSend className="w-5 h-5" />
                                                    )}
                                                </motion.button>
                                            </form>
                                        </motion.div>
                                    </>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center">
                                        <div className="text-center drop-shadow-md">
                                            <span className='hidden md:block'>
                                                <div className="bg-teal-100 w-14 h-14 mx-auto flex items-center justify-center rounded-full mb-2 drop-shadow">
                                                    <MdGroups className="text-4xl" />
                                                </div>
                                            </span>
                                            <motion.div
                                                className='hidden md:block'
                                            >
                                                <h3 className="text-xl font-medium mb-1">
                                                    {text.split("").map((char, i) => (
                                                        <motion.span
                                                            key={`select-group-char-${i}`}
                                                            initial={{ opacity: 0 }}
                                                            animate={{ opacity: 1 }}
                                                            transition={{ duration: 0.1, delay: i * 0.05 }}
                                                        >
                                                            {char}
                                                        </motion.span>
                                                    ))}
                                                </h3>
                                                <p className="md:mb-2 lg:mb-0">
                                                    {subtext.split("").map((char, i) => (
                                                        <motion.span
                                                            key={`select-group-subtext-char-${i}`}
                                                            initial={{ opacity: 0 }}
                                                            animate={{ opacity: 1 }}
                                                            transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
                                                        >
                                                            {char}
                                                        </motion.span>
                                                    ))}
                                                </p>
                                            </motion.div>
                                            {screenSize.isTablet && !selectedGroup && (
                                                <button
                                                    onClick={() => setIsTabletSidebarOpen(true)}
                                                    type="button"
                                                    className="mt-5 text-white bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br focus:ring-0 font-semibold rounded-lg text-sm px-5 py-2.5 text-center"
                                                >
                                                    Open Group List
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default CoursesGroup;









// import { useState, useRef, useEffect, useCallback } from 'react';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import { Helmet } from 'react-helmet-async';
// import { motion, AnimatePresence } from "framer-motion";
// import { FaUserFriends, FaSearch } from "react-icons/fa";
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import { IoIosSend } from 'react-icons/io';
// import { MdGroups } from 'react-icons/md';
// import { format, isToday } from "date-fns";
// import { toast } from 'react-hot-toast';
// import { ArrowBigLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
// import avatar from "../../../assets/Users/default-avatar.jpg";
// import useAuth from '../../../Hooks/useAuth';
// import useAxiosSecure from '../../../Hooks/useAxiosSecure';
// import useDataFetch from '../../../Hooks/useDataFetch';
// import Notification from '../../../Shared/Notification/Notification';
// import MessageSkeleton from '../OpenDiscussion/MessageSkeleton';
// import courseLoad from '../../../data/courseLoad.json';

// // Debounce utility function
// const debounce = (func, wait) => {
//     let timeout;
//     return function executedFunction(...args) {
//         const later = () => {
//             clearTimeout(timeout);
//             func(...args);
//         };
//         clearTimeout(timeout);
//         timeout = setTimeout(later, wait);
//     };
// };

// // Enhanced error handling with retry logic
// const queryFnWithRetry = async (apiCall, maxRetries = 2) => {
//     for (let attempt = 0; attempt <= maxRetries; attempt++) {
//         try {
//             return await apiCall();
//         } catch (error) {
//             if (error.code === 'ERR_NETWORK' && attempt < maxRetries) {
//                 console.log(`Retrying API call, attempt ${attempt + 1}`);
//                 await new Promise(resolve =>
//                     setTimeout(resolve, Math.pow(2, attempt) * 1000)
//                 );
//                 continue;
//             }
//             throw error;
//         }
//     }
// };

// // Enhanced function to group consecutive messages from the same user including optimistic messages
// const groupConsecutiveMessages = (messages) => {
//     if (!messages || messages.length === 0) return [];

//     const grouped = [];
//     let currentGroup = [];

//     // Sort messages by creation time to ensure proper grouping
//     const sortedMessages = [...messages].sort((a, b) =>
//         new Date(a.created_at) - new Date(b.created_at)
//     );

//     sortedMessages.forEach((message, index) => {
//         if (message.type === 'date') {
//             if (currentGroup.length > 0) {
//                 grouped.push({
//                     type: 'message-group',
//                     messages: currentGroup,
//                     sender_id: currentGroup[0].sender_id,
//                     sender_name: currentGroup[0].sender_name,
//                     sender_image: currentGroup[0].sender_image
//                 });
//                 currentGroup = [];
//             }
//             grouped.push(message);
//         } else {
//             const isSameSender = currentGroup.length > 0 &&
//                 currentGroup[currentGroup.length - 1].sender_id === message.sender_id;

//             const previousMessage = currentGroup[currentGroup.length - 1];
//             const timeGap = previousMessage ?
//                 (new Date(message.created_at) - new Date(previousMessage.created_at)) / (1000 * 60) :
//                 Infinity;

//             // For optimistic messages, always group with same sender regardless of time gap
//             const shouldStartNewGroup = message.isOptimistic ?
//                 !isSameSender :
//                 (!isSameSender || timeGap > 5);

//             if (shouldStartNewGroup && currentGroup.length > 0) {
//                 grouped.push({
//                     type: 'message-group',
//                     messages: currentGroup,
//                     sender_id: currentGroup[0].sender_id,
//                     sender_name: currentGroup[0].sender_name,
//                     sender_image: currentGroup[0].sender_image
//                 });
//                 currentGroup = [];
//             }

//             currentGroup.push(message);
//         }
//     });

//     if (currentGroup.length > 0) {
//         grouped.push({
//             type: 'message-group',
//             messages: currentGroup,
//             sender_id: currentGroup[0].sender_id,
//             sender_name: currentGroup[0].sender_name,
//             sender_image: currentGroup[0].sender_image
//         });
//     }

//     return grouped;
// };

// // Function to merge optimistic messages when they're confirmed by the server
// const mergeOptimisticMessages = (realMessages, optimisticMessages) => {
//     const realMessageIds = new Set(realMessages.map(msg => msg.id));

//     // Filter out optimistic messages that have been confirmed by the server
//     const remainingOptimistic = optimisticMessages.filter(optMsg =>
//         !realMessageIds.has(optMsg.id) && !optMsg.failed
//     );

//     return [
//         ...realMessages.map(msg => ({ ...msg, isOptimistic: false })),
//         ...remainingOptimistic
//     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
// };

// const CoursesGroup = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const { profileImage, profileInitials } = useDataFetch();
//     const queryClient = useQueryClient();
//     const messagesEndRef = useRef(null);
//     const messagesContainerRef = useRef(null);
//     const sidebarRef = useRef(null);

//     // State
//     const [newMessage, setNewMessage] = useState('');
//     const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [currentGroupId, setCurrentGroupId] = useState(null);
//     const [optimisticMessages, setOptimisticMessages] = useState([]);
//     const [sendNotice, setSendNotice] = useState(null);
//     const [hasShownNoMentorToast, setHasShownNoMentorToast] = useState(false);
//     const [searchTerm, setSearchTerm] = useState('');
//     const [screenSize, setScreenSize] = useState({
//         isMobile: window.innerWidth < 768,
//         isTablet: window.innerWidth >= 768 && window.innerWidth < 1024,
//         isDesktop: window.innerWidth >= 1024
//     });
//     const [selectedGroup, setSelectedGroup] = useState(null);
//     const [isTransitioning, setIsTransitioning] = useState(false);

//     // New state for hover effects
//     const [hoveredDate, setHoveredDate] = useState(null);

//     // New state for mobile/tablet sidebar
//     const [isSidebarOpen, setIsSidebarOpen] = useState(false);
//     const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);

//     // Skeleton loading state
//     const [showSkeleton, setShowSkeleton] = useState(true);
//     const [hasDataLoaded, setHasDataLoaded] = useState(false);

//     // State for tracking read status
//     const [readStatus, setReadStatus] = useState({});

//     // Fetch all users
//     const { data: allUsers = [], isLoading: usersLoading } = useQuery({
//         queryKey: ['all-users'],
//         queryFn: async () => {
//             try {
//                 const response = await axiosSecure.get('/users');
//                 return response.data;
//             } catch (error) {
//                 console.error('Error fetching users:', error);
//                 toast.error('Error fetching users data');
//                 return [];
//             }
//         },
//         staleTime: 5 * 60 * 1000,
//     });

//     // Helper function to parse read_by field
//     const parseReadBy = (readBy) => {
//         if (Array.isArray(readBy)) return readBy;
//         if (typeof readBy === 'string') {
//             const clean = readBy.replace(/[{}]/g, '');
//             return clean.split(',').filter(Boolean);
//         }
//         return [];
//     };

//     // Safe message parser with error handling
//     const safeParseReadBy = (readBy) => {
//         try {
//             return parseReadBy(readBy);
//         } catch (error) {
//             console.error('Error parsing read_by:', error, readBy);
//             return [];
//         }
//     };

//     // Helper function to get user avatar
//     const getImageSrc = (userItem) => {
//         if (userItem?.image_data && userItem?.image_mimetype) {
//             return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//         }
//         const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
//     };

//     // Format date for grouping
//     const formatMessageGroupDate = (dateString) => {
//         const date = new Date(dateString);
//         const today = new Date();
//         today.setHours(0, 0, 0, 0);

//         const yesterday = new Date(today);
//         yesterday.setDate(yesterday.getDate() - 1);

//         const messageDate = new Date(date);
//         messageDate.setHours(0, 0, 0, 0);

//         if (messageDate.getTime() === today.getTime()) return 'Today';
//         if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

//         return messageDate.toLocaleDateString('en-US', {
//             weekday: 'long',
//             month: 'short',
//             day: 'numeric',
//             year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
//         });
//     };

//     // Group messages by date
//     const groupMessagesByDate = (messages) => {
//         if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };
//         const grouped = [];
//         let currentDate = null;
//         let currentDateId = null;
//         const dateMessageMap = {};

//         messages.forEach((message) => {
//             const messageDate = formatMessageGroupDate(message.created_at);

//             if (messageDate !== currentDate) {
//                 currentDateId = `date-${messageDate}-${message.id}`;
//                 grouped.push({
//                     type: 'date',
//                     date: message.created_at,
//                     id: currentDateId,
//                     dateString: messageDate
//                 });
//                 currentDate = messageDate;

//                 dateMessageMap[currentDateId] = [];
//             }

//             const messageWithGroup = {
//                 ...message,
//                 type: 'message',
//                 dateGroupId: currentDateId
//             };

//             grouped.push(messageWithGroup);
//             dateMessageMap[currentDateId].push(messageWithGroup.id);
//         });

//         return { grouped, dateMessageMap };
//     };

//     // Enhanced message grouping with optimistic message handling
//     const groupMessagesWithOptimistic = useCallback((messages) => {
//         if (!messages || messages.length === 0) return [];

//         const { grouped, dateMessageMap } = groupMessagesByDate(messages);
//         return groupConsecutiveMessages(grouped);
//     }, []);

//     // Get course groups for the current user
//     const { data: courseGroup = [], isLoading: groupsLoading } = useQuery({
//         queryKey: ['course-groups', user?.user_id, user?.role, allUsers],
//         queryFn: async () => {
//             if (!user || allUsers.length === 0) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     // Get user's courses from courseLoad.json
//                     const userCourses = getUserCourses();

//                     if (userCourses.length === 0) {
//                         return [];
//                     }

//                     const groupsWithDetails = [];

//                     for (const course of userCourses) {
//                         let targetTeacherId = course.courseTeacherId;
//                         let courseCode = course.courseCode;

//                         try {
//                             // Use the new endpoint that includes course_code
//                             const groupRes = await axiosSecure.get(`/course-group/${targetTeacherId}/${courseCode}`);

//                             if (groupRes.data) {
//                                 const group = {
//                                     ...groupRes.data,
//                                     cId: course.cId,
//                                     group_name: course.group_name,
//                                     course_code: course.courseCode,
//                                     course_title: course.courseTitle,
//                                     course_teacher_id: course.courseTeacherId,
//                                     role: course.role,
//                                     teacher: course.teacher
//                                 };

//                                 if (course.student) {
//                                     group.student = course.student;
//                                 }

//                                 // Get students for this course from allUsers based on studentIds
//                                 const courseStudents = allUsers.filter(u =>
//                                     course.studentIds.includes(u.user_id) && u.role === 'student'
//                                 );
//                                 group.members = [...courseStudents, course.teacher];

//                                 // Fetch last message
//                                 try {
//                                     const messagesRes = await axiosSecure.get(`/course-group-messages/${group.id}?limit=10&sort=created_at&order=desc`);
//                                     if (messagesRes.data && messagesRes.data.length > 0) {
//                                         const messages = messagesRes.data;
//                                         const sortedMessages = messages.sort((a, b) =>
//                                             new Date(b.created_at) - new Date(a.created_at)
//                                         );
//                                         group.last_message = sortedMessages[0];
//                                     } else {
//                                         group.last_message = null;
//                                     }
//                                 } catch (error) {
//                                     console.error('Error fetching last message for group', group.id, ':', error);
//                                     group.last_message = null;
//                                 }

//                                 groupsWithDetails.push(group);
//                             }
//                         } catch (error) {
//                             console.error(`Error creating/fetching group for ${course.courseCode}:`, error);
//                         }
//                     }

//                     return groupsWithDetails;
//                 });
//             } catch (error) {
//                 console.error('Error fetching course groups:', error);
//                 toast.error('Error fetching course groups');
//                 return [];
//             }
//         },
//         enabled: !!user && allUsers.length > 0,
//         retry: 1,
//         staleTime: 30000,
//     });

//     // Update the getUserCourses function to be more robust
//     const getUserCourses = useCallback(() => {
//         if (!user || allUsers.length === 0) return [];

//         const userCourses = [];
//         const seenCourses = new Set();

//         courseLoad.forEach(course => {
//             const courseKey = `${course.courseCode}-${course.courseTeacherId}`;

//             if (seenCourses.has(courseKey)) return;
//             seenCourses.add(courseKey);

//             // Check if user is the course teacher
//             if (user.user_id === course.courseTeacherId) {
//                 const teacherData = allUsers.find(u => u.user_id === course.courseTeacherId && u.role === 'teacher');
//                 userCourses.push({
//                     ...course,
//                     cId: course.cId,
//                     group_name: `${course.courseCode} - ${course.courseTitle}`,
//                     role: 'teacher',
//                     teacher: teacherData || {
//                         user_id: course.courseTeacherId,
//                         first_name: course.tIni || 'Teacher',
//                         last_name: '',
//                         email: course.courseTeacherEmail,
//                         role: 'teacher'
//                     }
//                 });
//             }
//             // Check if user is a student in this course
//             else if (course.studentIds && course.studentIds.includes(user.user_id)) {
//                 const studentData = allUsers.find(u => u.user_id === user.user_id && u.role === 'student');
//                 if (studentData) {
//                     const teacherData = allUsers.find(u => u.user_id === course.courseTeacherId && u.role === 'teacher');
//                     userCourses.push({
//                         ...course,
//                         cId: course.cId,
//                         group_name: `${course.courseCode} - ${course.courseTitle}`,
//                         role: 'student',
//                         student: studentData,
//                         teacher: teacherData || {
//                             user_id: course.courseTeacherId,
//                             first_name: course.tIni || 'Teacher',
//                             last_name: '',
//                             email: course.courseTeacherEmail,
//                             role: 'teacher'
//                         }
//                     });
//                 }
//             }
//         });

//         return userCourses;
//     }, [user, allUsers]);

//     // Get individual unread counts for each course group
//     const { data: groupUnreadCounts = {}, isLoading: unreadCountsLoading } = useQuery({
//         queryKey: ['course-group-unread-counts', user?.user_id, courseGroup],
//         queryFn: async () => {
//             if (!user?.user_id || !courseGroup || courseGroup.length === 0) return {};

//             try {
//                 const unreadCounts = {};

//                 for (const group of courseGroup) {
//                     try {
//                         const res = await axiosSecure.get(
//                             `/course-group-messages/${group.id}/unread/${user.user_id}`
//                         );
//                         unreadCounts[group.id] = res.data.unread_count || 0;
//                     } catch (error) {
//                         console.error(`Error fetching unread count for group ${group.id}:`, error);
//                         unreadCounts[group.id] = 0;
//                     }
//                 }

//                 return unreadCounts;
//             } catch (error) {
//                 console.error('Error fetching group unread counts:', error);
//                 return {};
//             }
//         },
//         enabled: !!user?.user_id && !!courseGroup && courseGroup.length > 0,
//         refetchInterval: 1000, // Refetch every 30 seconds for real-time updates
//     });

//     // Get group members for selected group
//     const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
//         queryKey: ['group-members', selectedGroup?.cId, allUsers, courseLoad],
//         queryFn: async () => {
//             if (!selectedGroup || !user || allUsers.length === 0) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     const targetTeacherId = selectedGroup.course_teacher_id;

//                     // Find the course from courseLoad
//                     const course = courseLoad.find(c =>
//                         c.courseTeacherId === targetTeacherId &&
//                         c.courseCode === selectedGroup.course_code
//                     );

//                     if (!course) return [];

//                     // Get teacher data from allUsers
//                     const teacher = allUsers.find(u => u.user_id === targetTeacherId && u.role === 'teacher') || {
//                         user_id: targetTeacherId,
//                         first_name: selectedGroup.tIni || 'Teacher',
//                         last_name: '',
//                         email: selectedGroup.courseTeacherEmail || '',
//                         role: 'teacher'
//                     };

//                     // Get student data for this course from allUsers based on studentIds
//                     const students = allUsers.filter(u =>
//                         course.studentIds.includes(u.user_id) && u.role === 'student'
//                     );

//                     return [...students, teacher];
//                 });
//             } catch (error) {
//                 console.error('Error fetching group members:', error);
//                 toast.error('Error fetching group members');
//                 return [];
//             }
//         },
//         enabled: !!selectedGroup && !!user && allUsers.length > 0,
//         staleTime: 30000,
//     });

//     // Fetch group messages for selected group
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['course-group-messages', selectedGroup?.cId],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     const res = await axiosSecure.get(`/course-group-messages/${selectedGroup.id}`);

//                     const transformedMessages = res.data.map(message => ({
//                         ...message,
//                         read_by: safeParseReadBy(message.read_by)
//                     }));

//                     setOptimisticMessages(prev =>
//                         prev.filter(optMsg =>
//                             !transformedMessages.some(realMsg => realMsg.id === optMsg.id)
//                         )
//                     );

//                     return transformedMessages;
//                 });
//             } catch (error) {
//                 console.error('Error fetching group messages:', error);
//                 if (!error.config?._retry) {
//                     toast.error('Error fetching group messages');
//                 }
//                 return [];
//             }
//         },
//         refetchInterval: selectedGroup ? 10000 : false,
//         refetchOnWindowFocus: true,
//         retry: 2,
//         retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
//         enabled: !!selectedGroup,
//         staleTime: 5000,
//     });

//     // Combine real and optimistic messages using the enhanced merge function
//     const allMessages = mergeOptimisticMessages(messages || [], optimisticMessages || []);

//     const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

//     // Group consecutive messages from the same user using enhanced grouping
//     const groupedMessages = groupMessagesWithOptimistic(allMessages);

//     // Correct unread count function
//     const getUnreadCount = useCallback((groupId) => {
//         // First try to get from API data
//         if (groupUnreadCounts[groupId] !== undefined) {
//             return groupUnreadCounts[groupId];
//         }

//         // Fallback to client-side calculation
//         if (!user || !allMessages || allMessages.length === 0) return 0;

//         const unreadMessages = allMessages.filter(message => {
//             if (message.group_id !== groupId) return false;
//             if (message.sender_id === user.user_id) return false;

//             const readBy = safeParseReadBy(message.read_by);
//             const userIdStr = user.user_id.toString();
//             const readByStrings = readBy.map(id => id.toString());

//             return !readByStrings.includes(userIdStr);
//         });

//         return unreadMessages.length;
//     }, [user, allMessages, groupUnreadCounts]);

//     // Improved message status function with optimistic handling
//     const getMessageStatus = (message, currentUserId) => {
//         if (message.sending) return 'sending';
//         if (message.failed) return 'failed';
//         if (message.isOptimistic) return 'sending'; // Treat all optimistic as sending

//         const readByArray = safeParseReadBy(message.read_by);
//         const totalMembers = groupMembers.length;

//         const readByStrings = readByArray.map(id => id.toString());
//         const currentUserIdStr = currentUserId.toString();

//         const readCount = readByStrings.length;

//         if (readCount >= totalMembers) return 'seen';
//         if (readCount > 1 || (readCount === 1 && !readByStrings.includes(currentUserIdStr))) return 'delivered';

//         return 'sent';
//     };

//     // Mark messages as read function
//     const markMessagesAsRead = async (messageIds = []) => {
//         if (!user || !selectedGroup || messageIds.length === 0) return;

//         try {
//             await queryFnWithRetry(async () => {
//                 await axiosSecure.patch('/course-group-messages/mark-read', {
//                     message_ids: messageIds,
//                     user_id: user.user_id,
//                     group_id: selectedGroup.id
//                 });
//             });

//             setOptimisticMessages(prev =>
//                 prev.map(msg => {
//                     if (messageIds.includes(msg.id)) {
//                         const currentReadBy = safeParseReadBy(msg.read_by);
//                         const userIdStr = user.user_id.toString();
//                         const currentReadByStrings = currentReadBy.map(id => id.toString());

//                         if (!currentReadByStrings.includes(userIdStr)) {
//                             return {
//                                 ...msg,
//                                 read_by: [...currentReadBy, user.user_id]
//                             };
//                         }
//                     }
//                     return msg;
//                 })
//             );

//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
//             queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

//         } catch (error) {
//             console.error('Error marking messages as read:', error);
//             if (!error.code === 'ERR_NETWORK') {
//                 toast.error('Error marking messages as read');
//             }
//         }
//     };

//     // Debounced mark all messages as read function
//     const markAllMessagesAsRead = useRef(
//         debounce(async (userId, selectedGroup, allMessages) => {
//             if (!userId || !selectedGroup || !allMessages || allMessages.length === 0) return;

//             const unreadMessages = allMessages.filter(message => {
//                 if (message.sender_id === userId) return false;

//                 const readBy = safeParseReadBy(message.read_by);
//                 const userIdStr = userId.toString();
//                 const readByStrings = readBy.map(id => id.toString());

//                 return !readByStrings.includes(userIdStr);
//             });

//             if (unreadMessages.length > 0) {
//                 const messageIds = unreadMessages.map(msg => msg.id);
//                 await markMessagesAsRead(messageIds);
//             }
//         }, 500)
//     ).current;

//     // Derive groups with last messages from actual messages data
//     const groupsWithLastMessages = courseGroup.map(group => {
//         const groupMessages = allMessages.filter(msg => msg.group_id === group.id);
//         const sortedMessages = groupMessages.sort((a, b) =>
//             new Date(b.created_at) - new Date(a.created_at)
//         );
//         const lastMessageFromData = sortedMessages.length > 0 ? sortedMessages[0] : null;

//         return {
//             ...group,
//             derived_last_message: lastMessageFromData,
//             display_last_message: lastMessageFromData || group.last_message,
//             unread_count: getUnreadCount(group.id) // This now uses the API-based unread count
//         };
//     });

//     // Handle responsive layout
//     useEffect(() => {
//         const handleResize = () => {
//             const width = window.innerWidth;
//             const newScreenSize = {
//                 isMobile: width < 768,
//                 isTablet: width >= 768 && width < 1024,
//                 isDesktop: width >= 1024
//             };
//             setScreenSize(newScreenSize);

//             if (width >= 1024 && (isSidebarOpen || isTabletSidebarOpen)) {
//                 setIsSidebarOpen(false);
//                 setIsTabletSidebarOpen(false);
//             }
//         };

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, [isSidebarOpen, isTabletSidebarOpen]);

//     // Effect to control skeleton display
//     useEffect(() => {
//         if ((!groupsLoading && !usersLoading && !unreadCountsLoading) && !hasDataLoaded) {
//             const timer = setTimeout(() => {
//                 setShowSkeleton(false);
//                 setHasDataLoaded(true);
//             }, 600);

//             return () => clearTimeout(timer);
//         }
//     }, [groupsLoading, usersLoading, unreadCountsLoading, hasDataLoaded]);

//     // Resource cleanup
//     useEffect(() => {
//         return () => {
//             queryClient.cancelQueries(['course-group-messages']);
//             queryClient.cancelQueries(['course-groups']);
//             queryClient.cancelQueries(['group-members']);
//             queryClient.cancelQueries(['all-users']);
//             queryClient.cancelQueries(['course-group-unread-counts']);

//             setOptimisticMessages([]);
//             setIsSending(false);
//             setSendNotice(null);
//         };
//     }, [queryClient]);

//     // Reset skeleton when component mounts
//     useEffect(() => {
//         setShowSkeleton(true);
//         setHasDataLoaded(false);

//         return () => {
//             setShowSkeleton(false);
//             setHasDataLoaded(false);
//         };
//     }, []);

//     // Auto-mark messages as read when group is selected or messages change
//     useEffect(() => {
//         if (selectedGroup && allMessages && allMessages.length > 0 && user) {
//             markAllMessagesAsRead(user.user_id, selectedGroup, allMessages);
//         }
//     }, [selectedGroup, allMessages, user, markAllMessagesAsRead]);

//     // Auto-scroll for messages
//     useEffect(() => {
//         if (isAutoScrollEnabled && messagesContainerRef.current && allMessages && allMessages.length > 0) {
//             const scrollContainer = messagesContainerRef.current;
//             scrollContainer.scrollTop = scrollContainer.scrollHeight;
//         }
//     }, [allMessages, isAutoScrollEnabled]);

//     const handleMessagesScroll = () => {
//         if (messagesContainerRef.current) {
//             const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
//             setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 100);
//         }
//     };

//     // Send message function
//     const sendMessage = async (e) => {
//         e?.preventDefault();
//         if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

//         // Check if user is allowed to send messages in this group
//         const userCourses = getUserCourses();
//         const canSendMessage = userCourses.some(course =>
//             course.courseTeacherId === selectedGroup.course_teacher_id &&
//             course.courseCode === selectedGroup.course_code &&
//             (user.user_id === course.courseTeacherId || course.studentIds.includes(user.user_id))
//         );

//         if (!canSendMessage) {
//             toast.error('You are not authorized to send messages in this group');
//             return;
//         }

//         setIsSending(true);
//         setSendNotice("Sending message...");

//         const tempId = Date.now();
//         const optimisticMessage = {
//             id: tempId,
//             sender_id: user.user_id,
//             sender_email: user.email,
//             sender_role: user.role,
//             sender_image: getImageSrc(user),
//             sender_name: `${user.first_name} ${user.last_name}`,
//             message_content: newMessage.trim(),
//             group_id: selectedGroup.id,
//             created_at: new Date().toISOString(),
//             read_by: [user.user_id],
//             isOptimistic: true,
//             sending: true
//         };

//         setOptimisticMessages(prev => [...prev, optimisticMessage]);
//         setNewMessage('');
//         setIsAutoScrollEnabled(true);

//         try {
//             const messageData = {
//                 sender_id: user.user_id,
//                 sender_email: user.email,
//                 sender_role: user.role,
//                 sender_image: getImageSrc(user),
//                 sender_name: `${user.first_name} ${user.last_name}`,
//                 message_content: optimisticMessage.message_content,
//                 group_id: selectedGroup.id,
//                 read_by: [user.user_id]
//             };

//             const res = await axiosSecure.post('/course-group-messages', messageData);

//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? { ...res.data, isOptimistic: false, sending: false }
//                         : msg
//                 )
//             );

//             setSendNotice("Message sent!");
//             setTimeout(() => setSendNotice(null), 1200);

//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
//             queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

//         } catch (error) {
//             console.error('Error sending message:', error);
//             toast.error('Failed to send message');

//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? { ...msg, failed: true, sending: false, error: error.message }
//                         : msg
//                 )
//             );

//             setSendNotice("Failed to send message");
//             setTimeout(() => setSendNotice(null), 2000);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             sendMessage();
//         }
//     };

//     // Handle group selection
//     const handleGroupSelect = (group) => {
//         setSelectedGroup(group);
//         setCurrentGroupId(group.cId);
//         setOptimisticMessages([]);
//         if (screenSize.isMobile) {
//             setIsSidebarOpen(false);
//         }
//         if (screenSize.isTablet) {
//             setIsTabletSidebarOpen(false);
//         }

//         if (user && allMessages && allMessages.length > 0) {
//             markAllMessagesAsRead(user.user_id, group, allMessages);
//         }
//     };

//     // Use the derived groups with last messages for filtering and display
//     const filteredGroups = groupsWithLastMessages.filter(group =>
//         group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     // Check if user has any courses
//     const hasCourses = courseGroup.length > 0;
//     const isLoading = groupsLoading || usersLoading || unreadCountsLoading;

//     // Updated visibility conditions
//     const isMobileOrTablet = screenSize.isMobile || screenSize.isTablet;
//     const shouldShowSidebar = (!selectedGroup && !screenSize.isTablet) ||
//         !isMobileOrTablet ||
//         (screenSize.isMobile && isSidebarOpen) ||
//         (screenSize.isTablet && isTabletSidebarOpen);
//     const shouldShowChatArea = !isMobileOrTablet ||
//         (screenSize.isMobile && (!isSidebarOpen || selectedGroup)) ||
//         (screenSize.isTablet && (!isTabletSidebarOpen || selectedGroup));

//     // Text constants
//     const text = "Select a Course Group";
//     const subtext = "Choose a course group from the sidebar to start chatting";
//     const textMessArea = selectedGroup ? `Welcome to ${selectedGroup.group_name}` : "Welcome to Courses Group";
//     const subtextMessArea = selectedGroup
//         ? user?.role === "teacher"
//             ? "This is your course group where you can communicate with your students. Start the conversation!"
//             : "This is your course group where you can communicate with your teacher and fellow students. Start the conversation!"
//         : "Select a course group to start chatting";
//     const textNoCourses = "No Course Groups Available";
//     const subtextNoCourses = "You don't have any courses assigned yet. Please contact your administrator or wait until you are assigned to courses.";

//     // Show skeleton loading first when component opens
//     if (showSkeleton) {
//         return (
//             <div>
//                 <Helmet>
//                     <title>Courses Group | Smart Mentoring System</title>
//                 </Helmet>

//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     {/* Skeleton content remains the same */}
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center">
//                             <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                             <div className="ml-3">
//                                 <div className="h-4 w-40 bg-gray-300 rounded animate-pulse mb-2"></div>
//                                 <div className="h-3 w-32 bg-gray-400 rounded animate-pulse"></div>
//                             </div>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
//                             <div className="w-[2.2rem] h-[2.2rem] rounded-full bg-gray-300 animate-pulse"></div>
//                             <div className="hidden md:block" ><Notification /></div>
//                             <button
//                                 onClick={() => window.history.back()}
//                                 className="p-1.5 rounded-full hover:bg-teal-700"
//                                 title='Go Back'
//                             >
//                                 <ArrowBigLeft />
//                             </button>
//                         </div>
//                     </div>
//                     <div className="flex-1 flex bg-white">
//                         {/* Sidebar Skeleton */}
//                         <div className={`${screenSize.isMobile || screenSize.isTablet ? 'w-full' : 'w-1/5'} border-r border-gray-200 bg-white flex flex-col`}>
//                             <div className="p-3 border-b border-gray-200">
//                                 <div className="h-10 bg-gray-300 rounded animate-pulse"></div>
//                                 <div className="w-20 h-6 bg-gray-300 rounded animate-pulse mt-3"></div>
//                             </div>
//                             <div className="flex-1 p-3 overflow-hidden">
//                                 {[...Array(8)].map((_, i) => (
//                                     <div key={`sidebar-skeleton-${i}`} className="flex items-center p-3 mb-2 bg-gray-100 rounded-lg animate-pulse">
//                                         <div className="w-11 h-11 rounded-full bg-gray-300 mr-3"></div>
//                                         <div className="flex-1">
//                                             <div className="h-8 bg-gray-300 rounded"></div>
//                                         </div>
//                                     </div>
//                                 ))}
//                             </div>
//                         </div>
//                         {/* Chat Area Skeleton */}
//                         <div className={`${isMobileOrTablet ? 'hidden' : 'flex'} flex-1 flex-col bg-gray-50`}>
//                             <div className="flex items-center gap-3 p-3 border-b border-gray-200 bg-white">
//                                 <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                                 <div className="h-10 bg-gray-300 rounded w-1/4 animate-pulse"></div>
//                             </div>
//                             <div className="flex-1 overflow-hidden px-3">
//                                 {[...Array(3)].map((_, i) => (
//                                     <MessageSkeleton key={`message-skeleton-${i}`} isIncoming={i % 2 === 0} />
//                                 ))}
//                             </div>
//                             <div className="flex gap-2 p-3 border-t border-gray-200">
//                                 <div className="w-full h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                                 <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         );
//     }

//     // Show no courses assigned message
//     if (!hasCourses && !isLoading) {
//         return (
//             <div>
//                 <Helmet>
//                     <title>Courses Group | Smart Mentoring System</title>
//                 </Helmet>

//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center gap-3">
//                             <MdGroups className="text-4xl" />
//                             <h3 className="text-lg font-semibold">Courses Group</h3>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
//                             <img
//                                 src={profileImage}
//                                 alt={profileInitials}
//                                 className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2"
//                                 onError={(e) => {
//                                     e.target.onerror = null;
//                                     e.target.src = avatar;
//                                 }}
//                                 title={`${user?.first_name}`}
//                             />
//                             <Notification />
//                             <button
//                                 onClick={() => window.history.back()}
//                                 className="p-1.5 rounded-full hover:bg-teal-700"
//                                 title='Go Back'
//                             >
//                                 <ArrowBigLeft />
//                             </button>
//                         </div>
//                     </div>
//                     <div className="flex-1 flex items-center justify-center bg-[#f8f8f8] p-6">
//                         <motion.div
//                             initial={{ opacity: 0, y: 20 }}
//                             animate={{ opacity: 1, y: 0 }}
//                             className="text-center"
//                         >
//                             <div className="w-16 h-16 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-4">
//                                 <MdGroups className="text-4xl" />
//                             </div>
//                             <motion.div>
//                                 <h3 className="text-lg md:text-2xl font-medium mb-2">
//                                     {textNoCourses.split("").map((char, i) => (
//                                         <motion.span
//                                             key={`no-courses-char-${i}`}
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             transition={{ duration: 0.1, delay: i * 0.05 }}
//                                         >
//                                             {char}
//                                         </motion.span>
//                                     ))}
//                                 </h3>
//                                 <p className="max-w-md">
//                                     {subtextNoCourses.split("").map((char, i) => (
//                                         <motion.span
//                                             key={`no-courses-subtext-char-${i}`}
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
//                                         >
//                                             {char}
//                                         </motion.span>
//                                     ))}
//                                 </p>
//                             </motion.div>
//                         </motion.div>
//                     </div>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div>
//             <Helmet>
//                 <title>Courses Group | Smart Mentoring System</title>
//             </Helmet>

//             {/* Show send popup */}
//             <AnimatePresence>
//                 {sendNotice && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         exit={{ opacity: 0, y: -10 }}
//                         className="fixed top-32 left-36 transform md:top-20 md:left-1/2 md:-translate-x-1/2 bg-gradient-to-b from-teal-800 to-gray-950 text-sm text-white p-2 rounded shadow-lg z-50"
//                     >
//                         {sendNotice}
//                     </motion.div>
//                 )}
//             </AnimatePresence>

//             <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden bg-white">
//                 {/* Main header */}
//                 <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
//                     <div className="flex items-center">
//                         {/* <Link
//                             to={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
//                             className="hover:text-teal-300 transition-colors"
//                             title={user?.role === 'teacher' ? "Back to Advisor Access" : "Dashboard"}
//                         >
//                             <MdGroups className="text-4xl mr-3" />
//                         </Link> */}
//                         <MdGroups className="text-4xl mr-3" />

//                         <div>
//                             <h3 className="font-semibold">Courses Group</h3>
//                             <p className="text-xs">
//                                 {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
//                             </p>
//                         </div>
//                     </div>
//                     <div className='flex justify-between items-center gap-2'>
//                         <img
//                             src={profileImage}
//                             alt={profileInitials}
//                             className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2"
//                             onError={(e) => {
//                                 e.target.onerror = null;
//                                 e.target.src = avatar;
//                             }}
//                             title={`${user?.first_name}`}
//                         />
//                         <div className="hidden md:block" ><Notification /></div>
//                         <button
//                             onClick={() => window.history.back()}
//                             className="p-1.5 rounded-full hover:bg-teal-700"
//                             title='Go Back'
//                         >
//                             <ArrowBigLeft />
//                         </button>
//                     </div>
//                 </div>

//                 <div className="flex-1 flex min-h-0 relative">
//                     {/* Overlay for mobile/tablet sidebar */}
//                     {(isSidebarOpen || isTabletSidebarOpen) && isMobileOrTablet && (
//                         <motion.div
//                             initial={{ opacity: 0 }}
//                             animate={{ opacity: 1 }}
//                             exit={{ opacity: 0 }}
//                             className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
//                             onClick={() => {
//                                 if (screenSize.isMobile) setIsSidebarOpen(false);
//                                 if (screenSize.isTablet) setIsTabletSidebarOpen(false);
//                             }}
//                         />
//                     )}

//                     {/* Sidebar */}
//                     <AnimatePresence mode="wait">
//                         {shouldShowSidebar && (
//                             <motion.div
//                                 key="sidebar"
//                                 ref={sidebarRef}
//                                 className={`flex flex-col bg-white lg:bg-none customized-shadow ${isMobileOrTablet
//                                     ? 'fixed inset-y-0 left-0 z-50 w-80 shadow-xl'
//                                     : 'w-1/5'
//                                     }`}
//                                 initial={isMobileOrTablet ? { x: -320, opacity: 0 } : { opacity: 0 }}
//                                 animate={isMobileOrTablet ? { x: 0, opacity: 1 } : { opacity: 1 }}
//                                 exit={isMobileOrTablet ? { x: -320, opacity: 0 } : { opacity: 0 }}
//                                 transition={{ duration: 0.3 }}
//                             >
//                                 {/* Mobile/Tablet sidebar header */}
//                                 {isMobileOrTablet && (
//                                     <div className="flex items-center justify-between p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white">
//                                         <div className='drop-shadow'>
//                                             <h3 className="font-semibold">Courses Groups</h3>
//                                             <p className="text-xs">
//                                                 {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
//                                             </p>
//                                         </div>
//                                         <button
//                                             onClick={() => {
//                                                 if (screenSize.isMobile) setIsSidebarOpen(false);
//                                                 if (screenSize.isTablet) setIsTabletSidebarOpen(false);
//                                             }}
//                                             className="rounded-full hover:bg-teal-900 hidden lg:hidden md:block"
//                                             title='Collapse menu'
//                                         >
//                                             <PanelLeftClose />
//                                         </button>
//                                         <div className="block md:hidden" ><Notification /></div>
//                                     </div>
//                                 )}

//                                 {/* Search Bar */}
//                                 <div className="p-3 border-b border-gray-300 shadow-md flex-shrink-0">
//                                     <div className="relative">
//                                         <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
//                                         <input
//                                             type="text"
//                                             placeholder="Search course groups..."
//                                             className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
//                                             value={searchTerm}
//                                             onChange={(e) => setSearchTerm(e.target.value)}
//                                         />
//                                     </div>

//                                     <h1 className='mt-3 font-semibold'>My Course Groups</h1>
//                                 </div>

//                                 {/* Groups List */}
//                                 <div className="flex-1 overflow-y-auto min-h-0">
//                                     {filteredGroups.length === 0 ? (
//                                         <div className="flex flex-col items-center justify-center h-full p-6 text-center">
//                                             <MdGroups className="text-4xl text-gray-700" />
//                                             <p>
//                                                 {isLoading ? 'Loading course groups...' : 'No course groups found'}
//                                             </p>
//                                         </div>
//                                     ) : (
//                                         <div className="p-2">
//                                             {filteredGroups.map((group) => {
//                                                 const unreadCount = group.unread_count;
//                                                 const lastMessage = group.display_last_message;
//                                                 const isOwnMessage = lastMessage && lastMessage.sender_id === user?.user_id;

//                                                 const getSenderDisplayName = (message) => {
//                                                     if (!message) return '';
//                                                     if (message.sender_id === user?.user_id) {
//                                                         return 'You';
//                                                     }
//                                                     return message.sender_name || 'User';
//                                                 };

//                                                 return (
//                                                     <motion.div
//                                                         key={`group-${group.cId}`}
//                                                         className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.cId === group.cId
//                                                             ? 'bg-teal-50 border border-teal-300 customized-shadow'
//                                                             : 'hover:bg-teal-50'
//                                                             }`}
//                                                         onClick={() => handleGroupSelect(group)}
//                                                     >
//                                                         <motion.div className="relative flex items-center justify-between w-full min-w-0">
//                                                             <div className="flex items-center w-full min-w-0">
//                                                                 <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
//                                                                     <FaUserFriends
//                                                                         className={`text-2xl ${selectedGroup?.cId === group.cId
//                                                                             ? 'text-teal-600'
//                                                                             : 'none'
//                                                                             }`}
//                                                                     />
//                                                                 </div>
//                                                                 <div className="flex-1 min-w-0 overflow-hidden">
//                                                                     <div className='flex justify-between items-center gap-2'>
//                                                                         <h4 className="font-semibold truncate">
//                                                                             {group.group_name}
//                                                                         </h4>

//                                                                         {lastMessage && (
//                                                                             <div className="text-xs font-medium">
//                                                                                 {isToday(new Date(lastMessage.created_at))
//                                                                                     ? format(new Date(lastMessage.created_at), 'h:mm a')
//                                                                                     : format(new Date(lastMessage.created_at), 'dd/MM/yyyy')}
//                                                                             </div>
//                                                                         )}
//                                                                     </div>

//                                                                     <div className="flex items-center text-sm truncate">
//                                                                         {lastMessage ? (
//                                                                             <>
//                                                                                 {isOwnMessage && (
//                                                                                     <span className="font-medium flex-shrink-0">
//                                                                                         You <span className='-ml-1 mr-1 font-bold'>:</span>
//                                                                                     </span>
//                                                                                 )}

//                                                                                 {!isOwnMessage && lastMessage.sender_name && (
//                                                                                     <span className="flex-shrink-0">
//                                                                                         {getSenderDisplayName(lastMessage)} <span className='-ml-1 mr-1 font-bold'>:</span>
//                                                                                     </span>
//                                                                                 )}

//                                                                                 <span className="font-medium truncate">
//                                                                                     {lastMessage.message_content || 'No message content'}
//                                                                                 </span>
//                                                                             </>
//                                                                         ) : (
//                                                                             <span>
//                                                                                 No messages yet
//                                                                             </span>
//                                                                         )}
//                                                                     </div>
//                                                                 </div>
//                                                             </div>

//                                                             {unreadCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md"
//                                                                 >
//                                                                     {unreadCount > 9 ? "9+" : unreadCount}
//                                                                 </motion.span>
//                                                             )}
//                                                         </motion.div>
//                                                     </motion.div>
//                                                 );
//                                             })}
//                                         </div>
//                                     )}
//                                 </div>
//                             </motion.div>
//                         )}
//                     </AnimatePresence>

//                     {/* Chat Area */}
//                     <AnimatePresence mode="wait">
//                         {shouldShowChatArea && (
//                             <motion.div
//                                 key="chat-area"
//                                 className={`flex-1 flex flex-col`}
//                                 initial={{ opacity: 0, x: 0 }}
//                                 animate={{ opacity: 1, x: 0 }}
//                                 exit={{ opacity: 0, x: 20 }}
//                                 transition={{ duration: 0.3 }}
//                             >
//                                 {selectedGroup ? (
//                                     <>
//                                         {/* Chat Header */}
//                                         <div className="p-3 border-b border-gray-300 flex items-center justify-between shadow-md flex-shrink-0">
//                                             <div className="flex items-center">
//                                                 <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3">
//                                                     <FaUserFriends className="text-2xl text-teal-600" />
//                                                 </div>
//                                                 <div>
//                                                     <h3 className="font-semibold">
//                                                         {selectedGroup?.group_name || "Course Group"}
//                                                     </h3>
//                                                     <p className="text-xs font-medium">
//                                                         {user?.role === "teacher"
//                                                             ? `${groupMembers.length} members • Your Course Group`
//                                                             : "Your course group"}
//                                                     </p>
//                                                 </div>
//                                             </div>
//                                             <div>
//                                                 {isMobileOrTablet && (
//                                                     <button
//                                                         onClick={() => {
//                                                             if (screenSize.isMobile) setIsSidebarOpen(true);
//                                                             if (screenSize.isTablet) setIsTabletSidebarOpen(true);
//                                                         }}
//                                                         className="p-2 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
//                                                         title='Open menu'
//                                                     >
//                                                         <PanelLeftOpen className="text-3xl" />
//                                                     </button>
//                                                 )}
//                                             </div>
//                                         </div>

//                                         {/* Messages Area with proper scrolling */}
//                                         <motion.div
//                                             ref={messagesContainerRef}
//                                             onScroll={handleMessagesScroll}
//                                             className="flex-1 overflow-y-auto min-h-0 px-3"
//                                             style={{
//                                                 height: isMobileOrTablet ? 'calc(100vh - 180px)' : 'auto'
//                                             }}
//                                         >
//                                             {messagesLoading && allMessages.length === 0 ? (
//                                                 <div className="space-y-4">
//                                                     {[...Array(3)].map((_, i) => (
//                                                         <MessageSkeleton key={`loading-skeleton-${i}`} isIncoming={i % 2 === 0} />
//                                                     ))}
//                                                 </div>
//                                             ) : groupedMessages && groupedMessages.length > 0 ? (
//                                                 <AnimatePresence>
//                                                     <div>
//                                                         {groupedMessages.map((item, groupIndex) => {
//                                                             if (item.type === 'date') {
//                                                                 return (
//                                                                     <div
//                                                                         key={`date-${item.id}-${groupIndex}`}
//                                                                         className="w-[8.4rem] mx-auto flex justify-center my-4"
//                                                                         onMouseEnter={() => setHoveredDate(item.id)}
//                                                                         onMouseLeave={() => setHoveredDate(null)}
//                                                                     >
//                                                                         <motion.div
//                                                                             initial={{ y: 20, opacity: 0 }}
//                                                                             animate={{ y: 0, opacity: 1 }}
//                                                                             transition={{ delay: 0.05 }}
//                                                                         >
//                                                                             <div
//                                                                                 className={`bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300`}
//                                                                                 style={hoveredDate === item.id
//                                                                                     ? { boxShadow: hoveredDate ? '0 2px 6px rgba(0,0,0,0.50)' : 'none' }
//                                                                                     : {}
//                                                                                 }
//                                                                             >
//                                                                                 {item.dateString}
//                                                                             </div>
//                                                                         </motion.div>
//                                                                     </div>
//                                                                 );
//                                                             } else if (item.type === 'message-group') {
//                                                                 const isCurrentUser = item.sender_id === user.user_id;
//                                                                 const showAvatar = !isCurrentUser;

//                                                                 return (
//                                                                     <motion.div
//                                                                         key={`message-group-${groupIndex}-${item.sender_id}`}
//                                                                         initial={{ y: 20, opacity: 0 }}
//                                                                         animate={{ y: 0, opacity: 1 }}
//                                                                         transition={{ delay: 0.05 }}
//                                                                         className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
//                                                                             } mx-auto mb-2 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
//                                                                     >
//                                                                         {showAvatar && (
//                                                                             <div className="flex flex-col items-center gap-1 flex-shrink-0">
//                                                                                 <img
//                                                                                     src={item.sender_image || getImageSrc({ user_id: item.sender_id })}
//                                                                                     alt={item.sender_name}
//                                                                                     className="w-8 h-8 rounded-full object-cover border-2 border-gray-300"
//                                                                                     onError={(e) => {
//                                                                                         e.target.src = getImageSrc({ user_id: item.sender_id });
//                                                                                     }}
//                                                                                 />
//                                                                             </div>
//                                                                         )}

//                                                                         {isCurrentUser && <div className="w-8 flex-shrink-0" />}

//                                                                         <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
//                                                                             {item.messages.map((message, messageIndex) => {
//                                                                                 const isOptimistic = message.isOptimistic;
//                                                                                 const isHovered = hoveredDate === message.dateGroupId;
//                                                                                 const messageStatus = getMessageStatus(message, user.user_id);
//                                                                                 const isFirstInGroup = messageIndex === 0;
//                                                                                 const isLastInGroup = messageIndex === item.messages.length - 1;

//                                                                                 // Show timestamp only for the last message in the group
//                                                                                 const showTimestamp = isLastInGroup;

//                                                                                 return (
//                                                                                     <motion.div
//                                                                                         key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
//                                                                                         className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                                                         onViewportEnter={() => {
//                                                                                             const readByArray = safeParseReadBy(message.read_by);
//                                                                                             const userIdStr = user.user_id.toString();
//                                                                                             const readByStrings = readByArray.map(id => id.toString());
//                                                                                             const isUnread = !isCurrentUser && !readByStrings.includes(userIdStr);
//                                                                                             if (isUnread && !isOptimistic) {
//                                                                                                 markMessagesAsRead([message.id]);
//                                                                                             }
//                                                                                         }}
//                                                                                     >
//                                                                                         <motion.div
//                                                                                             className={`p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
//                                                                                                 ? isOptimistic
//                                                                                                     ? 'bg-gray-200 rounded-br-none'
//                                                                                                     : 'bg-gray-100 border rounded-br-none'
//                                                                                                 : isOptimistic
//                                                                                                     ? 'bg-gray-100 rounded-tl-none border border-gray-200'
//                                                                                                     : 'bg-white rounded-tl-none border border-gray-200'
//                                                                                                 } ${message.failed ? 'border border-red-300' : ''}`}
//                                                                                             style={{
//                                                                                                 boxShadow: isHovered
//                                                                                                     ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                                                     : '0 1px 1px rgba(0,0,0,0.25)'
//                                                                                             }}
//                                                                                         >
//                                                                                             {!isCurrentUser && isFirstInGroup && (
//                                                                                                 <span className="font-medium text-xs text-teal-700 block">
//                                                                                                     {message.sender_name}
//                                                                                                 </span>
//                                                                                             )}

//                                                                                             <p className="text-sm whitespace-pre-wrap break-words">
//                                                                                                 <span className='font-semibold'>{message.message_content}</span>
//                                                                                                 {message.failed && (
//                                                                                                     <span className="text-red-500 text-xs ml-1"> (failed)</span>
//                                                                                                 )}
//                                                                                             </p>

//                                                                                             {/* Show timestamp and status only for the last message in the group */}
//                                                                                             {showTimestamp && (
//                                                                                                 <div className="flex justify-end items-center mt-1 gap-2">
//                                                                                                     <p className="text-[11px] font-medium">
//                                                                                                         {format(new Date(message.created_at), 'h:mm a')}
//                                                                                                     </p>

//                                                                                                     {isCurrentUser && (
//                                                                                                         <div className="flex items-center gap-1">
//                                                                                                             {message.sending && (
//                                                                                                                 <span className="text-[10px]">(sending...)</span>
//                                                                                                             )}

//                                                                                                             {message.failed && (
//                                                                                                                 <span className="text-[10px] text-red-500">(failed)</span>
//                                                                                                             )}

//                                                                                                             {!message.sending && !message.failed && (
//                                                                                                                 <>
//                                                                                                                     {messageStatus === 'sent' && (
//                                                                                                                         <PiCheckBold className="text-gray-600 text-sm -ml-1" />
//                                                                                                                     )}

//                                                                                                                     {messageStatus === 'delivered' && (
//                                                                                                                         <span className="text-[10px] font-medium">
//                                                                                                                             Seen by {safeParseReadBy(message.read_by).length - 1}
//                                                                                                                         </span>
//                                                                                                                     )}

//                                                                                                                     {messageStatus === 'seen' && (
//                                                                                                                         <div className="flex items-center">
//                                                                                                                             <PiChecksBold className="text-green-600 -ml-1" />
//                                                                                                                         </div>
//                                                                                                                     )}
//                                                                                                                 </>
//                                                                                                             )}
//                                                                                                         </div>
//                                                                                                     )}
//                                                                                                 </div>
//                                                                                             )}
//                                                                                         </motion.div>
//                                                                                     </motion.div>
//                                                                                 );
//                                                                             })}
//                                                                         </div>
//                                                                     </motion.div>
//                                                                 );
//                                                             }
//                                                             return null;
//                                                         })}
//                                                     </div>
//                                                 </AnimatePresence>
//                                             ) : (
//                                                 <motion.div
//                                                     initial={{ opacity: 0 }}
//                                                     animate={{ opacity: 1 }}
//                                                     className="flex flex-col items-center justify-center h-full text-center p-6 drop-shadow"
//                                                 >
//                                                     <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4 drop-shadow">
//                                                         <FaUserFriends className="text-3xl text-teal-700" />
//                                                     </div>
//                                                     <motion.div>
//                                                         <h3 className="text-lg md:text-xl font-medium mb-2">
//                                                             {textMessArea.split("").map((char, i) => (
//                                                                 <motion.span
//                                                                     key={`welcome-char-${i}`}
//                                                                     initial={{ opacity: 0 }}
//                                                                     animate={{ opacity: 1 }}
//                                                                     // transition={{ duration: 0.1, delay: i * 0.05 }}
//                                                                 >
//                                                                     {char}
//                                                                 </motion.span>
//                                                             ))}
//                                                         </h3>
//                                                         <p className="max-w-lg mx-auto">
//                                                             {subtextMessArea.split("").map((char, i) => (
//                                                                 <motion.span
//                                                                     key={`welcome-subtext-char-${i}`}
//                                                                     initial={{ opacity: 0 }}
//                                                                     animate={{ opacity: 1 }}
//                                                                     // transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
//                                                                 >
//                                                                     {char}
//                                                                 </motion.span>
//                                                             ))}
//                                                         </p>
//                                                     </motion.div>
//                                                 </motion.div>
//                                             )}
//                                             <div ref={messagesEndRef} />
//                                         </motion.div>

//                                         {/* Message Input */}
//                                         <motion.div
//                                             initial={{ y: 20, opacity: 0 }}
//                                             animate={{ y: 0, opacity: 1 }}
//                                             className="p-3 border-t border-gray-300 shadow-inner flex-shrink-0"
//                                         >
//                                             <form onSubmit={sendMessage} className="flex items-center gap-2">
//                                                 <div className="flex-1 relative">
//                                                     <input
//                                                         type="text"
//                                                         placeholder="Type your message..."
//                                                         className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-500"
//                                                         value={newMessage}
//                                                         onChange={(e) => setNewMessage(e.target.value)}
//                                                         onKeyPress={handleKeyPress}
//                                                         disabled={!selectedGroup}
//                                                     />
//                                                 </div>
//                                                 <motion.button
//                                                     type="submit"
//                                                     disabled={!newMessage.trim() || isSending || !selectedGroup}
//                                                     whileHover={{ scale: 1.05 }}
//                                                     whileTap={{ scale: 0.95 }}
//                                                     className={`p-2.5 rounded-full ${newMessage.trim() && !isSending && selectedGroup
//                                                         ? 'bg-gradient-to-b from-teal-800 to-gray-950 text-white hover:bg-gradient-to-br'
//                                                         : 'bg-gray-300 text-gray-500 cursor-not-allowed'
//                                                         } transition-colors shadow-md`}
//                                                 >
//                                                     {isSending ? (
//                                                         <motion.div
//                                                             animate={{ rotate: 360 }}
//                                                             transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                                                             className="h-5 w-5 border-2 border-white border-t-transparent rounded-full"
//                                                         />
//                                                     ) : (
//                                                         <IoIosSend className="w-5 h-5" />
//                                                     )}
//                                                 </motion.button>
//                                             </form>
//                                         </motion.div>
//                                     </>
//                                 ) : (
//                                     <div className="flex-1 flex items-center justify-center">
//                                         <div className="text-center drop-shadow-md">
//                                             <span className='hidden md:block'>
//                                                 <div className="bg-teal-100 w-14 h-14 mx-auto flex items-center justify-center rounded-full mb-2 drop-shadow">
//                                                     <MdGroups className="text-4xl" />
//                                                 </div>
//                                             </span>
//                                             <motion.div
//                                                 className='hidden md:block'
//                                             >
//                                                 <h3 className="text-xl font-medium mb-1">
//                                                     {text.split("").map((char, i) => (
//                                                         <motion.span
//                                                             key={`select-group-char-${i}`}
//                                                             initial={{ opacity: 0 }}
//                                                             animate={{ opacity: 1 }}
//                                                             transition={{ duration: 0.1, delay: i * 0.05 }}
//                                                         >
//                                                             {char}
//                                                         </motion.span>
//                                                     ))}
//                                                 </h3>
//                                                 <p className="md:mb-2 lg:mb-0">
//                                                     {subtext.split("").map((char, i) => (
//                                                         <motion.span
//                                                             key={`select-group-subtext-char-${i}`}
//                                                             initial={{ opacity: 0 }}
//                                                             animate={{ opacity: 1 }}
//                                                             transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
//                                                         >
//                                                             {char}
//                                                         </motion.span>
//                                                     ))}
//                                                 </p>
//                                             </motion.div>
//                                             {screenSize.isTablet && !selectedGroup && (
//                                                 <button
//                                                     onClick={() => setIsTabletSidebarOpen(true)}
//                                                     type="button"
//                                                     className="mt-5 text-white bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br focus:ring-0 font-semibold rounded-lg text-sm px-5 py-2.5 text-center"
//                                                 >
//                                                     Open Group List
//                                                 </button>
//                                             )}
//                                         </div>
//                                     </div>
//                                 )}
//                             </motion.div>
//                         )}
//                     </AnimatePresence>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default CoursesGroup;











// import { useState, useRef, useEffect, useCallback } from 'react';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import { Helmet } from 'react-helmet-async';
// import { motion, AnimatePresence } from "framer-motion";
// import { FaUserFriends, FaSearch } from "react-icons/fa";
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import { IoIosSend } from 'react-icons/io';
// import { MdGroups } from 'react-icons/md';
// import { format, isToday } from "date-fns";
// import { toast } from 'react-hot-toast';
// import { ArrowBigLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
// import avatar from "../../assets/Users/default-avatar.jpg";
// import { Link } from 'react-router-dom';
// import useAuth from '../../Hooks/useAuth';
// import useAxiosSecure from '../../Hooks/useAxiosSecure';
// import useDataFetch from '../../Hooks/useDataFetch';
// import Notification from '../../Shared/Notification/Notification';
// import MessageSkeleton from '../../Components/ComComponents/OpenDiscussion/MessageSkeleton';
// import courseLoad from '../../data/courseLoad.json';

// // Debounce utility function
// const debounce = (func, wait) => {
//     let timeout;
//     return function executedFunction(...args) {
//         const later = () => {
//             clearTimeout(timeout);
//             func(...args);
//         };
//         clearTimeout(timeout);
//         timeout = setTimeout(later, wait);
//     };
// };

// // Enhanced error handling with retry logic
// const queryFnWithRetry = async (apiCall, maxRetries = 2) => {
//     for (let attempt = 0; attempt <= maxRetries; attempt++) {
//         try {
//             return await apiCall();
//         } catch (error) {
//             if (error.code === 'ERR_NETWORK' && attempt < maxRetries) {
//                 console.log(`Retrying API call, attempt ${attempt + 1}`);
//                 await new Promise(resolve =>
//                     setTimeout(resolve, Math.pow(2, attempt) * 1000)
//                 );
//                 continue;
//             }
//             throw error;
//         }
//     }
// };

// // Function to group consecutive messages from the same user
// const groupConsecutiveMessages = (messages) => {
//     if (!messages || messages.length === 0) return [];

//     const grouped = [];
//     let currentGroup = [];

//     messages.forEach((message, index) => {
//         if (message.type === 'date') {
//             if (currentGroup.length > 0) {
//                 grouped.push({
//                     type: 'message-group',
//                     messages: currentGroup,
//                     sender_id: currentGroup[0].sender_id,
//                     sender_name: currentGroup[0].sender_name,
//                     sender_image: currentGroup[0].sender_image
//                 });
//                 currentGroup = [];
//             }
//             grouped.push(message);
//         } else {
//             const isSameSender = currentGroup.length > 0 &&
//                 currentGroup[currentGroup.length - 1].sender_id === message.sender_id;

//             const previousMessage = currentGroup[currentGroup.length - 1];
//             const timeGap = previousMessage ?
//                 (new Date(message.created_at) - new Date(previousMessage.created_at)) / (1000 * 60) :
//                 Infinity;

//             const shouldStartNewGroup = !isSameSender || timeGap > 5;

//             if (shouldStartNewGroup && currentGroup.length > 0) {
//                 grouped.push({
//                     type: 'message-group',
//                     messages: currentGroup,
//                     sender_id: currentGroup[0].sender_id,
//                     sender_name: currentGroup[0].sender_name,
//                     sender_image: currentGroup[0].sender_image
//                 });
//                 currentGroup = [];
//             }

//             currentGroup.push(message);
//         }
//     });

//     if (currentGroup.length > 0) {
//         grouped.push({
//             type: 'message-group',
//             messages: currentGroup,
//             sender_id: currentGroup[0].sender_id,
//             sender_name: currentGroup[0].sender_name,
//             sender_image: currentGroup[0].sender_image
//         });
//     }

//     return grouped;
// };

// const CoursesGroup = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const { profileImage, profileInitials } = useDataFetch();
//     const queryClient = useQueryClient();
//     const messagesEndRef = useRef(null);
//     const messagesContainerRef = useRef(null);
//     const sidebarRef = useRef(null);

//     // State
//     const [newMessage, setNewMessage] = useState('');
//     const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [currentGroupId, setCurrentGroupId] = useState(null);
//     const [optimisticMessages, setOptimisticMessages] = useState([]);
//     const [sendNotice, setSendNotice] = useState(null);
//     const [hasShownNoMentorToast, setHasShownNoMentorToast] = useState(false);
//     const [searchTerm, setSearchTerm] = useState('');
//     const [screenSize, setScreenSize] = useState({
//         isMobile: window.innerWidth < 768,
//         isTablet: window.innerWidth >= 768 && window.innerWidth < 1024,
//         isDesktop: window.innerWidth >= 1024
//     });
//     const [selectedGroup, setSelectedGroup] = useState(null);
//     const [isTransitioning, setIsTransitioning] = useState(false);

//     // New state for hover effects
//     const [hoveredDate, setHoveredDate] = useState(null);

//     // New state for mobile/tablet sidebar
//     const [isSidebarOpen, setIsSidebarOpen] = useState(false);
//     const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);

//     // Skeleton loading state
//     const [showSkeleton, setShowSkeleton] = useState(true);
//     const [hasDataLoaded, setHasDataLoaded] = useState(false);

//     // State for tracking read status
//     const [readStatus, setReadStatus] = useState({});

//     // Fetch all users
//     const { data: allUsers = [], isLoading: usersLoading } = useQuery({
//         queryKey: ['all-users'],
//         queryFn: async () => {
//             try {
//                 const response = await axiosSecure.get('/users');
//                 return response.data;
//             } catch (error) {
//                 console.error('Error fetching users:', error);
//                 toast.error('Error fetching users data');
//                 return [];
//             }
//         },
//         staleTime: 5 * 60 * 1000,
//     });

//     // Helper function to parse read_by field
//     const parseReadBy = (readBy) => {
//         if (Array.isArray(readBy)) return readBy;
//         if (typeof readBy === 'string') {
//             const clean = readBy.replace(/[{}]/g, '');
//             return clean.split(',').filter(Boolean);
//         }
//         return [];
//     };

//     // Safe message parser with error handling
//     const safeParseReadBy = (readBy) => {
//         try {
//             return parseReadBy(readBy);
//         } catch (error) {
//             console.error('Error parsing read_by:', error, readBy);
//             return [];
//         }
//     };

//     // Helper function to get user avatar
//     const getImageSrc = (userItem) => {
//         if (userItem?.image_data && userItem?.image_mimetype) {
//             return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//         }
//         const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
//     };

//     // Format date for grouping
//     const formatMessageGroupDate = (dateString) => {
//         const date = new Date(dateString);
//         const today = new Date();
//         today.setHours(0, 0, 0, 0);

//         const yesterday = new Date(today);
//         yesterday.setDate(yesterday.getDate() - 1);

//         const messageDate = new Date(date);
//         messageDate.setHours(0, 0, 0, 0);

//         if (messageDate.getTime() === today.getTime()) return 'Today';
//         if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

//         return messageDate.toLocaleDateString('en-US', {
//             weekday: 'long',
//             month: 'short',
//             day: 'numeric',
//             year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
//         });
//     };

//     // Group messages by date
//     const groupMessagesByDate = (messages) => {
//         if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };
//         const grouped = [];
//         let currentDate = null;
//         let currentDateId = null;
//         const dateMessageMap = {};

//         messages.forEach((message) => {
//             const messageDate = formatMessageGroupDate(message.created_at);

//             if (messageDate !== currentDate) {
//                 currentDateId = `date-${messageDate}-${message.id}`;
//                 grouped.push({
//                     type: 'date',
//                     date: message.created_at,
//                     id: currentDateId,
//                     dateString: messageDate
//                 });
//                 currentDate = messageDate;

//                 dateMessageMap[currentDateId] = [];
//             }

//             const messageWithGroup = {
//                 ...message,
//                 type: 'message',
//                 dateGroupId: currentDateId
//             };

//             grouped.push(messageWithGroup);
//             dateMessageMap[currentDateId].push(messageWithGroup.id);
//         });

//         return { grouped, dateMessageMap };
//     };

//     // Get course groups for the current user
//     const { data: courseGroup = [], isLoading: groupsLoading } = useQuery({
//         queryKey: ['course-groups', user?.user_id, user?.role, allUsers],
//         queryFn: async () => {
//             if (!user || allUsers.length === 0) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     // Get user's courses from courseLoad.json
//                     const userCourses = getUserCourses();

//                     if (userCourses.length === 0) {
//                         return [];
//                     }

//                     const groupsWithDetails = [];

//                     for (const course of userCourses) {
//                         let targetTeacherId = course.courseTeacherId;
//                         let courseCode = course.courseCode;

//                         try {
//                             // Use the new endpoint that includes course_code
//                             const groupRes = await axiosSecure.get(`/course-group/${targetTeacherId}/${courseCode}`);

//                             if (groupRes.data) {
//                                 const group = {
//                                     ...groupRes.data,
//                                     cId: course.cId,
//                                     group_name: course.group_name,
//                                     course_code: course.courseCode,
//                                     course_title: course.courseTitle,
//                                     course_teacher_id: course.courseTeacherId,
//                                     role: course.role,
//                                     teacher: course.teacher
//                                 };

//                                 if (course.student) {
//                                     group.student = course.student;
//                                 }

//                                 // Get students for this course from allUsers based on studentIds
//                                 const courseStudents = allUsers.filter(u =>
//                                     course.studentIds.includes(u.user_id) && u.role === 'student'
//                                 );
//                                 group.members = [...courseStudents, course.teacher];

//                                 // Fetch last message
//                                 try {
//                                     const messagesRes = await axiosSecure.get(`/course-group-messages/${group.id}?limit=10&sort=created_at&order=desc`);
//                                     if (messagesRes.data && messagesRes.data.length > 0) {
//                                         const messages = messagesRes.data;
//                                         const sortedMessages = messages.sort((a, b) =>
//                                             new Date(b.created_at) - new Date(a.created_at)
//                                         );
//                                         group.last_message = sortedMessages[0];
//                                     } else {
//                                         group.last_message = null;
//                                     }
//                                 } catch (error) {
//                                     console.error('Error fetching last message for group', group.id, ':', error);
//                                     group.last_message = null;
//                                 }

//                                 groupsWithDetails.push(group);
//                             }
//                         } catch (error) {
//                             console.error(`Error creating/fetching group for ${course.courseCode}:`, error);
//                         }
//                     }

//                     return groupsWithDetails;
//                 });
//             } catch (error) {
//                 console.error('Error fetching course groups:', error);
//                 toast.error('Error fetching course groups');
//                 return [];
//             }
//         },
//         enabled: !!user && allUsers.length > 0,
//         retry: 1,
//         staleTime: 30000,
//     });

//     // Update the getUserCourses function to be more robust
//     const getUserCourses = useCallback(() => {
//         if (!user || allUsers.length === 0) return [];

//         const userCourses = [];
//         const seenCourses = new Set();

//         courseLoad.forEach(course => {
//             const courseKey = `${course.courseCode}-${course.courseTeacherId}`;

//             if (seenCourses.has(courseKey)) return;
//             seenCourses.add(courseKey);

//             // Check if user is the course teacher
//             if (user.user_id === course.courseTeacherId) {
//                 const teacherData = allUsers.find(u => u.user_id === course.courseTeacherId && u.role === 'teacher');
//                 userCourses.push({
//                     ...course,
//                     cId: course.cId,
//                     group_name: `${course.courseCode} - ${course.courseTitle}`,
//                     role: 'teacher',
//                     teacher: teacherData || {
//                         user_id: course.courseTeacherId,
//                         first_name: course.tIni || 'Teacher',
//                         last_name: '',
//                         email: course.courseTeacherEmail,
//                         role: 'teacher'
//                     }
//                 });
//             }
//             // Check if user is a student in this course
//             else if (course.studentIds && course.studentIds.includes(user.user_id)) {
//                 const studentData = allUsers.find(u => u.user_id === user.user_id && u.role === 'student');
//                 if (studentData) {
//                     const teacherData = allUsers.find(u => u.user_id === course.courseTeacherId && u.role === 'teacher');
//                     userCourses.push({
//                         ...course,
//                         cId: course.cId,
//                         group_name: `${course.courseCode} - ${course.courseTitle}`,
//                         role: 'student',
//                         student: studentData,
//                         teacher: teacherData || {
//                             user_id: course.courseTeacherId,
//                             first_name: course.tIni || 'Teacher',
//                             last_name: '',
//                             email: course.courseTeacherEmail,
//                             role: 'teacher'
//                         }
//                     });
//                 }
//             }
//         });

//         return userCourses;
//     }, [user, allUsers]);

//     // Get individual unread counts for each course group
//     const { data: groupUnreadCounts = {}, isLoading: unreadCountsLoading } = useQuery({
//         queryKey: ['course-group-unread-counts', user?.user_id, courseGroup],
//         queryFn: async () => {
//             if (!user?.user_id || !courseGroup || courseGroup.length === 0) return {};

//             try {
//                 const unreadCounts = {};

//                 for (const group of courseGroup) {
//                     try {
//                         const res = await axiosSecure.get(
//                             `/course-group-messages/${group.id}/unread/${user.user_id}`
//                         );
//                         unreadCounts[group.id] = res.data.unread_count || 0;
//                     } catch (error) {
//                         console.error(`Error fetching unread count for group ${group.id}:`, error);
//                         unreadCounts[group.id] = 0;
//                     }
//                 }

//                 return unreadCounts;
//             } catch (error) {
//                 console.error('Error fetching group unread counts:', error);
//                 return {};
//             }
//         },
//         enabled: !!user?.user_id && !!courseGroup && courseGroup.length > 0,
//         refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
//     });

//     // Get group members for selected group
//     const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
//         queryKey: ['group-members', selectedGroup?.cId, allUsers, courseLoad],
//         queryFn: async () => {
//             if (!selectedGroup || !user || allUsers.length === 0) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     const targetTeacherId = selectedGroup.course_teacher_id;

//                     // Find the course from courseLoad
//                     const course = courseLoad.find(c =>
//                         c.courseTeacherId === targetTeacherId &&
//                         c.courseCode === selectedGroup.course_code
//                     );

//                     if (!course) return [];

//                     // Get teacher data from allUsers
//                     const teacher = allUsers.find(u => u.user_id === targetTeacherId && u.role === 'teacher') || {
//                         user_id: targetTeacherId,
//                         first_name: selectedGroup.tIni || 'Teacher',
//                         last_name: '',
//                         email: selectedGroup.courseTeacherEmail || '',
//                         role: 'teacher'
//                     };

//                     // Get student data for this course from allUsers based on studentIds
//                     const students = allUsers.filter(u =>
//                         course.studentIds.includes(u.user_id) && u.role === 'student'
//                     );

//                     return [...students, teacher];
//                 });
//             } catch (error) {
//                 console.error('Error fetching group members:', error);
//                 toast.error('Error fetching group members');
//                 return [];
//             }
//         },
//         enabled: !!selectedGroup && !!user && allUsers.length > 0,
//         staleTime: 30000,
//     });

//     // Fetch group messages for selected group
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['course-group-messages', selectedGroup?.cId],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     const res = await axiosSecure.get(`/course-group-messages/${selectedGroup.id}`);

//                     const transformedMessages = res.data.map(message => ({
//                         ...message,
//                         read_by: safeParseReadBy(message.read_by)
//                     }));

//                     setOptimisticMessages(prev =>
//                         prev.filter(optMsg =>
//                             !transformedMessages.some(realMsg => realMsg.id === optMsg.id)
//                         )
//                     );

//                     return transformedMessages;
//                 });
//             } catch (error) {
//                 console.error('Error fetching group messages:', error);
//                 if (!error.config?._retry) {
//                     toast.error('Error fetching group messages');
//                 }
//                 return [];
//             }
//         },
//         refetchInterval: selectedGroup ? 10000 : false,
//         refetchOnWindowFocus: true,
//         retry: 2,
//         retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
//         enabled: !!selectedGroup,
//         staleTime: 5000,
//     });

//     // Combine real and optimistic messages
//     const allMessages = [
//         ...(messages || []).map(msg => ({ ...msg, isOptimistic: false })),
//         ...(optimisticMessages || []).filter(optMsg => !(messages || []).some(msg => msg.id === optMsg.id))
//     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//     const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

//     // Group consecutive messages from the same user
//     const groupedMessages = groupConsecutiveMessages(grouped);

//     // Correct unread count function
//     const getUnreadCount = useCallback((groupId) => {
//         // First try to get from API data
//         if (groupUnreadCounts[groupId] !== undefined) {
//             return groupUnreadCounts[groupId];
//         }

//         // Fallback to client-side calculation
//         if (!user || !allMessages || allMessages.length === 0) return 0;

//         const unreadMessages = allMessages.filter(message => {
//             if (message.group_id !== groupId) return false;
//             if (message.sender_id === user.user_id) return false;

//             const readBy = safeParseReadBy(message.read_by);
//             const userIdStr = user.user_id.toString();
//             const readByStrings = readBy.map(id => id.toString());

//             return !readByStrings.includes(userIdStr);
//         });

//         return unreadMessages.length;
//     }, [user, allMessages, groupUnreadCounts]);

//     // Improved message status function
//     const getMessageStatus = (message, currentUserId) => {
//         if (message.sending) return 'sending';
//         if (message.failed) return 'failed';

//         const readByArray = safeParseReadBy(message.read_by);
//         const totalMembers = groupMembers.length;

//         const readByStrings = readByArray.map(id => id.toString());
//         const currentUserIdStr = currentUserId.toString();

//         const readCount = readByStrings.length;

//         if (readCount >= totalMembers) return 'seen';
//         if (readCount > 1 || (readCount === 1 && !readByStrings.includes(currentUserIdStr))) return 'delivered';

//         return 'sent';
//     };

//     // Mark messages as read function
//     const markMessagesAsRead = async (messageIds = []) => {
//         if (!user || !selectedGroup || messageIds.length === 0) return;

//         try {
//             await queryFnWithRetry(async () => {
//                 await axiosSecure.patch('/course-group-messages/mark-read', {
//                     message_ids: messageIds,
//                     user_id: user.user_id,
//                     group_id: selectedGroup.id
//                 });
//             });

//             setOptimisticMessages(prev =>
//                 prev.map(msg => {
//                     if (messageIds.includes(msg.id)) {
//                         const currentReadBy = safeParseReadBy(msg.read_by);
//                         const userIdStr = user.user_id.toString();
//                         const currentReadByStrings = currentReadBy.map(id => id.toString());

//                         if (!currentReadByStrings.includes(userIdStr)) {
//                             return {
//                                 ...msg,
//                                 read_by: [...currentReadBy, user.user_id]
//                             };
//                         }
//                     }
//                     return msg;
//                 })
//             );

//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
//             queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

//         } catch (error) {
//             console.error('Error marking messages as read:', error);
//             if (!error.code === 'ERR_NETWORK') {
//                 toast.error('Error marking messages as read');
//             }
//         }
//     };

//     // Debounced mark all messages as read function
//     const markAllMessagesAsRead = useRef(
//         debounce(async (userId, selectedGroup, allMessages) => {
//             if (!userId || !selectedGroup || !allMessages || allMessages.length === 0) return;

//             const unreadMessages = allMessages.filter(message => {
//                 if (message.sender_id === userId) return false;

//                 const readBy = safeParseReadBy(message.read_by);
//                 const userIdStr = userId.toString();
//                 const readByStrings = readBy.map(id => id.toString());

//                 return !readByStrings.includes(userIdStr);
//             });

//             if (unreadMessages.length > 0) {
//                 const messageIds = unreadMessages.map(msg => msg.id);
//                 await markMessagesAsRead(messageIds);
//             }
//         }, 500)
//     ).current;

//     // Derive groups with last messages from actual messages data
//     const groupsWithLastMessages = courseGroup.map(group => {
//         const groupMessages = allMessages.filter(msg => msg.group_id === group.id);
//         const sortedMessages = groupMessages.sort((a, b) =>
//             new Date(b.created_at) - new Date(a.created_at)
//         );
//         const lastMessageFromData = sortedMessages.length > 0 ? sortedMessages[0] : null;

//         return {
//             ...group,
//             derived_last_message: lastMessageFromData,
//             display_last_message: lastMessageFromData || group.last_message,
//             unread_count: getUnreadCount(group.id) // This now uses the API-based unread count
//         };
//     });

//     // Handle responsive layout
//     useEffect(() => {
//         const handleResize = () => {
//             const width = window.innerWidth;
//             const newScreenSize = {
//                 isMobile: width < 768,
//                 isTablet: width >= 768 && width < 1024,
//                 isDesktop: width >= 1024
//             };
//             setScreenSize(newScreenSize);

//             if (width >= 1024 && (isSidebarOpen || isTabletSidebarOpen)) {
//                 setIsSidebarOpen(false);
//                 setIsTabletSidebarOpen(false);
//             }
//         };

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, [isSidebarOpen, isTabletSidebarOpen]);

//     // Effect to control skeleton display
//     useEffect(() => {
//         if ((!groupsLoading && !usersLoading && !unreadCountsLoading) && !hasDataLoaded) {
//             const timer = setTimeout(() => {
//                 setShowSkeleton(false);
//                 setHasDataLoaded(true);
//             }, 600);

//             return () => clearTimeout(timer);
//         }
//     }, [groupsLoading, usersLoading, unreadCountsLoading, hasDataLoaded]);

//     // Resource cleanup
//     useEffect(() => {
//         return () => {
//             queryClient.cancelQueries(['course-group-messages']);
//             queryClient.cancelQueries(['course-groups']);
//             queryClient.cancelQueries(['group-members']);
//             queryClient.cancelQueries(['all-users']);
//             queryClient.cancelQueries(['course-group-unread-counts']);

//             setOptimisticMessages([]);
//             setIsSending(false);
//             setSendNotice(null);
//         };
//     }, [queryClient]);

//     // Reset skeleton when component mounts
//     useEffect(() => {
//         setShowSkeleton(true);
//         setHasDataLoaded(false);

//         return () => {
//             setShowSkeleton(false);
//             setHasDataLoaded(false);
//         };
//     }, []);

//     // Auto-mark messages as read when group is selected or messages change
//     useEffect(() => {
//         if (selectedGroup && allMessages && allMessages.length > 0 && user) {
//             markAllMessagesAsRead(user.user_id, selectedGroup, allMessages);
//         }
//     }, [selectedGroup, allMessages, user, markAllMessagesAsRead]);

//     // Auto-scroll for messages
//     useEffect(() => {
//         if (isAutoScrollEnabled && messagesContainerRef.current && allMessages && allMessages.length > 0) {
//             const scrollContainer = messagesContainerRef.current;
//             scrollContainer.scrollTop = scrollContainer.scrollHeight;
//         }
//     }, [allMessages, isAutoScrollEnabled]);

//     const handleMessagesScroll = () => {
//         if (messagesContainerRef.current) {
//             const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
//             setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 100);
//         }
//     };

//     // Send message function
//     const sendMessage = async (e) => {
//         e?.preventDefault();
//         if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

//         // Check if user is allowed to send messages in this group
//         const userCourses = getUserCourses();
//         const canSendMessage = userCourses.some(course =>
//             course.courseTeacherId === selectedGroup.course_teacher_id &&
//             course.courseCode === selectedGroup.course_code &&
//             (user.user_id === course.courseTeacherId || course.studentIds.includes(user.user_id))
//         );

//         if (!canSendMessage) {
//             toast.error('You are not authorized to send messages in this group');
//             return;
//         }

//         setIsSending(true);
//         setSendNotice("Sending message...");

//         const tempId = Date.now();
//         const optimisticMessage = {
//             id: tempId,
//             sender_id: user.user_id,
//             sender_email: user.email,
//             sender_role: user.role,
//             sender_image: getImageSrc(user),
//             sender_name: `${user.first_name} ${user.last_name}`,
//             message_content: newMessage.trim(),
//             group_id: selectedGroup.id,
//             created_at: new Date().toISOString(),
//             read_by: [user.user_id],
//             isOptimistic: true,
//             sending: true
//         };

//         setOptimisticMessages(prev => [...prev, optimisticMessage]);
//         setNewMessage('');
//         setIsAutoScrollEnabled(true);

//         try {
//             const messageData = {
//                 sender_id: user.user_id,
//                 sender_email: user.email,
//                 sender_role: user.role,
//                 sender_image: getImageSrc(user),
//                 sender_name: `${user.first_name} ${user.last_name}`,
//                 message_content: optimisticMessage.message_content,
//                 group_id: selectedGroup.id,
//                 read_by: [user.user_id]
//             };

//             const res = await axiosSecure.post('/course-group-messages', messageData);

//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? { ...res.data, isOptimistic: false, sending: false }
//                         : msg
//                 )
//             );

//             setSendNotice("Message sent!");
//             setTimeout(() => setSendNotice(null), 1200);

//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
//             queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

//         } catch (error) {
//             console.error('Error sending message:', error);
//             toast.error('Failed to send message');

//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? { ...msg, failed: true, sending: false, error: error.message }
//                         : msg
//                 )
//             );

//             setSendNotice("Failed to send message");
//             setTimeout(() => setSendNotice(null), 2000);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             sendMessage();
//         }
//     };

//     // Handle group selection
//     const handleGroupSelect = (group) => {
//         setSelectedGroup(group);
//         setCurrentGroupId(group.cId);
//         setOptimisticMessages([]);
//         if (screenSize.isMobile) {
//             setIsSidebarOpen(false);
//         }
//         if (screenSize.isTablet) {
//             setIsTabletSidebarOpen(false);
//         }

//         if (user && allMessages && allMessages.length > 0) {
//             markAllMessagesAsRead(user.user_id, group, allMessages);
//         }
//     };

//     // Use the derived groups with last messages for filtering and display
//     const filteredGroups = groupsWithLastMessages.filter(group =>
//         group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     // Check if user has any courses
//     const hasCourses = courseGroup.length > 0;
//     const isLoading = groupsLoading || usersLoading || unreadCountsLoading;

//     // Updated visibility conditions
//     const isMobileOrTablet = screenSize.isMobile || screenSize.isTablet;
//     const shouldShowSidebar = (!selectedGroup && !screenSize.isTablet) ||
//         !isMobileOrTablet ||
//         (screenSize.isMobile && isSidebarOpen) ||
//         (screenSize.isTablet && isTabletSidebarOpen);
//     const shouldShowChatArea = !isMobileOrTablet ||
//         (screenSize.isMobile && (!isSidebarOpen || selectedGroup)) ||
//         (screenSize.isTablet && (!isTabletSidebarOpen || selectedGroup));

//     // Text constants
//     const text = "Select a Course Group";
//     const subtext = "Choose a course group from the sidebar to start chatting";
//     const textMessArea = selectedGroup ? `Welcome to ${selectedGroup.group_name}` : "Welcome to Courses Group";
//     const subtextMessArea = selectedGroup
//         ? user?.role === "teacher"
//             ? "This is your course group where you can communicate with your students. Start the conversation!"
//             : "This is your course group where you can communicate with your teacher and fellow students. Start the conversation!"
//         : "Select a course group to start chatting";
//     const textNoCourses = "No Course Groups Available";
//     const subtextNoCourses = "You don't have any courses assigned yet. Please contact your administrator or wait until you are assigned to courses.";

//     // Show skeleton loading first when component opens
//     if (showSkeleton) {
//         return (
//             <div>
//                 <Helmet>
//                     <title>Courses Group | Smart Mentoring System</title>
//                 </Helmet>

//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     {/* Skeleton content remains the same */}
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center">
//                             <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                             <div className="ml-3">
//                                 <div className="h-4 w-40 bg-gray-300 rounded animate-pulse mb-2"></div>
//                                 <div className="h-3 w-32 bg-gray-400 rounded animate-pulse"></div>
//                             </div>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
//                             <div className="w-[2.2rem] h-[2.2rem] rounded-full bg-gray-300 animate-pulse"></div>
//                             <div className="hidden md:block" ><Notification /></div>
//                             <button
//                                 onClick={() => window.history.back()}
//                                 className="p-1.5 rounded-full hover:bg-teal-700"
//                                 title='Go Back'
//                             >
//                                 <ArrowBigLeft />
//                             </button>
//                         </div>
//                     </div>
//                     <div className="flex-1 flex bg-white">
//                         {/* Sidebar Skeleton */}
//                         <div className={`${screenSize.isMobile || screenSize.isTablet ? 'w-full' : 'w-1/5'} border-r border-gray-200 bg-white flex flex-col`}>
//                             <div className="p-3 border-b border-gray-200">
//                                 <div className="h-10 bg-gray-300 rounded animate-pulse"></div>
//                                 <div className="w-20 h-6 bg-gray-300 rounded animate-pulse mt-3"></div>
//                             </div>
//                             <div className="flex-1 p-3 overflow-hidden">
//                                 {[...Array(10)].map((_, i) => (
//                                     <div key={`sidebar-skeleton-${i}`} className="flex items-center p-3 mb-2 bg-gray-100 rounded-lg animate-pulse">
//                                         <div className="w-9 h-9 rounded-full bg-gray-300 mr-3"></div>
//                                         <div className="flex-1">
//                                             <div className="h-8 bg-gray-300 rounded"></div>
//                                         </div>
//                                     </div>
//                                 ))}
//                             </div>
//                         </div>
//                         {/* Chat Area Skeleton */}
//                         <div className={`${isMobileOrTablet ? 'hidden' : 'flex'} flex-1 flex-col bg-gray-50`}>
//                             <div className="flex items-center gap-3 p-3 border-b border-gray-200 bg-white">
//                                 <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                                 <div className="h-10 bg-gray-300 rounded w-1/4 animate-pulse"></div>
//                             </div>
//                             <div className="flex-1 overflow-hidden px-3">
//                                 {[...Array(3)].map((_, i) => (
//                                     <MessageSkeleton key={`message-skeleton-${i}`} isIncoming={i % 2 === 0} />
//                                 ))}
//                             </div>
//                             <div className="flex gap-2 p-3 border-t border-gray-200">
//                                 <div className="w-full h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                                 <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         );
//     }

//     // Show no courses assigned message
//     if (!hasCourses && !isLoading) {
//         return (
//             <div>
//                 <Helmet>
//                     <title>Courses Group | Smart Mentoring System</title>
//                 </Helmet>

//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center gap-3">
//                             <MdGroups className="text-4xl" />
//                             <h3 className="text-lg font-semibold">Courses Group</h3>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
//                             <img
//                                 src={profileImage}
//                                 alt={profileInitials}
//                                 className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2"
//                                 onError={(e) => {
//                                     e.target.onerror = null;
//                                     e.target.src = avatar;
//                                 }}
//                                 title={`${user?.first_name}`}
//                             />
//                             <Notification />
//                             <button
//                                 onClick={() => window.history.back()}
//                                 className="p-1.5 rounded-full hover:bg-teal-700"
//                                 title='Go Back'
//                             >
//                                 <ArrowBigLeft />
//                             </button>
//                         </div>
//                     </div>
//                     <div className="flex-1 flex items-center justify-center bg-[#f8f8f8] p-6">
//                         <motion.div
//                             initial={{ opacity: 0, y: 20 }}
//                             animate={{ opacity: 1, y: 0 }}
//                             className="text-center"
//                         >
//                             <div className="w-16 h-16 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-4">
//                                 <MdGroups className="text-4xl" />
//                             </div>
//                             <motion.div>
//                                 <h3 className="text-lg md:text-2xl font-medium mb-2">
//                                     {textNoCourses.split("").map((char, i) => (
//                                         <motion.span
//                                             key={`no-courses-char-${i}`}
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             transition={{ duration: 0.1, delay: i * 0.05 }}
//                                         >
//                                             {char}
//                                         </motion.span>
//                                     ))}
//                                 </h3>
//                                 <p className="max-w-md">
//                                     {subtextNoCourses.split("").map((char, i) => (
//                                         <motion.span
//                                             key={`no-courses-subtext-char-${i}`}
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
//                                         >
//                                             {char}
//                                         </motion.span>
//                                     ))}
//                                 </p>
//                             </motion.div>
//                         </motion.div>
//                     </div>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div>
//             <Helmet>
//                 <title>Courses Group | Smart Mentoring System</title>
//             </Helmet>

//             {/* Show send popup */}
//             <AnimatePresence>
//                 {sendNotice && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         exit={{ opacity: 0, y: -10 }}
//                         className="fixed top-32 left-36 transform md:top-20 md:left-1/2 md:-translate-x-1/2 bg-gradient-to-b from-teal-800 to-gray-950 text-sm text-white p-2 rounded shadow-lg z-50"
//                     >
//                         {sendNotice}
//                     </motion.div>
//                 )}
//             </AnimatePresence>

//             <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden bg-white">
//                 {/* Main header */}
//                 <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
//                     <div className="flex items-center">
//                         {/* <Link
//                             to={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
//                             className="hover:text-teal-300 transition-colors"
//                             title={user?.role === 'teacher' ? "Back to Advisor Access" : "Dashboard"}
//                         >
//                             <MdGroups className="text-4xl mr-3" />
//                         </Link> */}
//                         <MdGroups className="text-4xl mr-3" />

//                         <div>
//                             <h3 className="font-semibold">Courses Group</h3>
//                             <p className="text-xs">
//                                 {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
//                             </p>
//                         </div>
//                     </div>
//                     <div className='flex justify-between items-center gap-2'>
//                         <img
//                             src={profileImage}
//                             alt={profileInitials}
//                             className="w-[2.2rem] h-[2.2rem] rounded-full object-cover border-2"
//                             onError={(e) => {
//                                 e.target.onerror = null;
//                                 e.target.src = avatar;
//                             }}
//                             title={`${user?.first_name}`}
//                         />
//                         <div className="hidden md:block" ><Notification /></div>
//                         <button
//                             onClick={() => window.history.back()}
//                             className="p-1.5 rounded-full hover:bg-teal-700"
//                             title='Go Back'
//                         >
//                             <ArrowBigLeft />
//                         </button>
//                     </div>
//                 </div>

//                 <div className="flex-1 flex min-h-0 relative">
//                     {/* Overlay for mobile/tablet sidebar */}
//                     {(isSidebarOpen || isTabletSidebarOpen) && isMobileOrTablet && (
//                         <motion.div
//                             initial={{ opacity: 0 }}
//                             animate={{ opacity: 1 }}
//                             exit={{ opacity: 0 }}
//                             className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
//                             onClick={() => {
//                                 if (screenSize.isMobile) setIsSidebarOpen(false);
//                                 if (screenSize.isTablet) setIsTabletSidebarOpen(false);
//                             }}
//                         />
//                     )}

//                     {/* Sidebar */}
//                     <AnimatePresence mode="wait">
//                         {shouldShowSidebar && (
//                             <motion.div
//                                 key="sidebar"
//                                 ref={sidebarRef}
//                                 className={`flex flex-col bg-white lg:bg-none customized-shadow ${isMobileOrTablet
//                                     ? 'fixed inset-y-0 left-0 z-50 w-80 shadow-xl'
//                                     : 'w-1/5'
//                                     }`}
//                                 initial={isMobileOrTablet ? { x: -320, opacity: 0 } : { opacity: 0 }}
//                                 animate={isMobileOrTablet ? { x: 0, opacity: 1 } : { opacity: 1 }}
//                                 exit={isMobileOrTablet ? { x: -320, opacity: 0 } : { opacity: 0 }}
//                                 transition={{ duration: 0.3 }}
//                             >
//                                 {/* Mobile/Tablet sidebar header */}
//                                 {isMobileOrTablet && (
//                                     <div className="flex items-center justify-between p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white">
//                                         <div className='drop-shadow'>
//                                             <h3 className="font-semibold">Courses Groups</h3>
//                                             <p className="text-xs">
//                                                 {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
//                                             </p>
//                                         </div>
//                                         <button
//                                             onClick={() => {
//                                                 if (screenSize.isMobile) setIsSidebarOpen(false);
//                                                 if (screenSize.isTablet) setIsTabletSidebarOpen(false);
//                                             }}
//                                             className="rounded-full hover:bg-teal-900 hidden lg:hidden md:block"
//                                             title='Collapse menu'
//                                         >
//                                             <PanelLeftClose />
//                                         </button>
//                                         <div className="block md:hidden" ><Notification /></div>
//                                     </div>
//                                 )}

//                                 {/* Search Bar */}
//                                 <div className="p-3 border-b border-gray-300 shadow-md flex-shrink-0">
//                                     <div className="relative">
//                                         <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
//                                         <input
//                                             type="text"
//                                             placeholder="Search course groups..."
//                                             className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
//                                             value={searchTerm}
//                                             onChange={(e) => setSearchTerm(e.target.value)}
//                                         />
//                                     </div>

//                                     <h1 className='mt-3 font-semibold'>My Course Groups</h1>
//                                 </div>

//                                 {/* Groups List */}
//                                 <div className="flex-1 overflow-y-auto min-h-0">
//                                     {filteredGroups.length === 0 ? (
//                                         <div className="flex flex-col items-center justify-center h-full p-6 text-center">
//                                             <MdGroups className="text-4xl text-gray-700" />
//                                             <p>
//                                                 {isLoading ? 'Loading course groups...' : 'No course groups found'}
//                                             </p>
//                                         </div>
//                                     ) : (
//                                         <div className="p-2">
//                                             {filteredGroups.map((group) => {
//                                                 const unreadCount = group.unread_count;
//                                                 const lastMessage = group.display_last_message;
//                                                 const isOwnMessage = lastMessage && lastMessage.sender_id === user?.user_id;

//                                                 const getSenderDisplayName = (message) => {
//                                                     if (!message) return '';
//                                                     if (message.sender_id === user?.user_id) {
//                                                         return 'You';
//                                                     }
//                                                     return message.sender_name || 'User';
//                                                 };

//                                                 return (
//                                                     <motion.div
//                                                         key={`group-${group.cId}`}
//                                                         className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.cId === group.cId
//                                                             ? 'bg-teal-50 border border-teal-300 customized-shadow'
//                                                             : 'hover:bg-teal-50'
//                                                             }`}
//                                                         onClick={() => handleGroupSelect(group)}
//                                                     >
//                                                         <motion.div className="relative flex items-center justify-between w-full min-w-0">
//                                                             <div className="flex items-center w-full min-w-0">
//                                                                 <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
//                                                                     <FaUserFriends
//                                                                         className={`text-2xl ${selectedGroup?.cId === group.cId
//                                                                             ? 'text-teal-600'
//                                                                             : 'none'
//                                                                             }`}
//                                                                     />
//                                                                 </div>
//                                                                 <div className="flex-1 min-w-0 overflow-hidden">
//                                                                     <div className='flex justify-between items-center gap-2'>
//                                                                         <h4 className="font-semibold truncate">
//                                                                             {group.group_name}
//                                                                         </h4>

//                                                                         {lastMessage && (
//                                                                             <div className="text-xs font-medium">
//                                                                                 {isToday(new Date(lastMessage.created_at))
//                                                                                     ? format(new Date(lastMessage.created_at), 'h:mm a')
//                                                                                     : format(new Date(lastMessage.created_at), 'dd/MM/yyyy')}
//                                                                             </div>
//                                                                         )}
//                                                                     </div>

//                                                                     <div className="flex items-center text-sm truncate">
//                                                                         {lastMessage ? (
//                                                                             <>
//                                                                                 {isOwnMessage && (
//                                                                                     <span className="flex-shrink-0">
//                                                                                         You <span className='-ml-1 mr-1 font-bold'>:</span>
//                                                                                     </span>
//                                                                                 )}

//                                                                                 {!isOwnMessage && lastMessage.sender_name && (
//                                                                                     <span className="flex-shrink-0">
//                                                                                         {getSenderDisplayName(lastMessage)} <span className='-ml-1 mr-1 font-bold'>:</span>
//                                                                                     </span>
//                                                                                 )}

//                                                                                 <span className="truncate">
//                                                                                     {lastMessage.message_content || 'No message content'}
//                                                                                 </span>
//                                                                             </>
//                                                                         ) : (
//                                                                             <span>
//                                                                                 No messages yet
//                                                                             </span>
//                                                                         )}
//                                                                     </div>
//                                                                 </div>
//                                                             </div>

//                                                             {unreadCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md"
//                                                                 >
//                                                                     {unreadCount > 9 ? "9+" : unreadCount}
//                                                                 </motion.span>
//                                                             )}
//                                                         </motion.div>
//                                                     </motion.div>
//                                                 );
//                                             })}
//                                         </div>
//                                     )}
//                                 </div>
//                             </motion.div>
//                         )}
//                     </AnimatePresence>

//                     {/* Chat Area */}
//                     <AnimatePresence mode="wait">
//                         {shouldShowChatArea && (
//                             <motion.div
//                                 key="chat-area"
//                                 className={`flex-1 flex flex-col`}
//                                 initial={{ opacity: 0, x: 0 }}
//                                 animate={{ opacity: 1, x: 0 }}
//                                 exit={{ opacity: 0, x: 20 }}
//                                 transition={{ duration: 0.3 }}
//                             >
//                                 {selectedGroup ? (
//                                     <>
//                                         {/* Chat Header */}
//                                         <div className="p-3 border-b border-gray-300 flex items-center justify-between shadow-md flex-shrink-0">
//                                             <div className="flex items-center">
//                                                 <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3">
//                                                     <FaUserFriends className="text-2xl text-teal-600" />
//                                                 </div>
//                                                 <div>
//                                                     <h3 className="font-semibold">
//                                                         {selectedGroup?.group_name || "Course Group"}
//                                                     </h3>
//                                                     <p className="text-xs font-medium">
//                                                         {user?.role === "teacher"
//                                                             ? `${groupMembers.length} members • Your Course Group`
//                                                             : "Your course group"}
//                                                     </p>
//                                                 </div>
//                                             </div>
//                                             <div>
//                                                 {isMobileOrTablet && (
//                                                     <button
//                                                         onClick={() => {
//                                                             if (screenSize.isMobile) setIsSidebarOpen(true);
//                                                             if (screenSize.isTablet) setIsTabletSidebarOpen(true);
//                                                         }}
//                                                         className="p-2 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
//                                                         title='Open menu'
//                                                     >
//                                                         <PanelLeftOpen className="text-3xl" />
//                                                     </button>
//                                                 )}
//                                             </div>
//                                         </div>

//                                         {/* Messages Area with proper scrolling */}
//                                         <motion.div
//                                             ref={messagesContainerRef}
//                                             onScroll={handleMessagesScroll}
//                                             className="flex-1 overflow-y-auto min-h-0 px-3"
//                                             style={{
//                                                 height: isMobileOrTablet ? 'calc(100vh - 180px)' : 'auto'
//                                             }}
//                                         >
//                                             {messagesLoading && allMessages.length === 0 ? (
//                                                 <div className="space-y-4">
//                                                     {[...Array(3)].map((_, i) => (
//                                                         <MessageSkeleton key={`loading-skeleton-${i}`} isIncoming={i % 2 === 0} />
//                                                     ))}
//                                                 </div>
//                                             ) : groupedMessages && groupedMessages.length > 0 ? (
//                                                 <AnimatePresence>
//                                                     <div>
//                                                         {groupedMessages.map((item, groupIndex) => {
//                                                             if (item.type === 'date') {
//                                                                 return (
//                                                                     <div
//                                                                         key={`date-${item.id}-${groupIndex}`}
//                                                                         className="w-[8.4rem] mx-auto flex justify-center my-4"
//                                                                         onMouseEnter={() => setHoveredDate(item.id)}
//                                                                         onMouseLeave={() => setHoveredDate(null)}
//                                                                     >
//                                                                         <motion.div
//                                                                             initial={{ y: 20, opacity: 0 }}
//                                                                             animate={{ y: 0, opacity: 1 }}
//                                                                             transition={{ delay: 0.05 }}
//                                                                         >
//                                                                             <div
//                                                                                 className={`bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300`}
//                                                                                 style={hoveredDate === item.id
//                                                                                     ? { boxShadow: hoveredDate ? '0 2px 6px rgba(0,0,0,0.50)' : 'none' }
//                                                                                     : {}
//                                                                                 }
//                                                                             >
//                                                                                 {item.dateString}
//                                                                             </div>
//                                                                         </motion.div>
//                                                                     </div>
//                                                                 );
//                                                             } else if (item.type === 'message-group') {
//                                                                 const isCurrentUser = item.sender_id === user.user_id;
//                                                                 const showAvatar = !isCurrentUser;

//                                                                 return (
//                                                                     <motion.div
//                                                                         key={`message-group-${groupIndex}-${item.sender_id}`}
//                                                                         initial={{ y: 20, opacity: 0 }}
//                                                                         animate={{ y: 0, opacity: 1 }}
//                                                                         transition={{ delay: 0.05 }}
//                                                                         className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
//                                                                             } mx-auto mb-2 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
//                                                                     >
//                                                                         {showAvatar && (
//                                                                             <div className="flex flex-col items-center gap-1 flex-shrink-0">
//                                                                                 <img
//                                                                                     src={item.sender_image || getImageSrc({ user_id: item.sender_id })}
//                                                                                     alt={item.sender_name}
//                                                                                     className="w-8 h-8 rounded-full object-cover border-2 border-gray-300"
//                                                                                     onError={(e) => {
//                                                                                         e.target.src = getImageSrc({ user_id: item.sender_id });
//                                                                                     }}
//                                                                                 />
//                                                                             </div>
//                                                                         )}

//                                                                         {isCurrentUser && <div className="w-8 flex-shrink-0" />}

//                                                                         <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
//                                                                             {item.messages.map((message, messageIndex) => {
//                                                                                 const isOptimistic = message.isOptimistic;
//                                                                                 const isHovered = hoveredDate === message.dateGroupId;
//                                                                                 const messageStatus = getMessageStatus(message, user.user_id);
//                                                                                 const isFirstInGroup = messageIndex === 0;

//                                                                                 return (
//                                                                                     <motion.div
//                                                                                         key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
//                                                                                         className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                                                         onViewportEnter={() => {
//                                                                                             const readByArray = safeParseReadBy(message.read_by);
//                                                                                             const userIdStr = user.user_id.toString();
//                                                                                             const readByStrings = readByArray.map(id => id.toString());
//                                                                                             const isUnread = !isCurrentUser && !readByStrings.includes(userIdStr);
//                                                                                             if (isUnread && !isOptimistic) {
//                                                                                                 markMessagesAsRead([message.id]);
//                                                                                             }
//                                                                                         }}
//                                                                                     >
//                                                                                         <motion.div
//                                                                                             className={`p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
//                                                                                                 ? isOptimistic
//                                                                                                     ? 'bg-gray-200 rounded-br-none'
//                                                                                                     : 'bg-gray-100 border rounded-br-none'
//                                                                                                 : isOptimistic
//                                                                                                     ? 'bg-gray-100 rounded-tl-none border border-gray-200'
//                                                                                                     : 'bg-white rounded-tl-none border border-gray-200'
//                                                                                                 } ${message.failed ? 'border border-red-300' : ''}`}
//                                                                                             style={{
//                                                                                                 boxShadow: isHovered
//                                                                                                     ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                                                     : '0 1px 1px rgba(0,0,0,0.25)'
//                                                                                             }}
//                                                                                         >
//                                                                                             {!isCurrentUser && isFirstInGroup && (
//                                                                                                 <span className="font-medium text-xs text-teal-700 block mb-0.5">
//                                                                                                     {message.sender_name}
//                                                                                                 </span>
//                                                                                             )}

//                                                                                             <p className="text-sm whitespace-pre-wrap break-words">
//                                                                                                 <span className='font-medium'>{message.message_content}</span>
//                                                                                                 {message.failed && (
//                                                                                                     <span className="text-red-500 text-xs ml-1"> (failed)</span>
//                                                                                                 )}
//                                                                                             </p>

//                                                                                             <div className="flex justify-end items-center mt-1 gap-2">
//                                                                                                 <p className="text-[11px] font-medium">
//                                                                                                     {format(new Date(message.created_at), 'h:mm a')}
//                                                                                                 </p>

//                                                                                                 {isCurrentUser && (
//                                                                                                     <div className="flex items-center gap-1">
//                                                                                                         {message.sending && (
//                                                                                                             <span className="text-[10px]">(sending...)</span>
//                                                                                                         )}

//                                                                                                         {message.failed && (
//                                                                                                             <span className="text-[10px] text-red-500">(failed)</span>
//                                                                                                         )}

//                                                                                                         {!message.sending && !message.failed && (
//                                                                                                             <>
//                                                                                                                 {messageStatus === 'sent' && (
//                                                                                                                     <PiCheckBold className="text-gray-600 text-sm -ml-1" />
//                                                                                                                 )}

//                                                                                                                 {messageStatus === 'delivered' && (
//                                                                                                                     <span className="text-[10px] font-medium">
//                                                                                                                         Seen by {safeParseReadBy(message.read_by).length - 1}
//                                                                                                                     </span>
//                                                                                                                 )}

//                                                                                                                 {messageStatus === 'seen' && (
//                                                                                                                     <div className="flex items-center">
//                                                                                                                         <PiChecksBold className="text-green-600 -ml-1" />
//                                                                                                                     </div>
//                                                                                                                 )}
//                                                                                                             </>
//                                                                                                         )}
//                                                                                                     </div>
//                                                                                                 )}
//                                                                                             </div>
//                                                                                         </motion.div>
//                                                                                     </motion.div>
//                                                                                 );
//                                                                             })}
//                                                                         </div>
//                                                                     </motion.div>
//                                                                 );
//                                                             }
//                                                             return null;
//                                                         })}
//                                                     </div>
//                                                 </AnimatePresence>
//                                             ) : (
//                                                 <motion.div
//                                                     initial={{ opacity: 0 }}
//                                                     animate={{ opacity: 1 }}
//                                                     className="flex flex-col items-center justify-center h-full text-center p-6 drop-shadow"
//                                                 >
//                                                     <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4 drop-shadow">
//                                                         <FaUserFriends className="text-3xl text-teal-700" />
//                                                     </div>
//                                                     <motion.div>
//                                                         <h3 className="text-lg md:text-xl font-medium mb-2">
//                                                             {textMessArea.split("").map((char, i) => (
//                                                                 <motion.span
//                                                                     key={`welcome-char-${i}`}
//                                                                     initial={{ opacity: 0 }}
//                                                                     animate={{ opacity: 1 }}
//                                                                     transition={{ duration: 0.1, delay: i * 0.05 }}
//                                                                 >
//                                                                     {char}
//                                                                 </motion.span>
//                                                             ))}
//                                                         </h3>
//                                                         <p className="max-w-lg mx-auto">
//                                                             {subtextMessArea.split("").map((char, i) => (
//                                                                 <motion.span
//                                                                     key={`welcome-subtext-char-${i}`}
//                                                                     initial={{ opacity: 0 }}
//                                                                     animate={{ opacity: 1 }}
//                                                                     transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
//                                                                 >
//                                                                     {char}
//                                                                 </motion.span>
//                                                             ))}
//                                                         </p>
//                                                     </motion.div>
//                                                 </motion.div>
//                                             )}
//                                             <div ref={messagesEndRef} />
//                                         </motion.div>

//                                         {/* Message Input */}
//                                         <motion.div
//                                             initial={{ y: 20, opacity: 0 }}
//                                             animate={{ y: 0, opacity: 1 }}
//                                             className="p-3 border-t border-gray-300 shadow-inner flex-shrink-0"
//                                         >
//                                             <form onSubmit={sendMessage} className="flex items-center gap-2">
//                                                 <div className="flex-1 relative">
//                                                     <input
//                                                         type="text"
//                                                         placeholder="Type your message..."
//                                                         className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition-all placeholder:text-gray-500"
//                                                         value={newMessage}
//                                                         onChange={(e) => setNewMessage(e.target.value)}
//                                                         onKeyPress={handleKeyPress}
//                                                         disabled={!selectedGroup}
//                                                     />
//                                                 </div>
//                                                 <motion.button
//                                                     type="submit"
//                                                     disabled={!newMessage.trim() || isSending || !selectedGroup}
//                                                     whileHover={{ scale: 1.05 }}
//                                                     whileTap={{ scale: 0.95 }}
//                                                     className={`p-2.5 rounded-full ${newMessage.trim() && !isSending && selectedGroup
//                                                         ? 'bg-gradient-to-b from-teal-800 to-gray-950 text-white hover:bg-gradient-to-br'
//                                                         : 'bg-gray-300 text-gray-500 cursor-not-allowed'
//                                                         } transition-colors shadow-md`}
//                                                 >
//                                                     {isSending ? (
//                                                         <motion.div
//                                                             animate={{ rotate: 360 }}
//                                                             transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                                                             className="h-5 w-5 border-2 border-white border-t-transparent rounded-full"
//                                                         />
//                                                     ) : (
//                                                         <IoIosSend className="w-5 h-5" />
//                                                     )}
//                                                 </motion.button>
//                                             </form>
//                                         </motion.div>
//                                     </>
//                                 ) : (
//                                     <div className="flex-1 flex items-center justify-center">
//                                         <div className="text-center drop-shadow-md">
//                                             <span className='hidden md:block'>
//                                                 <div className="bg-teal-100 w-14 h-14 mx-auto flex items-center justify-center rounded-full mb-2 drop-shadow">
//                                                     <MdGroups className="text-4xl" />
//                                                 </div>
//                                             </span>
//                                             <motion.div
//                                                 className='hidden md:block'
//                                             >
//                                                 <h3 className="text-xl font-medium mb-1">
//                                                     {text.split("").map((char, i) => (
//                                                         <motion.span
//                                                             key={`select-group-char-${i}`}
//                                                             initial={{ opacity: 0 }}
//                                                             animate={{ opacity: 1 }}
//                                                             transition={{ duration: 0.1, delay: i * 0.05 }}
//                                                         >
//                                                             {char}
//                                                         </motion.span>
//                                                     ))}
//                                                 </h3>
//                                                 <p className="md:mb-2 lg:mb-0">
//                                                     {subtext.split("").map((char, i) => (
//                                                         <motion.span
//                                                             key={`select-group-subtext-char-${i}`}
//                                                             initial={{ opacity: 0 }}
//                                                             animate={{ opacity: 1 }}
//                                                             transition={{ duration: 0.1, delay: i * 0.02 + text.length * 0.05 }}
//                                                         >
//                                                             {char}
//                                                         </motion.span>
//                                                     ))}
//                                                 </p>
//                                             </motion.div>
//                                             {screenSize.isTablet && !selectedGroup && (
//                                                 <button
//                                                     onClick={() => setIsTabletSidebarOpen(true)}
//                                                     type="button"
//                                                     className="mt-5 text-white bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br focus:ring-0 font-semibold rounded-lg text-sm px-5 py-2.5 text-center"
//                                                 >
//                                                     Open Group List
//                                                 </button>
//                                             )}
//                                         </div>
//                                     </div>
//                                 )}
//                             </motion.div>
//                         )}
//                     </AnimatePresence>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default CoursesGroup;
