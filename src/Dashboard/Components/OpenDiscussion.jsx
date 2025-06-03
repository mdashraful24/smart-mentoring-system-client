import { useState, useRef, useContext, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { AuthContext } from '../../Providers/AuthProviders';
import { Helmet } from 'react-helmet-async';
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import MessageSkeleton from '../../Shared/MessageSkeleton';
import { motion, AnimatePresence } from "framer-motion";
import { FiChevronLeft, FiMenu, FiSearch } from 'react-icons/fi';
import { IoIosSend } from 'react-icons/io';

const OpenDiscussion = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);

    // State
    const [selectedUser, setSelectedUser] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [activeConversation, setActiveConversation] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [isInitialLoad, setIsInitialLoad] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    // Generate conversation ID
    const generateConversationId = (email1, email2) => {
        const emails = [email1, email2].sort();
        return emails.join('_');
    };

    // Calculate unread messages
    const calculateUnreadMessages = (messages, currentUserEmail) => {
        return messages.filter(
            message => message.receiver_email === currentUserEmail && !message.is_read
        ).length;
    };

    // Sort users by unread count
    const sortUsersByUnread = (users) => {
        return [...users].sort((a, b) => {
            const conversationIdA = generateConversationId(user.email, a.email);
            const conversationIdB = generateConversationId(user.email, b.email);
            const unreadA = unreadCounts[conversationIdA] || 0;
            const unreadB = unreadCounts[conversationIdB] || 0;

            // First sort by unread count (descending)
            if (unreadA > unreadB) return -1;
            if (unreadA < unreadB) return 1;

            // If unread counts are equal, sort by user ID
            const getNumericPart = (id) => {
                const parts = id.split('-');
                return parseInt(parts[parts.length - 1], 10);
            };
            return getNumericPart(a.user_id) - getNumericPart(b.user_id);
        });
    };

    // Format time
    const formatDhakaTime = (dateString) => {
        const date = new Date(dateString);
        const dhakaTime = new Date(date.getTime() + 6 * 60 * 60 * 1000);
        return dhakaTime.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    // Format date for grouping
    const formatMessageGroupDate = (dateString) => {
        const date = new Date(dateString);
        const dhakaTime = new Date(date.getTime() + 6 * 60 * 60 * 1000);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const messageDate = new Date(dhakaTime);
        messageDate.setHours(0, 0, 0, 0);

        if (messageDate.getTime() === today.getTime()) return 'Today';
        if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

        return dhakaTime.toLocaleDateString('en-BD', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    // Group messages by date
    const groupMessagesByDate = (messages) => {
        if (!messages || messages.length === 0) return [];
        const grouped = [];
        let currentDate = null;

        messages.forEach((message) => {
            const messageDate = formatMessageGroupDate(message.created_at);
            if (messageDate !== currentDate) {
                grouped.push({ type: 'date', date: messageDate, key: `date-${messageDate}-${message.id}` });
                currentDate = messageDate;
            }
            grouped.push({ type: 'message', ...message, key: `message-${message.id}` });
        });

        return grouped;
    };

    // Fetch all users
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            return res.data.filter(u => u.user_id !== user?.user_id);
        },
        enabled: !!user?.user_id
    });

    // Fetch messages
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['messages', activeConversation],
        queryFn: async () => {
            if (!activeConversation) return [];
            const res = await axiosSecure.get(`/conversations-sms/${activeConversation}`);
            return res.data;
        },
        enabled: !!activeConversation
    });

    // Send message mutation
    const { mutate: sendMessageMutation, isPending: isSending } = useMutation({
        mutationFn: async (messageData) => {
            const res = await axiosSecure.post('/conversations-sms', messageData);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['messages', activeConversation]);
            setNewMessage('');
            setIsAutoScrollEnabled(true);
        }
    });

    // Mark as read mutation
    const { mutate: markMessagesAsRead } = useMutation({
        mutationFn: async ({ messageIds, readerEmail }) => {
            const res = await axiosSecure.put('/conversations-sms/mark-read', {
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
                    const res = await axiosSecure.get(`/conversations-sms/${conversationId}`);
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
            message => message.receiver_email === user.email && !message.is_read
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

    // Auto-scroll
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && messages.length > 0) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
    }, [messages, isAutoScrollEnabled]);

    // Handle window resize
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768) setIsSidebarOpen(true);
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
            sender_image: user.image_url,
            sender_name: `${user.first_name} ${user.last_name}`,
            receiver_id: selectedUser.user_id,
            receiver_email: selectedUser.email,
            receiver_role: selectedUser.role,
            receiver_image: selectedUser.image_url,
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
        if (window.innerWidth < 768) setIsSidebarOpen(false);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const groupedMessages = groupMessagesByDate(messages);
    const totalUnreadCount = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);
    const text = "Welcome to Open Discussion";
    const subtext = "Select a user to start chatting";

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Open Discussion | Smart Mentoring System</title>
            </Helmet>

            <div className="flex h-[calc(100vh-100px)] bg-gray-100 overflow-hidden">
                {/* Sidebar */}
                <AnimatePresence>
                    {(isSidebarOpen || window.innerWidth >= 768) && (
                        <motion.div
                            initial={{ x: -300, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -300, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="fixed md:relative z-20 w-4/5 md:w-72 lg:w-1/4 bg-white border-r border-gray-200 h-full shadow-lg pb-14 md:pb-0"
                        >
                            <div className="p-4 h-full flex flex-col">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-bold text-gray-800">Open Discussion</h2>
                                    <button
                                        onClick={toggleSidebar}
                                        className="md:hidden p-2 rounded-full hover:bg-gray-100 transition-colors"
                                    >
                                        <FiChevronLeft className="w-6 h-6" />
                                    </button>
                                </div>

                                <div className="relative mb-4">
                                    <FiSearch className="absolute left-3 top-3 text-gray-600" />
                                    <input
                                        type="text"
                                        placeholder="Search users by ID or name..."
                                        className="w-full pl-10 pr-4 py-2 border border-teal-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-gray-600"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>

                                <div className="flex-1 overflow-x-hidden overflow-y-auto">
                                    <h3 className="font-medium mb-2">All Users</h3>
                                    {usersLoading || isInitialLoad ? (
                                        <div className="flex justify-center py-52">
                                            <motion.div
                                                animate={{ rotate: 360 }}
                                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                className="h-6 w-6 border-2 border-teal-500 border-t-transparent rounded-full"
                                            />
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
                                                        whileHover={{ scale: 1.02 }}
                                                        whileTap={{ scale: 0.98 }}
                                                        className={`p-3 rounded-lg cursor-pointer flex items-center transition-all duration-200 ${isSelected
                                                            ? 'bg-teal-100'
                                                            : unreadCount > 0
                                                                ? 'border-l-4 border-teal-500'
                                                                : 'bg-white hover:bg-teal-50'
                                                            }`}
                                                        onClick={() => startNewConversation(userItem)}
                                                    >
                                                        <motion.div className="relative">
                                                            <img
                                                                src={userItem.image_url || '/default-avatar.png'}
                                                                alt={userItem.first_name}
                                                                className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-white shadow-sm"
                                                            />
                                                            {unreadCount > 0 && (
                                                                <motion.span
                                                                    initial={{ scale: 0 }}
                                                                    animate={{ scale: 1 }}
                                                                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                                                                    className="absolute -top-2 right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-red-600"
                                                                >
                                                                    {unreadCount > 9 ? "9+" : unreadCount}
                                                                </motion.span>
                                                            )}
                                                        </motion.div>
                                                        <div className="flex-1 min-w-0">
                                                            <div>
                                                                <p className="font-medium text-gray-800 truncate capitalize">
                                                                    {userItem.first_name} {userItem.last_name}
                                                                </p>
                                                            </div>
                                                            <p className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full mt-1 w-max ${userItem.role === 'teacher' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                                                                {userItem.role || 'User'}
                                                            </p>
                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                        </motion.div>
                                    ) : (
                                        <motion.p
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="text-gray-500 text-center py-4"
                                        >
                                            {searchTerm ? "No matching users found" : "No users available"}
                                        </motion.p>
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
                                className="p-3 border-b border-gray-200 flex items-center bg-white shadow-sm"
                            >
                                <button
                                    onClick={toggleSidebar}
                                    className="md:hidden mr-2 p-2 rounded-full hover:bg-gray-100 transition-colors"
                                >
                                    <FiMenu className="w-5 h-5 text-gray-600" />
                                </button>
                                <div className="flex items-center">
                                    <motion.img
                                        whileHover={{ scale: 1.1 }}
                                        src={selectedUser.image_url || '/default-avatar.png'}
                                        alt={selectedUser.first_name}
                                        className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-white shadow-md"
                                    />
                                    <div>
                                        <h3 className="font-bold text-gray-800">
                                            {selectedUser.first_name} {selectedUser.last_name}
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {selectedUser.role || 'User'} • ID: {selectedUser.user_id}
                                        </p>
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                ref={messagesContainerRef}
                                onScroll={handleScroll}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex-1 p-4 overflow-y-auto bg-gradient-to-b from-gray-50 to-gray-100"
                            >
                                {messagesLoading ? (
                                    <div className="space-y-4">
                                        {[...Array(3)].map((_, i) => (
                                            <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
                                        ))}
                                    </div>
                                ) : groupedMessages.length > 0 ? (
                                    <AnimatePresence>
                                        {groupedMessages.map((item) => {
                                            if (item.type === 'date') {
                                                return (
                                                    <motion.div
                                                        key={item.key}
                                                        initial={{ y: 20, opacity: 0 }}
                                                        animate={{ y: 0, opacity: 1 }}
                                                        className="flex justify-center my-4"
                                                    >
                                                        <div className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full shadow-sm">
                                                            {item.date}
                                                        </div>
                                                    </motion.div>
                                                );
                                            } else {
                                                const message = item;
                                                const isCurrentUser = message.sender_email === user.email;

                                                return (
                                                    <motion.div
                                                        key={message.key}
                                                        initial={{ y: 20, opacity: 0 }}
                                                        animate={{ y: 0, opacity: 1 }}
                                                        transition={{ delay: 0.05 }}
                                                        className={`mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                                                    >
                                                        <motion.div
                                                            whileHover={{ scale: 1.02 }}
                                                            className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg relative shadow-sm ${isCurrentUser
                                                                ? 'bg-gray-500 text-white rounded-tr-none'
                                                                : 'bg-white border border-gray-200 rounded-tl-none'
                                                                }`}
                                                        >
                                                            {!isCurrentUser && (
                                                                <div className="flex items-center mb-1">
                                                                    <img
                                                                        src={message.sender_image || '/default-avatar.png'}
                                                                        alt={message.sender_name}
                                                                        className="w-6 h-6 rounded-full mr-2 object-cover"
                                                                    />
                                                                    <span className="font-medium text-sm">{message.sender_name}</span>
                                                                </div>
                                                            )}

                                                            {isCurrentUser && (
                                                                <div className="flex items-center justify-end mb-1">
                                                                    <span className="font-medium text-sm mr-2">
                                                                        {`${user?.first_name} ${user?.last_name}`}
                                                                    </span>
                                                                    <img
                                                                        src={user?.image_url || '/default-avatar.png'}
                                                                        alt={`${user?.first_name} ${user?.last_name}`}
                                                                        className="w-6 h-6 rounded-full ml-2 object-cover"
                                                                    />
                                                                </div>
                                                            )}
                                                            <p className="whitespace-pre-wrap">{message.message_content}</p>

                                                            <div className="flex justify-between items-center mt-1">
                                                                <p className={`text-xs ${isCurrentUser ? 'text-white' : 'text-gray-500'}`}>
                                                                    {formatDhakaTime(message.created_at)}
                                                                </p>
                                                                {isCurrentUser && (
                                                                    <span className={`ml-2 ${message.is_read ? 'text-blue-300' : 'text-white'}`}>
                                                                        {message.is_read ? (
                                                                            <PiChecksBold className="text-white" />
                                                                        ) : (
                                                                            <PiCheckBold />
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </motion.div>
                                                    </motion.div>
                                                );
                                            }
                                        })}
                                    </AnimatePresence>
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="flex flex-col items-center justify-center h-full text-center p-6"
                                    >
                                        <h3 className="text-xl font-medium text-gray-700 mb-2">
                                            No messages yet
                                        </h3>
                                        <p className="text-gray-500 max-w-md">
                                                    Start the conversation with {selectedUser.first_name} {selectedUser.last_name} by sending your first message
                                        </p>
                                    </motion.div>
                                )}
                                <div ref={messagesEndRef} />
                            </motion.div>

                            <motion.div
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                className="p-4 border-t border-gray-200 bg-white shadow-md"
                            >
                                <form onSubmit={sendMessage} className="flex items-center gap-2">
                                    <motion.div layout className="flex-1 relative">
                                        <input
                                            type="text"
                                            placeholder="Type your message..."
                                            className="w-full p-3 pr-12 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-gray-600"
                                            value={newMessage}
                                            onChange={(e) => setNewMessage(e.target.value)}
                                            onKeyPress={handleKeyPress}
                                        />
                                    </motion.div>
                                    <motion.button
                                        type="submit"
                                        disabled={!newMessage.trim() || isSending}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className={`p-3 rounded-full ${newMessage.trim() && !isSending
                                            ? 'bg-teal-500 text-white hover:bg-teal-600'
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
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-gray-50 to-gray-100"
                        >
                            <button
                                onClick={toggleSidebar}
                                className="md:hidden absolute left-4 top-20 p-3 rounded-full bg-white border border-gray-200 shadow-md hover:bg-gray-50 transition-colors"
                            >
                                <FiMenu className="w-6 h-6 text-gray-600" />
                            </button>

                            <div className="flex items-center justify-center h-full">
                                <div className="text-center p-6 max-w-md">
                                    {isInitialLoad ? (
                                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
                                    ) : (
                                        <>
                                            <motion.div>
                                                <h3 className="text-2xl font-medium mb-2">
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







// ⚠️Please don't remove without permission.
// import { useState, useRef, useContext, useEffect } from 'react';
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// import useAxiosSecure from '../../Hooks/useAxiosSecure';
// import { AuthContext } from '../../Providers/AuthProviders';
// import { Helmet } from 'react-helmet-async';
// import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
// import MessageSkeleton from '../../Shared/MessageSkeleton';
// import { motion, AnimatePresence } from "framer-motion";
// import { FiChevronLeft, FiMenu, FiSearch } from 'react-icons/fi';
// import { IoIosSend } from 'react-icons/io';

// const OpenDiscussion = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const messagesEndRef = useRef(null);
//     const messagesContainerRef = useRef(null);

//     // State
//     const [selectedUser, setSelectedUser] = useState(null);
//     const [newMessage, setNewMessage] = useState('');
//     const [activeConversation, setActiveConversation] = useState(null);
//     const [searchTerm, setSearchTerm] = useState('');
//     const [isInputFocused, setIsInputFocused] = useState(false);
//     const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
//     const [unreadCounts, setUnreadCounts] = useState({});
//     const [isInitialLoad, setIsInitialLoad] = useState(true);
//     const [isSidebarOpen, setIsSidebarOpen] = useState(true);

//     // Generate conversation ID
//     const generateConversationId = (email1, email2) => {
//         const emails = [email1, email2].sort();
//         return emails.join('_');
//     };

//     // Calculate unread messages
//     const calculateUnreadMessages = (messages, currentUserEmail) => {
//         return messages.filter(
//             message => message.receiver_email === currentUserEmail && !message.is_read
//         ).length;
//     };

//     // Sort users by unread count
//     const sortUsersByUnread = (users) => {
//         return [...users].sort((a, b) => {
//             const conversationIdA = generateConversationId(user.email, a.email);
//             const conversationIdB = generateConversationId(user.email, b.email);
//             return (unreadCounts[conversationIdB] || 0) - (unreadCounts[conversationIdA] || 0);
//         });
//     };

//     // Format time
//     const formatDhakaTime = (dateString) => {
//         const date = new Date(dateString);
//         const dhakaTime = new Date(date.getTime() + 6 * 60 * 60 * 1000);
//         return dhakaTime.toLocaleTimeString('en-US', {
//             hour: 'numeric',
//             minute: '2-digit',
//             hour12: true
//         });
//     };

//     // Format date for grouping
//     const formatMessageGroupDate = (dateString) => {
//         const date = new Date(dateString);
//         const dhakaTime = new Date(date.getTime() + 6 * 60 * 60 * 1000);
//         const today = new Date();
//         today.setHours(0, 0, 0, 0);
//         const yesterday = new Date(today);
//         yesterday.setDate(yesterday.getDate() - 1);

//         const messageDate = new Date(dhakaTime);
//         messageDate.setHours(0, 0, 0, 0);

//         if (messageDate.getTime() === today.getTime()) return 'Today';
//         if (messageDate.getTime() === yesterday.getTime()) return 'Yesterday';

//         return dhakaTime.toLocaleDateString('en-BD', {
//             weekday: 'long',
//             day: 'numeric',
//             month: 'short',
//             year: 'numeric'
//         });
//     };

//     // Group messages by date
//     const groupMessagesByDate = (messages) => {
//         if (!messages || messages.length === 0) return [];
//         const grouped = [];
//         let currentDate = null;

//         messages.forEach((message) => {
//             const messageDate = formatMessageGroupDate(message.created_at);
//             if (messageDate !== currentDate) {
//                 grouped.push({ type: 'date', date: messageDate, key: `date-${messageDate}-${message.id}` });
//                 currentDate = messageDate;
//             }
//             grouped.push({ type: 'message', ...message, key: `message-${message.id}` });
//         });

//         return grouped;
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
//             const res = await axiosSecure.get(`/conversations-sms/${activeConversation}`);
//             return res.data;
//         },
//         enabled: !!activeConversation
//     });

//     // Send message mutation
//     const { mutate: sendMessageMutation, isPending: isSending } = useMutation({
//         mutationFn: async (messageData) => {
//             const res = await axiosSecure.post('/conversations-sms', messageData);
//             return res.data;
//         },
//         onSuccess: () => {
//             queryClient.invalidateQueries(['messages', activeConversation]);
//             setNewMessage('');
//             setIsAutoScrollEnabled(true);
//         }
//     });

//     // Mark as read mutation
//     const { mutate: markMessagesAsRead } = useMutation({
//         mutationFn: async ({ messageIds, readerEmail }) => {
//             const res = await axiosSecure.put('/conversations-sms/mark-read', {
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
//                     const res = await axiosSecure.get(`/conversations-sms/${conversationId}`);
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
//             message => message.receiver_email === user.email && !message.is_read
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

//     // Auto-scroll
//     useEffect(() => {
//         if (isAutoScrollEnabled && messagesContainerRef.current && messages.length > 0) {
//             messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
//         }
//     }, [messages, isAutoScrollEnabled]);

//     // Handle window resize
//     useEffect(() => {
//         const handleResize = () => {
//             if (window.innerWidth >= 768) setIsSidebarOpen(true);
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

//     // Filter users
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
//             sender_image: user.image_url,
//             sender_name: `${user.first_name} ${user.last_name}`,
//             receiver_id: selectedUser.user_id,
//             receiver_email: selectedUser.email,
//             receiver_role: selectedUser.role,
//             receiver_image: selectedUser.image_url,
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
//         if (window.innerWidth < 768) setIsSidebarOpen(false);
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             sendMessage();
//         }
//     };

//     const groupedMessages = groupMessagesByDate(messages);
//     const totalUnreadCount = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);
//     const text = "Welcome to Open Discussion";
//     const subtext = "Select a user to start chatting";

//     return (
//         <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
//             <Helmet>
//                 <title>Open Discussion | Smart Mentoring System</title>
//             </Helmet>

//             <div className="flex h-[calc(100vh-100px)] bg-gray-100 overflow-hidden">
//                 {/* Sidebar */}
//                 <AnimatePresence>
//                     {(isSidebarOpen || window.innerWidth >= 768) && (
//                         <motion.div
//                             initial={{ x: -300, opacity: 0 }}
//                             animate={{ x: 0, opacity: 1 }}
//                             exit={{ x: -300, opacity: 0 }}
//                             transition={{ type: "spring", stiffness: 300, damping: 30 }}
//                             className="fixed md:relative z-20 w-4/5 md:w-80 lg:w-1/5 bg-white border-r border-gray-200 h-full shadow-lg"
//                         >
//                             <div className="p-4 h-full flex flex-col">
//                                 <div className="flex items-center justify-between mb-4">
//                                     <h2 className="text-xl font-bold text-gray-800">Open Discussion</h2>
//                                     <button
//                                         onClick={toggleSidebar}
//                                         className="md:hidden p-2 rounded-full hover:bg-gray-100 transition-colors"
//                                     >
//                                         <FiChevronLeft className="w-6 h-6" />
//                                     </button>
//                                 </div>

//                                 <div className="relative mb-4">
//                                     <FiSearch className="absolute left-3 top-3 text-gray-600" />
//                                     <input
//                                         type="text"
//                                         placeholder="Search users by ID or name..."
//                                         className="w-full pl-10 pr-4 py-2 border border-teal-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-gray-600"
//                                         value={searchTerm}
//                                         onChange={(e) => setSearchTerm(e.target.value)}
//                                     />
//                                 </div>

//                                 <div className="flex-1 overflow-x-hidden overflow-y-auto">
//                                     <h3 className="font-medium mb-2">All Users</h3>
//                                     {usersLoading || isInitialLoad ? (
//                                         <div className="flex justify-center py-52">
//                                             <motion.div
//                                                 animate={{ rotate: 360 }}
//                                                 transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                                                 className="h-6 w-6 border-2 border-teal-500 border-t-transparent rounded-full"
//                                             />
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
//                                                         whileHover={{ scale: 1.02 }}
//                                                         whileTap={{ scale: 0.98 }}
//                                                         className={`p-3 rounded-lg cursor-pointer flex items-center transition-all duration-200 ${isSelected ? 'bg-teal-100' : 'bg-white hover:bg-gray-50'} ${unreadCount > 0 ? 'border-l-4 border-teal-500' : ''}`}
//                                                         onClick={() => startNewConversation(userItem)}
//                                                     >
//                                                         <motion.div className="relative">
//                                                             <img
//                                                                 src={userItem.image_url || '/default-avatar.png'}
//                                                                 alt={userItem.first_name}
//                                                                 className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-white shadow-sm"
//                                                             />
//                                                             {/* {unreadCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     className="absolute -top-3 left-0 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md"
//                                                                 >
//                                                                     {unreadCount}
//                                                                 </motion.span>
//                                                             )} */}
//                                                             {/* For individual user unread count (shown on avatar) */}
//                                                             {unreadCount > 0 && (
//                                                                 <motion.span
//                                                                     initial={{ scale: 0 }}
//                                                                     animate={{ scale: 1 }}
//                                                                     transition={{ type: "spring", stiffness: 500, damping: 20 }}
//                                                                     className="absolute -top-3 left-0 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-md border border-white"
//                                                                 >
//                                                                     {unreadCount > 9 ? "9+" : unreadCount}
//                                                                 </motion.span>
//                                                             )}

//                                                         </motion.div>
//                                                         <div className="flex-1 min-w-0">
//                                                             <p className="font-medium text-gray-800 truncate capitalize">
//                                                                 {userItem.first_name} {userItem.last_name}
//                                                             </p>
//                                                             <p className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full mt-1 w-max ${userItem.role === 'teacher' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
//                                                                 {userItem.role || 'User'}
//                                                             </p>
//                                                         </div>
//                                                     </motion.div>
//                                                 );
//                                             })}
//                                         </motion.div>
//                                     ) : (
//                                         <motion.p
//                                             initial={{ opacity: 0 }}
//                                             animate={{ opacity: 1 }}
//                                             className="text-gray-500 text-center py-4"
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
//                                 className="p-3 border-b border-gray-200 flex items-center bg-white shadow-sm"
//                             >
//                                 <button
//                                     onClick={toggleSidebar}
//                                     className="md:hidden mr-2 p-2 rounded-full hover:bg-gray-100 transition-colors"
//                                 >
//                                     <FiMenu className="w-5 h-5 text-gray-600" />
//                                 </button>
//                                 <div className="flex items-center">
//                                     <motion.img
//                                         whileHover={{ scale: 1.1 }}
//                                         src={selectedUser.image_url || '/default-avatar.png'}
//                                         alt={selectedUser.first_name}
//                                         className="w-10 h-10 rounded-full mr-3 object-cover border-2 border-white shadow-md"
//                                     />
//                                     <div>
//                                         <h3 className="font-bold text-gray-800">
//                                             {selectedUser.first_name} {selectedUser.last_name}
//                                         </h3>
//                                         <p className="text-xs text-gray-500">
//                                             {selectedUser.role || 'User'} • {selectedUser.email}
//                                         </p>
//                                     </div>
//                                 </div>
//                             </motion.div>

//                             <motion.div
//                                 ref={messagesContainerRef}
//                                 onScroll={handleScroll}
//                                 initial={{ opacity: 0 }}
//                                 animate={{ opacity: 1 }}
//                                 className="flex-1 p-4 overflow-y-auto bg-gradient-to-b from-gray-50 to-gray-100"
//                             >
//                                 {messagesLoading ? (
//                                     <div className="space-y-4">
//                                         {[...Array(3)].map((_, i) => (
//                                             <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
//                                         ))}
//                                     </div>
//                                 ) : groupedMessages.length > 0 ? (
//                                     <AnimatePresence>
//                                         {groupedMessages.map((item) => {
//                                             if (item.type === 'date') {
//                                                 return (
//                                                     <motion.div
//                                                         key={item.key}
//                                                         initial={{ y: 20, opacity: 0 }}
//                                                         animate={{ y: 0, opacity: 1 }}
//                                                         className="flex justify-center my-4"
//                                                     >
//                                                         <div className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full shadow-sm">
//                                                             {item.date}
//                                                         </div>
//                                                     </motion.div>
//                                                 );
//                                             } else {
//                                                 const message = item;
//                                                 const isCurrentUser = message.sender_email === user.email;

//                                                 return (
//                                                     <motion.div
//                                                         key={message.key}
//                                                         initial={{ y: 20, opacity: 0 }}
//                                                         animate={{ y: 0, opacity: 1 }}
//                                                         transition={{ delay: 0.05 }}
//                                                         className={`mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
//                                                     >
//                                                         <motion.div
//                                                             whileHover={{ scale: 1.02 }}
//                                                             className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg relative shadow-sm ${isCurrentUser
//                                                                 ? 'bg-gray-500 text-white rounded-tr-none'
//                                                                 : 'bg-white border border-gray-200 rounded-tl-none'
//                                                                 }`}
//                                                         >
//                                                             {!isCurrentUser && (
//                                                                 <div className="flex items-center mb-1">
//                                                                     <img
//                                                                         src={message.sender_image || '/default-avatar.png'}
//                                                                         alt={message.sender_name}
//                                                                         className="w-6 h-6 rounded-full mr-2 object-cover"
//                                                                     />
//                                                                     <span className="font-medium text-sm">{message.sender_name}</span>
//                                                                 </div>
//                                                             )}

//                                                             {/* Show receiver info for outgoing messages */}
//                                                             {isCurrentUser && (
//                                                                 <div className="flex items-center justify-end mb-1">
//                                                                     <span className="font-medium text-sm mr-2">
//                                                                         {`${user?.first_name} ${user?.last_name}`}
//                                                                     </span>
//                                                                     <img
//                                                                         src={user?.image_url || '/default-avatar.png'}
//                                                                         alt={`${user?.first_name} ${user?.last_name}`}
//                                                                         className="w-6 h-6 rounded-full ml-2 object-cover"
//                                                                     />
//                                                                 </div>
//                                                             )}
//                                                             {/* Message */}
//                                                             <p className="whitespace-pre-wrap">{message.message_content}</p>

//                                                             <div className="flex justify-between items-center mt-1">
//                                                                 <p className={`text-xs ${isCurrentUser ? 'text-white' : 'text-gray-500'}`}>
//                                                                     {formatDhakaTime(message.created_at)}
//                                                                 </p>
//                                                                 {isCurrentUser && (
//                                                                     <span className={`text-xs ml-2 ${message.is_read ? 'text-blue-300' : 'text-white'}`}>
//                                                                         {message.is_read ? (
//                                                                             <PiChecksBold className="text-white" />
//                                                                         ) : (
//                                                                             <PiCheckBold />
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
//                                         <h3 className="text-xl font-medium text-gray-700 mb-2">
//                                             No messages yet
//                                         </h3>
//                                         <p className="text-gray-500 max-w-md">
//                                             Start the conversation with {selectedUser.first_name} by sending your first message
//                                         </p>
//                                     </motion.div>
//                                 )}
//                                 <div ref={messagesEndRef} />
//                             </motion.div>

//                             <motion.div
//                                 initial={{ y: 20, opacity: 0 }}
//                                 animate={{ y: 0, opacity: 1 }}
//                                 className="p-4 border-t border-gray-200 bg-white shadow-md"
//                             >
//                                 <form onSubmit={sendMessage} className="flex items-center gap-2">
//                                     <motion.div layout className="flex-1 relative">
//                                         <input
//                                             type="text"
//                                             placeholder="Type your message..."
//                                             className="w-full p-3 pr-12 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-gray-600"
//                                             value={newMessage}
//                                             onChange={(e) => setNewMessage(e.target.value)}
//                                             onKeyPress={handleKeyPress}
//                                         />
//                                     </motion.div>
//                                     <motion.button
//                                         type="submit"
//                                         disabled={!newMessage.trim() || isSending}
//                                         whileHover={{ scale: 1.05 }}
//                                         whileTap={{ scale: 0.95 }}
//                                         className={`p-3 rounded-full ${newMessage.trim() && !isSending
//                                             ? 'bg-teal-500 text-white hover:bg-teal-600'
//                                             : 'bg-gray-300 text-gray-500 cursor-not-allowed'
//                                             } transition-colors shadow-md`}
//                                     >
//                                         {isSending ? (
//                                             <motion.div
//                                                 animate={{ rotate: 360 }}
//                                                 transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
//                                                 className="h-5 w-5 border-2 border-white border-t-transparent rounded-full"
//                                             />
//                                         ) : (
//                                             <IoIosSend className="w-5 h-5" />
//                                         )}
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
//                                 className="md:hidden absolute left-4 top-20 p-3 rounded-full bg-white border border-gray-200 shadow-md hover:bg-gray-50 transition-colors"
//                             >
//                                 <FiMenu className="w-6 h-6 text-gray-600" />
//                             </button>

//                             <div className="flex items-center justify-center h-full">
//                                 <div className="text-center p-6 max-w-md">
//                                     {isInitialLoad ? (
//                                         // <span className="inline-block h-8 w-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></span>
//                                         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
//                                     ) : (
//                                         <>
//                                             <motion.div>
//                                                 <h3 className="text-2xl font-medium mb-2">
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