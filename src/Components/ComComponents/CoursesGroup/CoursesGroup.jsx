// 🔴 Final
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { FaUserFriends, FaSearch } from "react-icons/fa";
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import { IoIosSend } from 'react-icons/io';
import { MdGroups } from 'react-icons/md';
import { format } from "date-fns";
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
                await new Promise(resolve =>
                    setTimeout(resolve, Math.pow(2, attempt) * 1000)
                );
                continue;
            }
            throw error;
        }
    }
};

// FIXED: Format date for grouping - ensure consistent date comparison
const formatMessageGroupDate = (dateString) => {
    try {
        const date = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        // Reset times to compare only dates
        const messageDate = new Date(date);
        messageDate.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);
        yesterday.setHours(0, 0, 0, 0);

        if (messageDate.getTime() === today.getTime()) return 'Today';
        if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

        return messageDate.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
            year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
        });
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'Unknown date';
    }
};

// FIXED: Enhanced function to group consecutive messages from the same user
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

            const shouldStartNewGroup = !isSameSender || timeGap > 5;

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

// FIXED: Optimistic messages never disappear - handles both string and numeric IDs
const mergeOptimisticMessages = (realMessages, optimisticMessages) => {
    if (!realMessages || realMessages.length === 0) {
        return optimisticMessages || [];
    }

    if (!optimisticMessages || optimisticMessages.length === 0) {
        return realMessages;
    }

    // Create a map of real messages by ID for quick lookup
    const realMessageMap = new Map();
    realMessages.forEach(msg => {
        realMessageMap.set(String(msg.id), msg); // Convert ID to string for consistent comparison
    });

    // Keep ALL optimistic messages, only update their status if confirmed
    const updatedOptimistic = optimisticMessages.map(optMsg => {
        const optMsgId = String(optMsg.id); // Convert to string for consistent comparison

        // If this optimistic message exists in real messages, update it
        if (realMessageMap.has(optMsgId)) {
            return {
                ...realMessageMap.get(optMsgId),
                isOptimistic: false,
                sending: false,
                failed: false
            };
        }

        // Check by content and timestamp for temporary IDs (only if it's a string ID)
        if (typeof optMsg.id === 'string' && optMsg.id.startsWith('optimistic-')) {
            const matchingRealMsg = realMessages.find(realMsg =>
                realMsg.message_content === optMsg.message_content &&
                Math.abs(new Date(realMsg.created_at) - new Date(optMsg.created_at)) < 5000 // 5 second window
            );

            if (matchingRealMsg) {
                return {
                    ...matchingRealMsg,
                    isOptimistic: false,
                    sending: false,
                    failed: false
                };
            }
        }

        // Keep the optimistic message as-is
        return optMsg;
    });

    // Remove duplicates - prefer updated optimistic messages over real ones
    const finalMessages = [];
    const seenIds = new Set();

    [...updatedOptimistic, ...realMessages].forEach(msg => {
        const msgId = String(msg.id); // Convert to string for consistent comparison
        if (!seenIds.has(msgId)) {
            seenIds.add(msgId);
            finalMessages.push(msg);
        }
    });

    return finalMessages.sort((a, b) =>
        new Date(a.created_at) - new Date(b.created_at)
    );
};

// Add deduplication helper - handles both string and numeric IDs
const deduplicateMessages = (messages) => {
    const seen = new Set();
    return messages.filter(message => {
        const key = String(message.id); // Convert to string for consistent comparison
        if (seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    });
};

// FIXED: Group messages by date with proper date comparison
const groupMessagesByDate = (messages) => {
    if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };

    const grouped = [];
    let currentDate = null;
    let currentDateId = null;
    const dateMessageMap = {};

    // Sort messages by date first
    const sortedMessages = [...messages].sort((a, b) =>
        new Date(a.created_at) - new Date(b.created_at)
    );

    sortedMessages.forEach((message) => {
        try {
            const messageDate = formatMessageGroupDate(message.created_at);

            if (messageDate !== currentDate) {
                currentDateId = `date-${messageDate}-${Date.now()}-${Math.random()}`;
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
        } catch (error) {
            console.error('Error grouping message by date:', error);
        }
    });

    return { grouped, dateMessageMap };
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
    const [searchTerm, setSearchTerm] = useState('');
    const [screenSize, setScreenSize] = useState({
        isMobile: window.innerWidth < 768,
        isTablet: window.innerWidth >= 768 && window.innerWidth < 1024,
        isDesktop: window.innerWidth >= 1024
    });
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);
    const [showSkeleton, setShowSkeleton] = useState(true);
    const [hasDataLoaded, setHasDataLoaded] = useState(false);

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

    // Helper function to get user avatar
    const getImageSrc = useCallback((userItem) => {
        if (!userItem) return avatar;

        if (userItem?.image_data && userItem?.image_mimetype) {
            return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
        }
        const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
    }, []);

    // Get user courses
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

    // Get course groups for the current user
    const { data: courseGroup = [], isLoading: groupsLoading } = useQuery({
        queryKey: ['course-groups', user?.user_id, user?.role, allUsers],
        queryFn: async () => {
            if (!user || allUsers.length === 0) return [];

            try {
                return await queryFnWithRetry(async () => {
                    const userCourses = getUserCourses();
                    if (userCourses.length === 0) return [];

                    const groupsWithDetails = [];

                    for (const course of userCourses) {
                        try {
                            const groupRes = await axiosSecure.get(
                                `/course-group/${course.courseTeacherId}/${course.courseCode}`
                            );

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

    // Get unread counts
    const { data: groupUnreadCounts = {} } = useQuery({
        queryKey: ['course-group-unread-counts', user?.user_id],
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
    });

    // Fetch group messages for selected group
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['course-group-messages', selectedGroup?.id],
        queryFn: async () => {
            if (!selectedGroup) return [];

            try {
                const res = await axiosSecure.get(`/course-group-messages/${selectedGroup.id}`);
                const transformedMessages = res.data.map(message => ({
                    ...message,
                    is_read_by_current_user: message.sender_id === user.user_id ? true : (message.is_read_by_current_user || false)
                }));
                return transformedMessages;
            } catch (error) {
                console.error('Error fetching group messages:', error);
                if (!error.config?._retry) {
                    toast.error('Error fetching group messages');
                }
                return [];
            }
        },
        refetchInterval: selectedGroup ? 3000 : false,
        enabled: !!selectedGroup,
        staleTime: 10000,
    });

    // NEW: Function to mark messages as read
    const markMessagesAsRead = useCallback(async (messageIds) => {
        if (!user?.user_id || !selectedGroup?.id || !messageIds || messageIds.length === 0) {
            return;
        }

        try {
            await axiosSecure.patch('/course-group-messages/mark-read', {
                message_ids: messageIds,
                user_id: user.user_id,
                group_id: selectedGroup.id
            });

            // Invalidate queries to refresh unread counts and message status
            queryClient.invalidateQueries(['course-group-messages', selectedGroup.id]);
            queryClient.invalidateQueries(['course-group-unread-counts', user.user_id]);
        } catch (error) {
            console.error('Error marking messages as read:', error);
            // Don't show toast for this error as it's not critical for user experience
        }
    }, [user?.user_id, selectedGroup?.id, axiosSecure, queryClient]);

    // NEW: Effect to mark messages as read when they become visible
    useEffect(() => {
        if (!selectedGroup || !user?.user_id || messages.length === 0) return;

        // Get unread messages that are from other users
        const unreadMessages = messages.filter(message =>
            message.sender_id !== user.user_id &&
            !message.is_read_by_current_user
        );

        if (unreadMessages.length > 0) {
            const unreadMessageIds = unreadMessages.map(msg => msg.id);
            markMessagesAsRead(unreadMessageIds);
        }
    }, [messages, selectedGroup, user?.user_id, markMessagesAsRead]);

    // NEW: Effect to mark messages as read when user scrolls to them
    useEffect(() => {
        const handleScroll = debounce(() => {
            if (!messagesContainerRef.current || !selectedGroup || !user?.user_id) return;

            const container = messagesContainerRef.current;
            const { scrollTop, scrollHeight, clientHeight } = container;

            // If user is near the bottom (within 100px), mark all unread messages as read
            if (scrollHeight - (scrollTop + clientHeight) < 100) {
                const unreadMessages = messages.filter(message =>
                    message.sender_id !== user.user_id &&
                    !message.is_read_by_current_user
                );

                if (unreadMessages.length > 0) {
                    const unreadMessageIds = unreadMessages.map(msg => msg.id);
                    markMessagesAsRead(unreadMessageIds);
                }
            }
        }, 500);

        const container = messagesContainerRef.current;
        if (container) {
            container.addEventListener('scroll', handleScroll);
            return () => container.removeEventListener('scroll', handleScroll);
        }
    }, [messages, selectedGroup, user?.user_id, markMessagesAsRead]);

    // MEMOIZED CALCULATIONS
    const allMessages = useMemo(() => {
        const merged = mergeOptimisticMessages(messages || [], optimisticMessages || []);
        return deduplicateMessages(merged);
    }, [messages, optimisticMessages]);

    // FIXED: Group messages by date first, then group consecutive messages
    const groupedMessages = useMemo(() => {
        if (!allMessages || allMessages.length === 0) return [];

        // First group by date
        const { grouped } = groupMessagesByDate(allMessages);

        // Then group consecutive messages within each date
        return groupConsecutiveMessages(grouped);
    }, [allMessages]);

    // Get unread count
    const getUnreadCount = useCallback((groupId) => {
        if (groupUnreadCounts[groupId] !== undefined && groupUnreadCounts[groupId] !== null) {
            return groupUnreadCounts[groupId];
        }
        return 0;
    }, [groupUnreadCounts]);

    // Get message status
    const getMessageStatus = (message, currentUserId) => {
        if (message.sending) return 'sending';
        if (message.failed) return 'failed';
        if (message.isOptimistic) return 'sending';
        if (message.sender_id === currentUserId) return 'sent';
        return message.is_read_by_current_user ? 'read' : 'delivered';
    };

    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

        // Validate user authorization
        const userCourses = getUserCourses();
        const canSendMessage = userCourses.some(course =>
            course.courseTeacherId === selectedGroup.course_teacher_id &&
            course.courseCode === selectedGroup.course_code
        );

        if (!canSendMessage) {
            toast.error('You are not authorized to send messages in this group');
            return;
        }

        setIsSending(true);
        setSendNotice("Sending message...");

        const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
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
            is_read_by_current_user: true,
            isOptimistic: true,
            sending: true,
            failed: false
        };

        // Add optimistic message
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
                message_content: newMessage.trim(),
                group_id: selectedGroup.id
            };

            const res = await axiosSecure.post('/course-group-messages', messageData);

            // ✅ UPDATED: Keep original structure, just update ID and status
            setOptimisticMessages(prev =>
                prev.map(msg =>
                    msg.id === tempId
                        ? {
                            ...msg, // Keep the original optimistic message structure
                            id: res.data.id, // Only update the ID to real one
                            isOptimistic: false,
                            sending: false,
                            failed: false
                        }
                        : msg
                )
            );

            setSendNotice("Message sent!");
            setTimeout(() => setSendNotice(null), 1200);

            // Invalidate queries after successful send
            setTimeout(() => {
                queryClient.invalidateQueries(['course-group-messages', selectedGroup.id]);
                queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);
            }, 100);

        } catch (error) {
            console.error('Error sending message:', error);
            toast.error('Failed to send message');

            // Mark as failed
            setOptimisticMessages(prev =>
                prev.map(msg =>
                    msg.id === tempId
                        ? { ...msg, failed: true, sending: false }
                        : msg
                )
            );

            setSendNotice("Failed to send message");
            setTimeout(() => setSendNotice(null), 2000);
        } finally {
            setIsSending(false);
        }
    };

    // Handle group selection
    const handleGroupSelect = (group) => {
        setSelectedGroup(group);
        setCurrentGroupId(group.cId);

        // Close sidebar on mobile/tablet
        if (screenSize.isMobile) {
            setIsSidebarOpen(false);
        }
        if (screenSize.isTablet) {
            setIsTabletSidebarOpen(false);
        }
    };

    // Handle key press
    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // Handle responsive layout
    useEffect(() => {
        const handleResize = debounce(() => {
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
        }, 250);

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isSidebarOpen, isTabletSidebarOpen]);

    // Effect to control skeleton display
    useEffect(() => {
        if ((!groupsLoading && !usersLoading) && !hasDataLoaded) {
            const timer = setTimeout(() => {
                setShowSkeleton(false);
                setHasDataLoaded(true);
            }, 600);

            return () => clearTimeout(timer);
        }
    }, [groupsLoading, usersLoading, hasDataLoaded]);

    // Resource cleanup
    useEffect(() => {
        return () => {
            queryClient.cancelQueries(['course-group-messages']);
            queryClient.cancelQueries(['course-groups']);
            queryClient.cancelQueries(['all-users']);
            queryClient.cancelQueries(['course-group-unread-counts']);
        };
    }, [queryClient]);

    // Clear optimistic messages when group changes
    useEffect(() => {
        // Clear all optimistic messages when selected group changes
        setOptimisticMessages([]);
    }, [selectedGroup?.id]); // This will run whenever the selected group ID changes

    // Reset skeleton when component mounts
    useEffect(() => {
        setShowSkeleton(true);
        setHasDataLoaded(false);

        return () => {
            setShowSkeleton(false);
            setHasDataLoaded(false);
        };
    }, []);

    // Update the cleanup interval to keep messages for longer
    useEffect(() => {
        const cleanupOptimisticMessages = () => {
            setOptimisticMessages(prev =>
                prev.filter(msg => {
                    const messageAge = Date.now() - new Date(msg.created_at).getTime();

                    // Keep if still sending
                    if (msg.sending) return true;

                    // Keep failed messages for 30 minutes
                    if (msg.failed && messageAge < 30 * 60 * 1000) return true;

                    // Keep confirmed messages for 10 minutes  
                    if (!msg.failed && !msg.sending && messageAge < 10 * 60 * 1000) return true;

                    // Remove everything else
                    return false;
                })
            );
        };

        const interval = setInterval(cleanupOptimisticMessages, 60000);
        return () => clearInterval(interval);
    }, []);

    // Auto-scroll for messages
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && allMessages.length > 0) {
            const scrollContainer = messagesContainerRef.current;
            requestAnimationFrame(() => {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            });
        }
    }, [allMessages, isAutoScrollEnabled]);

    const handleMessagesScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 100);
        }
    };

    // // Debugging effect to track message flow and dates
    // useEffect(() => {
    //     console.log('All Messages:', allMessages.length);
    //     console.log('Grouped Messages:', groupedMessages.length);

    //     if (allMessages.length > 0) {
    //         console.log('Sample messages with dates:');
    //         allMessages.slice(0, 3).forEach((msg, index) => {
    //             console.log(`Message ${index + 1}:`, {
    //                 content: msg.message_content?.substring(0, 50) + '...',
    //                 date: msg.created_at,
    //                 formatted: formatMessageGroupDate(msg.created_at)
    //             });
    //         });
    //     }

    //     if (groupedMessages.length > 0) {
    //         console.log('Grouped messages structure:');
    //         groupedMessages.forEach((group, index) => {
    //             if (group.type === 'date') {
    //                 console.log(`Date Group ${index + 1}:`, group.dateString);
    //             } else {
    //                 console.log(`Message Group ${index + 1}:`, group.messages.length, 'messages from', group.sender_name);
    //             }
    //         });
    //     }
    // }, [allMessages, groupedMessages]);

    // Derive groups with last messages from actual messages data
    const groupsWithLastMessages = useMemo(() =>
        courseGroup.map(group => ({
            ...group,
            unread_count: getUnreadCount(group.id)
        })),
        [courseGroup, getUnreadCount]
    );

    // Filtered groups based on search term
    const filteredGroups = useMemo(() =>
        groupsWithLastMessages.filter(group =>
            group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
        ),
        [groupsWithLastMessages, searchTerm]
    );

    const hasCourses = courseGroup.length > 0;
    const isLoading = groupsLoading || usersLoading;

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
                        <div className="text-center">
                            <div className="w-16 h-16 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-4">
                                <MdGroups className="text-4xl" />
                            </div>
                            <div>
                                <h3 className="text-lg md:text-2xl font-medium mb-2">
                                    {textNoCourses}
                                </h3>
                                <p className="max-w-md">
                                    {subtextNoCourses}
                                </p>
                            </div>
                        </div>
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
            {sendNotice && (
                <div className="fixed top-32 left-36 transform md:top-20 md:left-1/2 md:-translate-x-1/2 bg-gradient-to-b from-teal-800 to-gray-950 text-sm text-white p-2 rounded shadow-lg z-50">
                    {sendNotice}
                </div>
            )}

            <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden bg-white">
                {/* Main header */}
                <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
                    <div className="flex items-center">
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
                        <div
                            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
                            onClick={() => {
                                if (screenSize.isMobile) setIsSidebarOpen(false);
                                if (screenSize.isTablet) setIsTabletSidebarOpen(false);
                            }}
                        />
                    )}

                    {/* Sidebar */}
                    {shouldShowSidebar && (
                        <div
                            ref={sidebarRef}
                            className={`flex flex-col bg-white lg:bg-none customized-shadow ${isMobileOrTablet
                                ? 'fixed inset-y-0 left-0 z-50 w-80 shadow-xl'
                                : 'w-1/5'
                                }`}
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
                                            const unreadCount = getUnreadCount(group.id);

                                            return (
                                                <div
                                                    key={`group-${group.cId}`}
                                                    className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.cId === group.cId
                                                        ? 'bg-teal-50 border border-teal-300 customized-shadow'
                                                        : 'hover:bg-teal-50'
                                                        }`}
                                                    onClick={() => handleGroupSelect(group)}
                                                >
                                                    <div className="relative flex items-center justify-between w-full min-w-0">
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
                                                                </div>

                                                                <div className="flex items-center text-sm truncate">
                                                                    <span>
                                                                        Course Group
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {unreadCount > 0 && (
                                                            <span className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md">
                                                                {unreadCount > 9 ? "9+" : unreadCount}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Chat Area */}
                    {shouldShowChatArea && (
                        <div className={`flex-1 flex flex-col`}>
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
                                                        ? "Your Course Group"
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
                                    <div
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
                                            <div>
                                                {groupedMessages.map((item, groupIndex) => {
                                                    if (item.type === 'date') {
                                                        return (
                                                            <div
                                                                key={`date-${item.id}-${groupIndex}`}
                                                                className="w-[8.4rem] mx-auto flex justify-center my-4"
                                                            >
                                                                <div>
                                                                    <div
                                                                        className="bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300"
                                                                    >
                                                                        {item.dateString}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    } else if (item.type === 'message-group') {
                                                        const isCurrentUser = item.sender_id === user.user_id;
                                                        const showAvatar = !isCurrentUser;

                                                        return (
                                                            <div
                                                                key={`message-group-${groupIndex}-${item.sender_id}`}
                                                                className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
                                                                    } mx-auto mb-5 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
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

                                                                        // Show timestamp for every message
                                                                        const showTimestamp = true;

                                                                        return (
                                                                            <div
                                                                                key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
                                                                                className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
                                                                            >
                                                                                <div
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

                                                                                    {/* Show timestamp for every message */}
                                                                                    {showTimestamp && (
                                                                                        <div className="flex justify-end items-center mt-3 gap-2">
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
                                                                                                                    Seen by others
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
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        );
                                                    }
                                                    return null;
                                                })}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full text-center p-6 drop-shadow">
                                                <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4 drop-shadow">
                                                    <FaUserFriends className="text-3xl text-teal-700" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg md:text-xl font-medium mb-2">
                                                        {textMessArea}
                                                    </h3>
                                                    <p className="max-w-lg mx-auto">
                                                        {subtextMessArea}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {/* Message Input */}
                                    <div className="p-3 border-t border-gray-300 shadow-inner flex-shrink-0">
                                        <form onSubmit={sendMessage} className="flex items-center gap-2">
                                            <div className="flex-1 relative">
                                                <input
                                                    type="text"
                                                    placeholder="Type your message..."
                                                    className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-500"
                                                    value={newMessage}
                                                    onChange={(e) => setNewMessage(e.target.value)}
                                                    onKeyPress={handleKeyPress}
                                                />
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={!newMessage.trim() || !selectedGroup}
                                                className={`p-2.5 rounded-full ${newMessage.trim() && selectedGroup
                                                    ? 'bg-gradient-to-b from-teal-800 to-gray-950 text-white hover:bg-gradient-to-br'
                                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                                    } transition-colors shadow-md`}
                                            >
                                                <IoIosSend className="w-5 h-5" />
                                            </button>
                                        </form>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex items-center justify-center">
                                    <div className="text-center drop-shadow-md">
                                        <span className='hidden md:block'>
                                            <div className="bg-teal-100 w-14 h-14 mx-auto flex items-center justify-center rounded-full mb-2 drop-shadow">
                                                <MdGroups className="text-4xl" />
                                            </div>
                                        </span>
                                        <div className='hidden md:block'>
                                            <h3 className="text-xl font-medium mb-1">
                                                {text}
                                            </h3>
                                            <p className="md:mb-2 lg:mb-0">
                                                {subtext}
                                            </p>
                                        </div>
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
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CoursesGroup;









// // ⚠️ Another Option

// import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import { Helmet } from 'react-helmet-async';
// import { FaUserFriends, FaSearch } from "react-icons/fa";
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import { IoIosSend } from 'react-icons/io';
// import { MdGroups } from 'react-icons/md';
// import { format } from "date-fns";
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
//                 await new Promise(resolve =>
//                     setTimeout(resolve, Math.pow(2, attempt) * 1000)
//                 );
//                 continue;
//             }
//             throw error;
//         }
//     }
// };

// // Format date for grouping - ensure consistent date comparison
// const formatMessageGroupDate = (dateString) => {
//     try {
//         const date = new Date(dateString);
//         const today = new Date();
//         const yesterday = new Date(today);
//         yesterday.setDate(yesterday.getDate() - 1);

//         // Reset times to compare only dates
//         const messageDate = new Date(date);
//         messageDate.setHours(0, 0, 0, 0);
//         today.setHours(0, 0, 0, 0);
//         yesterday.setHours(0, 0, 0, 0);

//         if (messageDate.getTime() === today.getTime()) return 'Today';
//         if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

//         return messageDate.toLocaleDateString('en-US', {
//             weekday: 'long',
//             month: 'short',
//             day: 'numeric',
//             year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
//         });
//     } catch (error) {
//         console.error('Error formatting date:', error);
//         return 'Unknown date';
//     }
// };

// // Enhanced function to group consecutive messages from the same user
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

// // Optimistic messages never disappear - handles both string and numeric IDs
// const mergeOptimisticMessages = (realMessages, optimisticMessages) => {
//     if (!realMessages || realMessages.length === 0) {
//         return optimisticMessages || [];
//     }

//     if (!optimisticMessages || optimisticMessages.length === 0) {
//         return realMessages;
//     }

//     // Create a map of real messages by ID for quick lookup
//     const realMessageMap = new Map();
//     realMessages.forEach(msg => {
//         realMessageMap.set(String(msg.id), msg); // Convert ID to string for consistent comparison
//     });

//     // Keep ALL optimistic messages, only update their status if confirmed
//     const updatedOptimistic = optimisticMessages.map(optMsg => {
//         const optMsgId = String(optMsg.id); // Convert to string for consistent comparison

//         // If this optimistic message exists in real messages, update it
//         if (realMessageMap.has(optMsgId)) {
//             return {
//                 ...realMessageMap.get(optMsgId),
//                 isOptimistic: false,
//                 sending: false,
//                 failed: false
//             };
//         }

//         // Check by content and timestamp for temporary IDs (only if it's a string ID)
//         if (typeof optMsg.id === 'string' && optMsg.id.startsWith('optimistic-')) {
//             const matchingRealMsg = realMessages.find(realMsg =>
//                 realMsg.message_content === optMsg.message_content &&
//                 Math.abs(new Date(realMsg.created_at) - new Date(optMsg.created_at)) < 5000 // 5 second window
//             );

//             if (matchingRealMsg) {
//                 return {
//                     ...matchingRealMsg,
//                     isOptimistic: false,
//                     sending: false,
//                     failed: false
//                 };
//             }
//         }

//         // Keep the optimistic message as-is
//         return optMsg;
//     });

//     // Remove duplicates - prefer updated optimistic messages over real ones
//     const finalMessages = [];
//     const seenIds = new Set();

//     [...updatedOptimistic, ...realMessages].forEach(msg => {
//         const msgId = String(msg.id); // Convert to string for consistent comparison
//         if (!seenIds.has(msgId)) {
//             seenIds.add(msgId);
//             finalMessages.push(msg);
//         }
//     });

//     return finalMessages.sort((a, b) =>
//         new Date(a.created_at) - new Date(b.created_at)
//     );
// };

// // Add deduplication helper - handles both string and numeric IDs
// const deduplicateMessages = (messages) => {
//     const seen = new Set();
//     return messages.filter(message => {
//         const key = String(message.id); // Convert to string for consistent comparison
//         if (seen.has(key)) {
//             return false;
//         }
//         seen.add(key);
//         return true;
//     });
// };

// // Group messages by date with proper date comparison
// const groupMessagesByDate = (messages) => {
//     if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };

//     const grouped = [];
//     let currentDate = null;
//     let currentDateId = null;
//     const dateMessageMap = {};

//     // Sort messages by date first
//     const sortedMessages = [...messages].sort((a, b) =>
//         new Date(a.created_at) - new Date(b.created_at)
//     );

//     sortedMessages.forEach((message) => {
//         try {
//             const messageDate = formatMessageGroupDate(message.created_at);

//             if (messageDate !== currentDate) {
//                 currentDateId = `date-${messageDate}-${Date.now()}-${Math.random()}`;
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
//         } catch (error) {
//             console.error('Error grouping message by date:', error);
//         }
//     });

//     return { grouped, dateMessageMap };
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
//     const [optimisticMessages, setOptimisticMessages] = useState({}); // Changed to object keyed by group ID
//     const [sendNotice, setSendNotice] = useState(null);
//     const [searchTerm, setSearchTerm] = useState('');
//     const [screenSize, setScreenSize] = useState({
//         isMobile: window.innerWidth < 768,
//         isTablet: window.innerWidth >= 768 && window.innerWidth < 1024,
//         isDesktop: window.innerWidth >= 1024
//     });
//     const [selectedGroup, setSelectedGroup] = useState(null);
//     const [isSidebarOpen, setIsSidebarOpen] = useState(false);
//     const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);
//     const [showSkeleton, setShowSkeleton] = useState(true);
//     const [hasDataLoaded, setHasDataLoaded] = useState(false);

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
//         staleTime: 2 * 60 * 1000,
//     });

//     // Helper function to get user avatar
//     const getImageSrc = useCallback((userItem) => {
//         if (!userItem) return avatar;

//         if (userItem?.image_data && userItem?.image_mimetype) {
//             return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//         }
//         const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
//     }, []);

//     // Get user courses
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

//     // Get course groups for the current user
//     const { data: courseGroup = [], isLoading: groupsLoading } = useQuery({
//         queryKey: ['course-groups', user?.user_id, user?.role, allUsers],
//         queryFn: async () => {
//             if (!user || allUsers.length === 0) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     const userCourses = getUserCourses();
//                     if (userCourses.length === 0) return [];

//                     const groupsWithDetails = [];

//                     for (const course of userCourses) {
//                         try {
//                             const groupRes = await axiosSecure.get(
//                                 `/course-group/${course.courseTeacherId}/${course.courseCode}`
//                             );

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

//     // Get unread counts
//     const { data: groupUnreadCounts = {} } = useQuery({
//         queryKey: ['course-group-unread-counts', user?.user_id],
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
//         refetchInterval: 3000,
//         refetchOnWindowFocus: true
//     });

//     // Fetch group messages for selected group
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['course-group-messages', selectedGroup?.id],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 const res = await axiosSecure.get(`/course-group-messages/${selectedGroup.id}`);
//                 const transformedMessages = res.data.map(message => ({
//                     ...message,
//                     is_read_by_current_user: message.sender_id === user.user_id ? true : (message.is_read_by_current_user || false)
//                 }));
//                 return transformedMessages;
//             } catch (error) {
//                 console.error('Error fetching group messages:', error);
//                 if (!error.config?._retry) {
//                     toast.error('Error fetching group messages');
//                 }
//                 return [];
//             }
//         },
//         refetchInterval: selectedGroup ? 3000 : false,
//         enabled: !!selectedGroup,
//         staleTime: 1000, // Reduced from 10000 to 1000ms for faster updates
//     });

//     // NEW: Function to mark messages as read
//     const markMessagesAsRead = useCallback(async (messageIds) => {
//         if (!user?.user_id || !selectedGroup?.id || !messageIds || messageIds.length === 0) {
//             return;
//         }

//         try {
//             await axiosSecure.patch('/course-group-messages/mark-read', {
//                 message_ids: messageIds,
//                 user_id: user.user_id,
//                 group_id: selectedGroup.id
//             });

//             // Invalidate queries to refresh unread counts and message status
//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.id]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user.user_id]);
//         } catch (error) {
//             console.error('Error marking messages as read:', error);
//             // Don't show toast for this error as it's not critical for user experience
//         }
//     }, [user?.user_id, selectedGroup?.id, axiosSecure, queryClient]);

//     // NEW: Effect to mark messages as read when they become visible
//     useEffect(() => {
//         if (!selectedGroup || !user?.user_id || messages.length === 0) return;

//         // Get unread messages that are from other users
//         const unreadMessages = messages.filter(message =>
//             message.sender_id !== user.user_id &&
//             !message.is_read_by_current_user
//         );

//         if (unreadMessages.length > 0) {
//             const unreadMessageIds = unreadMessages.map(msg => msg.id);
//             markMessagesAsRead(unreadMessageIds);
//         }
//     }, [messages, selectedGroup, user?.user_id, markMessagesAsRead]);

//     // NEW: Effect to mark messages as read when user scrolls to them
//     useEffect(() => {
//         const handleScroll = debounce(() => {
//             if (!messagesContainerRef.current || !selectedGroup || !user?.user_id) return;

//             const container = messagesContainerRef.current;
//             const { scrollTop, scrollHeight, clientHeight } = container;

//             // If user is near the bottom (within 100px), mark all unread messages as read
//             if (scrollHeight - (scrollTop + clientHeight) < 100) {
//                 const unreadMessages = messages.filter(message =>
//                     message.sender_id !== user.user_id &&
//                     !message.is_read_by_current_user
//                 );

//                 if (unreadMessages.length > 0) {
//                     const unreadMessageIds = unreadMessages.map(msg => msg.id);
//                     markMessagesAsRead(unreadMessageIds);
//                 }
//             }
//         }, 500);

//         const container = messagesContainerRef.current;
//         if (container) {
//             container.addEventListener('scroll', handleScroll);
//             return () => container.removeEventListener('scroll', handleScroll);
//         }
//     }, [messages, selectedGroup, user?.user_id, markMessagesAsRead]);

//     // MEMOIZED CALCULATIONS
//     // Get optimistic messages for current group only
//     const currentGroupOptimisticMessages = useMemo(() => {
//         return optimisticMessages[selectedGroup?.id] || [];
//     }, [optimisticMessages, selectedGroup?.id]);

//     const allMessages = useMemo(() => {
//         const merged = mergeOptimisticMessages(messages || [], currentGroupOptimisticMessages);
//         return deduplicateMessages(merged);
//     }, [messages, currentGroupOptimisticMessages]);

//     // FIXED: Group messages by date first, then group consecutive messages
//     const groupedMessages = useMemo(() => {
//         if (!allMessages || allMessages.length === 0) return [];

//         // First group by date
//         const { grouped } = groupMessagesByDate(allMessages);

//         // Then group consecutive messages within each date
//         return groupConsecutiveMessages(grouped);
//     }, [allMessages]);

//     // Get unread count
//     const getUnreadCount = useCallback((groupId) => {
//         if (groupUnreadCounts[groupId] !== undefined && groupUnreadCounts[groupId] !== null) {
//             return groupUnreadCounts[groupId];
//         }
//         return 0;
//     }, [groupUnreadCounts]);

//     // Get message status
//     const getMessageStatus = (message, currentUserId) => {
//         if (message.sending) return 'sending';
//         if (message.failed) return 'failed';
//         if (message.isOptimistic) return 'sending';
//         if (message.sender_id === currentUserId) return 'sent';
//         return message.is_read_by_current_user ? 'read' : 'delivered';
//     };

//     const sendMessage = async (e) => {
//         e?.preventDefault();
//         if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

//         // Validate user authorization
//         const userCourses = getUserCourses();
//         const canSendMessage = userCourses.some(course =>
//             course.courseTeacherId === selectedGroup.course_teacher_id &&
//             course.courseCode === selectedGroup.course_code
//         );

//         if (!canSendMessage) {
//             toast.error('You are not authorized to send messages in this group');
//             return;
//         }

//         setIsSending(true);
//         setSendNotice("Sending message...");

//         const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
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
//             is_read_by_current_user: true,
//             isOptimistic: true,
//             sending: true,
//             failed: false
//         };

//         // Add optimistic message to current group only
//         setOptimisticMessages(prev => ({
//             ...prev,
//             [selectedGroup.id]: [...(prev[selectedGroup.id] || []), optimisticMessage]
//         }));

//         setNewMessage('');
//         setIsAutoScrollEnabled(true);

//         try {
//             const messageData = {
//                 sender_id: user.user_id,
//                 sender_email: user.email,
//                 sender_role: user.role,
//                 sender_image: getImageSrc(user),
//                 sender_name: `${user.first_name} ${user.last_name}`,
//                 message_content: newMessage.trim(),
//                 group_id: selectedGroup.id
//             };

//             const res = await axiosSecure.post('/course-group-messages', messageData);

//             // Update optimistic message in current group only
//             setOptimisticMessages(prev => ({
//                 ...prev,
//                 [selectedGroup.id]: prev[selectedGroup.id]?.map(msg =>
//                     msg.id === tempId
//                         ? {
//                             ...msg, // Keep the original optimistic message structure
//                             id: res.data.id, // Only update the ID to real one
//                             isOptimistic: false,
//                             sending: false,
//                             failed: false
//                         }
//                         : msg
//                 ) || []
//             }));

//             setSendNotice("Message sent!");
//             setTimeout(() => setSendNotice(null), 1200);

//             // Invalidate queries after successful send
//             setTimeout(() => {
//                 queryClient.invalidateQueries(['course-group-messages', selectedGroup.id]);
//                 queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);
//             }, 100);

//         } catch (error) {
//             console.error('Error sending message:', error);
//             toast.error('Failed to send message');

//             // Mark as failed in current group only
//             setOptimisticMessages(prev => ({
//                 ...prev,
//                 [selectedGroup.id]: prev[selectedGroup.id]?.map(msg =>
//                     msg.id === tempId
//                         ? { ...msg, failed: true, sending: false }
//                         : msg
//                 ) || []
//             }));

//             setSendNotice("Failed to send message");
//             setTimeout(() => setSendNotice(null), 2000);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     // Handle group selection
//     const handleGroupSelect = (group) => {
//         setSelectedGroup(group);
//         setCurrentGroupId(group.cId);

//         // Close sidebar on mobile/tablet
//         if (screenSize.isMobile) {
//             setIsSidebarOpen(false);
//         }
//         if (screenSize.isTablet) {
//             setIsTabletSidebarOpen(false);
//         }
//     };

//     // Handle key press
//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             sendMessage();
//         }
//     };

//     // Handle responsive layout
//     useEffect(() => {
//         const handleResize = debounce(() => {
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
//         }, 250);

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, [isSidebarOpen, isTabletSidebarOpen]);

//     // Effect to control skeleton display
//     useEffect(() => {
//         if ((!groupsLoading && !usersLoading) && !hasDataLoaded) {
//             const timer = setTimeout(() => {
//                 setShowSkeleton(false);
//                 setHasDataLoaded(true);
//             }, 600);

//             return () => clearTimeout(timer);
//         }
//     }, [groupsLoading, usersLoading, hasDataLoaded]);

//     // Resource cleanup
//     useEffect(() => {
//         return () => {
//             queryClient.cancelQueries(['course-group-messages']);
//             queryClient.cancelQueries(['course-groups']);
//             queryClient.cancelQueries(['all-users']);
//             queryClient.cancelQueries(['course-group-unread-counts']);
//         };
//     }, [queryClient]);

//     // No need to clear all optimistic messages, they are now group-specific
//     useEffect(() => {
//         // When switching groups, ensure messages are fresh
//         if (selectedGroup) {
//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.id]);
//         }
//     }, [selectedGroup?.id, queryClient]);

//     // Reset skeleton when component mounts
//     useEffect(() => {
//         setShowSkeleton(true);
//         setHasDataLoaded(false);

//         return () => {
//             setShowSkeleton(false);
//             setHasDataLoaded(false);
//         };
//     }, []);

//     // Update the cleanup interval to keep messages for longer (group-specific)
//     useEffect(() => {
//         const cleanupOptimisticMessages = () => {
//             setOptimisticMessages(prev => {
//                 const updated = { ...prev };
//                 Object.keys(updated).forEach(groupId => {
//                     updated[groupId] = updated[groupId].filter(msg => {
//                         const messageAge = Date.now() - new Date(msg.created_at).getTime();

//                         // Keep if still sending
//                         if (msg.sending) return true;

//                         // Keep failed messages for 30 minutes
//                         if (msg.failed && messageAge < 30 * 60 * 1000) return true;

//                         // Keep confirmed messages for 10 minutes  
//                         if (!msg.failed && !msg.sending && messageAge < 10 * 60 * 1000) return true;

//                         // Remove everything else
//                         return false;
//                     });

//                     // Remove empty arrays
//                     if (updated[groupId].length === 0) {
//                         delete updated[groupId];
//                     }
//                 });
//                 return updated;
//             });
//         };

//         const interval = setInterval(cleanupOptimisticMessages, 60000);
//         return () => clearInterval(interval);
//     }, []);

//     // Auto-scroll for messages
//     useEffect(() => {
//         if (isAutoScrollEnabled && messagesContainerRef.current && allMessages.length > 0) {
//             const scrollContainer = messagesContainerRef.current;
//             requestAnimationFrame(() => {
//                 scrollContainer.scrollTop = scrollContainer.scrollHeight;
//             });
//         }
//     }, [allMessages, isAutoScrollEnabled]);

//     const handleMessagesScroll = () => {
//         if (messagesContainerRef.current) {
//             const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
//             setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 100);
//         }
//     };

//     // Debugging effect to track message flow and dates
//     useEffect(() => {
//         console.log('All Messages:', allMessages.length);
//         console.log('Grouped Messages:', groupedMessages.length);

//         if (allMessages.length > 0) {
//             console.log('Sample messages with dates:');
//             allMessages.slice(0, 3).forEach((msg, index) => {
//                 console.log(`Message ${index + 1}:`, {
//                     content: msg.message_content?.substring(0, 50) + '...',
//                     date: msg.created_at,
//                     formatted: formatMessageGroupDate(msg.created_at)
//                 });
//             });
//         }

//         if (groupedMessages.length > 0) {
//             console.log('Grouped messages structure:');
//             groupedMessages.forEach((group, index) => {
//                 if (group.type === 'date') {
//                     console.log(`Date Group ${index + 1}:`, group.dateString);
//                 } else {
//                     console.log(`Message Group ${index + 1}:`, group.messages.length, 'messages from', group.sender_name);
//                 }
//             });
//         }
//     }, [allMessages, groupedMessages]);

//     // Derive groups with last messages from actual messages data
//     const groupsWithLastMessages = useMemo(() =>
//         courseGroup.map(group => ({
//             ...group,
//             unread_count: getUnreadCount(group.id)
//         })),
//         [courseGroup, getUnreadCount]
//     );

//     // Filtered groups based on search term
//     const filteredGroups = useMemo(() =>
//         groupsWithLastMessages.filter(group =>
//             group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
//         ),
//         [groupsWithLastMessages, searchTerm]
//     );

//     const hasCourses = courseGroup.length > 0;
//     const isLoading = groupsLoading || usersLoading;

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
//                                 {[...Array(9)].map((_, i) => (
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
//                         <div className="text-center">
//                             <div className="w-16 h-16 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-4">
//                                 <MdGroups className="text-4xl" />
//                             </div>
//                             <div>
//                                 <h3 className="text-lg md:text-2xl font-medium mb-2">
//                                     {textNoCourses}
//                                 </h3>
//                                 <p className="max-w-md">
//                                     {subtextNoCourses}
//                                 </p>
//                             </div>
//                         </div>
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
//             {sendNotice && (
//                 <div className="fixed top-32 left-36 transform md:top-20 md:left-1/2 md:-translate-x-1/2 bg-gradient-to-b from-teal-800 to-gray-950 text-sm text-white p-2 rounded shadow-lg z-50">
//                     {sendNotice}
//                 </div>
//             )}

//             <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden bg-white">
//                 {/* Main header */}
//                 <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
//                     <div className="flex items-center">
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
//                         <div
//                             className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
//                             onClick={() => {
//                                 if (screenSize.isMobile) setIsSidebarOpen(false);
//                                 if (screenSize.isTablet) setIsTabletSidebarOpen(false);
//                             }}
//                         />
//                     )}

//                     {/* Sidebar */}
//                     {shouldShowSidebar && (
//                         <div
//                             ref={sidebarRef}
//                             className={`flex flex-col bg-white lg:bg-none customized-shadow ${isMobileOrTablet
//                                 ? 'fixed inset-y-0 left-0 z-50 w-80 shadow-xl'
//                                 : 'w-1/5'
//                                 }`}
//                         >
//                             {/* Mobile/Tablet sidebar header */}
//                             {isMobileOrTablet && (
//                                 <div className="flex items-center justify-between p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white">
//                                     <div className='drop-shadow'>
//                                         <h3 className="font-semibold">Courses Groups</h3>
//                                         <p className="text-xs">
//                                             {user?.role === 'teacher' ? 'Manage your course groups' : 'Connect with your course teacher'}
//                                         </p>
//                                     </div>
//                                     <button
//                                         onClick={() => {
//                                             if (screenSize.isMobile) setIsSidebarOpen(false);
//                                             if (screenSize.isTablet) setIsTabletSidebarOpen(false);
//                                         }}
//                                         className="rounded-full hover:bg-teal-900 hidden lg:hidden md:block"
//                                         title='Collapse menu'
//                                     >
//                                         <PanelLeftClose />
//                                     </button>
//                                     <div className="block md:hidden" ><Notification /></div>
//                                 </div>
//                             )}

//                             {/* Search Bar */}
//                             <div className="p-3 border-b border-gray-300 shadow-md flex-shrink-0">
//                                 <div className="relative">
//                                     <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600" />
//                                     <input
//                                         type="text"
//                                         placeholder="Search course groups..."
//                                         className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-600"
//                                         value={searchTerm}
//                                         onChange={(e) => setSearchTerm(e.target.value)}
//                                     />
//                                 </div>

//                                 <h1 className='mt-3 font-semibold'>My Course Groups</h1>
//                             </div>

//                             {/* Groups List */}
//                             <div className="flex-1 overflow-y-auto min-h-0">
//                                 {filteredGroups.length === 0 ? (
//                                     <div className="flex flex-col items-center justify-center h-full p-6 text-center">
//                                         <MdGroups className="text-4xl text-gray-700" />
//                                         <p>
//                                             {isLoading ? 'Loading course groups...' : 'No course groups found'}
//                                         </p>
//                                     </div>
//                                 ) : (
//                                     <div className="p-2">
//                                         {filteredGroups.map((group) => {
//                                             const unreadCount = getUnreadCount(group.id);

//                                             return (
//                                                 <div
//                                                     key={`group-${group.cId}`}
//                                                     className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.cId === group.cId
//                                                         ? 'bg-teal-50 border border-teal-300 customized-shadow'
//                                                         : 'hover:bg-teal-50'
//                                                         }`}
//                                                     onClick={() => handleGroupSelect(group)}
//                                                 >
//                                                     <div className="relative flex items-center justify-between w-full min-w-0">
//                                                         <div className="flex items-center w-full min-w-0">
//                                                             <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
//                                                                 <FaUserFriends
//                                                                     className={`text-2xl ${selectedGroup?.cId === group.cId
//                                                                         ? 'text-teal-600'
//                                                                         : 'none'
//                                                                         }`}
//                                                                 />
//                                                             </div>
//                                                             <div className="flex-1 min-w-0 overflow-hidden">
//                                                                 <div className='flex justify-between items-center gap-2'>
//                                                                     <h4 className="font-semibold truncate">
//                                                                         {group.group_name}
//                                                                     </h4>
//                                                                 </div>

//                                                                 <div className="flex items-center text-sm truncate">
//                                                                     <span>
//                                                                         Course Group
//                                                                     </span>
//                                                                 </div>
//                                                             </div>
//                                                         </div>

//                                                         {unreadCount > 0 && (
//                                                             <span className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md">
//                                                                 {unreadCount > 9 ? "9+" : unreadCount}
//                                                             </span>
//                                                         )}
//                                                     </div>
//                                                 </div>
//                                             );
//                                         })}
//                                     </div>
//                                 )}
//                             </div>
//                         </div>
//                     )}

//                     {/* Chat Area */}
//                     {shouldShowChatArea && (
//                         <div className={`flex-1 flex flex-col`}>
//                             {selectedGroup ? (
//                                 <>
//                                     {/* Chat Header */}
//                                     <div className="p-3 border-b border-gray-300 flex items-center justify-between shadow-md flex-shrink-0">
//                                         <div className="flex items-center">
//                                             <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3">
//                                                 <FaUserFriends className="text-2xl text-teal-600" />
//                                             </div>
//                                             <div>
//                                                 <h3 className="font-semibold">
//                                                     {selectedGroup?.group_name || "Course Group"}
//                                                 </h3>
//                                                 <p className="text-xs font-medium">
//                                                     {user?.role === "teacher"
//                                                         ? "Your Course Group"
//                                                         : "Your course group"}
//                                                 </p>
//                                             </div>
//                                         </div>
//                                         <div>
//                                             {isMobileOrTablet && (
//                                                 <button
//                                                     onClick={() => {
//                                                         if (screenSize.isMobile) setIsSidebarOpen(true);
//                                                         if (screenSize.isTablet) setIsTabletSidebarOpen(true);
//                                                     }}
//                                                     className="p-2 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
//                                                     title='Open menu'
//                                                 >
//                                                     <PanelLeftOpen className="text-3xl" />
//                                                 </button>
//                                             )}
//                                         </div>
//                                     </div>

//                                     {/* Messages Area with proper scrolling */}
//                                     <div
//                                         ref={messagesContainerRef}
//                                         onScroll={handleMessagesScroll}
//                                         className="flex-1 overflow-y-auto min-h-0 px-3"
//                                         style={{
//                                             height: isMobileOrTablet ? 'calc(100vh - 180px)' : 'auto'
//                                         }}
//                                     >
//                                         {messagesLoading && allMessages.length === 0 ? (
//                                             <div className="space-y-4">
//                                                 {[...Array(3)].map((_, i) => (
//                                                     <MessageSkeleton key={`loading-skeleton-${i}`} isIncoming={i % 2 === 0} />
//                                                 ))}
//                                             </div>
//                                         ) : groupedMessages && groupedMessages.length > 0 ? (
//                                             <div>
//                                                 {groupedMessages.map((item, groupIndex) => {
//                                                     if (item.type === 'date') {
//                                                         return (
//                                                             <div
//                                                                 key={`date-${item.id}-${groupIndex}`}
//                                                                 className="w-[8.4rem] mx-auto flex justify-center my-4"
//                                                             >
//                                                                 <div>
//                                                                     <div
//                                                                         className="bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300"
//                                                                     >
//                                                                         {item.dateString}
//                                                                     </div>
//                                                                 </div>
//                                                             </div>
//                                                         );
//                                                     } else if (item.type === 'message-group') {
//                                                         const isCurrentUser = item.sender_id === user.user_id;
//                                                         const showAvatar = !isCurrentUser;

//                                                         return (
//                                                             <div
//                                                                 key={`message-group-${groupIndex}-${item.sender_id}`}
//                                                                 className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
//                                                                     } mx-auto mb-5 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
//                                                             >
//                                                                 {showAvatar && (
//                                                                     <div className="flex flex-col items-center gap-1 flex-shrink-0">
//                                                                         <img
//                                                                             src={item.sender_image || getImageSrc({ user_id: item.sender_id })}
//                                                                             alt={item.sender_name}
//                                                                             className="w-8 h-8 rounded-full object-cover border-2 border-gray-300"
//                                                                             onError={(e) => {
//                                                                                 e.target.src = getImageSrc({ user_id: item.sender_id });
//                                                                             }}
//                                                                         />
//                                                                     </div>
//                                                                 )}

//                                                                 {isCurrentUser && <div className="w-8 flex-shrink-0" />}

//                                                                 <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
//                                                                     {item.messages.map((message, messageIndex) => {
//                                                                         const isOptimistic = message.isOptimistic;
//                                                                         const messageStatus = getMessageStatus(message, user.user_id);
//                                                                         const isFirstInGroup = messageIndex === 0;

//                                                                         // Show timestamp for every message
//                                                                         const showTimestamp = true;

//                                                                         return (
//                                                                             <div
//                                                                                 key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
//                                                                                 className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                                             >
//                                                                                 <div
//                                                                                     className={`p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
//                                                                                         ? isOptimistic
//                                                                                             ? 'bg-gray-200 rounded-br-none'
//                                                                                             : 'bg-gray-100 border rounded-br-none'
//                                                                                         : isOptimistic
//                                                                                             ? 'bg-gray-100 rounded-tl-none border border-gray-200'
//                                                                                             : 'bg-white rounded-tl-none border border-gray-200'
//                                                                                         } ${message.failed ? 'border border-red-300' : ''}`}
//                                                                                     style={{
//                                                                                         boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
//                                                                                     }}
//                                                                                 >
//                                                                                     {!isCurrentUser && isFirstInGroup && (
//                                                                                         <span className="font-medium text-xs text-teal-700 block">
//                                                                                             {message.sender_name}
//                                                                                         </span>
//                                                                                     )}

//                                                                                     <p className="text-sm whitespace-pre-wrap break-words">
//                                                                                         <span className='font-semibold'>{message.message_content}</span>
//                                                                                         {message.failed && (
//                                                                                             <span className="text-red-500 text-xs ml-1"> (failed)</span>
//                                                                                         )}
//                                                                                     </p>

//                                                                                     {/* Show timestamp for every message */}
//                                                                                     {showTimestamp && (
//                                                                                         <div className="flex justify-end items-center mt-3 gap-2">
//                                                                                             <p className="text-[11px] font-medium">
//                                                                                                 {format(new Date(message.created_at), 'h:mm a')}
//                                                                                             </p>

//                                                                                             {isCurrentUser && (
//                                                                                                 <div className="flex items-center gap-1">
//                                                                                                     {message.sending && (
//                                                                                                         <span className="text-[10px]">(sending...)</span>
//                                                                                                     )}

//                                                                                                     {message.failed && (
//                                                                                                         <span className="text-[10px] text-red-500">(failed)</span>
//                                                                                                     )}

//                                                                                                     {!message.sending && !message.failed && (
//                                                                                                         <>
//                                                                                                             {messageStatus === 'sent' && (
//                                                                                                                 <PiCheckBold className="text-gray-600 text-sm -ml-1" />
//                                                                                                             )}

//                                                                                                             {messageStatus === 'delivered' && (
//                                                                                                                 <span className="text-[10px] font-medium">
//                                                                                                                     Seen by others
//                                                                                                                 </span>
//                                                                                                             )}

//                                                                                                             {messageStatus === 'seen' && (
//                                                                                                                 <div className="flex items-center">
//                                                                                                                     <PiChecksBold className="text-green-600 -ml-1" />
//                                                                                                                 </div>
//                                                                                                             )}
//                                                                                                         </>
//                                                                                                     )}
//                                                                                                 </div>
//                                                                                             )}
//                                                                                         </div>
//                                                                                     )}
//                                                                                 </div>
//                                                                             </div>
//                                                                         );
//                                                                     })}
//                                                                 </div>
//                                                             </div>
//                                                         );
//                                                     }
//                                                     return null;
//                                                 })}
//                                             </div>
//                                         ) : (
//                                             <div className="flex flex-col items-center justify-center h-full text-center p-6 drop-shadow">
//                                                 <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4 drop-shadow">
//                                                     <FaUserFriends className="text-3xl text-teal-700" />
//                                                 </div>
//                                                 <div>
//                                                     <h3 className="text-lg md:text-xl font-medium mb-2">
//                                                         {textMessArea}
//                                                     </h3>
//                                                     <p className="max-w-lg mx-auto">
//                                                         {subtextMessArea}
//                                                     </p>
//                                                 </div>
//                                             </div>
//                                         )}
//                                         <div ref={messagesEndRef} />
//                                     </div>

//                                     {/* Message Input */}
//                                     <div className="p-3 border-t border-gray-300 shadow-inner flex-shrink-0">
//                                         <form onSubmit={sendMessage} className="flex items-center gap-2">
//                                             <div className="flex-1 relative">
//                                                 <input
//                                                     type="text"
//                                                     placeholder="Type your message..."
//                                                     className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-500"
//                                                     value={newMessage}
//                                                     onChange={(e) => setNewMessage(e.target.value)}
//                                                     onKeyPress={handleKeyPress}
//                                                 />
//                                             </div>
//                                             <button
//                                                 type="submit"
//                                                 disabled={!newMessage.trim() || !selectedGroup}
//                                                 className={`p-2.5 rounded-full ${newMessage.trim() && selectedGroup
//                                                     ? 'bg-gradient-to-b from-teal-800 to-gray-950 text-white hover:bg-gradient-to-br'
//                                                     : 'bg-gray-300 text-gray-500 cursor-not-allowed'
//                                                     } transition-colors shadow-md`}
//                                             >
//                                                 <IoIosSend className="w-5 h-5" />
//                                             </button>
//                                         </form>
//                                     </div>
//                                 </>
//                             ) : (
//                                 <div className="flex-1 flex items-center justify-center">
//                                     <div className="text-center drop-shadow-md">
//                                         <span className='hidden md:block'>
//                                             <div className="bg-teal-100 w-14 h-14 mx-auto flex items-center justify-center rounded-full mb-2 drop-shadow">
//                                                 <MdGroups className="text-4xl" />
//                                             </div>
//                                         </span>
//                                         <div className='hidden md:block'>
//                                             <h3 className="text-xl font-medium mb-1">
//                                                 {text}
//                                             </h3>
//                                             <p className="md:mb-2 lg:mb-0">
//                                                 {subtext}
//                                             </p>
//                                         </div>
//                                         {screenSize.isTablet && !selectedGroup && (
//                                             <button
//                                                 onClick={() => setIsTabletSidebarOpen(true)}
//                                                 type="button"
//                                                 className="mt-5 text-white bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br focus:ring-0 font-semibold rounded-lg text-sm px-5 py-2.5 text-center"
//                                             >
//                                                 Open Group List
//                                             </button>
//                                         )}
//                                     </div>
//                                 </div>
//                             )}
//                         </div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default CoursesGroup;





// // // 🔴🔴 Final Code (Don't Remove)
// import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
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

// // Fixed function to merge optimistic messages properly
// const mergeOptimisticMessages = (realMessages, optimisticMessages) => {
//     if (!realMessages || realMessages.length === 0) {
//         return optimisticMessages || [];
//     }

//     if (!optimisticMessages || optimisticMessages.length === 0) {
//         return realMessages;
//     }

//     // Create a map of real messages for quick lookup
//     const realMessageMap = new Map();
//     realMessages.forEach(msg => {
//         realMessageMap.set(msg.id, msg);
//     });

//     // Filter out optimistic messages that have been confirmed by the server
//     const remainingOptimistic = optimisticMessages.filter(optMsg => {
//         // Keep failed messages
//         if (optMsg.failed) return true;

//         // Keep messages that are still sending
//         if (optMsg.sending) return true;

//         // Keep messages that don't exist in real messages
//         return !realMessageMap.has(optMsg.id);
//     });

//     // Combine real messages with remaining optimistic messages
//     const merged = [
//         ...realMessages.map(msg => ({
//             ...msg,
//             isOptimistic: false,
//             sending: false
//         })),
//         ...remainingOptimistic
//     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//     return merged;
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
//         staleTime: 2 * 60 * 1000,
//     });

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

//                     // Transform messages to ensure consistent format
//                     const transformedMessages = res.data.map(message => ({
//                         ...message,
//                         is_read_by_current_user: message.sender_id === user.user_id ? true : (message.is_read_by_current_user || false)
//                     }));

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
//         refetchInterval: selectedGroup ? 15000 : false,
//         refetchOnWindowFocus: true,
//         retry: 2,
//         retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
//         enabled: !!selectedGroup,
//         staleTime: 10000,
//     });

//     // MEMOIZED CALCULATIONS
//     const allMessages = useMemo(() =>
//         mergeOptimisticMessages(messages || [], optimisticMessages || []),
//         [messages, optimisticMessages]
//     );

//     const { grouped, dateMessageMap } = useMemo(() =>
//         groupMessagesByDate(allMessages),
//         [allMessages]
//     );

//     // Group consecutive messages from the same user using enhanced grouping
//     const groupedMessages = useMemo(() =>
//         groupMessagesWithOptimistic(allMessages),
//         [allMessages, groupMessagesWithOptimistic]
//     );

//     // Enhanced unread count function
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

//             // For optimistic messages, use the is_read_by_current_user field
//             // For real messages, also use the same field from junction table
//             return !message.is_read_by_current_user;
//         });

//         return unreadMessages.length;
//     }, [user, allMessages, groupUnreadCounts]);

//     // Simplified message status function using junction table
//     const getMessageStatus = (message, currentUserId) => {
//         if (message.sending) return 'sending';
//         if (message.failed) return 'failed';
//         if (message.isOptimistic) return 'sending';

//         // For messages sent by current user - basic status (can be enhanced later)
//         if (message.sender_id === currentUserId) {
//             return 'sent';
//         }

//         // For received messages - use the junction table field
//         return message.is_read_by_current_user ? 'read' : 'delivered';
//     };

//     // Enhanced mark messages as read function
//     const markMessagesAsRead = async (messageIds = []) => {
//         if (!user || !selectedGroup || messageIds.length === 0) return;

//         try {
//             // Optimistically update the UI first
//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     messageIds.includes(msg.id)
//                         ? { ...msg, is_read_by_current_user: true }
//                         : msg
//                 )
//             );

//             // Then make the API call
//             await queryFnWithRetry(async () => {
//                 await axiosSecure.patch('/course-group-messages/mark-read', {
//                     message_ids: messageIds,
//                     user_id: user.user_id,
//                     group_id: selectedGroup.id
//                 });
//             });

//             // Invalidate queries to sync with server
//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

//         } catch (error) {
//             console.error('Error marking messages as read:', error);

//             // Revert optimistic update on error
//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     messageIds.includes(msg.id)
//                         ? { ...msg, is_read_by_current_user: false }
//                         : msg
//                 )
//             );

//             if (!error.code === 'ERR_NETWORK') {
//                 toast.error('Error marking messages as read');
//             }
//         }
//     };

//     // Debounced mark all messages as read function
//     const markAllMessagesAsRead = useRef(
//         debounce(async (userId, selectedGroup, allMessages) => {
//             if (!userId || !selectedGroup || !allMessages || allMessages.length === 0) return;

//             const unreadMessages = allMessages.filter(message =>
//                 message.sender_id !== userId && !message.is_read_by_current_user
//             );

//             if (unreadMessages.length > 0) {
//                 const messageIds = unreadMessages.map(msg => msg.id);
//                 await markMessagesAsRead(messageIds);
//             }
//         }, 500)
//     ).current;

//     // Derive groups with last messages from actual messages data
//     const groupsWithLastMessages = useMemo(() =>
//         courseGroup.map(group => {
//             const groupMessages = allMessages.filter(msg => msg.group_id === group.id);
//             const sortedMessages = groupMessages.sort((a, b) =>
//                 new Date(b.created_at) - new Date(a.created_at)
//             );
//             const lastMessageFromData = sortedMessages.length > 0 ? sortedMessages[0] : null;

//             return {
//                 ...group,
//                 derived_last_message: lastMessageFromData,
//                 display_last_message: lastMessageFromData || group.last_message,
//                 unread_count: getUnreadCount(group.id)
//             };
//         }),
//         [courseGroup, allMessages, getUnreadCount]
//     );

//     // Filtered groups based on search term
//     const filteredGroups = useMemo(() =>
//         groupsWithLastMessages.filter(group =>
//             group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
//         ),
//         [groupsWithLastMessages, searchTerm]
//     );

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

//     // Clean up old optimistic messages
//     useEffect(() => {
//         const cleanupOptimisticMessages = () => {
//             setOptimisticMessages(prev =>
//                 prev.filter(msg =>
//                     // Keep messages that are still sending or failed within last 5 minutes
//                     msg.sending ||
//                     (msg.failed && (Date.now() - new Date(msg.created_at).getTime() < 5 * 60 * 1000))
//                 )
//             );
//         };

//         const interval = setInterval(cleanupOptimisticMessages, 60000); // Clean up every minute
//         return () => clearInterval(interval);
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

//     // FIXED: Enhanced send message function with proper optimistic updates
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

//         const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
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
//             is_read_by_current_user: true,
//             isOptimistic: true,
//             sending: true,
//             failed: false
//         };

//         // Use functional update to ensure we don't lose previous optimistic messages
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
//                 group_id: selectedGroup.id
//             };

//             const res = await axiosSecure.post('/course-group-messages', messageData);

//             // FIXED: Use functional update to properly replace the optimistic message
//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? {
//                             ...res.data,
//                             isOptimistic: false,
//                             sending: false,
//                             created_at: msg.created_at // Keep the original timestamp
//                         }
//                         : msg
//                 )
//             );

//             setSendNotice("Message sent!");
//             setTimeout(() => setSendNotice(null), 1200);

//             // Invalidate queries to refresh data
//             queryClient.invalidateQueries(['course-group-messages', selectedGroup.cId]);
//             queryClient.invalidateQueries(['course-groups', user?.user_id, user?.role]);
//             queryClient.invalidateQueries(['course-group-unread-counts', user?.user_id]);

//         } catch (error) {
//             console.error('Error sending message:', error);
//             toast.error('Failed to send message');

//             // FIXED: Use functional update to mark the optimistic message as failed
//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? {
//                             ...msg,
//                             failed: true,
//                             sending: false,
//                             error: error.message
//                         }
//                         : msg
//                 )
//             );

//             setSendNotice("Failed to send message");
//             setTimeout(() => setSendNotice(null), 2000);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     // FIXED: Enhanced function to handle multiple messages being sent simultaneously
//     const sendMultipleMessagesHandler = useCallback(async () => {
//         if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

//         await sendMessage();
//     }, [newMessage, user, isSending, selectedGroup, sendMessage]);

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             sendMultipleMessagesHandler();
//         }
//     };

//     // Handle group selection
//     const handleGroupSelect = (group) => {
//         setSelectedGroup(group);
//         setCurrentGroupId(group.cId);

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
//                                 {[...Array(9)].map((_, i) => (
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
//                                             className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-600"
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
//                                                                             <div className="flex-shrink-0 text-xs font-medium">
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
//                                                                     >
//                                                                         <motion.div
//                                                                             initial={{ y: 20, opacity: 0 }}
//                                                                             animate={{ y: 0, opacity: 1 }}
//                                                                             transition={{ delay: 0.05 }}
//                                                                         >
//                                                                             <div
//                                                                                 className="bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300"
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
//                                                                             } mx-auto mb-5 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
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
//                                                                                 const messageStatus = getMessageStatus(message, user.user_id);
//                                                                                 const isFirstInGroup = messageIndex === 0;
//                                                                                 const isLastInGroup = messageIndex === item.messages.length - 1;

//                                                                                 // Show timestamp for every message
//                                                                                 const showTimestamp = true;

//                                                                                 return (
//                                                                                     <motion.div
//                                                                                         key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
//                                                                                         className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                                                         onViewportEnter={() => {
//                                                                                             // Mark as read when message comes into view
//                                                                                             const isUnread = !isCurrentUser && !message.is_read_by_current_user;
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
//                                                                                                 boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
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

//                                                                                             {/* Show timestamp for every message */}
//                                                                                             {showTimestamp && (
//                                                                                                 <div className="flex justify-end items-center mt-3 gap-2">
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
//                                                                                                                             Seen by others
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
