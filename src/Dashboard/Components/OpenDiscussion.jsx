import { useState, useRef, useContext, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { AuthContext } from '../../Providers/AuthProviders';
import { Helmet } from 'react-helmet-async';
import { PiCheckBold, PiChecksBold } from 'react-icons/pi';
import MessageSkeleton from '../../Shared/MessageSkeleton';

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

    // Generate conversation ID based on emails
    const generateConversationId = (email1, email2) => {
        const emails = [email1, email2].sort();
        return emails.join('_');
    };

    // Calculate unread messages where current user is the receiver
    const calculateUnreadMessages = (messages, currentUserEmail) => {
        return messages.filter(
            message => message.receiver_email === currentUserEmail && !message.is_read
        ).length;
    };

    // Sort users by unread count (putting those with unread messages first)
    const sortUsersByUnread = (users) => {
        return [...users].sort((a, b) => {
            const conversationIdA = generateConversationId(user.email, a.email);
            const conversationIdB = generateConversationId(user.email, b.email);
            const unreadA = unreadCounts[conversationIdA] || 0;
            const unreadB = unreadCounts[conversationIdB] || 0;

            // Sort by unread count descending
            return unreadB - unreadA;
        });
    };

    // Format time in Dhaka Time (UTC+6)
    const formatDhakaTime = (dateString) => {
        const date = new Date(dateString);
        const dhakaTime = new Date(date.getTime() + 6 * 60 * 60 * 1000);

        let hours = dhakaTime.getHours();
        const minutes = dhakaTime.getMinutes().toString().padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';

        hours = hours % 12;
        hours = hours ? hours : 12;

        return `${hours}:${minutes} ${ampm}`;
    };

    // Format date for grouping messages
    const formatMessageGroupDate = (dateString) => {
        const date = new Date(dateString);
        const dhakaTime = new Date(date.getTime() + 6 * 60 * 60 * 1000);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const messageDate = new Date(dhakaTime);
        messageDate.setHours(0, 0, 0, 0);

        if (messageDate.getTime() === today.getTime()) {
            return 'Today';
        } else if (messageDate.getTime() === yesterday.getTime()) {
            return 'Yesterday';
        } else {
            return dhakaTime.toLocaleDateString('en-BD', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        }
    };

    // Group messages by date
    const groupMessagesByDate = (messages) => {
        if (!messages || messages.length === 0) return [];

        const grouped = [];
        let currentDate = null;

        messages.forEach((message) => {
            const messageDate = formatMessageGroupDate(message.created_at);

            if (messageDate !== currentDate) {
                grouped.push({
                    type: 'date',
                    date: messageDate,
                    key: `date-${messageDate}-${message.id}`
                });
                currentDate = messageDate;
            }

            grouped.push({
                type: 'message',
                ...message,
                key: `message-${message.id}`
            });
        });

        return grouped;
    };

    // Fetch all users (excluding current user)
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            return res.data.filter(u => u.user_id !== user?.user_id);
        },
        enabled: !!user?.user_id
    });

    // Fetch messages for active conversation
    const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
        queryKey: ['messages', activeConversation],
        queryFn: async () => {
            if (!activeConversation) return [];
            const res = await axiosSecure.get(`/conversations-sms/${activeConversation}`);
            return res.data;
        },
        enabled: !!activeConversation
    });

    // Mutation for sending a message
    const { mutate: sendMessageMutation, isPending: isSending } = useMutation({
        mutationFn: async (messageData) => {
            const res = await axiosSecure.post('/conversations-sms', messageData);
            return res.data;
        },
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries(['messages', activeConversation]);
            setNewMessage('');
            setIsAutoScrollEnabled(true);

            // Don't update unread count for sender's own messages
            if (variables.receiver_email === user.email) {
                setUnreadCounts(prev => ({
                    ...prev,
                    [variables.conversation_id]: (prev[variables.conversation_id] || 0) + 1
                }));
            }
        },
        onError: (error) => {
            console.error('Failed to send message:', error);
        }
    });

    // Mutation for marking messages as read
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

    // Effect: Initialize unread counts for all conversations
    useEffect(() => {
        if (!allUsers.length || !user?.email) return;

        const fetchUnreadCounts = async () => {
            const counts = {};
            const promises = allUsers.map(async (userItem) => {
                const conversationId = generateConversationId(user.email, userItem.email);
                try {
                    const res = await axiosSecure.get(`/conversations-sms/${conversationId}`);
                    // Only count messages where current user is the receiver
                    counts[conversationId] = res.data.filter(
                        msg => msg.receiver_email === user.email && !msg.is_read
                    ).length;
                } catch (error) {
                    console.error('Error fetching messages:', error);
                    counts[conversationId] = 0;
                }
            });

            await Promise.all(promises);
            setUnreadCounts(counts);
            setIsInitialLoad(false);
        };

        fetchUnreadCounts();
    }, [allUsers, user?.email]);

    // Effect: Mark messages as read when viewed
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

            // Update unread counts
            setUnreadCounts(prev => ({
                ...prev,
                [activeConversation]: 0
            }));
        }
    }, [messages, user?.email, activeConversation, messagesLoading]);

    // Effect: Auto-scroll to bottom when messages change
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && messages.length > 0) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
    }, [messages, isAutoScrollEnabled]);

    // Effect: Reset auto-scroll when conversation changes
    useEffect(() => {
        setIsAutoScrollEnabled(true);
    }, [activeConversation]);

    // Handle manual scroll (disable auto-scroll if user scrolls up)
    const handleScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            const isNearBottom = scrollHeight - (scrollTop + clientHeight) < 50;
            setIsAutoScrollEnabled(isNearBottom);
        }
    };

    // Filter users based on search term
    const filteredUsers = searchTerm
        ? allUsers.filter(user => {
            const searchLower = searchTerm.toLowerCase();
            return (
                user.user_id.toString().includes(searchLower) ||
                user.first_name.toLowerCase().includes(searchLower) ||
                user.last_name.toLowerCase().includes(searchLower) ||
                `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchLower)
            );
        })
        : sortUsersByUnread(allUsers); // Apply sorting when not searching

    // Send message handler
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
            counseling_id: null,
            is_read: false,
            created_at: new Date().toISOString()
        };

        sendMessageMutation(messageData);
    };

    const startNewConversation = (userToChatWith) => {
        setSelectedUser(userToChatWith);
        const conversationId = generateConversationId(user.email, userToChatWith.email);
        setActiveConversation(conversationId);
        setSearchTerm('');
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const handleInputFocus = () => {
        setIsInputFocused(true);
    };

    const handleInputBlur = () => {
        setIsInputFocused(false);
    };

    const groupedMessages = groupMessagesByDate(messages);
    const totalUnreadCount = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Open Discussion | Smart Mentoring System</title>
            </Helmet>

            <div className="flex h-[calc(100vh-100px)] bg-gray-100">
                {/* Sidebar */}
                <div className="w-full md:w-1/3 lg:w-1/5 bg-white border-r border-gray-200 px-4 py-2 overflow-y-auto">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold">Open Conversations</h2>
                        {totalUnreadCount > 0 && (
                            <span className="bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                                {totalUnreadCount}
                            </span>
                        )}
                    </div>

                    {/* Search Box */}
                    <div className="mb-4">
                        <input
                            type="text"
                            placeholder="Search users by ID or name..."
                            className="w-full p-2 border rounded focus:outline-none focus:ring-1 focus:ring-teal-500"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Users List */}
                    <div className="mb-6">
                        <h3 className="font-medium mb-2">All Users</h3>
                        {usersLoading || isInitialLoad ? (
                            <div className="flex justify-center py-4">
                                <span className="inline-block h-6 w-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></span>
                            </div>
                        ) : filteredUsers.length > 0 ? (
                            <div className="space-y-2 overflow-y-auto">
                                {/* Show unread conversations first */}
                                {filteredUsers.filter(userItem => {
                                    const conversationId = generateConversationId(user.email, userItem.email);
                                    return (unreadCounts[conversationId] || 0) > 0;
                                }).map((userItem) => {
                                    const conversationId = generateConversationId(user.email, userItem.email);
                                    const unreadCount = unreadCounts[conversationId] || 0;

                                    return (
                                        <div
                                            key={userItem.user_id}
                                            className={`p-2 rounded cursor-pointer flex items-center hover:bg-gray-100 transition-colors relative bg-blue-50 ${selectedUser?.user_id === userItem.user_id ? 'bg-gray-200' : ''}`}
                                            onClick={() => startNewConversation(userItem)}
                                        >
                                            <img
                                                src={userItem.image_url || '/default-avatar.png'}
                                                alt={userItem.first_name}
                                                className="w-8 h-8 rounded-full mr-2 object-cover"
                                            />
                                            <div className="flex flex-col flex-1">
                                                <span className="font-medium text-gray-800 capitalize">{userItem.first_name} {userItem.last_name}</span>
                                                <span className={`text-xs font-semibold text-gray-600 capitalize px-2 py-0.5 rounded-full mt-0.5 w-max ${userItem.role === 'teacher' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                                                    {userItem.role || 'User'}
                                                </span>
                                            </div>
                                            <span className="absolute right-2 top-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                                                {unreadCount}
                                            </span>
                                        </div>
                                    );
                                })}

                                {/* Separator if there are both read and unread conversations */}
                                {filteredUsers.some(userItem => {
                                    const conversationId = generateConversationId(user.email, userItem.email);
                                    return (unreadCounts[conversationId] || 0) > 0;
                                }) && filteredUsers.some(userItem => {
                                    const conversationId = generateConversationId(user.email, userItem.email);
                                    return (unreadCounts[conversationId] || 0) === 0;
                                }) && (
                                        <div className="border-t border-gray-200 my-2"></div>
                                    )}

                                {/* Show read conversations */}
                                {filteredUsers.filter(userItem => {
                                    const conversationId = generateConversationId(user.email, userItem.email);
                                    return (unreadCounts[conversationId] || 0) === 0;
                                }).map((userItem) => {
                                    const conversationId = generateConversationId(user.email, userItem.email);
                                    const unreadCount = unreadCounts[conversationId] || 0;

                                    return (
                                        <div
                                            key={userItem.user_id}
                                            className={`p-2 rounded cursor-pointer flex items-center hover:bg-gray-100 transition-colors relative ${selectedUser?.user_id === userItem.user_id ? 'bg-gray-200' : ''}`}
                                            onClick={() => startNewConversation(userItem)}
                                        >
                                            <img
                                                src={userItem.image_url || '/default-avatar.png'}
                                                alt={userItem.first_name}
                                                className="w-8 h-8 rounded-full mr-2 object-cover"
                                            />
                                            <div className="flex flex-col flex-1">
                                                <span className="font-medium text-gray-800 capitalize">{userItem.first_name} {userItem.last_name}</span>
                                                <span className={`text-xs font-semibold text-gray-600 capitalize px-2 py-0.5 rounded-full mt-0.5 w-max ${userItem.role === 'teacher' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                                                    {userItem.role || 'User'}
                                                </span>
                                            </div>
                                            {unreadCount > 0 && (
                                                <span className="absolute right-2 top-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                                                    {unreadCount}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-2">
                                {searchTerm ? "No matching users found" : "No users available"}
                            </p>
                        )}
                    </div>
                </div>

                {/* Chat area */}
                <div className="flex-1 flex flex-col">
                    {selectedUser ? (
                        <>
                            {/* Chat header */}
                            <div className="p-2 border-b border-gray-200 flex items-center bg-white">
                                <img
                                    src={selectedUser.image_url || '/default-avatar.png'}
                                    alt={selectedUser.first_name}
                                    className="w-10 h-10 rounded-full mr-3 object-cover"
                                />
                                <div>
                                    <h3 className="font-bold">{selectedUser.first_name} {selectedUser.last_name}</h3>
                                    <p className="text-sm text-gray-500">{selectedUser.role || 'User'}</p>
                                </div>
                            </div>

                            {/* Messages */}
                            <div
                                ref={messagesContainerRef}
                                onScroll={handleScroll}
                                className="flex-1 p-4 overflow-y-auto bg-gray-50"
                            >
                                {messagesLoading ? (
                                    <div className="space-y-4">
                                        {/* Date skeleton */}
                                        <div className="flex justify-center my-4">
                                            <div className="bg-gray-200 h-6 w-24 rounded-full animate-pulse"></div>
                                        </div>
                                        <MessageSkeleton isIncoming={true} />
                                        <MessageSkeleton />
                                        <MessageSkeleton isIncoming={true} />
                                    </div>
                                ) : groupedMessages.length > 0 ? (
                                    groupedMessages.map((item) => {
                                        if (item.type === 'date') {
                                            return (
                                                <div key={item.key} className="flex justify-center my-4">
                                                    <div className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full">
                                                        {item.date}
                                                    </div>
                                                </div>
                                            );
                                        } else {
                                            const message = item;
                                            return (
                                                <div
                                                    key={message.key}
                                                    className={`mb-4 flex ${message.sender_email === user.email ? 'justify-end' : 'justify-start'}`}
                                                >
                                                    <div
                                                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg relative ${message.sender_email === user.email
                                                            ? 'bg-teal-500 text-white rounded-tr-none'
                                                            : 'bg-white border border-gray-200 rounded-tl-none'
                                                            }`}
                                                    >
                                                        {message.sender_email !== user.email && (
                                                            <div className="flex items-center mb-1">
                                                                <img
                                                                    src={message.sender_image || '/default-avatar.png'}
                                                                    alt={message.sender_name}
                                                                    className="w-6 h-6 rounded-full mr-2 object-cover"
                                                                />
                                                                <span className="font-medium text-sm">{message.sender_name}</span>
                                                            </div>
                                                        )}
                                                        <p>{message.message_content}</p>
                                                        <div className="flex justify-between items-center mt-1">
                                                            <p className={`text-xs ${message.sender_email === user.email ? 'text-teal-100' : 'text-gray-500'}`}>
                                                                {formatDhakaTime(message.created_at)}
                                                            </p>
                                                            {message.sender_email === user.email && (
                                                                <span className={`text-xs ml-2 ${message.is_read ? 'text-blue-300' : 'text-gray-400'}`}>
                                                                    {message.is_read ? (
                                                                        <PiChecksBold className="text-blue-400" />
                                                                    ) : (
                                                                        <PiCheckBold />
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        }
                                    })
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <p className="text-gray-500">
                                            No messages yet. Start the conversation!
                                        </p>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Message input */}
                            <div className="p-4 border-t border-gray-200 bg-white">
                                <form onSubmit={sendMessage} className="flex">
                                    <input
                                        type="text"
                                        placeholder={!isInputFocused && !newMessage ? "Type a message" : ""}
                                        className="flex-1 p-2 border rounded-l focus:outline-none focus:ring-1 focus:ring-teal-500"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                        onFocus={handleInputFocus}
                                        onBlur={handleInputBlur}
                                    />
                                    <button
                                        type="submit"
                                        disabled={!newMessage.trim() || isSending}
                                        className={`px-4 rounded-r ${newMessage.trim() && !isSending
                                            ? 'bg-teal-500 text-white hover:bg-teal-600'
                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                            } transition-colors`}
                                    >
                                        {isSending ? (
                                            <span className="inline-block h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                        ) : 'Send'}
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center p-6 max-w-md">
                                {isInitialLoad ? (
                                    <span className="inline-block h-8 w-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></span>
                                ) : (
                                    <>
                                        <h3 className="text-xl font-medium text-gray-700 mb-2">No conversation selected</h3>
                                        <p className="text-gray-500 mb-4">
                                            Select a user or conversation to start chatting
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OpenDiscussion;