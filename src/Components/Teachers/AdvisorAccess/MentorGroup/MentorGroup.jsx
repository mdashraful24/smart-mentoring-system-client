import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from "framer-motion";
import { FaUserFriends, FaSearch } from "react-icons/fa";
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import { IoIosSend } from 'react-icons/io';
import { MdGroups } from 'react-icons/md';
import { format, isToday } from "date-fns";
import { toast } from 'react-hot-toast';
import { ArrowBigLeft, PanelLeftClose, PanelLeftOpen, Menu, X } from 'lucide-react';
import { FiLogOut } from "react-icons/fi";
import useDataFetch from '../../../../Hooks/useDataFetch';
import Notification from '../../../../Shared/Notification/Notification';
import avatar from "../../../../assets/Users/default-avatar.jpg";
import { useNavigate } from 'react-router-dom';
import UsersLayout from "../../../../Layouts/UsersLayout";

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

// Function to group consecutive messages from the same user
const groupConsecutiveMessages = (messages) => {
    if (!messages || messages.length === 0) return [];

    const grouped = [];
    let currentGroup = [];

    messages.forEach((message, index) => {
        if (message.type === 'date') {
            // If we have a current group, push it before handling the date separator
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

            // Check if there's a time gap (more than 5 minutes)
            const previousMessage = currentGroup[currentGroup.length - 1];
            const timeGap = previousMessage ?
                (new Date(message.created_at) - new Date(previousMessage.created_at)) / (1000 * 60) :
                Infinity;

            const shouldStartNewGroup = !isSameSender || timeGap > 5; // 5 minutes gap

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

    // Push the last group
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

const MentorGroup = () => {
    const { user, logout } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { profileImage, profileInitials, unreadGroupMessagesCount } = useDataFetch();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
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

    // New state for hover effects
    const [hoveredDate, setHoveredDate] = useState(null);

    // New state for mobile/tablet sidebar
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);

    // New state for menu sidebar (navbar style)
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuHoverTimeoutRef = useRef(null);

    // Skeleton loading state
    const [showSkeleton, setShowSkeleton] = useState(true);
    const [hasDataLoaded, setHasDataLoaded] = useState(false);

    // Menu hover handlers
    const handleMenuHover = () => {
        if (menuHoverTimeoutRef.current) {
            clearTimeout(menuHoverTimeoutRef.current);
        }
        setIsMenuOpen(true);
    };

    const handleMenuLeave = () => {
        menuHoverTimeoutRef.current = setTimeout(() => {
            setIsMenuOpen(false);
        }, 300);
    };

    const toggleMenuClick = () => {
        setIsMenuOpen(!isMenuOpen);
    };

    const closeMenu = () => {
        setIsMenuOpen(false);
    };

    const handleLogout = async () => {
        closeMenu();
        try {
            const result = await logout();
            if (result?.success) {
                toast.success("Logout Successful!", {
                    position: "top-center",
                    autoClose: 3000
                });
                navigate("/login");
            } else {
                toast.error(result?.error || "Logout Failed. Please try again.");
            }
        } catch (error) {
            console.error("Logout Error:", error);
            toast.error("Logout Failed. Please try again.");
            sessionStorage.removeItem("token");
            navigate("/login");
        }
    };

    // Helper function to parse read_by field
    const parseReadBy = (readBy) => {
        if (Array.isArray(readBy)) return readBy;
        if (typeof readBy === 'string') {
            // Handle PostgreSQL array format: {user1,user2,user3}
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

                // Initialize array for this date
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

    // Get mentor groups for the current user
    const { data: mentorGroups = [], isLoading: groupsLoading } = useQuery({
        queryKey: ['mentor-groups', user?.user_id, user?.role, user?.mentor_id],
        queryFn: async () => {
            if (!user) return [];

            try {
                return await queryFnWithRetry(async () => {
                    let targetMentorId = null;

                    // Determine which mentor group to access
                    if (user.role === 'teacher') {
                        // Teacher accesses their own group using their user_id
                        targetMentorId = user.user_id;
                    } else if (user.role === 'student') {
                        // Student accesses their mentor's group using their mentor_id
                        if (!user.mentor_id) {
                            return [];
                        }
                        targetMentorId = user.mentor_id;
                    } else {
                        return [];
                    }

                    // Fetch the mentor group
                    const groupRes = await axiosSecure.get(`/mentor-group/${targetMentorId}`);

                    if (!groupRes.data) {
                        return [];
                    }

                    const group = groupRes.data;

                    // Set group name based on user role
                    if (user.role === 'teacher') {
                        group.group_name = 'Mentoring Group';
                    } else {
                        group.group_name = 'Mentoring Group';
                    }

                    // Fetch group members
                    try {
                        const membersRes = await axiosSecure.get(`/mentor-student/${targetMentorId}`);
                        group.members = membersRes.data || [];

                        // Add mentor to members list for students (without making additional API call)
                        if (user.role === 'student' && user.mentor_id) {
                            // Create mentor object from available user data instead of fetching
                            const mentorUser = {
                                user_id: user.mentor_id,
                                first_name: user.mentor_first_name || 'Mentor',
                                last_name: user.mentor_last_name || '',
                                email: user.mentor_email || '',
                                role: 'teacher'
                            };
                            group.members.push(mentorUser);
                        } else if (user.role === 'teacher') {
                            // Add teacher to their own group members
                            group.members.push(user);
                        }
                    } catch (error) {
                        console.error('Error fetching group members:', error);
                        group.members = [];
                    }

                    // Fetch last message with proper sorting and error handling
                    try {
                        const messagesRes = await axiosSecure.get(`/mentor-group-messages/${group.id}?limit=10&sort=created_at&order=desc`);

                        if (messagesRes.data && messagesRes.data.length > 0) {
                            // Ensure we get the most recent message by sorting
                            const messages = messagesRes.data;
                            const sortedMessages = messages.sort((a, b) =>
                                new Date(b.created_at) - new Date(a.created_at)
                            );

                            // Take the first message after proper sorting
                            group.last_message = sortedMessages[0];

                        } else {
                            group.last_message = null;
                        }
                    } catch (error) {
                        console.error('Error fetching last message for group', group.id, ':', error);
                        group.last_message = null;
                    }

                    return [group];
                });
            } catch (error) {
                console.error('Error fetching mentor groups:', error);
                toast.error('Error fetching mentor groups');
                return [];
            }
        },
        enabled: !!user && (user.role === 'teacher' || (user.role === 'student' && !!user.mentor_id)),
        retry: 1,
        staleTime: 30000, // 30 seconds
    });

    // Get group members for selected group
    const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
        queryKey: ['group-members', selectedGroup?.id, user?.user_id, user?.role, user?.mentor_id],
        queryFn: async () => {
            if (!selectedGroup || !user) return [];

            try {
                return await queryFnWithRetry(async () => {
                    let targetMentorId = null;

                    if (user.role === 'teacher') {
                        targetMentorId = user.user_id;
                    } else if (user.role === 'student') {
                        targetMentorId = user.mentor_id;
                    }

                    if (!targetMentorId) return [];

                    const res = await axiosSecure.get(`/mentor-student/${targetMentorId}`);
                    const members = res.data || [];

                    // Add mentor to members list without making additional API call
                    if (user.role === 'student' && user.mentor_id) {
                        // Create mentor object from available user data
                        const mentorUser = {
                            user_id: user.mentor_id,
                            first_name: user.mentor_first_name || 'Mentor',
                            last_name: user.mentor_last_name || '',
                            email: user.mentor_email || '',
                            role: 'teacher'
                        };
                        members.push(mentorUser);
                    } else if (user.role === 'teacher') {
                        // Add teacher to their own group members
                        members.push(user);
                    }

                    return members;
                });
            } catch (error) {
                console.error('Error fetching group members:', error);
                toast.error('Error fetching group members');
                return [];
            }
        },
        enabled: !!selectedGroup && !!user,
        staleTime: 30000, // 30 seconds
    });

    // Fetch group messages for selected group
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['mentor-group-messages', selectedGroup?.id],
        queryFn: async () => {
            if (!selectedGroup) return [];

            try {
                return await queryFnWithRetry(async () => {
                    const res = await axiosSecure.get(`/mentor-group-messages/${selectedGroup.id}`);

                    // Transform read_by to ensure it's always an array
                    const transformedMessages = res.data.map(message => ({
                        ...message,
                        read_by: safeParseReadBy(message.read_by)
                    }));

                    // Clean up optimistic messages that are now real
                    setOptimisticMessages(prev =>
                        prev.filter(optMsg =>
                            !transformedMessages.some(realMsg => realMsg.id === optMsg.id)
                        )
                    );

                    return transformedMessages;
                });
            } catch (error) {
                console.error('Error fetching group messages:', error);
                // Don't show toast for network errors during background refetches
                if (!error.config?._retry) {
                    toast.error('Error fetching group messages');
                }
                return [];
            }
        },
        // Reduced refetch interval from 3s to 10s and added optimization
        refetchInterval: selectedGroup ? 10000 : false,
        refetchOnWindowFocus: true,
        retry: 2,
        retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
        enabled: !!selectedGroup,
        staleTime: 5000, // Consider data fresh for 5 seconds
    });

    // Combine real and optimistic messages - ensure it's always an array
    const allMessages = [
        ...(messages || []).map(msg => ({ ...msg, isOptimistic: false })),
        ...(optimisticMessages || []).filter(optMsg => !(messages || []).some(msg => msg.id === optMsg.id))
    ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

    // Group consecutive messages from the same user
    const groupedMessages = groupConsecutiveMessages(grouped);

    // Correct unread count function
    const getUnreadCount = useCallback((groupId) => {
        if (!user || !allMessages || allMessages.length === 0) return 0;

        const unreadMessages = allMessages.filter(message => {
            // Only count messages from this group
            if (message.group_id !== groupId) return false;

            // Don't count user's own messages
            if (message.sender_id === user.user_id) return false;

            // Check if message is read by current user
            const readBy = safeParseReadBy(message.read_by);
            const userIdStr = user.user_id.toString();
            const readByStrings = readBy.map(id => id.toString());

            return !readByStrings.includes(userIdStr);
        });

        return unreadMessages.length;
    }, [user, allMessages]);

    // Improved message status function
    const getMessageStatus = (message, currentUserId) => {
        if (message.sending) return 'sending';
        if (message.failed) return 'failed';

        const readByArray = safeParseReadBy(message.read_by);
        const totalMembers = groupMembers.length;

        // Convert all IDs to strings for consistent comparison
        const readByStrings = readByArray.map(id => id.toString());
        const currentUserIdStr = currentUserId.toString();

        const readCount = readByStrings.length;

        // If all members (including sender) have read the message
        if (readCount >= totalMembers) return 'seen';
        // If at least one other member has read the message (excluding sender)
        if (readCount > 1 || (readCount === 1 && !readByStrings.includes(currentUserIdStr))) return 'delivered';

        return 'sent';
    };

    // Mark messages as read function
    const markMessagesAsRead = async (messageIds = []) => {
        if (!user || !selectedGroup || messageIds.length === 0) return;

        try {
            await queryFnWithRetry(async () => {
                await axiosSecure.patch('/mentor-group-messages/mark-read', {
                    message_ids: messageIds,
                    user_id: user.user_id,
                    group_id: selectedGroup.id
                });
            });

            // Update local state optimistically - ensure proper array handling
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

            // Force refresh of messages and groups
            queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
            queryClient.invalidateQueries(['mentor-groups', user?.user_id, user?.role, user?.mentor_id]);

        } catch (error) {
            console.error('Error marking messages as read:', error);
            // Don't show toast for network errors during background operations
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
        }, 500) // Reduced debounce time for faster updates
    ).current;

    // Derive groups with last messages from actual messages data
    const groupsWithLastMessages = mentorGroups.map(group => {
        // Get messages for this specific group from allMessages
        const groupMessages = allMessages.filter(msg => msg.group_id === group.id);

        // Sort by date descending and get the most recent message
        const sortedMessages = groupMessages.sort((a, b) =>
            new Date(b.created_at) - new Date(a.created_at)
        );

        const lastMessageFromData = sortedMessages.length > 0 ? sortedMessages[0] : null;

        // Use the derived last message if available, otherwise fall back to the API last_message
        return {
            ...group,
            derived_last_message: lastMessageFromData,
            display_last_message: lastMessageFromData || group.last_message,
            // Calculate unread count for each group
            unread_count: getUnreadCount(group.id)
        };
    });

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

            // Auto-close sidebar when switching to desktop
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
        if ((!groupsLoading) && !hasDataLoaded) {
            const timer = setTimeout(() => {
                setShowSkeleton(false);
                setHasDataLoaded(true);
            }, 600);

            return () => clearTimeout(timer);
        }
    }, [groupsLoading, hasDataLoaded]);

    // Resource cleanup and performance optimization
    useEffect(() => {
        return () => {
            // Cleanup queries when component unmounts
            queryClient.cancelQueries(['mentor-group-messages']);
            queryClient.cancelQueries(['mentor-groups']);
            queryClient.cancelQueries(['group-members']);

            // Clear states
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

    // Auto-scroll for sidebar
    useEffect(() => {
        if (sidebarRef.current) {
            const scrollContainer = sidebarRef.current;
            if (scrollContainer.scrollHeight > scrollContainer.clientHeight) {
                scrollContainer.style.overflowY = 'auto';
            }
        }
    }, [mentorGroups]);

    // Send message function
    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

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

            const res = await axiosSecure.post('/mentor-group-messages', messageData);

            setOptimisticMessages(prev =>
                prev.map(msg =>
                    msg.id === tempId
                        ? { ...res.data, isOptimistic: false, sending: false }
                        : msg
                )
            );

            setSendNotice("Message sent!");
            setTimeout(() => setSendNotice(null), 1200);

            queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
            queryClient.invalidateQueries(['mentor-groups', user?.user_id, user?.role, user?.mentor_id]);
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
        setCurrentGroupId(group.id);
        setOptimisticMessages([]);
        // Close sidebar on mobile after selecting a group
        if (screenSize.isMobile) {
            setIsSidebarOpen(false);
        }
        // Close sidebar on tablet after selecting a group
        if (screenSize.isTablet) {
            setIsTabletSidebarOpen(false);
        }
        // Close menu sidebar when selecting a group
        closeMenu();

        // Immediately mark all messages as read when selecting a group
        if (user && allMessages && allMessages.length > 0) {
            markAllMessagesAsRead(user.user_id, group, allMessages);
        }
    };

    // Handle back to group list on mobile/tablet
    const handleBackToGroups = () => {
        setIsTransitioning(true);
        setSelectedGroup(null);
        setTimeout(() => {
            setIsTransitioning(false);
        }, 300);
    };

    // Use the derived groups with last messages for filtering and display
    const filteredGroups = groupsWithLastMessages.filter(group =>
        group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Check if user is a student without a mentor
    const isStudentWithoutMentor = user?.role === 'student' && !user.mentor_id;

    // Updated visibility conditions
    const isMobileOrTablet = screenSize.isMobile || screenSize.isTablet;

    // Show sidebar if:
    const shouldShowSidebar = (!selectedGroup && !screenSize.isTablet) ||
        !isMobileOrTablet ||
        (screenSize.isMobile && isSidebarOpen) ||
        (screenSize.isTablet && isTabletSidebarOpen);

    // Show chat area if:
    const shouldShowChatArea = !isMobileOrTablet ||
        (screenSize.isMobile && (!isSidebarOpen || selectedGroup)) ||
        (screenSize.isTablet && (!isTabletSidebarOpen || selectedGroup));

    // Initially show
    const text = "Select a Group";
    const subtext = "Choose a group from the sidebar to start chatting";

    // Inside group
    const textMessArea = selectedGroup ? `Welcome to ${selectedGroup.group_name}` : "Welcome to Mentor Group";
    const subtextMessArea = selectedGroup
        ? user?.role === "teacher"
            ? "This is your personal mentoring group where you can communicate with your students. The group has been created systematically, and you can now start the conversation!"
            : "This is your mentor group where you can communicate with your mentor and fellow students. Start the conversation!"
        : "Select a group to start chatting";

    // No assign mentor
    const textNoMentor = "No Mentor Assigned";
    const subtextNoMentor = "You don't have a mentor assigned yet. Please contact your administrator or wait until a mentor is assigned to you to access mentor groups.";

    // Show skeleton loading first when component opens
    if (showSkeleton) {
        return (
            <div>
                <Helmet><title>Mentor Group | Advisor Access | Smart Mentoring System</title></Helmet>
                <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
                    <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center">
                            {/* Menu Icon - Working during skeleton */}
                            <div
                                className="relative"
                                onMouseEnter={handleMenuHover}
                                onMouseLeave={handleMenuLeave}
                            >
                                <button
                                    onClick={toggleMenuClick}
                                    className="text-white p-1.5 mr-3"
                                    aria-label="Open menu"
                                    aria-expanded={isMenuOpen}
                                    title='Open menu'
                                >
                                    <Menu className="h-6 w-6" />
                                </button>
                            </div>
                            <div>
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

                    {/* Menu Sidebar - Navbar Style (visible during skeleton) */}
                    <motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: isMenuOpen ? 0 : '-100%' }}
                        transition={{
                            type: 'tween',
                            ease: 'easeInOut',
                            duration: 0.3,
                        }}
                        className="fixed top-0 left-0 h-screen max-w-xs w-full bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
                        onMouseEnter={handleMenuHover}
                        onMouseLeave={handleMenuLeave}
                        aria-modal="true"
                        role="dialog"
                    >
                        <div className="p-4 flex justify-between items-center border-b border-teal-300">
                            <p className="text-lg font-semibold">Smart Mentoring System</p>
                            <button
                                onClick={closeMenu}
                                className="text-white hover:bg-teal-900 transition-colors rounded p-0.5 md:p-1"
                                aria-label="Close menu"
                                title='Collapse menu'
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            <ul className="space-y-5 p-4 pt-2.5">
                                <UsersLayout
                                    user={user}
                                    handleLogout={handleLogout}
                                    closeMenu={closeMenu}
                                />
                            </ul>
                        </div>

                        {/* Logout button - Same style as Navbar */}
                        <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-2 w-full px-5 py-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
                            >
                                <FiLogOut /> Logout
                            </button>
                        </div>
                    </motion.div>

                    <div className="flex-1 flex bg-white">
                        {/* Sidebar Skeleton */}
                        <div className={`${screenSize.isMobile || screenSize.isTablet ? 'w-full' : 'w-1/6'} border-r border-gray-200 bg-white flex flex-col`}>
                            <div className="p-3 border-b border-gray-200">
                                <div className="h-10 bg-gray-300 rounded animate-pulse"></div>
                                <div className="w-20 h-6 bg-gray-300 rounded animate-pulse mt-3"></div>
                            </div>
                            <div className="flex-1 p-3 overflow-hidden">
                                {[...Array(10)].map((_, i) => (
                                    <div key={i} className="flex items-center p-3 mb-2 bg-gray-100 rounded-lg animate-pulse">
                                        <div className="w-9 h-9 rounded-full bg-gray-300 mr-3"></div>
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
                                    <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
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

    // Show no mentor assigned message
    if (isStudentWithoutMentor) {
        return (
            <div>
                <Helmet><title>Mentor Group | Advisor Access | Smart Mentoring System</title></Helmet>
                <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
                    <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-3">
                            <div
                                className="relative"
                                onMouseEnter={handleMenuHover}
                                onMouseLeave={handleMenuLeave}
                            >
                                <button
                                    onClick={toggleMenuClick}
                                    className="text-white p-1.5"
                                    aria-label="Open menu"
                                    aria-expanded={isMenuOpen}
                                    title='Open menu'
                                >
                                    <Menu />
                                </button>
                            </div>
                            <h3 className="text-lg font-semibold">Mentor Group</h3>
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
                                    {textNoMentor.split("").map((char, i) => (
                                        <motion.span
                                            key={i}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ duration: 0.1, delay: i * 0.05 }}
                                        >
                                            {char}
                                        </motion.span>
                                    ))}
                                </h3>
                                <p className="max-w-md">
                                    {subtextNoMentor.split("").map((char, i) => (
                                        <motion.span
                                            key={i}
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

                {/* Menu Sidebar - Navbar Style */}
                <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: isMenuOpen ? 0 : '-100%' }}
                    transition={{
                        type: 'tween',
                        ease: 'easeInOut',
                        duration: 0.3,
                    }}
                    className="fixed top-0 left-0 h-screen max-w-xs w-full bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
                    onMouseEnter={handleMenuHover}
                    onMouseLeave={handleMenuLeave}
                    aria-modal="true"
                    role="dialog"
                >
                    <div className="p-4 flex justify-between items-center border-b border-teal-300">
                        <p className="text-lg font-semibold">Smart Mentoring System</p>
                        <button
                            onClick={closeMenu}
                            className="text-white hover:bg-teal-900 transition-colors rounded p-0.5 md:p-1"
                            aria-label="Close menu"
                            title='Collapse menu'
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <ul className="space-y-5 p-4 pt-2.5">
                            <UsersLayout
                                user={user}
                                handleLogout={handleLogout}
                                closeMenu={closeMenu}
                            />
                        </ul>
                    </div>

                    {/* Logout button - Same style as Navbar */}
                    <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 w-full px-5 py-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
                        >
                            <FiLogOut /> Logout
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div>
            <Helmet>
                <title>Mentor Groups | Advisor Access | Smart Mentoring System</title>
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
                    <div className="flex items-center drop-shadow">
                        {/* Menu Icon */}
                        <div
                            className="relative"
                            onMouseEnter={handleMenuHover}
                            onMouseLeave={handleMenuLeave}
                        >
                            <button
                                onClick={toggleMenuClick}
                                className="text-white p-1.5 mr-3"
                                aria-label="Open menu"
                                aria-expanded={isMenuOpen}
                                title='Open menu'
                            >
                                <Menu className="h-6 w-6" />
                            </button>
                        </div>

                        <div>
                            <h3 className="font-semibold">Mentor Group</h3>
                            <p className="text-xs">
                                {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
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

                {/* Menu Sidebar - Navbar Style */}
                <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: isMenuOpen ? 0 : '-100%' }}
                    transition={{
                        type: 'tween',
                        ease: 'easeInOut',
                        duration: 0.3,
                    }}
                    className="fixed top-0 left-0 h-screen max-w-xs w-full bg-gradient-to-br from-teal-900 to-gray-950 text-white shadow-lg z-50 flex flex-col"
                    onMouseEnter={handleMenuHover}
                    onMouseLeave={handleMenuLeave}
                    aria-modal="true"
                    role="dialog"
                >
                    <div className="p-4 flex justify-between items-center border-b border-teal-300">
                        <p className="text-lg font-semibold">Smart Mentoring System</p>
                        <button
                            onClick={closeMenu}
                            className="text-white hover:bg-teal-900 transition-colors rounded p-0.5 md:p-1"
                            aria-label="Close menu"
                            title='Collapse menu'
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <ul className="space-y-5 p-4 pt-2.5">
                            <UsersLayout
                                user={user}
                                handleLogout={handleLogout}
                                closeMenu={closeMenu}
                            />
                        </ul>
                    </div>

                    {/* Logout button - Same style as Navbar */}
                    <div className="hidden md:block mt-auto p-4 border-t border-teal-700">
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 w-full px-5 py-2 bg-gradient-to-b from-teal-900 to-gray-950 hover:from-red-700 hover:to-red-900 text-white font-medium rounded-lg transition-colors"
                        >
                            <FiLogOut /> Logout
                        </button>
                    </div>
                </motion.div>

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

                    {/* Sidebar - Show on desktop always, on mobile/tablet when open */}
                    <AnimatePresence mode="wait">
                        {shouldShowSidebar && (
                            <motion.div
                                key="sidebar"
                                ref={sidebarRef}
                                className={`flex flex-col bg-white lg:bg-none customized-shadow ${isMobileOrTablet
                                    ? 'fixed inset-y-0 left-0 z-50 w-80 shadow-xl'
                                    : 'w-1/6'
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
                                            <h3 className="font-semibold">Mentor Group</h3>
                                            <p className="text-xs">
                                                {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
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
                                            placeholder="Search groups..."
                                            className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>

                                    <h1 className='mt-3 font-semibold'>All Groups</h1>
                                </div>

                                {/* Groups List with proper scrolling */}
                                <div className="flex-1 overflow-y-auto min-h-0">
                                    {filteredGroups.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                                            <MdGroups className="text-4xl text-gray-700" />
                                            <p>
                                                {groupsLoading ? 'Loading groups...' : 'No groups found'}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="p-2">
                                            {filteredGroups.map((group) => {
                                                const unreadCount = group.unread_count;

                                                // Use the display_last_message which combines API and derived data
                                                const lastMessage = group.display_last_message;

                                                // Check if the last message is from the current user
                                                const isOwnMessage = lastMessage && lastMessage.sender_id === user?.user_id;

                                                // Format sender display name
                                                const getSenderDisplayName = (message) => {
                                                    if (!message) return '';
                                                    if (message.sender_id === user?.user_id) {
                                                        return 'You';
                                                    }
                                                    return message.sender_name || 'User';
                                                };

                                                return (
                                                    <motion.div
                                                        key={group.id}
                                                        className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.id === group.id
                                                            ? 'bg-teal-50 border border-teal-300 customized-shadow'
                                                            : 'hover:bg-teal-50'
                                                            }`}
                                                        onClick={() => handleGroupSelect(group)}
                                                    >
                                                        <motion.div className="relative flex items-center justify-between w-full min-w-0">
                                                            <div className="flex items-center w-full min-w-0">
                                                                <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
                                                                    <FaUserFriends
                                                                        className={`text-2xl ${selectedGroup?.id === group.id
                                                                            ? 'text-teal-600'
                                                                            : 'none'
                                                                            }`}
                                                                    />
                                                                </div>
                                                                <div className="flex-1 min-w-0 overflow-hidden">
                                                                    <div className='flex justify-between items-center gap-1'>
                                                                        {/* Group name with proper truncation */}
                                                                        <h4 className="font-semibold truncate">
                                                                            {group.group_name}
                                                                        </h4>

                                                                        {lastMessage && (
                                                                            <div className="text-xs font-medium">
                                                                                {isToday(new Date(lastMessage.created_at))
                                                                                    ? format(new Date(lastMessage.created_at), 'h:mm a')
                                                                                    : format(new Date(lastMessage.created_at), 'dd/MM/yyyy')}
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {/* Last message with sender name and proper truncation */}
                                                                    <div className="flex items-center text-sm truncate">
                                                                        {lastMessage ? (
                                                                            <>
                                                                                {/* Show sender name for own messages */}
                                                                                {isOwnMessage && (
                                                                                    <span className="flex-shrink-0">
                                                                                        You <span className='-ml-1 mr-1 font-bold'>:</span>
                                                                                    </span>
                                                                                )}

                                                                                {/* Show other sender names */}
                                                                                {!isOwnMessage && lastMessage.sender_name && (
                                                                                    <span className="flex-shrink-0">
                                                                                        {getSenderDisplayName(lastMessage)} <span className='-ml-1 mr-1 font-bold'>:</span>
                                                                                    </span>
                                                                                )}

                                                                                {/* Message content */}
                                                                                <span className="truncate">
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

                                                            {/* Unread message count badge */}
                                                            {unreadGroupMessagesCount > 0 && (
                                                                <motion.span
                                                                    initial={{ scale: 0 }}
                                                                    animate={{ scale: 1 }}
                                                                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                                                                    className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
                                                                >
                                                                    {unreadGroupMessagesCount > 9 ? "9+" : unreadGroupMessagesCount}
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

                    {/* Chat Area - Show on desktop always, on mobile/tablet when sidebar is closed */}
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
                                    // Existing chat interface when group is selected
                                    <>
                                        {/* Chat Header */}
                                        <div className="p-3 border-b border-gray-300 flex items-center justify-between shadow-md flex-shrink-0">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3">
                                                    <FaUserFriends className="text-2xl text-teal-600" />
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold">
                                                        {selectedGroup?.group_name || "Mentor Group"}
                                                    </h3>
                                                    <p className="text-xs font-medium">
                                                        {user?.role === "teacher"
                                                            ? `${groupMembers.length} members • Your Mentoring Group`
                                                            : "Your Mentor Group"}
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
                                                        <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
                                                    ))}
                                                </div>
                                            ) : groupedMessages && groupedMessages.length > 0 ? (
                                                <AnimatePresence>
                                                    <div>
                                                        {groupedMessages.map((item, groupIndex) => {
                                                            if (item.type === 'date') {
                                                                return (
                                                                    <div
                                                                        key={item.id}
                                                                        className="mx-auto flex justify-center my-4"
                                                                        onMouseEnter={() => setHoveredDate(item.id)}
                                                                        onMouseLeave={() => setHoveredDate(null)}
                                                                    >
                                                                        <motion.div
                                                                            initial={{ y: 20, opacity: 0 }}
                                                                            animate={{ y: 0, opacity: 1 }}
                                                                            transition={{ delay: 0.05 }}
                                                                        >
                                                                            <div
                                                                                className={`bg-gradient-to-b from-teal-700 to-teal-950 text-white border border-teal-700 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu`}
                                                                                style={hoveredDate === item.id
                                                                                    ? { boxShadow: hoveredDate ? '0 2px 6px rgba(0,0,0,0.50)' : 'none' }
                                                                                    : {}
                                                                                }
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
                                                                        key={`group-${groupIndex}`}
                                                                        initial={{ y: 20, opacity: 0 }}
                                                                        animate={{ y: 0, opacity: 1 }}
                                                                        transition={{ delay: 0.05 }}
                                                                        className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
                                                                            } mx-auto mb-4 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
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
                                                                                const isHovered = hoveredDate === message.dateGroupId;
                                                                                const messageStatus = getMessageStatus(message, user.user_id);
                                                                                const isFirstInGroup = messageIndex === 0;

                                                                                return (
                                                                                    <motion.div
                                                                                        key={isOptimistic ? `opt-${message.id}` : `msg-${message.id}`}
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
                                                                                                boxShadow: isHovered
                                                                                                    ? '0 2px 6px rgba(0,0,0,0.50)'
                                                                                                    : '0 1px 1px rgba(0,0,0,0.25)'
                                                                                            }}
                                                                                        >
                                                                                            {!isCurrentUser && isFirstInGroup && (
                                                                                                <span className="font-semibold text-xs text-teal-800 block mb-1">
                                                                                                    {message.sender_name}
                                                                                                </span>
                                                                                            )}

                                                                                            <p className="text-sm whitespace-pre-wrap break-words">
                                                                                                <span className='font-medium'>{message.message_content}</span>
                                                                                                {message.failed && (
                                                                                                    <span className="text-red-500 text-xs ml-1"> (failed)</span>
                                                                                                )}
                                                                                            </p>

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
                                                                    key={i}
                                                                    initial={{ opacity: 0 }}
                                                                    animate={{ opacity: 1 }}
                                                                    transition={{ duration: 0.1, delay: i * 0.05 }}
                                                                >
                                                                    {char}
                                                                </motion.span>
                                                            ))}
                                                        </h3>
                                                        <p className="max-w-lg">
                                                            {subtextMessArea.split("").map((char, i) => (
                                                                <motion.span
                                                                    key={i}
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
                                            )}
                                            <div ref={messagesEndRef} />
                                        </motion.div>

                                        {/* Message Input - Always visible when group is selected */}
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
                                                        className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition-all placeholder:text-gray-500"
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
                                    // Show empty state when no group is selected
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
                                                            key={i}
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
                                                            key={i}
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

export default MentorGroup;











// // 🔴 Reserve code (without menu sidebar)
// import { useState, useRef, useEffect, useCallback } from 'react';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import useAuth from '../../../../Hooks/useAuth';
// import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
// import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
// import { Helmet } from 'react-helmet-async';
// import { motion, AnimatePresence } from "framer-motion";
// import { FaUserFriends, FaSearch } from "react-icons/fa";
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import { IoIosSend } from 'react-icons/io';
// import { MdGroups } from 'react-icons/md';
// import { format, isToday } from "date-fns";
// import { toast } from 'react-hot-toast';
// import { ArrowBigLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
// import useDataFetch from '../../../../Hooks/useDataFetch';
// import Notification from '../../../../Shared/Notification/Notification';
// import avatar from "../../../../assets/Users/default-avatar.jpg";
// import { Link } from 'react-router-dom';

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
//             // If we have a current group, push it before handling the date separator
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

//             // Check if there's a time gap (more than 5 minutes)
//             const previousMessage = currentGroup[currentGroup.length - 1];
//             const timeGap = previousMessage ?
//                 (new Date(message.created_at) - new Date(previousMessage.created_at)) / (1000 * 60) :
//                 Infinity;

//             const shouldStartNewGroup = !isSameSender || timeGap > 5; // 5 minutes gap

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

//     // Push the last group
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

// const MentorGroup = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const { profileImage, profileInitials, unreadGroupMessagesCount } = useDataFetch();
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

//     // Helper function to parse read_by field
//     const parseReadBy = (readBy) => {
//         if (Array.isArray(readBy)) return readBy;
//         if (typeof readBy === 'string') {
//             // Handle PostgreSQL array format: {user1,user2,user3}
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

//                 // Initialize array for this date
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

//     // Get mentor groups for the current user
//     const { data: mentorGroups = [], isLoading: groupsLoading } = useQuery({
//         queryKey: ['mentor-groups', user?.user_id, user?.role, user?.mentor_id],
//         queryFn: async () => {
//             if (!user) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     let targetMentorId = null;

//                     // Determine which mentor group to access
//                     if (user.role === 'teacher') {
//                         // Teacher accesses their own group using their user_id
//                         targetMentorId = user.user_id;
//                     } else if (user.role === 'student') {
//                         // Student accesses their mentor's group using their mentor_id
//                         if (!user.mentor_id) {
//                             return [];
//                         }
//                         targetMentorId = user.mentor_id;
//                     } else {
//                         return [];
//                     }

//                     // Fetch the mentor group
//                     const groupRes = await axiosSecure.get(`/mentor-group/${targetMentorId}`);

//                     if (!groupRes.data) {
//                         return [];
//                     }

//                     const group = groupRes.data;

//                     // Set group name based on user role
//                     if (user.role === 'teacher') {
//                         group.group_name = 'Mentoring Group';
//                     } else {
//                         group.group_name = 'Mentoring Group';
//                     }

//                     // Fetch group members
//                     try {
//                         const membersRes = await axiosSecure.get(`/mentor-student/${targetMentorId}`);
//                         group.members = membersRes.data || [];

//                         // Add mentor to members list for students (without making additional API call)
//                         if (user.role === 'student' && user.mentor_id) {
//                             // Create mentor object from available user data instead of fetching
//                             const mentorUser = {
//                                 user_id: user.mentor_id,
//                                 first_name: user.mentor_first_name || 'Mentor',
//                                 last_name: user.mentor_last_name || '',
//                                 email: user.mentor_email || '',
//                                 role: 'teacher'
//                             };
//                             group.members.push(mentorUser);
//                         } else if (user.role === 'teacher') {
//                             // Add teacher to their own group members
//                             group.members.push(user);
//                         }
//                     } catch (error) {
//                         console.error('Error fetching group members:', error);
//                         group.members = [];
//                     }

//                     // Fetch last message with proper sorting and error handling
//                     try {
//                         const messagesRes = await axiosSecure.get(`/mentor-group-messages/${group.id}?limit=10&sort=created_at&order=desc`);

//                         if (messagesRes.data && messagesRes.data.length > 0) {
//                             // Ensure we get the most recent message by sorting
//                             const messages = messagesRes.data;
//                             const sortedMessages = messages.sort((a, b) =>
//                                 new Date(b.created_at) - new Date(a.created_at)
//                             );

//                             // Take the first message after proper sorting
//                             group.last_message = sortedMessages[0];

//                         } else {
//                             group.last_message = null;
//                         }
//                     } catch (error) {
//                         console.error('Error fetching last message for group', group.id, ':', error);
//                         group.last_message = null;
//                     }

//                     return [group];
//                 });
//             } catch (error) {
//                 console.error('Error fetching mentor groups:', error);
//                 toast.error('Error fetching mentor groups');
//                 return [];
//             }
//         },
//         enabled: !!user && (user.role === 'teacher' || (user.role === 'student' && !!user.mentor_id)),
//         retry: 1,
//         staleTime: 30000, // 30 seconds
//     });

//     // Get group members for selected group
//     const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
//         queryKey: ['group-members', selectedGroup?.id, user?.user_id, user?.role, user?.mentor_id],
//         queryFn: async () => {
//             if (!selectedGroup || !user) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     let targetMentorId = null;

//                     if (user.role === 'teacher') {
//                         targetMentorId = user.user_id;
//                     } else if (user.role === 'student') {
//                         targetMentorId = user.mentor_id;
//                     }

//                     if (!targetMentorId) return [];

//                     const res = await axiosSecure.get(`/mentor-student/${targetMentorId}`);
//                     const members = res.data || [];

//                     // Add mentor to members list without making additional API call
//                     if (user.role === 'student' && user.mentor_id) {
//                         // Create mentor object from available user data
//                         const mentorUser = {
//                             user_id: user.mentor_id,
//                             first_name: user.mentor_first_name || 'Mentor',
//                             last_name: user.mentor_last_name || '',
//                             email: user.mentor_email || '',
//                             role: 'teacher'
//                         };
//                         members.push(mentorUser);
//                     } else if (user.role === 'teacher') {
//                         // Add teacher to their own group members
//                         members.push(user);
//                     }

//                     return members;
//                 });
//             } catch (error) {
//                 console.error('Error fetching group members:', error);
//                 toast.error('Error fetching group members');
//                 return [];
//             }
//         },
//         enabled: !!selectedGroup && !!user,
//         staleTime: 30000, // 30 seconds
//     });

//     // Fetch group messages for selected group
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['mentor-group-messages', selectedGroup?.id],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 return await queryFnWithRetry(async () => {
//                     const res = await axiosSecure.get(`/mentor-group-messages/${selectedGroup.id}`);

//                     // Transform read_by to ensure it's always an array
//                     const transformedMessages = res.data.map(message => ({
//                         ...message,
//                         read_by: safeParseReadBy(message.read_by)
//                     }));

//                     // Clean up optimistic messages that are now real
//                     setOptimisticMessages(prev =>
//                         prev.filter(optMsg =>
//                             !transformedMessages.some(realMsg => realMsg.id === optMsg.id)
//                         )
//                     );

//                     return transformedMessages;
//                 });
//             } catch (error) {
//                 console.error('Error fetching group messages:', error);
//                 // Don't show toast for network errors during background refetches
//                 if (!error.config?._retry) {
//                     toast.error('Error fetching group messages');
//                 }
//                 return [];
//             }
//         },
//         // Reduced refetch interval from 3s to 10s and added optimization
//         refetchInterval: selectedGroup ? 10000 : false,
//         refetchOnWindowFocus: true,
//         retry: 2,
//         retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
//         enabled: !!selectedGroup,
//         staleTime: 5000, // Consider data fresh for 5 seconds
//     });

//     // Combine real and optimistic messages - ensure it's always an array
//     const allMessages = [
//         ...(messages || []).map(msg => ({ ...msg, isOptimistic: false })),
//         ...(optimisticMessages || []).filter(optMsg => !(messages || []).some(msg => msg.id === optMsg.id))
//     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//     const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

//     // Group consecutive messages from the same user
//     const groupedMessages = groupConsecutiveMessages(grouped);

//     // Correct unread count function
//     const getUnreadCount = useCallback((groupId) => {
//         if (!user || !allMessages || allMessages.length === 0) return 0;

//         const unreadMessages = allMessages.filter(message => {
//             // Only count messages from this group
//             if (message.group_id !== groupId) return false;

//             // Don't count user's own messages
//             if (message.sender_id === user.user_id) return false;

//             // Check if message is read by current user
//             const readBy = safeParseReadBy(message.read_by);
//             const userIdStr = user.user_id.toString();
//             const readByStrings = readBy.map(id => id.toString());

//             return !readByStrings.includes(userIdStr);
//         });

//         return unreadMessages.length;
//     }, [user, allMessages]);

//     // Improved message status function
//     const getMessageStatus = (message, currentUserId) => {
//         if (message.sending) return 'sending';
//         if (message.failed) return 'failed';

//         const readByArray = safeParseReadBy(message.read_by);
//         const totalMembers = groupMembers.length;

//         // Convert all IDs to strings for consistent comparison
//         const readByStrings = readByArray.map(id => id.toString());
//         const currentUserIdStr = currentUserId.toString();

//         const readCount = readByStrings.length;

//         // If all members (including sender) have read the message
//         if (readCount >= totalMembers) return 'seen';
//         // If at least one other member has read the message (excluding sender)
//         if (readCount > 1 || (readCount === 1 && !readByStrings.includes(currentUserIdStr))) return 'delivered';

//         return 'sent';
//     };

//     // Mark messages as read function
//     const markMessagesAsRead = async (messageIds = []) => {
//         if (!user || !selectedGroup || messageIds.length === 0) return;

//         try {
//             await queryFnWithRetry(async () => {
//                 await axiosSecure.patch('/mentor-group-messages/mark-read', {
//                     message_ids: messageIds,
//                     user_id: user.user_id,
//                     group_id: selectedGroup.id
//                 });
//             });

//             // Update local state optimistically - ensure proper array handling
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

//             // Force refresh of messages and groups
//             queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
//             queryClient.invalidateQueries(['mentor-groups', user?.user_id, user?.role, user?.mentor_id]);

//         } catch (error) {
//             console.error('Error marking messages as read:', error);
//             // Don't show toast for network errors during background operations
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
//         }, 500) // Reduced debounce time for faster updates
//     ).current;

//     // Derive groups with last messages from actual messages data
//     const groupsWithLastMessages = mentorGroups.map(group => {
//         // Get messages for this specific group from allMessages
//         const groupMessages = allMessages.filter(msg => msg.group_id === group.id);

//         // Sort by date descending and get the most recent message
//         const sortedMessages = groupMessages.sort((a, b) =>
//             new Date(b.created_at) - new Date(a.created_at)
//         );

//         const lastMessageFromData = sortedMessages.length > 0 ? sortedMessages[0] : null;

//         // Use the derived last message if available, otherwise fall back to the API last_message
//         return {
//             ...group,
//             derived_last_message: lastMessageFromData,
//             display_last_message: lastMessageFromData || group.last_message,
//             // Calculate unread count for each group
//             unread_count: getUnreadCount(group.id)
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

//             // Auto-close sidebar when switching to desktop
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
//         if ((!groupsLoading) && !hasDataLoaded) {
//             const timer = setTimeout(() => {
//                 setShowSkeleton(false);
//                 setHasDataLoaded(true);
//             }, 600);

//             return () => clearTimeout(timer);
//         }
//     }, [groupsLoading, hasDataLoaded]);

//     // Resource cleanup and performance optimization
//     useEffect(() => {
//         return () => {
//             // Cleanup queries when component unmounts
//             queryClient.cancelQueries(['mentor-group-messages']);
//             queryClient.cancelQueries(['mentor-groups']);
//             queryClient.cancelQueries(['group-members']);

//             // Clear states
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

//     // Auto-scroll for sidebar
//     useEffect(() => {
//         if (sidebarRef.current) {
//             const scrollContainer = sidebarRef.current;
//             if (scrollContainer.scrollHeight > scrollContainer.clientHeight) {
//                 scrollContainer.style.overflowY = 'auto';
//             }
//         }
//     }, [mentorGroups]);

//     // // Performance monitoring in development
//     // useEffect(() => {
//     //     if (process.env.NODE_ENV === 'development') {
//     //         console.log('MentorGroup performance:', {
//     //             messagesCount: allMessages.length,
//     //             optimisticCount: optimisticMessages.length,
//     //             groupsCount: mentorGroups.length,
//     //             selectedGroup: selectedGroup?.id
//     //         });
//     //     }
//     // }, [allMessages.length, optimisticMessages.length, mentorGroups.length, selectedGroup]);

//     // Send message function
//     const sendMessage = async (e) => {
//         e?.preventDefault();
//         if (!newMessage.trim() || !user || isSending || !selectedGroup) return;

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

//             const res = await axiosSecure.post('/mentor-group-messages', messageData);

//             setOptimisticMessages(prev =>
//                 prev.map(msg =>
//                     msg.id === tempId
//                         ? { ...res.data, isOptimistic: false, sending: false }
//                         : msg
//                 )
//             );

//             setSendNotice("Message sent!");
//             setTimeout(() => setSendNotice(null), 1200);

//             queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
//             queryClient.invalidateQueries(['mentor-groups', user?.user_id, user?.role, user?.mentor_id]);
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
//         setCurrentGroupId(group.id);
//         setOptimisticMessages([]);
//         // Close sidebar on mobile after selecting a group
//         if (screenSize.isMobile) {
//             setIsSidebarOpen(false);
//         }
//         // Close sidebar on tablet after selecting a group
//         if (screenSize.isTablet) {
//             setIsTabletSidebarOpen(false);
//         }

//         // Immediately mark all messages as read when selecting a group
//         if (user && allMessages && allMessages.length > 0) {
//             markAllMessagesAsRead(user.user_id, group, allMessages);
//         }
//     };

//     // Handle back to group list on mobile/tablet
//     const handleBackToGroups = () => {
//         setIsTransitioning(true);
//         setSelectedGroup(null);
//         setTimeout(() => {
//             setIsTransitioning(false);
//         }, 300);
//     };

//     // Use the derived groups with last messages for filtering and display
//     const filteredGroups = groupsWithLastMessages.filter(group =>
//         group.group_name.toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     // Check if user is a student without a mentor
//     const isStudentWithoutMentor = user?.role === 'student' && !user.mentor_id;

//     // Updated visibility conditions
//     const isMobileOrTablet = screenSize.isMobile || screenSize.isTablet;

//     // Show sidebar if:
//     const shouldShowSidebar = (!selectedGroup && !screenSize.isTablet) ||
//         !isMobileOrTablet ||
//         (screenSize.isMobile && isSidebarOpen) ||
//         (screenSize.isTablet && isTabletSidebarOpen);

//     // Show chat area if:
//     const shouldShowChatArea = !isMobileOrTablet ||
//         (screenSize.isMobile && (!isSidebarOpen || selectedGroup)) ||
//         (screenSize.isTablet && (!isTabletSidebarOpen || selectedGroup));

//     // Initially show
//     const text = "Select a Group";
//     const subtext = "Choose a group from the sidebar to start chatting";

//     // Inside group
//     const textMessArea = selectedGroup ? `Welcome to ${selectedGroup.group_name}` : "Welcome to Mentor Group";
//     const subtextMessArea = selectedGroup
//         ? user?.role === "teacher"
//             ? "This is your personal mentoring group where you can communicate with your students. The group has been created systematically, and you can now start the conversation!"
//             : "This is your mentor group where you can communicate with your mentor and fellow students. Start the conversation!"
//         : "Select a group to start chatting";

//     // No assign mentor
//     const textNoMentor = "No Mentor Assigned";
//     const subtextNoMentor = "You don't have a mentor assigned yet. Please contact your administrator or wait until a mentor is assigned to you to access mentor groups.";

//     // Show skeleton loading first when component opens
//     if (showSkeleton) {
//         return (
//             <div>
//                 <Helmet><title>Mentor Group | Advisor Access | Smart Mentoring System</title></Helmet>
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
//                                 {[...Array(10)].map((_, i) => (
//                                     <div key={i} className="flex items-center p-3 mb-2 bg-gray-100 rounded-lg animate-pulse">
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
//                                     <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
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

//     // Show no mentor assigned message
//     if (isStudentWithoutMentor) {
//         return (
//             <div>
//                 <Helmet><title>Mentor Group | Advisor Access | Smart Mentoring System</title></Helmet>
//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center gap-3">
//                             <MdGroups className="text-4xl" />
//                             <h3 className="text-lg font-semibold">Mentor Group</h3>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
//                             <div className="w-[2.2rem] h-[2.2rem] rounded-full bg-gray-300 animate-pulse"></div>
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
//                                     {textNoMentor.split("").map((char, i) => (
//                                         <motion.span
//                                             key={i}
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             transition={{ duration: 0.1, delay: i * 0.05 }}
//                                         >
//                                             {char}
//                                         </motion.span>
//                                     ))}
//                                 </h3>
//                                 <p className="max-w-md">
//                                     {subtextNoMentor.split("").map((char, i) => (
//                                         <motion.span
//                                             key={i}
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
//                 <title>Mentor Groups | Advisor Access | Smart Mentoring System</title>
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
//                     <div className="flex items-center drop-shadow">
//                         {/* <Link
//                             to={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
//                             className="hover:text-teal-300 transition-colors"
//                             title={user?.role === 'teacher' ? "Back to Advisor Access" : "Dashboard"}
//                         >
//                             <MdGroups className="text-4xl mr-3" />
//                         </Link> */}
//                         <MdGroups className="text-4xl mr-3" />

//                         <div>
//                             <h3 className="font-semibold">Mentor Group</h3>
//                             <p className="text-xs">
//                                 {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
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

//                     {/* Sidebar - Show on desktop always, on mobile/tablet when open */}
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
//                                             <h3 className="font-semibold">Mentor Group</h3>
//                                             <p className="text-xs">
//                                                 {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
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
//                                             placeholder="Search groups..."
//                                             className="w-full pl-10 pr-4 py-2 border border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
//                                             value={searchTerm}
//                                             onChange={(e) => setSearchTerm(e.target.value)}
//                                         />
//                                     </div>

//                                     <h1 className='mt-3 font-semibold'>All Groups</h1>
//                                 </div>

//                                 {/* Groups List with proper scrolling */}
//                                 <div className="flex-1 overflow-y-auto min-h-0">
//                                     {filteredGroups.length === 0 ? (
//                                         <div className="flex flex-col items-center justify-center h-full p-6 text-center">
//                                             <MdGroups className="text-4xl text-gray-700" />
//                                             <p>
//                                                 {groupsLoading ? 'Loading groups...' : 'No groups found'}
//                                             </p>
//                                         </div>
//                                     ) : (
//                                         <div className="p-2">
//                                             {filteredGroups.map((group) => {
//                                                 const unreadCount = group.unread_count; // Use the calculated unread count

//                                                 // Use the display_last_message which combines API and derived data
//                                                 const lastMessage = group.display_last_message;

//                                                 // Check if the last message is from the current user
//                                                 const isOwnMessage = lastMessage && lastMessage.sender_id === user?.user_id;

//                                                 // Format sender display name
//                                                 const getSenderDisplayName = (message) => {
//                                                     if (!message) return '';
//                                                     if (message.sender_id === user?.user_id) {
//                                                         return 'You';
//                                                     }
//                                                     return message.sender_name || 'User';
//                                                 };

//                                                 return (
//                                                     <motion.div
//                                                         key={group.id}
//                                                         // whileHover={{ scale: 1.01 }}
//                                                         // whileTap={{ scale: 0.99 }}
//                                                         className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.id === group.id
//                                                             ? 'bg-teal-50 border border-teal-300 customized-shadow'
//                                                             : 'hover:bg-teal-50'
//                                                             }`}
//                                                         onClick={() => handleGroupSelect(group)}
//                                                     >
//                                                         <motion.div className="relative flex items-center justify-between w-full min-w-0">
//                                                             <div className="flex items-center w-full min-w-0">
//                                                                 <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
//                                                                     <FaUserFriends
//                                                                         className={`text-2xl ${selectedGroup?.id === group.id
//                                                                             ? 'text-teal-600'
//                                                                             : 'none'
//                                                                             }`}
//                                                                     />
//                                                                 </div>
//                                                                 <div className="flex-1 min-w-0 overflow-hidden">
//                                                                     <div className='flex justify-between items-center gap-1'>
//                                                                         {/* Group name with proper truncation */}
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

//                                                                     {/* Last message with sender name and proper truncation */}
//                                                                     <div className="flex items-center text-sm truncate">
//                                                                         {lastMessage ? (
//                                                                             <>
//                                                                                 {/* Show sender name for own messages */}
//                                                                                 {isOwnMessage && (
//                                                                                     <span className="flex-shrink-0">
//                                                                                         You <span className='-ml-1 mr-1 font-bold'>:</span>
//                                                                                     </span>
//                                                                                 )}

//                                                                                 {/* Show other sender names */}
//                                                                                 {!isOwnMessage && lastMessage.sender_name && (
//                                                                                     <span className="flex-shrink-0">
//                                                                                         {getSenderDisplayName(lastMessage)} <span className='-ml-1 mr-1 font-bold'>:</span>
//                                                                                     </span>
//                                                                                 )}

//                                                                                 {/* Message content */}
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

//                                                             {/* Unread message count badge */}
//                                                             {unreadGroupMessagesCount > 0 && ( //unreadCount
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-1.5 left-7 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600" //flex-shrink-0 ml-2
//                                                                 >
//                                                                     {unreadGroupMessagesCount > 9 ? "9+" : unreadGroupMessagesCount}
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

//                     {/* Chat Area - Show on desktop always, on mobile/tablet when sidebar is closed */}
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
//                                     // Existing chat interface when group is selected
//                                     <>
//                                         {/* Chat Header */}
//                                         <div className="p-3 border-b border-gray-300 flex items-center justify-between shadow-md flex-shrink-0">
//                                             <div className="flex items-center">
//                                                 <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3">
//                                                     <FaUserFriends className="text-2xl text-teal-600" />
//                                                 </div>
//                                                 <div>
//                                                     <h3 className="font-semibold">
//                                                         {selectedGroup?.group_name || "Mentor Group"}
//                                                     </h3>
//                                                     <p className="text-xs font-medium">
//                                                         {user?.role === "teacher"
//                                                             ? `${groupMembers.length} members • Your Mentoring Group`
//                                                             : "Your Mentor Group"}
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
//                                                         <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
//                                                     ))}
//                                                 </div>
//                                             ) : groupedMessages && groupedMessages.length > 0 ? (
//                                                 <AnimatePresence>
//                                                     <div>
//                                                         {groupedMessages.map((item, groupIndex) => {
//                                                             if (item.type === 'date') {
//                                                                 return (
//                                                                     <div
//                                                                         key={item.id}
//                                                                         className="mx-auto flex justify-center my-4"
//                                                                         onMouseEnter={() => setHoveredDate(item.id)}
//                                                                         onMouseLeave={() => setHoveredDate(null)}
//                                                                     >
//                                                                         <motion.div
//                                                                             initial={{ y: 20, opacity: 0 }}
//                                                                             animate={{ y: 0, opacity: 1 }}
//                                                                             transition={{ delay: 0.05 }}
//                                                                         >
//                                                                             <div
//                                                                                 className={`bg-gradient-to-b from-teal-700 to-teal-950 text-white border border-teal-700 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu`}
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
//                                                                 const showAvatar = !isCurrentUser; // Only show avatar for other users

//                                                                 return (
//                                                                     <motion.div
//                                                                         key={`group-${groupIndex}`}
//                                                                         initial={{ y: 20, opacity: 0 }}
//                                                                         animate={{ y: 0, opacity: 1 }}
//                                                                         transition={{ delay: 0.05 }}
//                                                                         className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
//                                                                             } mx-auto mb-4 flex ${isCurrentUser ? 'justify-start' : 'justify-start'} items-start gap-2`}
//                                                                     >
//                                                                         {/* Avatar - only show for first message group from other users */}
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

//                                                                         {/* Spacer for current user's messages to align properly */}
//                                                                         {isCurrentUser && <div className="w-8 flex-shrink-0" />}

//                                                                         {/* Messages in this group */}
//                                                                         <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
//                                                                             {item.messages.map((message, messageIndex) => {
//                                                                                 const isOptimistic = message.isOptimistic;
//                                                                                 const isHovered = hoveredDate === message.dateGroupId;
//                                                                                 const messageStatus = getMessageStatus(message, user.user_id);
//                                                                                 const isFirstInGroup = messageIndex === 0;

//                                                                                 return (
//                                                                                     <motion.div
//                                                                                         key={isOptimistic ? `opt-${message.id}` : `msg-${message.id}`}
//                                                                                         className={`max-w-xs md:max-w-sm lg:max-w-xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                                                         onViewportEnter={() => {
//                                                                                             // Mark as read when message comes into view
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
//                                                                                             {/* Sender name - only show for first message in group from other users */}
//                                                                                             {!isCurrentUser && isFirstInGroup && (
//                                                                                                 <span className="font-semibold text-xs text-teal-800 block mb-1">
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

//                                                                                                 {/* Message status for current user's messages */}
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
//                                                                                                                 {/* Single gray tick for sent but not seen by anyone else */}
//                                                                                                                 {messageStatus === 'sent' && (
//                                                                                                                     <PiCheckBold className="text-gray-600 text-sm -ml-1" />
//                                                                                                                 )}

//                                                                                                                 {/* Only count for delivered (seen by some but not all) - no tick */}
//                                                                                                                 {messageStatus === 'delivered' && (
//                                                                                                                     <span className="text-[10px] font-medium">
//                                                                                                                         Seen by {safeParseReadBy(message.read_by).length - 1}
//                                                                                                                     </span>
//                                                                                                                 )}

//                                                                                                                 {/* Blue double tick for seen by all */}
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
//                                                                     key={i}
//                                                                     initial={{ opacity: 0 }}
//                                                                     animate={{ opacity: 1 }}
//                                                                     transition={{ duration: 0.1, delay: i * 0.05 }}
//                                                                 >
//                                                                     {char}
//                                                                 </motion.span>
//                                                             ))}
//                                                         </h3>
//                                                         <p className="max-w-lg">
//                                                             {subtextMessArea.split("").map((char, i) => (
//                                                                 <motion.span
//                                                                     key={i}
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

//                                         {/* Message Input - Always visible when group is selected */}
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
//                                     // Show empty state when no group is selected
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
//                                                             key={i}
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
//                                                             key={i}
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

// export default MentorGroup;