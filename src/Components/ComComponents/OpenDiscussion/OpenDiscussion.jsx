import { useState, useRef, useContext, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import { AuthContext } from '../../../Providers/AuthProviders';
import { Helmet } from 'react-helmet-async';
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import { FaSearch } from "react-icons/fa";
import MessageSkeleton from './MessageSkeleton';
import { motion, AnimatePresence } from "framer-motion";
import { IoIosSend } from 'react-icons/io';
import { format } from "date-fns";
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

// Breakpoint constants
const LG_BREAKPOINT = 1024; // Large screens
const MD_BREAKPOINT = 768;   // Medium screens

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
                    sender_email: currentGroup[0].sender_email
                });
                currentGroup = [];
            }
            grouped.push(message);
        } else {
            const isSameSender = currentGroup.length > 0 &&
                currentGroup[currentGroup.length - 1].sender_email === message.sender_email;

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
                    sender_email: currentGroup[0].sender_email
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
            sender_email: currentGroup[0].sender_email
        });
    }

    return grouped;
};

const OpenDiscussion = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const userItemRefs = useRef({});
    const sidebarRef = useRef(null);

    // State
    const [selectedUser, setSelectedUser] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [activeConversation, setActiveConversation] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [isInitialLoad, setIsInitialLoad] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [hoveredDate, setHoveredDate] = useState(null);

    // Generate conversation ID
    const generateConversationId = (email1, email2) => {
        const emails = [email1, email2].sort();
        return emails.join('_');
    };

    // Sort users by unread count, then alphabetically by first + last name
    const sortUsersByUnread = (users) => {
        return [...users].sort((a, b) => {
            const conversationIdA = generateConversationId(user.email, a.email);
            const conversationIdB = generateConversationId(user.email, b.email);
            const unreadA = unreadCounts[conversationIdA] || 0;
            const unreadB = unreadCounts[conversationIdB] || 0;

            // First sort by unread count (descending)
            if (unreadA > unreadB) return -1;
            if (unreadA < unreadB) return 1;

            // If unread counts are equal, sort alphabetically by full name
            const nameA = `${a.first_name} ${a.last_name}`.toLowerCase();
            const nameB = `${b.first_name} ${b.last_name}`.toLowerCase();
            if (nameA < nameB) return -1;
            if (nameA > nameB) return 1;

            // As a final fallback, sort by numeric part of user_id
            const getNumericPart = (id) => {
                const parts = id.split('-');
                return parseInt(parts[parts.length - 1], 10);
            };
            return getNumericPart(a.user_id) - getNumericPart(b.user_id);
        });
    };

    // Scroll to selected user when it changes
    useEffect(() => {
        if (selectedUser && userItemRefs.current[selectedUser.user_id]) {
            userItemRefs.current[selectedUser.user_id].scrollIntoView({
                behavior: 'smooth',
                block: 'start',
                inline: 'nearest'
            });
        }
    }, [selectedUser]);

    // Helper function to get user avatar (with ui-avatars fallback)
    const getImageSrc = (userItem) => {
        if (userItem?.image_data && userItem?.image_mimetype) {
            return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
        }
        // Fallback to ui-avatars with user name
        const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
    };

    // Format date for grouping
    const formatMessageGroupDate = (dateString) => {
        const date = new Date(dateString);

        // Create dates for comparison (in local timezone)
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const messageDate = new Date(date);
        messageDate.setHours(0, 0, 0, 0);

        if (messageDate.getTime() === today.getTime()) return 'Today';
        if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

        // For older dates, use a more readable format
        return messageDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    // Group messages by date and create date-message mapping
    const groupMessagesByDate = (messages) => {
        if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };

        const grouped = [];
        const dateMessageMap = {};
        let currentDate = null;
        let currentDateId = null;

        messages.forEach((message) => {
            const messageDate = formatMessageGroupDate(message.created_at);

            if (messageDate !== currentDate) {
                currentDateId = `date-${messageDate}-${message.id}`;
                grouped.push({
                    type: 'date',
                    date: messageDate,
                    key: currentDateId,
                    dateString: messageDate
                });
                currentDate = messageDate;

                // Initialize array for this date
                dateMessageMap[currentDateId] = [];
            }

            const messageWithGroup = {
                type: 'message',
                ...message,
                key: `message-${message.id}`,
                dateGroupId: currentDateId
            };

            grouped.push(messageWithGroup);
            dateMessageMap[currentDateId].push(messageWithGroup.key);
        });

        return { grouped, dateMessageMap };
    };

    // Enhanced message grouping with optimistic message handling
    const groupMessagesWithOptimistic = useCallback((messages) => {
        if (!messages || messages.length === 0) return [];

        const { grouped, dateMessageMap } = groupMessagesByDate(messages);
        return groupConsecutiveMessages(grouped);
    }, []);

    // Fetch all users - FILTERED BY DEPARTMENT
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            // Filter out current user and filter by department
            return res.data.filter(u =>
                u.user_id !== user?.user_id &&
                u.department === user?.department // Only show users from same department
            );
        },
        enabled: !!user?.user_id && !!user?.department
    });

    // Fetch messages
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['messages', activeConversation],
        queryFn: async () => {
            if (!activeConversation) return [];

            // Fetch from both endpoints
            const [counselingMessages, openDiscussionMessages] = await Promise.all([
                axiosSecure.get(`/messages/${user.email}/${selectedUser.email}`),
                axiosSecure.get(`/open-discussion/${activeConversation}`)
            ]);

            // Add source property to identify where each message came from
            const counselingWithSource = counselingMessages.data.map(msg => ({
                ...msg,
                source: 'counseling'
            }));

            const openDiscussionWithSource = openDiscussionMessages.data.map(msg => ({
                ...msg,
                source: 'open_discussion'
            }));

            // Combine and sort messages by timestamp
            return [
                ...counselingWithSource,
                ...openDiscussionWithSource
            ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        },
        enabled: !!activeConversation && !!selectedUser
    });

    // Send message mutation with optimistic updates
    const { mutate: sendMessageMutation, isPending: isSending } = useMutation({
        mutationFn: async (messageData) => {
            const res = await axiosSecure.post('/open-discussion', messageData);
            return res.data;
        },
        onMutate: async (newMessage) => {
            // Cancel any outgoing refetch
            await queryClient.cancelQueries(['messages', activeConversation]);

            // Snapshot the previous value
            const previousMessages = queryClient.getQueryData(['messages', activeConversation]) || [];

            // Optimistically update to the new value
            queryClient.setQueryData(['messages', activeConversation], (old = []) => [
                ...old,
                {
                    ...newMessage,
                    id: `temp-${Date.now()}`, // Temporary ID
                    is_read: true,
                    isOptimistic: true // Flag to identify optimistic messages
                }
            ]);

            // Clear input immediately
            setNewMessage('');
            setIsAutoScrollEnabled(true);

            return { previousMessages };
        },
        onError: (err, newMessage, context) => {
            // Rollback on error
            queryClient.setQueryData(['messages', activeConversation], context.previousMessages);
            setNewMessage(newMessage.message_content); // Restore the message
        },
        onSettled: () => {
            // Always refetch after error or success to ensure data consistency
            queryClient.invalidateQueries(['messages', activeConversation]);
        }
    });

    // Mark as read mutation
    const { mutate: markMessagesAsRead } = useMutation({
        mutationFn: async ({ messageIds, readerEmail }) => {
            const res = await axiosSecure.put('/open-discussion/mark-read', {
                messageIds,
                readerEmail
            });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['messages', activeConversation]);
        }
    });

    // Initialize unread counts
    useEffect(() => {
        if (!allUsers.length || !user?.email) return;

        const fetchUnreadCounts = async () => {
            const counts = {};
            const promises = allUsers.map(async (userItem) => {
                const conversationId = generateConversationId(user.email, userItem.email);
                try {
                    const res = await axiosSecure.get(`/open-discussion/${conversationId}`);
                    counts[conversationId] = res.data.filter(
                        msg => msg.receiver_email === user.email && !msg.is_read
                    ).length;
                } catch (error) {
                    counts[conversationId] = 0;
                }
            });

            await Promise.all(promises);
            setUnreadCounts(counts);
            setIsInitialLoad(false);
        };

        fetchUnreadCounts();
    }, [allUsers, user?.email]);

    // Mark messages as read
    useEffect(() => {
        if (!user?.email || !activeConversation || messagesLoading) return;

        const unreadMessages = messages.filter(
            message => message.receiver_email === user.email && !message.is_read && !message.isOptimistic
        );

        if (unreadMessages.length > 0) {
            const messageIds = unreadMessages.map(msg => msg.id);
            markMessagesAsRead({
                messageIds,
                readerEmail: user.email
            });
            setUnreadCounts(prev => ({ ...prev, [activeConversation]: 0 }));
        }
    }, [messages, user?.email, activeConversation, messagesLoading]);

    // Enhanced auto-scroll effect with optimistic message support
    useEffect(() => {
        if (messagesContainerRef.current && messages.length > 0) {
            const shouldScroll = isAutoScrollEnabled ||
                messages[messages.length - 1]?.isOptimistic; // Always scroll for optimistic messages

            if (shouldScroll) {
                messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
            }
        }
    }, [messages, isAutoScrollEnabled]);

    // Handle window resize
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= LG_BREAKPOINT) setIsSidebarOpen(true);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Toggle sidebar
    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    // Handle scroll
    const handleScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 50);
        }
    };

    // Filter users and always sort by unread first
    const filteredUsers = searchTerm
        ? allUsers.filter(user => {
            const searchLower = searchTerm.toLowerCase();
            return (
                user.user_id.toString().includes(searchLower) ||
                `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchLower)
            )
        })
        : sortUsersByUnread(allUsers);

    // Send message
    const sendMessage = (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !selectedUser || !user || isSending) return;

        const conversationId = generateConversationId(user.email, selectedUser.email);
        const messageData = {
            sender_id: user.user_id,
            sender_email: user.email,
            sender_role: user.role,
            // sender_image: getImageSrc(user),
            sender_name: `${user.first_name} ${user.last_name}`,
            receiver_id: selectedUser.user_id,
            receiver_email: selectedUser.email,
            receiver_role: selectedUser.role,
            // receiver_image: getImageSrc(selectedUser),
            receiver_name: `${selectedUser.first_name} ${selectedUser.last_name}`,
            message_content: newMessage,
            conversation_id: conversationId,
            is_read: false,
            created_at: new Date().toISOString()
        };

        sendMessageMutation(messageData);
    };

    // Start new conversation
    const startNewConversation = (userToChatWith) => {
        setSelectedUser(userToChatWith);
        setActiveConversation(generateConversationId(user.email, userToChatWith.email));
        setSearchTerm('');
        if (window.innerWidth < LG_BREAKPOINT) setIsSidebarOpen(false);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const { grouped, dateMessageMap } = groupMessagesByDate(messages);

    // Use enhanced message grouping
    const groupedMessages = groupMessagesWithOptimistic(messages);

    const totalUnreadCount = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);
    const text = "Welcome to Open Discussion";
    const subtext = "Select a user to start chatting";

    return (
        <div className='pt-16 min-h-screen'>
            <Helmet>
                <title>Open Discussion | Smart Mentoring System</title>
            </Helmet>

            <div className="flex h-[calc(100vh-64px)]">
                {/* Sidebar */}
                <AnimatePresence>
                    {(isSidebarOpen || window.innerWidth >= LG_BREAKPOINT) && (
                        <motion.div
                            initial={{ x: -300, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -300, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="fixed lg:relative z-20 w-80 lg:w-1/5 bg-white customized-shadow border-r border-gray-200 h-full shadow-lg pb-16 lg:pb-0"
                        >
                            <div className="p-3 h-full flex flex-col">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-bold">Open Discussion</h2>
                                    {/* Sidebar Close Skeleton */}
                                    {usersLoading || isInitialLoad ? (
                                        <div className="block lg:hidden w-9 h-9 bg-gray-300 rounded-full animate-pulse"></div>
                                    ) : (
                                        <button
                                            onClick={toggleSidebar}
                                            className="lg:hidden p-2 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
                                            title='Collapse menu'
                                        >
                                            <PanelLeftClose className="text-2xl" />
                                        </button>
                                    )}
                                </div>

                                {/* Search Skeleton */}
                                <div className="mb-4">
                                    {usersLoading || isInitialLoad ? (
                                        <div className="w-full h-9 bg-gray-300 rounded-full animate-pulse"></div>
                                    ) : (
                                        <div className="relative">
                                            <FaSearch
                                                className={`absolute left-4 top-[13px] cursor-pointer transition-colors duration-200 ${searchTerm ? "text-teal-700" : "text-gray-700"
                                                    }`}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Search users by ID or name..."
                                                className="w-full pl-11 pr-4 py-2 border border-black rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-600"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Section Title Skeleton */}
                                {usersLoading || isInitialLoad ? (
                                    <div className="h-5 bg-gray-300 rounded animate-pulse w-20 mb-2"></div>
                                ) : (
                                    <h3 className="font-semibold mb-2">
                                        Department Users ({filteredUsers.length})
                                    </h3>
                                )}

                                {/* User List Skeleton */}
                                <div className="flex-1 overflow-x-hidden overflow-y-auto">
                                    {/* Sidebar List Skeleton */}
                                    {usersLoading || isInitialLoad ? (
                                        <div className="space-y-3">
                                            {[...Array(8)].map((_, i) => (
                                                <div key={i} className="flex items-center space-x-3 p-2">
                                                    <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-300 rounded-full animate-pulse"></div>
                                                    <div className="flex-1 space-y-2">
                                                        <div className="h-7 bg-gray-300 rounded animate-pulse w-full"></div>
                                                        <div className="h-4 bg-gray-300 rounded-full animate-pulse w-24"></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : filteredUsers.length > 0 ? (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="space-y-2"
                                        >
                                            {filteredUsers.map((userItem) => {
                                                const conversationId = generateConversationId(user.email, userItem.email);
                                                const unreadCount = unreadCounts[conversationId] || 0;
                                                const isSelected = selectedUser?.user_id === userItem.user_id;

                                                return (
                                                    <motion.div
                                                        key={userItem.user_id}
                                                        ref={el => userItemRefs.current[userItem.user_id] = el}
                                                        // whileHover={{ scale: 1.01 }}
                                                        whileTap={{ scale: 0.98 }}
                                                        className={`p-2 rounded-lg cursor-pointer flex items-center transition-all duration-200 ${isSelected
                                                            ? 'bg-teal-50 border-b-2 border-teal-600 shadow-md'
                                                            : unreadCount > 0
                                                                ? 'border-l-4 border-teal-800'
                                                                : 'hover:bg-teal-50'
                                                            }`}
                                                        onClick={() => startNewConversation(userItem)}
                                                    >
                                                        <motion.div className="relative">
                                                            <img
                                                                src={getImageSrc(userItem)}
                                                                alt={userItem.first_name}
                                                                className="w-10 h-10 md:w-12 md:h-12 rounded-full mr-3 object-cover border-2 border-white customized-shadow"
                                                                loading="lazy"
                                                                onError={(e) => {
                                                                    e.target.src = getImageSrc(userItem);
                                                                }}
                                                            />
                                                            {unreadCount > 0 && (
                                                                <motion.span
                                                                    initial={{ scale: 0 }}
                                                                    animate={{ scale: 1 }}
                                                                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                                                                    className="absolute -top-1 right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
                                                                >
                                                                    {unreadCount > 9 ? "9+" : unreadCount}
                                                                </motion.span>
                                                            )}
                                                        </motion.div>
                                                        <div className="flex-1 min-w-0">
                                                            <div>
                                                                <p className="font-medium truncate capitalize">
                                                                    {userItem.first_name} {userItem.last_name}
                                                                </p>
                                                            </div>
                                                            <p className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full mt-1 w-max drop-shadow ${userItem.role === 'teacher' ? 'bg-blue-100 text-blue-800' : 'bg-green-200 text-green-800'}`}>
                                                                {userItem.role || 'User'}
                                                            </p>
                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                        </motion.div>
                                    ) : (
                                        // No users message
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="text-center p-4"
                                        >
                                            {searchTerm ? (
                                                <>
                                                    <p className="font-medium mb-2">No matching users found</p>
                                                    <p className="text-sm text-gray-600">Try a different search term</p>
                                                </>
                                            ) : (
                                                <>
                                                    <p className="font-medium mb-2">No users in your department</p>
                                                    <p className="text-sm text-gray-600">
                                                        There are no other users in the <strong>{user?.department}</strong> department
                                                    </p>
                                                </>
                                            )}
                                        </motion.div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Chat area */}
                <div className={`flex-1 flex flex-col transition-all duration-300`}>
                    {selectedUser ? (
                        <>
                            <motion.div
                                initial={{ y: -20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                className="p-3 border-b border-gray-300 flex justify-between items-center bg-white shadow-md"
                            >
                                <div className="flex items-center">
                                    <motion.img
                                        // whileHover={{ scale: 1.1 }}
                                        src={getImageSrc(selectedUser)}
                                        alt={selectedUser.first_name}
                                        className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-white customized-shadow"
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.src = getImageSrc(selectedUser);
                                        }}
                                    />
                                    <div>
                                        <h3 className="font-semibold">
                                            {selectedUser.first_name} {selectedUser.last_name}
                                        </h3>
                                        <p className="text-xs font-medium capitalize">
                                            {selectedUser ? (
                                                <>
                                                    {selectedUser.user_id} • {selectedUser.designation}
                                                    {/* {selectedUser.department && ` • ${selectedUser.department}`} */}
                                                </>
                                            ) : (
                                                "User Role • User Id"
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Show menu button only when sidebar is closed */}
                                {!isSidebarOpen && (
                                    <button
                                        onClick={toggleSidebar}
                                        className="lg:hidden p-1.5 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
                                        title='Open menu'
                                    >
                                        <PanelLeftOpen className="text-2xl" />
                                    </button>
                                )}
                            </motion.div>

                            <motion.div
                                ref={messagesContainerRef}
                                onScroll={handleScroll}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex-1 px-3 overflow-y-auto"
                            >
                                {messagesLoading ? (
                                    <div className="space-y-4">
                                        {[...Array(3)].map((_, i) => (
                                            <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
                                        ))}
                                    </div>
                                ) : groupedMessages && groupedMessages.length > 0 ? (
                                    <AnimatePresence>
                                        {groupedMessages.map((item, groupIndex) => {
                                            if (item.type === 'date') {
                                                return (
                                                    <motion.div
                                                        key={`date-${item.key}-${groupIndex}`}
                                                        initial={{ y: 20, opacity: 0 }}
                                                        animate={{ y: 0, opacity: 1 }}
                                                        className="w-36 mx-auto flex justify-center my-4"
                                                        onMouseEnter={() => setHoveredDate(item.key)}
                                                        onMouseLeave={() => setHoveredDate(null)}
                                                    >
                                                        <motion.div
                                                            className="bg-gradient-to-b from-teal-700 to-teal-950 text-white border border-teal-700 text-xs font-semibold px-3 py-1 rounded-full transition-all duration-100 cursor-context-menu"
                                                            style={{
                                                                boxShadow: hoveredDate === item.key
                                                                    ? '0 2px 6px rgba(0,0,0,0.50)'
                                                                    : '0 1px 1px rgba(0,0,0,0.25)'
                                                            }}
                                                        >
                                                            {item.date}
                                                        </motion.div>
                                                    </motion.div>
                                                );
                                            } else if (item.type === 'message-group') {
                                                const isCurrentUser = item.sender_email === user.email;
                                                const showAvatar = !isCurrentUser;

                                                return (
                                                    <motion.div
                                                        key={`message-group-${groupIndex}-${item.sender_id}`}
                                                        initial={{ y: 20, opacity: 0 }}
                                                        animate={{ y: 0, opacity: 1 }}
                                                        transition={{ delay: 0.05 }}
                                                        className={`lg:max-w-6xl mx-auto mb-2 flex ${isCurrentUser ? 'justify-end' : 'justify-start'} items-start gap-2`}
                                                    >
                                                        {/* {showAvatar && (
                                                            <div className="flex flex-col items-center gap-1 flex-shrink-0">
                                                                <img
                                                                    src={getImageSrc({ user_id: item.sender_id, first_name: item.sender_name })}
                                                                    alt={item.sender_name}
                                                                    className="w-8 h-8 rounded-full object-cover border-2 border-gray-300"
                                                                    onError={(e) => {
                                                                        e.target.src = getImageSrc({ user_id: item.sender_id, first_name: item.sender_name });
                                                                    }}
                                                                />
                                                            </div>
                                                        )} */}

                                                        {isCurrentUser && <div className="w-8 flex-shrink-0" />}

                                                        <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
                                                            {item.messages.map((message, messageIndex) => {
                                                                const isFromCounseling = message.source === 'counseling';
                                                                const isHovered = hoveredDate === message.dateGroupId;
                                                                const isOptimistic = message.isOptimistic;
                                                                const isFirstInGroup = messageIndex === 0;
                                                                const isLastInGroup = messageIndex === item.messages.length - 1;

                                                                // Show timestamp only for the last message in the group
                                                                const showTimestamp = isLastInGroup;

                                                                return (
                                                                    <motion.div
                                                                        key={isOptimistic ? `optimistic-${message.id}` : `message-${message.id}-${messageIndex}`}
                                                                        className={`max-w-xs md:max-w-md lg:max-w-2xl mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
                                                                    >
                                                                        <motion.div
                                                                            className={`p-2 border rounded-xl relative shadow-sm ${isCurrentUser
                                                                                ? isOptimistic
                                                                                    ? 'bg-gray-200 rounded-br-none'
                                                                                    : 'bg-gray-200 border rounded-br-none'
                                                                                : isOptimistic
                                                                                    ? 'bg-gray-100 rounded-tl-none border border-gray-200'
                                                                                    : 'bg-white rounded-tl-none'
                                                                                } ${isOptimistic ? 'border-dashed border-gray-400' : ''} transition-all duration-200`}
                                                                            style={{
                                                                                boxShadow: isHovered
                                                                                    ? '0 2px 6px rgba(0,0,0,0.50)'
                                                                                    : '0 1px 1px rgba(0,0,0,0.25)'
                                                                            }}
                                                                        >
                                                                            {/* Message source indicator and sender name */}
                                                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                                                <span className="font-medium text-xs text-gray-700">
                                                                                    {isCurrentUser ? "You" : message.sender_name}
                                                                                </span>
                                                                                <span
                                                                                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling
                                                                                        ? "bg-blue-200 text-blue-800"
                                                                                        : "bg-green-200 text-green-800"
                                                                                        }`}
                                                                                >
                                                                                    {isFromCounseling ? "Counseling" : "Open Discussion"}
                                                                                </span>
                                                                            </div>

                                                                            <p className="text-sm font-medium whitespace-pre-wrap">{message.message_content || message.message_text}</p>

                                                                            {/* Show timestamp and status only for the last message in the group */}
                                                                            {showTimestamp && (
                                                                                <div className="flex justify-end items-center mt-1">
                                                                                    <p className="text-[11px] font-medium">
                                                                                        {format(new Date(message.created_at), 'h:mm a')}
                                                                                        {isOptimistic && ' (Sending...)'}
                                                                                    </p>
                                                                                    {isCurrentUser && !isOptimistic && (
                                                                                        <span className={`ml-1 ${message.is_read ? 'text-green-600' : 'text-gray-500'}`}>
                                                                                            {message.is_read ? (
                                                                                                <PiChecksBold />
                                                                                            ) : (
                                                                                                <PiCheckBold className='text-[14px]' />
                                                                                            )}
                                                                                        </span>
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
                                    </AnimatePresence>
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="flex flex-col items-center justify-center h-full text-center p-6"
                                    >
                                        <h3 className="text-xl font-semibold mb-2">
                                            No messages yet
                                        </h3>
                                        <p className="max-w-lg">
                                            Start the conversation with {selectedUser.first_name} {selectedUser.last_name} by sending your first message
                                        </p>
                                    </motion.div>
                                )}
                                <div ref={messagesEndRef} />
                            </motion.div>

                            <motion.div
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                className="p-4 border-t border-gray-300 bg-white shadow-md"
                            >
                                <form onSubmit={sendMessage} className="flex items-center gap-2">
                                    <motion.div layout className="flex-1 relative">
                                        <input
                                            type="text"
                                            placeholder="Type your message..."
                                            className="w-full p-2 pl-5 border border-gray-500 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition-all placeholder:text-gray-600"
                                            value={newMessage}
                                            onChange={(e) => setNewMessage(e.target.value)}
                                            onKeyPress={handleKeyPress}
                                        />
                                    </motion.div>
                                    <motion.button
                                        type="submit"
                                        disabled={!newMessage.trim()}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className={`p-3 rounded-full ${newMessage.trim()
                                            ? 'bg-gradient-to-b from-teal-700 to-gray-800 text-white'
                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                            } transition-colors shadow-md`}
                                    >
                                        <IoIosSend className="w-5 h-5" />
                                    </motion.button>
                                </form>
                            </motion.div>
                        </>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-gray-50 to-gray-100"
                        >
                            <button
                                onClick={toggleSidebar}
                                className="lg:hidden absolute left-4 top-20 px-4 py-2 rounded-r-full -ml-5 bg-gradient-to-br from-teal-900 to-gray-950 text-white"
                                title='Open menu'
                            >
                                <PanelLeftOpen className="w-6 h-6" />
                            </button>

                            <div className="flex items-center justify-center h-full">
                                <div className="text-center p-6 max-w-md">
                                    {/* Main Chat Area Skeleton */}
                                    {isInitialLoad ? (
                                        <div className="flex flex-col items-center justify-center h-full space-y-4">
                                            <div className="h-8 bg-gray-300 rounded animate-pulse w-60"></div>
                                            <div className="h-6 bg-gray-300 rounded animate-pulse w-80"></div>
                                        </div>
                                    ) : (
                                        <>
                                            <motion.div>
                                                <h3 className="text-xl font-semibold mb-2">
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
                                                <p className="mb-4">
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
                                        </>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OpenDiscussion;












// // 🔴 Reserve code
// import { useState, useRef, useContext, useEffect } from 'react';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import useAxiosSecure from '../../../Hooks/useAxiosSecure';
// import { AuthContext } from '../../../Providers/AuthProviders';
// import { Helmet } from 'react-helmet-async';
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import { FaSearch } from "react-icons/fa";
// import MessageSkeleton from './MessageSkeleton';
// import { motion, AnimatePresence } from "framer-motion";
// import { IoIosSend } from 'react-icons/io';
// import { format } from "date-fns";
// import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

// // Breakpoint constants
// const LG_BREAKPOINT = 1024; // Large screens
// const MD_BREAKPOINT = 768;   // Medium screens

// const OpenDiscussion = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const messagesEndRef = useRef(null);
//     const messagesContainerRef = useRef(null);
//     const userItemRefs = useRef({});
//     const sidebarRef = useRef(null);

//     // State
//     const [selectedUser, setSelectedUser] = useState(null);
//     const [newMessage, setNewMessage] = useState('');
//     const [activeConversation, setActiveConversation] = useState(null);
//     const [searchTerm, setSearchTerm] = useState('');
//     const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
//     const [unreadCounts, setUnreadCounts] = useState({});
//     const [isInitialLoad, setIsInitialLoad] = useState(true);
//     const [isSidebarOpen, setIsSidebarOpen] = useState(true);
//     const [hoveredDate, setHoveredDate] = useState(null);

//     // Generate conversation ID
//     const generateConversationId = (email1, email2) => {
//         const emails = [email1, email2].sort();
//         return emails.join('_');
//     };

//     // Sort users by unread count, then alphabetically by first + last name
//     const sortUsersByUnread = (users) => {
//         return [...users].sort((a, b) => {
//             const conversationIdA = generateConversationId(user.email, a.email);
//             const conversationIdB = generateConversationId(user.email, b.email);
//             const unreadA = unreadCounts[conversationIdA] || 0;
//             const unreadB = unreadCounts[conversationIdB] || 0;

//             // First sort by unread count (descending)
//             if (unreadA > unreadB) return -1;
//             if (unreadA < unreadB) return 1;

//             // If unread counts are equal, sort alphabetically by full name
//             const nameA = `${a.first_name} ${a.last_name}`.toLowerCase();
//             const nameB = `${b.first_name} ${b.last_name}`.toLowerCase();
//             if (nameA < nameB) return -1;
//             if (nameA > nameB) return 1;

//             // As a final fallback, sort by numeric part of user_id
//             const getNumericPart = (id) => {
//                 const parts = id.split('-');
//                 return parseInt(parts[parts.length - 1], 10);
//             };
//             return getNumericPart(a.user_id) - getNumericPart(b.user_id);
//         });
//     };

//     // Scroll to selected user when it changes
//     useEffect(() => {
//         if (selectedUser && userItemRefs.current[selectedUser.user_id]) {
//             userItemRefs.current[selectedUser.user_id].scrollIntoView({
//                 behavior: 'smooth',
//                 block: 'start',
//                 inline: 'nearest'
//             });
//         }
//     }, [selectedUser]);

//     // Helper function to get user avatar (with ui-avatars fallback)
//     const getImageSrc = (userItem) => {
//         if (userItem?.image_data && userItem?.image_mimetype) {
//             return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//         }
//         // Fallback to ui-avatars with user name
//         const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
//     };

//     // Format date for grouping
//     const formatMessageGroupDate = (dateString) => {
//         const date = new Date(dateString);

//         // Create dates for comparison (in local timezone)
//         const today = new Date();
//         today.setHours(0, 0, 0, 0);

//         const yesterday = new Date(today);
//         yesterday.setDate(yesterday.getDate() - 1);

//         const messageDate = new Date(date);
//         messageDate.setHours(0, 0, 0, 0);

//         if (messageDate.getTime() === today.getTime()) return 'Today';
//         if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

//         // For older dates, use a more readable format
//         return messageDate.toLocaleDateString('en-US', {
//             month: 'short',
//             day: 'numeric',
//             year: 'numeric'
//         });
//     };

//     // Group messages by date and create date-message mapping
//     const groupMessagesByDate = (messages) => {
//         if (!messages || messages.length === 0) return { grouped: [], dateMessageMap: {} };

//         const grouped = [];
//         const dateMessageMap = {};
//         let currentDate = null;
//         let currentDateId = null;

//         messages.forEach((message) => {
//             const messageDate = formatMessageGroupDate(message.created_at);

//             if (messageDate !== currentDate) {
//                 currentDateId = `date-${messageDate}-${message.id}`;
//                 grouped.push({
//                     type: 'date',
//                     date: messageDate,
//                     key: currentDateId,
//                     dateString: messageDate
//                 });
//                 currentDate = messageDate;

//                 // Initialize array for this date
//                 dateMessageMap[currentDateId] = [];
//             }

//             const messageWithGroup = {
//                 type: 'message',
//                 ...message,
//                 key: `message-${message.id}`,
//                 dateGroupId: currentDateId
//             };

//             grouped.push(messageWithGroup);
//             dateMessageMap[currentDateId].push(messageWithGroup.key);
//         });

//         return { grouped, dateMessageMap };
//     };

//     // Fetch all users
//     const { data: allUsers = [], isLoading: usersLoading } = useQuery({
//         queryKey: ['users'],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/users');
//             return res.data.filter(u => u.user_id !== user?.user_id);
//         },
//         enabled: !!user?.user_id
//     });

//     // Fetch messages
//     const { data: messages = [], isLoading: messagesLoading } = useQuery({
//         queryKey: ['messages', activeConversation],
//         queryFn: async () => {
//             if (!activeConversation) return [];

//             // Fetch from both endpoints
//             const [counselingMessages, openDiscussionMessages] = await Promise.all([
//                 axiosSecure.get(`/messages/${user.email}/${selectedUser.email}`),
//                 axiosSecure.get(`/open-discussion/${activeConversation}`)
//             ]);

//             // Add source property to identify where each message came from
//             const counselingWithSource = counselingMessages.data.map(msg => ({
//                 ...msg,
//                 source: 'counseling'
//             }));

//             const openDiscussionWithSource = openDiscussionMessages.data.map(msg => ({
//                 ...msg,
//                 source: 'open_discussion'
//             }));

//             // Combine and sort messages by timestamp
//             return [
//                 ...counselingWithSource,
//                 ...openDiscussionWithSource
//             ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
//         },
//         enabled: !!activeConversation && !!selectedUser
//     });

//     // Send message mutation with optimistic updates
//     const { mutate: sendMessageMutation, isPending: isSending } = useMutation({
//         mutationFn: async (messageData) => {
//             const res = await axiosSecure.post('/open-discussion', messageData);
//             return res.data;
//         },
//         onMutate: async (newMessage) => {
//             // Cancel any outgoing refetch
//             await queryClient.cancelQueries(['messages', activeConversation]);

//             // Snapshot the previous value
//             const previousMessages = queryClient.getQueryData(['messages', activeConversation]) || [];

//             // Optimistically update to the new value
//             queryClient.setQueryData(['messages', activeConversation], (old = []) => [
//                 ...old,
//                 {
//                     ...newMessage,
//                     id: `temp-${Date.now()}`, // Temporary ID
//                     is_read: true,
//                     isOptimistic: true // Flag to identify optimistic messages
//                 }
//             ]);

//             // Clear input immediately
//             setNewMessage('');
//             setIsAutoScrollEnabled(true);

//             return { previousMessages };
//         },
//         onError: (err, newMessage, context) => {
//             // Rollback on error
//             queryClient.setQueryData(['messages', activeConversation], context.previousMessages);
//             setNewMessage(newMessage.message_content); // Restore the message
//         },
//         onSettled: () => {
//             // Always refetch after error or success to ensure data consistency
//             queryClient.invalidateQueries(['messages', activeConversation]);
//         }
//     });

//     // Mark as read mutation
//     const { mutate: markMessagesAsRead } = useMutation({
//         mutationFn: async ({ messageIds, readerEmail }) => {
//             const res = await axiosSecure.put('/open-discussion/mark-read', {
//                 messageIds,
//                 readerEmail
//             });
//             return res.data;
//         },
//         onSuccess: () => {
//             queryClient.invalidateQueries(['messages', activeConversation]);
//         }
//     });

//     // Initialize unread counts
//     useEffect(() => {
//         if (!allUsers.length || !user?.email) return;

//         const fetchUnreadCounts = async () => {
//             const counts = {};
//             const promises = allUsers.map(async (userItem) => {
//                 const conversationId = generateConversationId(user.email, userItem.email);
//                 try {
//                     const res = await axiosSecure.get(`/open-discussion/${conversationId}`);
//                     counts[conversationId] = res.data.filter(
//                         msg => msg.receiver_email === user.email && !msg.is_read
//                     ).length;
//                 } catch (error) {
//                     counts[conversationId] = 0;
//                 }
//             });

//             await Promise.all(promises);
//             setUnreadCounts(counts);
//             setIsInitialLoad(false);
//         };

//         fetchUnreadCounts();
//     }, [allUsers, user?.email]);

//     // Mark messages as read
//     useEffect(() => {
//         if (!user?.email || !activeConversation || messagesLoading) return;

//         const unreadMessages = messages.filter(
//             message => message.receiver_email === user.email && !message.is_read && !message.isOptimistic
//         );

//         if (unreadMessages.length > 0) {
//             const messageIds = unreadMessages.map(msg => msg.id);
//             markMessagesAsRead({
//                 messageIds,
//                 readerEmail: user.email
//             });
//             setUnreadCounts(prev => ({ ...prev, [activeConversation]: 0 }));
//         }
//     }, [messages, user?.email, activeConversation, messagesLoading]);

//     // Enhanced auto-scroll effect with optimistic message support
//     useEffect(() => {
//         if (messagesContainerRef.current && messages.length > 0) {
//             const shouldScroll = isAutoScrollEnabled ||
//                 messages[messages.length - 1]?.isOptimistic; // Always scroll for optimistic messages

//             if (shouldScroll) {
//                 messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
//             }
//         }
//     }, [messages, isAutoScrollEnabled]);

//     // Handle window resize
//     useEffect(() => {
//         const handleResize = () => {
//             if (window.innerWidth >= LG_BREAKPOINT) setIsSidebarOpen(true);
//         };
//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, []);

//     // Toggle sidebar
//     const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

//     // Handle scroll
//     const handleScroll = () => {
//         if (messagesContainerRef.current) {
//             const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
//             setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 50);
//         }
//     };

//     // Filter users and always sort by unread first
//     const filteredUsers = searchTerm
//         ? allUsers.filter(user => {
//             const searchLower = searchTerm.toLowerCase();
//             return (
//                 user.user_id.toString().includes(searchLower) ||
//                 `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchLower)
//             )
//         })
//         : sortUsersByUnread(allUsers);

//     // Send message
//     const sendMessage = (e) => {
//         e?.preventDefault();
//         if (!newMessage.trim() || !selectedUser || !user || isSending) return;

//         const conversationId = generateConversationId(user.email, selectedUser.email);
//         const messageData = {
//             sender_id: user.user_id,
//             sender_email: user.email,
//             sender_role: user.role,
//             // sender_image: getImageSrc(user),
//             sender_name: `${user.first_name} ${user.last_name}`,
//             receiver_id: selectedUser.user_id,
//             receiver_email: selectedUser.email,
//             receiver_role: selectedUser.role,
//             // receiver_image: getImageSrc(selectedUser),
//             receiver_name: `${selectedUser.first_name} ${selectedUser.last_name}`,
//             message_content: newMessage,
//             conversation_id: conversationId,
//             is_read: false,
//             created_at: new Date().toISOString()
//         };

//         sendMessageMutation(messageData);
//     };

//     // Start new conversation
//     const startNewConversation = (userToChatWith) => {
//         setSelectedUser(userToChatWith);
//         setActiveConversation(generateConversationId(user.email, userToChatWith.email));
//         setSearchTerm('');
//         if (window.innerWidth < LG_BREAKPOINT) setIsSidebarOpen(false);
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             sendMessage();
//         }
//     };

//     const { grouped, dateMessageMap } = groupMessagesByDate(messages);
//     const totalUnreadCount = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);
//     const text = "Welcome to Open Discussion";
//     const subtext = "Select a user to start chatting";

//     return (
//         <div className='pt-16 min-h-screen'>
//             <Helmet>
//                 <title>Open Discussion | Smart Mentoring System</title>
//             </Helmet>

//             <div className="flex h-[calc(100vh-64px)]">
//                 {/* Sidebar */}
//                 <AnimatePresence>
//                     {(isSidebarOpen || window.innerWidth >= LG_BREAKPOINT) && (
//                         <motion.div
//                             initial={{ x: -300, opacity: 0 }}
//                             animate={{ x: 0, opacity: 1 }}
//                             exit={{ x: -300, opacity: 0 }}
//                             transition={{ type: "spring", stiffness: 300, damping: 30 }}
//                             className="fixed lg:relative z-20 w-80 lg:w-1/5 bg-white customized-shadow border-r border-gray-200 h-full shadow-lg pb-16 lg:pb-0"
//                         >
//                             <div className="p-3 h-full flex flex-col">
//                                 <div className="flex items-center justify-between mb-4">
//                                     <h2 className="text-xl font-bold">Open Discussion</h2>
//                                     {/* Sidebar Close Skeleton */}
//                                     {usersLoading || isInitialLoad ? (
//                                         <div className="block lg:hidden w-9 h-9 bg-gray-300 rounded-full animate-pulse"></div>
//                                     ) : (
//                                         <button
//                                             onClick={toggleSidebar}
//                                                 className="lg:hidden p-2 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
//                                                 title='Collapse menu'
//                                         >
//                                             <PanelLeftClose className="text-2xl" />
//                                         </button>
//                                     )}
//                                 </div>

//                                 {/* Search Skeleton */}
//                                 <div className="mb-4">
//                                     {usersLoading || isInitialLoad ? (
//                                         <div className="w-full h-9 bg-gray-300 rounded-full animate-pulse"></div>
//                                     ) : (
//                                         <div className="relative">
//                                             <FaSearch
//                                                 className={`absolute left-4 top-[13px] cursor-pointer transition-colors duration-200 ${searchTerm ? "text-teal-700" : "text-gray-700"
//                                                     }`}
//                                             />
//                                             <input
//                                                 type="text"
//                                                 placeholder="Search users by ID or name..."
//                                                 className="w-full pl-11 pr-4 py-2 border border-black rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent placeholder:text-gray-600"
//                                                 value={searchTerm}
//                                                 onChange={(e) => setSearchTerm(e.target.value)}
//                                             />
//                                         </div>
//                                     )}
//                                 </div>

//                                 {/* Section Title Skeleton */}
//                                 {usersLoading || isInitialLoad ? (
//                                     <div className="h-5 bg-gray-300 rounded animate-pulse w-20 mb-2"></div>
//                                 ) : (
//                                     <h3 className="font-semibold mb-2">All Users</h3>
//                                 )}

//                                 {/* User List Skeleton */}
//                                 <div className="flex-1 overflow-x-hidden overflow-y-auto">
//                                     {/* Sidebar List Skeleton */}
//                                     {usersLoading || isInitialLoad ? (
//                                         <div className="space-y-3">
//                                             {[...Array(8)].map((_, i) => (
//                                                 <div key={i} className="flex items-center space-x-3 p-2">
//                                                     <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-300 rounded-full animate-pulse"></div>
//                                                     <div className="flex-1 space-y-2">
//                                                         <div className="h-7 bg-gray-300 rounded animate-pulse w-full"></div>
//                                                         <div className="h-4 bg-gray-300 rounded-full animate-pulse w-24"></div>
//                                                     </div>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                     ) : filteredUsers.length > 0 ? (
//                                         <motion.div
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             className="space-y-2"
//                                         >
//                                             {filteredUsers.map((userItem) => {
//                                                 const conversationId = generateConversationId(user.email, userItem.email);
//                                                 const unreadCount = unreadCounts[conversationId] || 0;
//                                                 const isSelected = selectedUser?.user_id === userItem.user_id;

//                                                 return (
//                                                     <motion.div
//                                                         key={userItem.user_id}
//                                                         ref={el => userItemRefs.current[userItem.user_id] = el}
//                                                         // whileHover={{ scale: 1.01 }}
//                                                         whileTap={{ scale: 0.98 }}
//                                                         className={`p-2 rounded-lg cursor-pointer flex items-center transition-all duration-200 ${isSelected
//                                                             ? 'bg-teal-50 border-b-2 border-teal-600 shadow-md'
//                                                             : unreadCount > 0
//                                                                 ? 'border-l-4 border-teal-800'
//                                                                 : 'hover:bg-teal-50'
//                                                             }`}
//                                                         onClick={() => startNewConversation(userItem)}
//                                                     >
//                                                         <motion.div className="relative">
//                                                             <img
//                                                                 src={getImageSrc(userItem)}
//                                                                 alt={userItem.first_name}
//                                                                 className="w-10 h-10 md:w-12 md:h-12 rounded-full mr-3 object-cover border-2 border-white customized-shadow"
//                                                                 loading="lazy"
//                                                                 onError={(e) => {
//                                                                     e.target.src = getImageSrc(userItem);
//                                                                 }}
//                                                             />
//                                                             {unreadCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-1 right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
//                                                                 >
//                                                                     {unreadCount > 9 ? "9+" : unreadCount}
//                                                                 </motion.span>
//                                                             )}
//                                                         </motion.div>
//                                                         <div className="flex-1 min-w-0">
//                                                             <div>
//                                                                 <p className="font-medium truncate capitalize">
//                                                                     {userItem.first_name} {userItem.last_name}
//                                                                 </p>
//                                                             </div>
//                                                             <p className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full mt-1 w-max drop-shadow ${userItem.role === 'teacher' ? 'bg-blue-100 text-blue-800' : 'bg-green-200 text-green-800'}`}>
//                                                                 {userItem.role || 'User'}
//                                                             </p>
//                                                         </div>
//                                                     </motion.div>
//                                                 );
//                                             })}
//                                         </motion.div>
//                                     ) : (
//                                         // No users message
//                                         <motion.p
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             className="text-center font-medium py-4"
//                                         >
//                                             {searchTerm ? "No matching users found" : "No users available"}
//                                         </motion.p>
//                                     )}
//                                 </div>
//                             </div>
//                         </motion.div>
//                     )}
//                 </AnimatePresence>

//                 {/* Chat area */}
//                 <div className={`flex-1 flex flex-col transition-all duration-300`}>
//                     {selectedUser ? (
//                         <>
//                             <motion.div
//                                 initial={{ y: -20, opacity: 0 }}
//                                 animate={{ y: 0, opacity: 1 }}
//                                 className="p-3 border-b border-gray-300 flex justify-between items-center bg-white shadow-md"
//                             >
//                                 <div className="flex items-center">
//                                     <motion.img
//                                         // whileHover={{ scale: 1.1 }}
//                                         src={getImageSrc(selectedUser)}
//                                         alt={selectedUser.first_name}
//                                         className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-white customized-shadow"
//                                         loading="lazy"
//                                         onError={(e) => {
//                                             e.target.src = getImageSrc(selectedUser);
//                                         }}
//                                     />
//                                     <div>
//                                         <h3 className="font-semibold">
//                                             {selectedUser.first_name} {selectedUser.last_name}
//                                         </h3>
//                                         <p className="text-xs font-medium capitalize">
//                                             {selectedUser ? (
//                                                 <>
//                                                     {selectedUser.role} • {selectedUser.user_id}
//                                                 </>
//                                             ) : (
//                                                 "User Role • User Id"
//                                             )}
//                                             {/* {selectedUser.role || 'User'} {isTeacher && ` • ID: ${selectedUser.user_id}`} */}
//                                         </p>
//                                     </div>
//                                 </div>

//                                 {/* Show menu button only when sidebar is closed */}
//                                 {!isSidebarOpen && (
//                                     <button
//                                         onClick={toggleSidebar}
//                                         className="lg:hidden p-1.5 rounded-full bg-teal-50 hover:bg-gradient-to-tr from-teal-600 to-gray-950 transition-colors hover:text-white drop-shadow-md"
//                                         title='Open menu'
//                                     >
//                                         <PanelLeftOpen className="text-2xl" />
//                                     </button>
//                                 )}
//                             </motion.div>

//                             <motion.div
//                                 ref={messagesContainerRef}
//                                 onScroll={handleScroll}
//                                 initial={{ opacity: 0 }}
//                                 animate={{ opacity: 1 }}
//                                 className="flex-1 px-3 overflow-y-auto"
//                             >
//                                 {messagesLoading ? (
//                                     <div className="space-y-4">
//                                         {[...Array(3)].map((_, i) => (
//                                             <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
//                                         ))}
//                                     </div>
//                                 ) : grouped.length > 0 ? (
//                                     <AnimatePresence>
//                                         {grouped.map((item) => {
//                                             if (item.type === 'date') {
//                                                 return (
//                                                     <motion.div
//                                                         key={item.key}
//                                                         initial={{ y: 20, opacity: 0 }}
//                                                         animate={{ y: 0, opacity: 1 }}
//                                                         className="w-36 mx-auto flex justify-center my-4"
//                                                         onMouseEnter={() => setHoveredDate(item.key)}
//                                                         onMouseLeave={() => setHoveredDate(null)}
//                                                     >
//                                                         <motion.div
//                                                             className="bg-gray-300 text-xs font-semibold px-3 py-1 rounded-full transition-all duration-100 cursor-context-menu"
//                                                             style={{
//                                                                 boxShadow: hoveredDate === item.key
//                                                                     ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                     : '0 1px 1px rgba(0,0,0,0.25)'
//                                                             }}
//                                                         >
//                                                             {item.date}
//                                                         </motion.div>
//                                                     </motion.div>
//                                                 );
//                                             } else {
//                                                 const message = item;
//                                                 const isCurrentUser = message.sender_email === user.email;
//                                                 const isFromCounseling = message.source === 'counseling';
//                                                 const isHovered = hoveredDate === message.dateGroupId;
//                                                 const isOptimistic = message.isOptimistic;

//                                                 return (
//                                                     <motion.div
//                                                         key={message.key}
//                                                         initial={{ y: 10, opacity: 0 }}
//                                                         animate={{ y: 0, opacity: 1 }}
//                                                         transition={{ delay: 0.05 }}
//                                                         className={`lg:max-w-6xl mx-auto mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
//                                                     >
//                                                         <motion.div
//                                                             className={`max-w-xs md:max-w-md lg:max-w-2xl p-2 border rounded-xl relative shadow-sm ${isCurrentUser
//                                                                 ? 'bg-gray-200 border rounded-br-none'
//                                                                 : 'bg-white rounded-tl-none'
//                                                                 } ${isOptimistic ? 'border-dashed border-gray-400' : ''} transition-all duration-200`}
//                                                             style={{
//                                                                 boxShadow: isHovered
//                                                                     ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                     : '0 1px 1px rgba(0,0,0,0.25)'
//                                                             }}
//                                                         >
//                                                             {/* Show loading indicator for optimistic messages */}
//                                                             {/* {isOptimistic && (
//                                                                 <div className="absolute -top-2 -right-2">
//                                                                     <motion.div
//                                                                         animate={{ rotate: 360 }}
//                                                                         transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                                                                         className="h-4 w-4 border-2 border-teal-600 border-t-transparent rounded-full"
//                                                                     />
//                                                                 </div>
//                                                             )} */}
//                                                             {/* Message source indicator */}
//                                                             <div className="flex items-center justify-between gap-2 mb-1">
//                                                                 <span className="font-medium text-xs text-gray-700">
//                                                                     {isCurrentUser ? "You" : message.sender_name}
//                                                                 </span>
//                                                                 <span
//                                                                     className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling
//                                                                         ? "bg-blue-200 text-blue-800"
//                                                                         : "bg-green-200 text-green-800"
//                                                                         }`}
//                                                                 >
//                                                                     {isFromCounseling ? "CCounseling" : "Open Discussion"}
//                                                                 </span>
//                                                             </div>

//                                                             <p className="text-sm font-medium whitespace-pre-wrap">{message.message_content || message.message_text}</p>

//                                                             <div className="flex justify-end items-center mt-1">
//                                                                 <p className="text-[11px] font-medium">
//                                                                     {format(new Date(message.created_at), 'h:mm a')}
//                                                                     {isOptimistic && ' (Sending...)'}
//                                                                 </p>
//                                                                 {isCurrentUser && !isOptimistic && (
//                                                                     <span className={`ml-1 ${message.is_read ? 'text-green-600' : 'text-gray-500'}`}>
//                                                                         {message.is_read ? (
//                                                                             <PiChecksBold />
//                                                                         ) : (
//                                                                             <PiCheckBold className='text-[14px]' />
//                                                                         )}
//                                                                     </span>
//                                                                 )}
//                                                             </div>
//                                                         </motion.div>
//                                                     </motion.div>
//                                                 );
//                                             }
//                                         })}
//                                     </AnimatePresence>
//                                 ) : (
//                                     <motion.div
//                                         initial={{ opacity: 0 }}
//                                         animate={{ opacity: 1 }}
//                                         className="flex flex-col items-center justify-center h-full text-center p-6"
//                                     >
//                                         <h3 className="text-xl font-semibold mb-2">
//                                             No messages yet
//                                         </h3>
//                                         <p className="max-w-lg">
//                                             Start the conversation with {selectedUser.first_name} {selectedUser.last_name} by sending your first message
//                                         </p>
//                                     </motion.div>
//                                 )}
//                                 <div ref={messagesEndRef} />
//                             </motion.div>

//                             <motion.div
//                                 initial={{ y: 20, opacity: 0 }}
//                                 animate={{ y: 0, opacity: 1 }}
//                                 className="p-4 border-t border-gray-300 bg-white shadow-md"
//                             >
//                                 <form onSubmit={sendMessage} className="flex items-center gap-2">
//                                     <motion.div layout className="flex-1 relative">
//                                         <input
//                                             type="text"
//                                             placeholder="Type your message..."
//                                             className="w-full p-2 pl-5 border border-gray-500 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition-all placeholder:text-gray-600"
//                                             value={newMessage}
//                                             onChange={(e) => setNewMessage(e.target.value)}
//                                             onKeyPress={handleKeyPress}
//                                         />
//                                     </motion.div>
//                                     <motion.button
//                                         type="submit"
//                                         disabled={!newMessage.trim()}
//                                         whileHover={{ scale: 1.05 }}
//                                         whileTap={{ scale: 0.95 }}
//                                         className={`p-3 rounded-full ${newMessage.trim()
//                                             ? 'bg-gradient-to-b from-teal-700 to-gray-800 text-white'
//                                             : 'bg-gray-300 text-gray-500 cursor-not-allowed'
//                                             } transition-colors shadow-md`}
//                                     >
//                                         <IoIosSend className="w-5 h-5" />
//                                     </motion.button>
//                                 </form>
//                             </motion.div>
//                         </>
//                     ) : (
//                         <motion.div
//                             initial={{ opacity: 0 }}
//                             animate={{ opacity: 1 }}
//                             className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-gray-50 to-gray-100"
//                         >
//                             <button
//                                 onClick={toggleSidebar}
//                                     className="lg:hidden absolute left-4 top-20 px-4 py-2 rounded-r-full -ml-5 bg-gradient-to-br from-teal-900 to-gray-950 text-white"
//                                     title='Open menu'
//                             >
//                                 <PanelLeftOpen className="w-6 h-6" />
//                             </button>

//                             <div className="flex items-center justify-center h-full">
//                                 <div className="text-center p-6 max-w-md">
//                                     {/* Main Chat Area Skeleton */}
//                                     {isInitialLoad ? (
//                                         <div className="flex flex-col items-center justify-center h-full space-y-4">
//                                             <div className="h-8 bg-gray-300 rounded animate-pulse w-60"></div>
//                                             <div className="h-6 bg-gray-300 rounded animate-pulse w-80"></div>
//                                         </div>
//                                     ) : (
//                                         <>
//                                             <motion.div>
//                                                 <h3 className="text-xl font-semibold mb-2">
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
//                                                 <p className="mb-4">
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
//                                         </>
//                                     )}
//                                 </div>
//                             </div>
//                         </motion.div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default OpenDiscussion;
