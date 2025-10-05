import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from "framer-motion";
import { FaUserFriends, FaSearch } from "react-icons/fa";
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import { IoIosSend } from 'react-icons/io';
import { MdKeyboardArrowLeft, MdGroups } from 'react-icons/md';
import { format } from "date-fns";
import { toast } from 'react-hot-toast';
import { ArrowBigLeft, PanelLeftClose } from 'lucide-react';
import useDataFetch from '../../../../Hooks/useDataFetch';
import Notification from '../../../../Shared/Notification/Notification';
import { Link } from 'react-router-dom';

const MentorGroup = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { unreadGroupMessagesCount } = useDataFetch();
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

    // New state for hover effects
    const [hoveredDate, setHoveredDate] = useState(null);

    // New state for mobile/tablet sidebar
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);

    // Skeleton loading state
    const [showSkeleton, setShowSkeleton] = useState(true);
    const [hasDataLoaded, setHasDataLoaded] = useState(false);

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

    // Helper function to get user avatar
    const getImageSrc = (userItem) => {
        if (userItem?.image_data && userItem?.image_mimetype) {
            return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
        }
        const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
    };

    // Helper function to get message status
    const getMessageStatus = (message, currentUserId) => {
        if (message.sending) return 'sending';
        if (message.failed) return 'failed';

        const readByArray = parseReadBy(message.read_by);
        const totalMembers = groupMembers.length;
        const readCount = readByArray.length;

        // If all members (including sender) have read the message
        if (readCount >= totalMembers) return 'seen';
        // If at least one other member has read the message (excluding sender)
        if (readCount > 1) return 'delivered';

        return 'sent';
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

    // Get unread count for a group - FIXED VERSION
    const getUnreadCount = (groupId) => {
        if (!user || !allMessages || allMessages.length === 0) return 0;

        return allMessages.filter(message => {
            // Ensure we're checking messages from the correct group
            if (message.group_id !== groupId) return false;

            // Don't count user's own messages
            if (message.sender_id === user.user_id) return false;

            // Parse read_by field to handle different formats
            const readBy = parseReadBy(message.read_by);

            // If user hasn't read this message, it's unread
            return !readBy.includes(user.user_id.toString());
        }).length;
    };

    // MODIFIED: Get mentor groups for the current user - FIXED VERSION
    const { data: mentorGroups = [], isLoading: groupsLoading } = useQuery({
        queryKey: ['mentor-groups', user?.user_id, user?.role, user?.mentor_id],
        queryFn: async () => {
            if (!user) return [];

            try {
                let targetMentorId = null;

                // Determine which mentor group to access
                if (user.role === 'teacher') {
                    // Teacher accesses their own group using their user_id
                    targetMentorId = user.user_id;
                } else if (user.role === 'student') {
                    // Student accesses their mentor's group using their mentor_id
                    if (!user.mentor_id) {
                        // console.log('Student has no mentor assigned');
                        return [];
                    }
                    targetMentorId = user.mentor_id;
                } else {
                    // console.log('Invalid user role:', user.role);
                    return [];
                }

                // console.log('Fetching mentor group for mentor_id:', targetMentorId);

                // Fetch the mentor group
                const groupRes = await axiosSecure.get(`/mentor-group/${targetMentorId}`);

                if (!groupRes.data) {
                    // console.log('No mentor group found for mentor_id:', targetMentorId);
                    return [];
                }

                const group = groupRes.data;

                // Set group name based on user role
                if (user.role === 'teacher') {
                    group.group_name = 'My Mentoring Group';
                } else {
                    group.group_name = `${user.mentor_first_name || 'Mentor'} Group`;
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
                    console.error("Error fetching group members:", error);
                    group.members = [];
                }

                // Fetch last message
                try {
                    const messagesRes = await axiosSecure.get(`/mentor-group-messages/${group.id}?_limit=1&_sort=created_at&_order=desc`);
                    if (messagesRes.data && messagesRes.data.length > 0) {
                        group.last_message = messagesRes.data[0];
                    } else {
                        group.last_message = null;
                    }
                } catch (error) {
                    console.error("Error fetching last message:", error);
                    group.last_message = null;
                }

                return [group];
            } catch (error) {
                console.error("Error fetching mentor groups:", error);
                console.error("Error details:", error.response?.data);
                return [];
            }
        },
        enabled: !!user && (user.role === 'teacher' || (user.role === 'student' && !!user.mentor_id))
    });

    // MODIFIED: Get group members for selected group - FIXED to avoid /users endpoint
    const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
        queryKey: ['group-members', selectedGroup?.id, user?.user_id, user?.role, user?.mentor_id],
        queryFn: async () => {
            if (!selectedGroup || !user) return [];

            try {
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
            } catch (error) {
                console.error("Error fetching group members:", error);
                return [];
            }
        },
        enabled: !!selectedGroup && !!user
    });

    // Fetch group messages for selected group - UPDATED with read_by parsing
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['mentor-group-messages', selectedGroup?.id],
        queryFn: async () => {
            if (!selectedGroup) return [];

            try {
                const res = await axiosSecure.get(`/mentor-group-messages/${selectedGroup.id}`);

                // Transform read_by to ensure it's always an array
                const transformedMessages = res.data.map(message => ({
                    ...message,
                    read_by: parseReadBy(message.read_by)
                }));

                // Merge server messages with existing optimistic messages
                setOptimisticMessages(prev =>
                    prev.map(optMsg => {
                        const realMsg = transformedMessages.find(msg => msg.id === optMsg.id);
                        return realMsg ? { ...realMsg, isOptimistic: false, sending: false } : optMsg;
                    })
                );

                return transformedMessages;
            } catch (error) {
                console.error("Error fetching group messages:", error);
                return [];
            }
        },
        refetchInterval: selectedGroup ? 3000 : false,
        enabled: !!selectedGroup
    });

    // Combine real and optimistic messages - ensure it's always an array
    const allMessages = [
        ...(messages || []).map(msg => ({ ...msg, isOptimistic: false })),
        ...(optimisticMessages || []).filter(optMsg => !(messages || []).some(msg => msg.id === optMsg.id))
    ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

    // Function to mark messages as read - UPDATED with better array handling
    const markMessagesAsRead = async (messageIds = []) => {
        if (!user || !selectedGroup || messageIds.length === 0) return;

        try {
            await axiosSecure.patch('/mentor-group-messages/mark-read', {
                message_ids: messageIds,
                user_id: user.user_id,
                group_id: selectedGroup.id
            });

            // Update local state optimistically - ensure proper array handling
            setOptimisticMessages(prev =>
                prev.map(msg => {
                    if (messageIds.includes(msg.id)) {
                        const currentReadBy = parseReadBy(msg.read_by);
                        if (!currentReadBy.includes(user.user_id)) {
                            return {
                                ...msg,
                                read_by: [...currentReadBy, user.user_id]
                            };
                        }
                    }
                    return msg;
                })
            );

            queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
        } catch (error) {
            console.error("Error marking messages as read:", error);
        }
    };

    // Function to mark all unread messages in the group as read
    const markAllMessagesAsRead = async () => {
        if (!user || !selectedGroup || !allMessages || allMessages.length === 0) return;

        const unreadMessages = allMessages.filter(message =>
            message.sender_id !== user.user_id &&
            !parseReadBy(message.read_by).includes(user.user_id)
        );

        if (unreadMessages.length > 0) {
            const messageIds = unreadMessages.map(msg => msg.id);
            await markMessagesAsRead(messageIds);
        }
    };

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

    // Reset skeleton when component mounts
    useEffect(() => {
        setShowSkeleton(true);
        setHasDataLoaded(false);

        return () => {
            setShowSkeleton(false);
            setHasDataLoaded(false);
        };
    }, []);

    // Debug useEffect to check message structure
    useEffect(() => {
        if (allMessages.length > 0 && selectedGroup) {
            // console.log('Sample message:', allMessages[0]);
            // console.log('read_by structure:', allMessages[0].read_by);
            // console.log('Type of read_by:', typeof allMessages[0].read_by);

            // Test unread count for selected group
            const count = getUnreadCount(selectedGroup.id);
            // console.log('Unread count for current group:', count);
        }
    }, [allMessages, selectedGroup]);

    // Auto-mark messages as read when group is selected or messages change
    useEffect(() => {
        if (selectedGroup && allMessages && allMessages.length > 0 && user) {
            const timer = setTimeout(() => {
                markAllMessagesAsRead();
            }, 1000);

            return () => clearTimeout(timer);
        }
    }, [selectedGroup, allMessages, user]);

    // Auto-scroll for messages
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && allMessages && allMessages.length > 0) {
            const scrollContainer = messagesContainerRef.current;
            scrollContainer.scrollTop = scrollContainer.scrollHeight;

            // Mark all as read when auto-scrolling to bottom
            markAllMessagesAsRead();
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

            // console.log('Sending message data:', messageData);

            const res = await axiosSecure.post('/mentor-group-messages', messageData);

            // console.log('Message sent successfully:', res.data);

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
        } catch (error) {
            console.error("Error sending message:", error);
            console.error("Error details:", error.response?.data);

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
    };

    // Handle back to group list on mobile/tablet
    const handleBackToGroups = () => {
        setIsTransitioning(true);
        setSelectedGroup(null);
        setTimeout(() => {
            setIsTransitioning(false);
        }, 300);
    };

    // Filter groups based on search
    const filteredGroups = mentorGroups.filter(group =>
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
                <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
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
                <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
                <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
                    <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-3">
                            <MdGroups className="text-4xl" />
                            <h3 className="text-lg font-semibold">Mentor Group</h3>
                        </div>
                        <div className='flex justify-between items-center gap-2'>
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
            </div>
        );
    }

    return (
        <div>
            <Helmet>
                <title>Mentor Groups | Smart Mentoring System</title>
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
                        <Link
                            to={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
                            className="hover:text-teal-300 transition-colors"
                        >
                            <MdGroups className="text-4xl mr-3" />
                        </Link>

                        <div>
                            <h3 className="font-semibold">Mentor Group</h3>
                            <p className="text-xs">
                                {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
                            </p>
                        </div>
                    </div>
                    <div className='flex justify-between items-center gap-2'>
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

                    {/* Sidebar - Show on desktop always, on mobile/tablet when open */}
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
                                            <h3 className="font-semibold">Mentor Groups</h3>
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
                                            className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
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
                                        <div className="p-3">
                                            {filteredGroups.map((group) => {
                                                const unreadCount = getUnreadCount(group.id);
                                                // console.log(`Group ${group.group_name} unread count:`, unreadCount); // Debug log

                                                return (
                                                    <motion.div
                                                        key={group.id}
                                                        whileHover={{ scale: 1.01 }}
                                                        whileTap={{ scale: 0.99 }}
                                                        className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.id === group.id
                                                            ? 'bg-teal-50 border border-teal-300 customized-shadow'
                                                            : 'hover:bg-teal-50 border border-transparent'
                                                            }`}
                                                        onClick={() => handleGroupSelect(group)}
                                                    >
                                                        <motion.div className="relative flex items-center justify-between">
                                                            <div className="flex items-center">
                                                                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
                                                                    <FaUserFriends className={`text-2xl ${selectedGroup?.id === group.id
                                                                        ? 'text-teal-600'
                                                                        : 'none'
                                                                        }`} />
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <h4 className="font-semibold truncate drop-shadow">
                                                                        {group.group_name}
                                                                    </h4>
                                                                    {group.last_message && (
                                                                        <p className="text-xs text-gray-600 truncate">
                                                                            {group.last_message.message_content}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {unreadCount > 0 && (
                                                                <motion.span
                                                                    initial={{ scale: 0 }}
                                                                    animate={{ scale: 1 }}
                                                                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                                                                    className="absolute -top-2 left-6 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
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
                                                <div className='drop-shadow'>
                                                    <h3 className="font-semibold">
                                                        {selectedGroup?.group_name || "Mentor Group"}
                                                    </h3>
                                                    <p className="text-xs">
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
                                                        className="p-1 rounded-full hover:bg-gray-200"
                                                    >
                                                        <MdKeyboardArrowLeft className="text-3xl" />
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
                                            ) : grouped && grouped.length > 0 ? (
                                                <AnimatePresence>
                                                    <div>
                                                        {grouped.map((item) => {
                                                            if (item.type === 'date') {
                                                                return (
                                                                    <div
                                                                        key={item.id}
                                                                        className="w-[8.4rem] mx-auto flex justify-center my-4"
                                                                        onMouseEnter={() => setHoveredDate(item.id)}
                                                                        onMouseLeave={() => setHoveredDate(null)}
                                                                    >
                                                                        <motion.div
                                                                            initial={{ y: 20, opacity: 0 }}
                                                                            animate={{ y: 0, opacity: 1 }}
                                                                            transition={{ delay: 0.05 }}
                                                                        >
                                                                            <div
                                                                                className={`bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300`}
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
                                                            } else {
                                                                const message = item;
                                                                const isCurrentUser = message.sender_email === user.email;
                                                                const isOptimistic = message.isOptimistic;
                                                                const isHovered = hoveredDate === message.dateGroupId;
                                                                const messageStatus = getMessageStatus(message, user.user_id);

                                                                return (
                                                                    <motion.div
                                                                        key={isOptimistic ? `opt-${message.id}` : `msg-${message.id}`}
                                                                        initial={{ y: 20, opacity: 0 }}
                                                                        animate={{ y: 0, opacity: isOptimistic ? 0.8 : 1 }}
                                                                        transition={{ delay: 0.05 }}
                                                                        className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
                                                                            } mx-auto mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'} items-end gap-2`}
                                                                        onViewportEnter={() => {
                                                                            // Mark as read when message comes into view
                                                                            const readByArray = parseReadBy(message.read_by);
                                                                            const isUnread = !isCurrentUser && !readByArray.includes(user.user_id);
                                                                            if (isUnread && !isOptimistic) {
                                                                                markMessagesAsRead([message.id]);
                                                                            }
                                                                        }}
                                                                    >
                                                                        {!isCurrentUser && (
                                                                            <img
                                                                                src={message.sender_image || getImageSrc(message)}
                                                                                alt={message.sender_name}
                                                                                className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-gray-300"
                                                                                onError={(e) => {
                                                                                    e.target.src = getImageSrc(message);
                                                                                }}
                                                                            />
                                                                        )}

                                                                        <motion.div
                                                                            className={`max-w-xs md:max-w-sm lg:max-w-xl p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
                                                                                ? isOptimistic
                                                                                    ? 'bg-gray-300 rounded-br-none'
                                                                                    : 'bg-gray-200 rounded-br-none'
                                                                                : isOptimistic
                                                                                    ? 'bg-gray-100 rounded-bl-none border border-gray-200'
                                                                                    : 'bg-white rounded-bl-none border border-gray-200'
                                                                                } ${message.failed ? 'border border-red-300' : ''}`}
                                                                            style={{
                                                                                boxShadow: isHovered
                                                                                    ? '0 2px 6px rgba(0,0,0,0.50)'
                                                                                    : '0 1px 1px rgba(0,0,0,0.25)'
                                                                            }}
                                                                        >
                                                                            {!isCurrentUser && (
                                                                                <span className="font-medium text-xs text-teal-700 block">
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

                                                                                {/* Message status for current user's messages */}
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
                                                                                                {/* Single gray tick for sent but not seen by anyone else */}
                                                                                                {messageStatus === 'sent' && (
                                                                                                    <PiCheckBold className="text-gray-500 text-sm -ml-1" />
                                                                                                )}

                                                                                                {/* Only count for delivered (seen by some but not all) - no tick */}
                                                                                                {messageStatus === 'delivered' && (
                                                                                                    <span className="text-[10px]">
                                                                                                        Seen by {parseReadBy(message.read_by).length - 1}
                                                                                                    </span>
                                                                                                )}

                                                                                                {/* Blue double tick for seen by all */}
                                                                                                {messageStatus === 'seen' && (
                                                                                                    <div className="flex items-center">
                                                                                                        <PiChecksBold className="text-blue-500 -ml-1" />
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
                                                            }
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











// import { useState, useRef, useEffect } from 'react';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import useAuth from '../../../../Hooks/useAuth';
// import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
// import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
// import { Helmet } from 'react-helmet-async';
// import { motion, AnimatePresence } from "framer-motion";
// import { FaUserFriends, FaSearch } from "react-icons/fa";
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import { IoIosSend } from 'react-icons/io';
// import { MdKeyboardArrowLeft, MdGroups } from 'react-icons/md';
// import { format } from "date-fns";
// import { toast } from 'react-hot-toast';
// import { ArrowBigLeft, PanelLeftClose } from 'lucide-react';
// import useDataFetch from '../../../../Hooks/useDataFetch';
// import Notification from '../../../../Shared/Notification/Notification';
// import { Link } from 'react-router-dom';

// const MentorGroup = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const { unreadGroupMessagesCount } = useDataFetch();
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

//     // Helper function to get user avatar
//     const getImageSrc = (userItem) => {
//         if (userItem?.image_data && userItem?.image_mimetype) {
//             return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//         }
//         const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
//     };

//     // Helper function to get message status
//     const getMessageStatus = (message, currentUserId) => {
//         if (message.sending) return 'sending';
//         if (message.failed) return 'failed';

//         const readByArray = parseReadBy(message.read_by);
//         const totalMembers = groupMembers.length;
//         const readCount = readByArray.length;

//         // If all members (including sender) have read the message
//         if (readCount >= totalMembers) return 'seen';
//         // If at least one other member has read the message (excluding sender)
//         if (readCount > 1) return 'delivered';

//         return 'sent';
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

//     // Get unread count for a group - FIXED VERSION
//     const getUnreadCount = (groupId) => {
//         if (!user || !allMessages || allMessages.length === 0) return 0;

//         return allMessages.filter(message => {
//             // Ensure we're checking messages from the correct group
//             if (message.group_id !== groupId) return false;

//             // Don't count user's own messages
//             if (message.sender_id === user.user_id) return false;

//             // Parse read_by field to handle different formats
//             const readBy = parseReadBy(message.read_by);

//             // If user hasn't read this message, it's unread
//             return !readBy.includes(user.user_id.toString());
//         }).length;
//     };

//     // Get mentor groups for the current user
//     const { data: mentorGroups = [], isLoading: groupsLoading } = useQuery({
//         queryKey: ['mentor-groups', user?.user_id, user?.role],
//         queryFn: async () => {
//             if (!user) return [];

//             try {
//                 let groups = [];

//                 if (user.role === 'teacher') {
//                     // Teacher sees their own mentoring group
//                     const res = await axiosSecure.get(`/mentor-group/${user.user_id}`);
//                     if (res.data) {
//                         groups = [{
//                             ...res.data,
//                             group_name: 'My Mentoring Group',
//                             members: [],
//                             last_message: null
//                         }];
//                     }
//                 } else if (user.role === 'student' && user.mentor_id) {
//                     // Student sees their mentor's group
//                     const res = await axiosSecure.get(`/mentor-group/${user.mentor_id}`);
//                     if (res.data) {
//                         groups = [{
//                             ...res.data,
//                             group_name: `${user.mentor_first_name || 'Mentor'} Group`,
//                             members: [],
//                             last_message: null
//                         }];
//                     }
//                 }

//                 // Fetch additional group data like last message and member count
//                 for (let group of groups) {
//                     try {
//                         // Get last message
//                         const messagesRes = await axiosSecure.get(`/mentor-group-messages/${group.id}?_limit=1&_sort=created_at&_order=desc`);
//                         if (messagesRes.data && messagesRes.data.length > 0) {
//                             group.last_message = messagesRes.data[0];
//                         }

//                         // Get members count
//                         const membersRes = await axiosSecure.get(`/mentor-student/${user.role === 'teacher' ? user.user_id : user.mentor_id}`);
//                         group.members = membersRes.data || [];
//                     } catch (error) {
//                         console.error("Error fetching group details:", error);
//                     }
//                 }

//                 return groups;
//             } catch (error) {
//                 console.error("Error fetching mentor groups:", error);
//                 return [];
//             }
//         },
//         enabled: !!user
//     });

//     // Get group members for selected group
//     const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
//         queryKey: ['group-members', selectedGroup?.id],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 const mentorId = user.role === 'teacher' ? user.user_id : user.mentor_id;
//                 const res = await axiosSecure.get(`/mentor-student/${mentorId}`);
//                 const members = res.data || [];

//                 // Add mentor to members list
//                 if (user.role === 'student' && user.mentor_id) {
//                     try {
//                         const mentorRes = await axiosSecure.get(`/users/${user.mentor_id}`);
//                         if (mentorRes.data) {
//                             members.push(mentorRes.data);
//                         }
//                     } catch (error) {
//                         console.error("Error fetching mentor:", error);
//                     }
//                 } else if (user.role === 'teacher') {
//                     members.push(user);
//                 }

//                 return members;
//             } catch (error) {
//                 console.error("Error fetching group members:", error);
//                 return [];
//             }
//         },
//         enabled: !!selectedGroup
//     });

//     // Fetch group messages for selected group - UPDATED with read_by parsing
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['mentor-group-messages', selectedGroup?.id],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 const res = await axiosSecure.get(`/mentor-group-messages/${selectedGroup.id}`);

//                 // Transform read_by to ensure it's always an array
//                 const transformedMessages = res.data.map(message => ({
//                     ...message,
//                     read_by: parseReadBy(message.read_by)
//                 }));

//                 // Merge server messages with existing optimistic messages
//                 setOptimisticMessages(prev =>
//                     prev.map(optMsg => {
//                         const realMsg = transformedMessages.find(msg => msg.id === optMsg.id);
//                         return realMsg ? { ...realMsg, isOptimistic: false, sending: false } : optMsg;
//                     })
//                 );

//                 return transformedMessages;
//             } catch (error) {
//                 console.error("Error fetching group messages:", error);
//                 return [];
//             }
//         },
//         refetchInterval: selectedGroup ? 3000 : false,
//         enabled: !!selectedGroup
//     });

//     // Combine real and optimistic messages - ensure it's always an array
//     const allMessages = [
//         ...(messages || []).map(msg => ({ ...msg, isOptimistic: false })),
//         ...(optimisticMessages || []).filter(optMsg => !(messages || []).some(msg => msg.id === optMsg.id))
//     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//     const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

//     // Function to mark messages as read - UPDATED with better array handling
//     const markMessagesAsRead = async (messageIds = []) => {
//         if (!user || !selectedGroup || messageIds.length === 0) return;

//         try {
//             await axiosSecure.patch('/mentor-group-messages/mark-read', {
//                 message_ids: messageIds,
//                 user_id: user.user_id,
//                 group_id: selectedGroup.id
//             });

//             // Update local state optimistically - ensure proper array handling
//             setOptimisticMessages(prev =>
//                 prev.map(msg => {
//                     if (messageIds.includes(msg.id)) {
//                         const currentReadBy = parseReadBy(msg.read_by);
//                         if (!currentReadBy.includes(user.user_id)) {
//                             return {
//                                 ...msg,
//                                 read_by: [...currentReadBy, user.user_id]
//                             };
//                         }
//                     }
//                     return msg;
//                 })
//             );

//             queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
//         } catch (error) {
//             console.error("Error marking messages as read:", error);
//         }
//     };

//     // Function to mark all unread messages in the group as read
//     const markAllMessagesAsRead = async () => {
//         if (!user || !selectedGroup || !allMessages || allMessages.length === 0) return;

//         const unreadMessages = allMessages.filter(message =>
//             message.sender_id !== user.user_id &&
//             !parseReadBy(message.read_by).includes(user.user_id)
//         );

//         if (unreadMessages.length > 0) {
//             const messageIds = unreadMessages.map(msg => msg.id);
//             await markMessagesAsRead(messageIds);
//         }
//     };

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

//     // Reset skeleton when component mounts
//     useEffect(() => {
//         setShowSkeleton(true);
//         setHasDataLoaded(false);

//         return () => {
//             setShowSkeleton(false);
//             setHasDataLoaded(false);
//         };
//     }, []);

//     // Debug useEffect to check message structure
//     useEffect(() => {
//         if (allMessages.length > 0 && selectedGroup) {
//             // console.log('Sample message:', allMessages[0]);
//             // console.log('read_by structure:', allMessages[0].read_by);
//             // console.log('Type of read_by:', typeof allMessages[0].read_by);

//             // Test unread count for selected group
//             const count = getUnreadCount(selectedGroup.id);
//             // console.log('Unread count for current group:', count);
//         }
//     }, [allMessages, selectedGroup]);

//     // Auto-mark messages as read when group is selected or messages change
//     useEffect(() => {
//         if (selectedGroup && allMessages && allMessages.length > 0 && user) {
//             const timer = setTimeout(() => {
//                 markAllMessagesAsRead();
//             }, 1000);

//             return () => clearTimeout(timer);
//         }
//     }, [selectedGroup, allMessages, user]);

//     // Auto-scroll for messages
//     useEffect(() => {
//         if (isAutoScrollEnabled && messagesContainerRef.current && allMessages && allMessages.length > 0) {
//             const scrollContainer = messagesContainerRef.current;
//             scrollContainer.scrollTop = scrollContainer.scrollHeight;

//             // Mark all as read when auto-scrolling to bottom
//             markAllMessagesAsRead();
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

//             // console.log('Sending message data:', messageData);

//             const res = await axiosSecure.post('/mentor-group-messages', messageData);

//             // console.log('Message sent successfully:', res.data);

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
//         } catch (error) {
//             console.error("Error sending message:", error);
//             console.error("Error details:", error.response?.data);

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
//     };

//     // Handle back to group list on mobile/tablet
//     const handleBackToGroups = () => {
//         setIsTransitioning(true);
//         setSelectedGroup(null);
//         setTimeout(() => {
//             setIsTransitioning(false);
//         }, 300);
//     };

//     // Filter groups based on search
//     const filteredGroups = mentorGroups.filter(group =>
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
//         ? user.role === "teacher"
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
//                 <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center">
//                             <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                             <div className="ml-3">
//                                 <div className="h-4 w-40 bg-gray-300 rounded animate-pulse mb-2"></div>
//                                 <div className="h-3 w-32 bg-gray-400 rounded animate-pulse"></div>
//                             </div>
//                         </div>
//                         {/* <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div> */}
//                         <div className='flex justify-between items-center gap-2'>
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
//                 <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center gap-3">
//                             <MdGroups className="text-4xl" />
//                             <h3 className="text-lg font-semibold">Mentor Group</h3>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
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
//                 <title>Mentor Groups | Smart Mentoring System</title>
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
//                         <Link
//                             to={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
//                             className="hover:text-teal-300 transition-colors"
//                         >
//                             <MdGroups className="text-4xl mr-3" />
//                         </Link>

//                         <div>
//                             <h3 className="font-semibold">Mentor Group</h3>
//                             <p className="text-xs">
//                                 {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
//                             </p>
//                         </div>
//                     </div>
//                     <div className='flex justify-between items-center gap-2'>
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
//                                             <h3 className="font-semibold">Mentor Groups</h3>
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
//                                             className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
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
//                                         <div className="p-3">
//                                             {filteredGroups.map((group) => {
//                                                 const unreadCount = getUnreadCount(group.id);
//                                                 // console.log(`Group ${group.group_name} unread count:`, unreadCount); // Debug log

//                                                 return (
//                                                     <motion.div
//                                                         key={group.id}
//                                                         whileHover={{ scale: 1.01 }}
//                                                         whileTap={{ scale: 0.99 }}
//                                                         className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.id === group.id
//                                                             ? 'bg-teal-50 border border-teal-300 customized-shadow'
//                                                             : 'hover:bg-teal-50 border border-transparent'
//                                                             }`}
//                                                         onClick={() => handleGroupSelect(group)}
//                                                     >
//                                                         <motion.div className="relative flex items-center justify-between">
//                                                             <div className="flex items-center">
//                                                                 <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
//                                                                     <FaUserFriends className={`text-2xl ${selectedGroup?.id === group.id
//                                                                         ? 'text-teal-600'
//                                                                         : 'none'
//                                                                         }`} />
//                                                                 </div>
//                                                                 <div className="flex-1 min-w-0">
//                                                                     <h4 className="font-semibold truncate drop-shadow">
//                                                                         {group.group_name}
//                                                                     </h4>
//                                                                     {/* {group.last_message && (
//                                                                         <p className="text-xs text-gray-600 truncate">
//                                                                             {group.last_message.message_content}
//                                                                         </p>
//                                                                     )} */}
//                                                                 </div>
//                                                             </div>
//                                                             {unreadGroupMessagesCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-2 left-6 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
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
//                                                 <div className='drop-shadow'>
//                                                     <h3 className="font-semibold">
//                                                         {selectedGroup?.group_name || "Mentor Group"}
//                                                     </h3>
//                                                     <p className="text-xs">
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
//                                                         className="p-1 rounded-full hover:bg-gray-200"
//                                                     >
//                                                         <MdKeyboardArrowLeft className="text-3xl" />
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
//                                             ) : grouped && grouped.length > 0 ? (
//                                                 <AnimatePresence>
//                                                     <div>
//                                                         {grouped.map((item) => {
//                                                             if (item.type === 'date') {
//                                                                 return (
//                                                                     <div
//                                                                         key={item.id}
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
//                                                             } else {
//                                                                 const message = item;
//                                                                 const isCurrentUser = message.sender_email === user.email;
//                                                                 const isOptimistic = message.isOptimistic;
//                                                                 const isHovered = hoveredDate === message.dateGroupId;
//                                                                 const messageStatus = getMessageStatus(message, user.user_id);

//                                                                 return (
//                                                                     <motion.div
//                                                                         key={isOptimistic ? `opt-${message.id}` : `msg-${message.id}`}
//                                                                         initial={{ y: 20, opacity: 0 }}
//                                                                         animate={{ y: 0, opacity: isOptimistic ? 0.8 : 1 }}
//                                                                         transition={{ delay: 0.05 }}
//                                                                         className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
//                                                                             } mx-auto mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'} items-end gap-2`}
//                                                                         onViewportEnter={() => {
//                                                                             // Mark as read when message comes into view
//                                                                             const readByArray = parseReadBy(message.read_by);
//                                                                             const isUnread = !isCurrentUser && !readByArray.includes(user.user_id);
//                                                                             if (isUnread && !isOptimistic) {
//                                                                                 markMessagesAsRead([message.id]);
//                                                                             }
//                                                                         }}
//                                                                     >
//                                                                         {!isCurrentUser && (
//                                                                             <img
//                                                                                 src={message.sender_image || getImageSrc(message)}
//                                                                                 alt={message.sender_name}
//                                                                                 className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-gray-300"
//                                                                                 onError={(e) => {
//                                                                                     e.target.src = getImageSrc(message);
//                                                                                 }}
//                                                                             />
//                                                                         )}

//                                                                         <motion.div
//                                                                             className={`max-w-xs md:max-w-sm lg:max-w-xl p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
//                                                                                 ? isOptimistic
//                                                                                     ? 'bg-gray-300 rounded-br-none'
//                                                                                     : 'bg-gray-200 rounded-br-none'
//                                                                                 : isOptimistic
//                                                                                     ? 'bg-gray-100 rounded-bl-none border border-gray-200'
//                                                                                     : 'bg-white rounded-bl-none border border-gray-200'
//                                                                                 } ${message.failed ? 'border border-red-300' : ''}`}
//                                                                             style={{
//                                                                                 boxShadow: isHovered
//                                                                                     ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                                     : '0 1px 1px rgba(0,0,0,0.25)'
//                                                                             }}
//                                                                         >
//                                                                             {!isCurrentUser && (
//                                                                                 <span className="font-medium text-xs text-teal-700 block">
//                                                                                     {message.sender_name}
//                                                                                 </span>
//                                                                             )}

//                                                                             <p className="text-sm whitespace-pre-wrap break-words">
//                                                                                 <span className='font-medium'>{message.message_content}</span>
//                                                                                 {message.failed && (
//                                                                                     <span className="text-red-500 text-xs ml-1"> (failed)</span>
//                                                                                 )}
//                                                                             </p>

//                                                                             <div className="flex justify-end items-center mt-1 gap-2">
//                                                                                 <p className="text-[11px] font-medium">
//                                                                                     {format(new Date(message.created_at), 'h:mm a')}
//                                                                                 </p>

//                                                                                 {/* Message status for current user's messages */}
//                                                                                 {isCurrentUser && (
//                                                                                     <div className="flex items-center gap-1">
//                                                                                         {message.sending && (
//                                                                                             <span className="text-[10px]">(sending...)</span>
//                                                                                         )}

//                                                                                         {message.failed && (
//                                                                                             <span className="text-[10px] text-red-500">(failed)</span>
//                                                                                         )}

//                                                                                         {!message.sending && !message.failed && (
//                                                                                             <>
//                                                                                                 {/* Single gray tick for sent but not seen by anyone else */}
//                                                                                                 {messageStatus === 'sent' && (
//                                                                                                     <PiCheckBold className="text-gray-500 text-sm -ml-1" />
//                                                                                                 )}

//                                                                                                 {/* Only count for delivered (seen by some but not all) - no tick */}
//                                                                                                 {messageStatus === 'delivered' && (
//                                                                                                     <span className="text-[10px]">
//                                                                                                         Seen by {parseReadBy(message.read_by).length - 1}
//                                                                                                     </span>
//                                                                                                 )}

//                                                                                                 {/* Blue double tick for seen by all */}
//                                                                                                 {messageStatus === 'seen' && (
//                                                                                                     <div className="flex items-center">
//                                                                                                         <PiChecksBold className="text-blue-500 -ml-1" />
//                                                                                                     </div>
//                                                                                                 )}
//                                                                                             </>
//                                                                                         )}
//                                                                                     </div>
//                                                                                 )}
//                                                                             </div>
//                                                                         </motion.div>
//                                                                     </motion.div>
//                                                                 );
//                                                             }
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












// // 🔴 Single tick version
// import { useState, useRef, useEffect } from 'react';
// import { useQuery, useQueryClient } from '@tanstack/react-query';
// import useAuth from '../../../../Hooks/useAuth';
// import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
// import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
// import { Helmet } from 'react-helmet-async';
// import { FaUserFriends, FaSearch } from "react-icons/fa";
// import { motion, AnimatePresence } from "framer-motion";
// import { IoIosSend } from 'react-icons/io';
// import { MdKeyboardArrowLeft, MdGroups } from 'react-icons/md';
// import { format } from "date-fns";
// import { toast } from 'react-hot-toast';
// import { ArrowBigLeft, PanelLeftClose, X } from 'lucide-react';
// import useDataFetch from '../../../../Hooks/useDataFetch';
// import Notification from '../../../../Shared/Notification/Notification';

// const MentorGroup = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const { unreadGroupMessagesCount } = useDataFetch();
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

//     // Get unread count for a group - FIXED VERSION
//     const getUnreadCount = (groupId) => {
//         if (!user || !allMessages || allMessages.length === 0) return 0;

//         return allMessages.filter(message => {
//             // Ensure we're checking messages from the correct group
//             if (message.group_id !== groupId) return false;

//             // Don't count user's own messages
//             if (message.sender_id === user.user_id) return false;

//             // Parse read_by field to handle different formats
//             const readBy = parseReadBy(message.read_by);

//             // If user hasn't read this message, it's unread
//             return !readBy.includes(user.user_id.toString());
//         }).length;
//     };

//     // Get mentor groups for the current user
//     const { data: mentorGroups = [], isLoading: groupsLoading } = useQuery({
//         queryKey: ['mentor-groups', user?.user_id, user?.role],
//         queryFn: async () => {
//             if (!user) return [];

//             try {
//                 let groups = [];

//                 if (user.role === 'teacher') {
//                     // Teacher sees their own mentoring group
//                     const res = await axiosSecure.get(`/mentor-group/${user.user_id}`);
//                     if (res.data) {
//                         groups = [{
//                             ...res.data,
//                             group_name: 'My Mentoring Group',
//                             members: [],
//                             last_message: null
//                         }];
//                     }
//                 } else if (user.role === 'student' && user.mentor_id) {
//                     // Student sees their mentor's group
//                     const res = await axiosSecure.get(`/mentor-group/${user.mentor_id}`);
//                     if (res.data) {
//                         groups = [{
//                             ...res.data,
//                             group_name: `${user.mentor_first_name || 'Mentor'} Group`,
//                             members: [],
//                             last_message: null
//                         }];
//                     }
//                 }

//                 // Fetch additional group data like last message and member count
//                 for (let group of groups) {
//                     try {
//                         // Get last message
//                         const messagesRes = await axiosSecure.get(`/mentor-group-messages/${group.id}?_limit=1&_sort=created_at&_order=desc`);
//                         if (messagesRes.data && messagesRes.data.length > 0) {
//                             group.last_message = messagesRes.data[0];
//                         }

//                         // Get members count
//                         const membersRes = await axiosSecure.get(`/mentor-student/${user.role === 'teacher' ? user.user_id : user.mentor_id}`);
//                         group.members = membersRes.data || [];
//                     } catch (error) {
//                         console.error("Error fetching group details:", error);
//                     }
//                 }

//                 return groups;
//             } catch (error) {
//                 console.error("Error fetching mentor groups:", error);
//                 return [];
//             }
//         },
//         enabled: !!user
//     });

//     // Get group members for selected group
//     const { data: groupMembers = [], isLoading: membersLoading } = useQuery({
//         queryKey: ['group-members', selectedGroup?.id],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 const mentorId = user.role === 'teacher' ? user.user_id : user.mentor_id;
//                 const res = await axiosSecure.get(`/mentor-student/${mentorId}`);
//                 const members = res.data || [];

//                 // Add mentor to members list
//                 if (user.role === 'student' && user.mentor_id) {
//                     try {
//                         const mentorRes = await axiosSecure.get(`/users/${user.mentor_id}`);
//                         if (mentorRes.data) {
//                             members.push(mentorRes.data);
//                         }
//                     } catch (error) {
//                         console.error("Error fetching mentor:", error);
//                     }
//                 } else if (user.role === 'teacher') {
//                     members.push(user);
//                 }

//                 return members;
//             } catch (error) {
//                 console.error("Error fetching group members:", error);
//                 return [];
//             }
//         },
//         enabled: !!selectedGroup
//     });

//     // Fetch group messages for selected group - UPDATED with read_by parsing
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['mentor-group-messages', selectedGroup?.id],
//         queryFn: async () => {
//             if (!selectedGroup) return [];

//             try {
//                 const res = await axiosSecure.get(`/mentor-group-messages/${selectedGroup.id}`);

//                 // Transform read_by to ensure it's always an array
//                 const transformedMessages = res.data.map(message => ({
//                     ...message,
//                     read_by: parseReadBy(message.read_by)
//                 }));

//                 // Merge server messages with existing optimistic messages
//                 setOptimisticMessages(prev =>
//                     prev.map(optMsg => {
//                         const realMsg = transformedMessages.find(msg => msg.id === optMsg.id);
//                         return realMsg ? { ...realMsg, isOptimistic: false, sending: false } : optMsg;
//                     })
//                 );

//                 return transformedMessages;
//             } catch (error) {
//                 console.error("Error fetching group messages:", error);
//                 return [];
//             }
//         },
//         refetchInterval: selectedGroup ? 3000 : false,
//         enabled: !!selectedGroup
//     });

//     // Combine real and optimistic messages - ensure it's always an array
//     const allMessages = [
//         ...(messages || []).map(msg => ({ ...msg, isOptimistic: false })),
//         ...(optimisticMessages || []).filter(optMsg => !(messages || []).some(msg => msg.id === optMsg.id))
//     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//     const { grouped, dateMessageMap } = groupMessagesByDate(allMessages);

//     // Function to mark messages as read - UPDATED with better array handling
//     const markMessagesAsRead = async (messageIds = []) => {
//         if (!user || !selectedGroup || messageIds.length === 0) return;

//         try {
//             await axiosSecure.patch('/mentor-group-messages/mark-read', {
//                 message_ids: messageIds,
//                 user_id: user.user_id,
//                 group_id: selectedGroup.id
//             });

//             // Update local state optimistically - ensure proper array handling
//             setOptimisticMessages(prev =>
//                 prev.map(msg => {
//                     if (messageIds.includes(msg.id)) {
//                         const currentReadBy = parseReadBy(msg.read_by);
//                         if (!currentReadBy.includes(user.user_id)) {
//                             return {
//                                 ...msg,
//                                 read_by: [...currentReadBy, user.user_id]
//                             };
//                         }
//                     }
//                     return msg;
//                 })
//             );

//             queryClient.invalidateQueries(['mentor-group-messages', selectedGroup.id]);
//         } catch (error) {
//             console.error("Error marking messages as read:", error);
//         }
//     };

//     // Function to mark all unread messages in the group as read
//     const markAllMessagesAsRead = async () => {
//         if (!user || !selectedGroup || !allMessages || allMessages.length === 0) return;

//         const unreadMessages = allMessages.filter(message =>
//             message.sender_id !== user.user_id &&
//             !parseReadBy(message.read_by).includes(user.user_id)
//         );

//         if (unreadMessages.length > 0) {
//             const messageIds = unreadMessages.map(msg => msg.id);
//             await markMessagesAsRead(messageIds);
//         }
//     };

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

//     // Reset skeleton when component mounts
//     useEffect(() => {
//         setShowSkeleton(true);
//         setHasDataLoaded(false);

//         return () => {
//             setShowSkeleton(false);
//             setHasDataLoaded(false);
//         };
//     }, []);

//     // Debug useEffect to check message structure
//     useEffect(() => {
//         if (allMessages.length > 0 && selectedGroup) {
//             // console.log('Sample message:', allMessages[0]);
//             // console.log('read_by structure:', allMessages[0].read_by);
//             // console.log('Type of read_by:', typeof allMessages[0].read_by);

//             // Test unread count for selected group
//             const count = getUnreadCount(selectedGroup.id);
//             // console.log('Unread count for current group:', count);
//         }
//     }, [allMessages, selectedGroup]);

//     // Auto-mark messages as read when group is selected or messages change
//     useEffect(() => {
//         if (selectedGroup && allMessages && allMessages.length > 0 && user) {
//             const timer = setTimeout(() => {
//                 markAllMessagesAsRead();
//             }, 1000);

//             return () => clearTimeout(timer);
//         }
//     }, [selectedGroup, allMessages, user]);

//     // Auto-scroll for messages
//     useEffect(() => {
//         if (isAutoScrollEnabled && messagesContainerRef.current && allMessages && allMessages.length > 0) {
//             const scrollContainer = messagesContainerRef.current;
//             scrollContainer.scrollTop = scrollContainer.scrollHeight;

//             // Mark all as read when auto-scrolling to bottom
//             markAllMessagesAsRead();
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

//             // console.log('Sending message data:', messageData);

//             const res = await axiosSecure.post('/mentor-group-messages', messageData);

//             // console.log('Message sent successfully:', res.data);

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
//         } catch (error) {
//             console.error("Error sending message:", error);
//             console.error("Error details:", error.response?.data);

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
//     };

//     // Handle back to group list on mobile/tablet
//     const handleBackToGroups = () => {
//         setIsTransitioning(true);
//         setSelectedGroup(null);
//         setTimeout(() => {
//             setIsTransitioning(false);
//         }, 300);
//     };

//     // Filter groups based on search
//     const filteredGroups = mentorGroups.filter(group =>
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
//         ? user.role === "teacher"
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
//                 <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center">
//                             <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
//                             <div className="ml-3">
//                                 <div className="h-4 w-40 bg-gray-300 rounded animate-pulse mb-2"></div>
//                                 <div className="h-3 w-32 bg-gray-400 rounded animate-pulse"></div>
//                             </div>
//                         </div>
//                         {/* <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div> */}
//                         <div className='flex justify-between items-center gap-2'>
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
//                 <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
//                 <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden">
//                     <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
//                         <div className="flex items-center gap-3">
//                             <MdGroups className="text-4xl" />
//                             <h3 className="text-lg font-semibold">Mentor Group</h3>
//                         </div>
//                         <div className='flex justify-between items-center gap-2'>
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
//                 <title>Mentor Groups | Smart Mentoring System</title>
//             </Helmet>

//             {/* Show send popup */}
//             <AnimatePresence>
//                 {sendNotice && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         exit={{ opacity: 0, y: -10 }}
//                         className="fixed top-32 left-36 transform md:top-20 md:left-1/2 md:-translate-x-1/2 bg-teal-700 text-sm text-white p-2 rounded shadow-lg z-50"
//                     >
//                         {sendNotice}
//                     </motion.div>
//                 )}
//             </AnimatePresence>

//             <div className="flex flex-col h-screen md:h-[calc(100vh)] customized-shadow overflow-hidden bg-white">
//                 {/* Main header */}
//                 <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
//                     <div className="flex items-center drop-shadow">
//                         <a
//                             href={user?.role === 'teacher' ? "/advisorAccess" : "/dashboard"}
//                             className="hover:text-teal-300 transition-colors"
//                         >
//                             <MdGroups className="text-4xl mr-3" />
//                         </a>

//                         <div>
//                             <h3 className="font-semibold">Mentor Group</h3>
//                             <p className="text-xs">
//                                 {user?.role === 'teacher' ? 'Manage your mentoring groups' : 'Connect with your mentor'}
//                             </p>
//                         </div>
//                     </div>
//                     <div className='flex justify-between items-center gap-2'>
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
//                                             <h3 className="font-semibold">Mentor Groups</h3>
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
//                                             className="w-full pl-10 pr-4 py-2 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-gray-600"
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
//                                         <div className="p-3">
//                                             {filteredGroups.map((group) => {
//                                                 const unreadCount = getUnreadCount(group.id);
//                                                 // console.log(`Group ${group.group_name} unread count:`, unreadCount); // Debug log

//                                                 return (
//                                                     <motion.div
//                                                         key={group.id}
//                                                         whileHover={{ scale: 1.01 }}
//                                                         whileTap={{ scale: 0.99 }}
//                                                         className={`px-3 py-2 rounded-lg cursor-pointer transition-colors mb-2 ${selectedGroup?.id === group.id
//                                                             ? 'bg-teal-50 border border-teal-300 customized-shadow'
//                                                             : 'hover:bg-teal-50 border border-transparent'
//                                                             }`}
//                                                         onClick={() => handleGroupSelect(group)}
//                                                     >
//                                                         <motion.div className="relative flex items-center justify-between">
//                                                             <div className="flex items-center">
//                                                                 <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center customized-shadow mr-3 flex-shrink-0">
//                                                                     <FaUserFriends className={`text-2xl ${selectedGroup?.id === group.id
//                                                                         ? 'text-teal-600'
//                                                                         : 'none'
//                                                                         }`} />
//                                                                 </div>
//                                                                 <div className="flex-1 min-w-0">
//                                                                     <h4 className="font-semibold truncate drop-shadow">
//                                                                         {group.group_name}
//                                                                     </h4>
//                                                                     {/* {group.last_message && (
//                                                                         <p className="text-xs text-gray-600 truncate">
//                                                                             {group.last_message.message_content}
//                                                                         </p>
//                                                                     )} */}
//                                                                 </div>
//                                                             </div>
//                                                             {unreadGroupMessagesCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-2 left-6 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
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
//                                                 <div className='drop-shadow'>
//                                                     <h3 className="font-semibold">
//                                                         {selectedGroup?.group_name || "Mentor Group"}
//                                                     </h3>
//                                                     <p className="text-xs">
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
//                                                         className="p-1 rounded-full hover:bg-gray-200"
//                                                     >
//                                                         <MdKeyboardArrowLeft className="text-3xl" />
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
//                                             ) : grouped && grouped.length > 0 ? (
//                                                 <AnimatePresence>
//                                                     <div>
//                                                         {grouped.map((item) => {
//                                                             if (item.type === 'date') {
//                                                                 return (
//                                                                     <div
//                                                                         key={item.id}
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
//                                                             } else {
//                                                                 const message = item;
//                                                                 const isCurrentUser = message.sender_email === user.email;
//                                                                 const isOptimistic = message.isOptimistic;
//                                                                 const isHovered = hoveredDate === message.dateGroupId;
//                                                                 const readByArray = parseReadBy(message.read_by);
//                                                                 const hasRead = readByArray.includes(user.user_id);
//                                                                 const isUnread = !isCurrentUser && !hasRead;

//                                                                 return (
//                                                                     <motion.div
//                                                                         key={isOptimistic ? `opt-${message.id}` : `msg-${message.id}`}
//                                                                         initial={{ y: 20, opacity: 0 }}
//                                                                         animate={{ y: 0, opacity: isOptimistic ? 0.8 : 1 }}
//                                                                         transition={{ delay: 0.05 }}
//                                                                         className={`${isMobileOrTablet ? 'max-w-full' : 'max-w-6xl'
//                                                                             } mx-auto mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'} items-end gap-2`}
//                                                                         onViewportEnter={() => {
//                                                                             // Mark as read when message comes into view
//                                                                             if (isUnread && !isOptimistic) {
//                                                                                 markMessagesAsRead([message.id]);
//                                                                             }
//                                                                         }}
//                                                                     >
//                                                                         {!isCurrentUser && (
//                                                                             <img
//                                                                                 src={message.sender_image || getImageSrc(message)}
//                                                                                 alt={message.sender_name}
//                                                                                 className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-gray-300"
//                                                                                 onError={(e) => {
//                                                                                     e.target.src = getImageSrc(message);
//                                                                                 }}
//                                                                             />
//                                                                         )}

//                                                                         <motion.div
//                                                                             className={`max-w-xs md:max-w-sm lg:max-w-xl p-2 rounded-lg relative transition-all duration-200 ${isCurrentUser
//                                                                                 ? isOptimistic
//                                                                                     ? 'bg-gray-300 rounded-br-none'
//                                                                                     : 'bg-gray-200 rounded-br-none'
//                                                                                 : isOptimistic
//                                                                                     ? 'bg-gray-100 rounded-bl-none border border-gray-200'
//                                                                                     : 'bg-white rounded-bl-none border border-gray-200'
//                                                                                 } ${message.failed ? 'border border-red-300' : ''}`}
//                                                                             style={{
//                                                                                 boxShadow: isHovered
//                                                                                     ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                                     : '0 1px 1px rgba(0,0,0,0.25)'
//                                                                             }}
//                                                                         >
//                                                                             {!isCurrentUser && (
//                                                                                 <span className="font-medium text-xs text-teal-700 block">
//                                                                                     {message.sender_name}
//                                                                                 </span>
//                                                                             )}

//                                                                             <p className="text-sm whitespace-pre-wrap break-words">
//                                                                                 <span className='font-medium'>{message.message_content}</span>
//                                                                                 {message.failed && (
//                                                                                     <span className="text-red-500 text-xs ml-1"> (failed)</span>
//                                                                                 )}
//                                                                             </p>

//                                                                             <div className="flex justify-between items-center mt-1">
//                                                                                 <p className="text-[11px] font-medium">
//                                                                                     {format(new Date(message.created_at), 'h:mm a')}
//                                                                                     {message.sending && ' (sending...)'}
//                                                                                 </p>

//                                                                                 {/* Read status for current user's messages */}
//                                                                                 {isCurrentUser && message.read_by && (
//                                                                                     <div className="text-[10px] ml-2">
//                                                                                         {readByArray.length > 1 ?
//                                                                                             `Seen by ${readByArray.length - 1}` :
//                                                                                             'Delivered'
//                                                                                         }
//                                                                                     </div>
//                                                                                 )}
//                                                                             </div>
//                                                                         </motion.div>
//                                                                     </motion.div>
//                                                                 );
//                                                             }
//                                                         })}
//                                                     </div>
//                                                 </AnimatePresence>
//                                             ) : (
//                                                 <motion.div
//                                                     initial={{ opacity: 0 }}
//                                                     animate={{ opacity: 1 }}
//                                                     className="flex flex-col items-center justify-center h-full text-center p-6 drop-shadow"
//                                                 >
//                                                     <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4">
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
//                                                         ? 'bg-teal-700 text-white hover:bg-teal-800'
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
//                                                 <div className="bg-teal-100 w-14 h-14 mx-auto flex items-center justify-center rounded-full mb-2">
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
