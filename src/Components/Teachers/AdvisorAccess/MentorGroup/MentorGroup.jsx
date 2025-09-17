import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
import { Helmet } from 'react-helmet-async';
import { FaUserFriends } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { IoIosArrowBack, IoIosSend } from 'react-icons/io';
import { format } from "date-fns";
import { toast } from 'react-hot-toast';

const MentorGroup = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);

    // State
    const [newMessage, setNewMessage] = useState('');
    const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [currentGroupId, setCurrentGroupId] = useState(null);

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

    // Get mentor details
    const { data: mentorDetails } = useQuery({
        queryKey: ['mentor-details', user?.mentor_id],
        queryFn: async () => {
            if (!user?.mentor_id) return null;
            try {
                const res = await axiosSecure.get(`/users/${user.mentor_id}`);
                return res.data;
            } catch (error) {
                console.error("Error fetching mentor details:", error);
                return null;
            }
        },
        enabled: user?.role === 'student' && !!user.mentor_id
    });

    // Get or create mentor group
    const { data: mentorGroup, isLoading: groupLoading } = useQuery({
        queryKey: ['mentor-group', user?.mentor_id || user?.user_id],
        queryFn: async () => {
            if (!user) return null;

            // Determine which mentor ID to use
            const mentorId = user.role === 'teacher' ? user.user_id : user.mentor_id;

            if (!mentorId) {
                toast.error('No mentor assigned');
                return null;
            }

            try {
                const res = await axiosSecure.get(`/mentor-group/${mentorId}`);
                setCurrentGroupId(res.data.id);
                return res.data;
            } catch (error) {
                console.error("Error fetching mentor group:", error);
                toast.error('Failed to load group');
                return null;
            }
        },
        enabled: !!user
    });

    // Fetch group members (mentors and their students)
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['mentor-group-members', user?.user_id, currentGroupId],
        queryFn: async () => {
            if (!user || !currentGroupId) return [];

            try {
                let users = [];

                if (user.role === 'teacher') {
                    // If current user is a mentor, fetch their students
                    const res = await axiosSecure.get(`/mentor-student/${user.user_id}`);
                    users = res.data;

                    // Add the mentor themselves to the list
                    users.push(user);
                } else if (user.role === 'student' && user.mentor_id) {
                    // If current user is a student, fetch students with the same mentor
                    const res = await axiosSecure.get(`/mentor-student/${user.mentor_id}`);
                    users = res.data;

                    // Fetch the mentor details
                    try {
                        const mentorRes = await axiosSecure.get(`/users/${user.mentor_id}`);
                        if (mentorRes.data) {
                            users.push(mentorRes.data);
                        }
                    } catch (error) {
                        console.error("Error fetching mentor details:", error);
                    }
                }

                return users;
            } catch (error) {
                console.error("Error fetching group members:", error);
                return [];
            }
        },
        enabled: !!user && !!currentGroupId
    });

    // Fetch group messages for the specific group
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['mentor-group-messages', currentGroupId],
        queryFn: async () => {
            if (!currentGroupId) return [];

            try {
                const res = await axiosSecure.get(`/mentor-group-messages/${currentGroupId}`);
                return res.data;
            } catch (error) {
                console.error("Error fetching group messages:", error);
                return [];
            }
        },
        refetchInterval: 3000,
        enabled: !!currentGroupId
    });

    // Send message to the specific group
    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !user || isSending || !currentGroupId) return;

        setIsSending(true);

        try {
            const messageData = {
                sender_id: user.user_id,
                sender_email: user.email,
                sender_role: user.role,
                sender_image: getImageSrc(user),
                sender_name: `${user.first_name} ${user.last_name}`,
                message_content: newMessage.trim(),
                group_id: currentGroupId
            };

            await axiosSecure.post('/mentor-group-messages', messageData);
            setNewMessage('');
            setIsAutoScrollEnabled(true);
            queryClient.invalidateQueries(['mentor-group-messages', currentGroupId]);
        } catch (error) {
            console.error("Error sending message:", error);
            toast.error('Failed to send message');
        } finally {
            setIsSending(false);
        }
    };

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && messages.length > 0) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
    }, [messages, isAutoScrollEnabled]);

    // Handle scroll events
    const handleScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            setIsAutoScrollEnabled(scrollHeight - (scrollTop + clientHeight) < 50);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const groupedMessages = groupMessagesByDate(messages);

    if (groupLoading) {
        return (
            <div className="pt-20 min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
            </div>
        );
    }

    return (
        <div className='pt-20 min-h-screen px-3'>
            <Helmet>
                <title>Mentor Group | Smart Mentoring System</title>
            </Helmet>

            <div className="flex flex-col h-[calc(89vh)] max-w-4xl mx-auto customized-shadow rounded-lg overflow-hidden">
                {/* Group header */}
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="px-4 py-2.5 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm"
                >
                    <div className="flex items-center">
                        <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-600 to-blue-800 flex items-center justify-center text-white font-bold">
                                <FaUserFriends className="text-xl" />
                            </div>
                            <span className="absolute -bottom-1 -right-1 bg-green-600 rounded-full w-5 h-5 flex items-center justify-center">
                                <span className="text-xs text-white font-bold">
                                    {allUsers.length > 9 ? '9+' : allUsers.length}
                                </span>
                            </span>
                        </div>
                        <div className="ml-3">
                            <h3 className="font-semibold">
                                {user.role === 'teacher'
                                    ? 'My Mentoring Group'
                                    : mentorDetails
                                        ? `${mentorDetails.first_name}'s Group`
                                        : 'Mentor Group'
                                }
                            </h3>
                            <p className="text-xs">
                                {allUsers.length} members • {user?.role === 'teacher' ? 'Your Mentoring Group' : 'Your Mentor Group'}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => window.history.back()}
                        className="p-1 rounded-full hover:bg-teal-800 transition-colors"
                    >
                        <IoIosArrowBack className="w-6 h-6" />
                    </button>
                </motion.div>

                {/* Messages area */}
                <motion.div
                    ref={messagesContainerRef}
                    onScroll={handleScroll}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex-1 px-4 overflow-y-auto bg-[#f8f8f8]"
                >
                    {messagesLoading ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => (
                                <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
                            ))}
                        </div>
                    ) : groupedMessages.length > 0 ? (
                        <AnimatePresence>
                            <div>
                                {groupedMessages.map((item) => {
                                    if (item.type === 'date') {
                                        return (
                                            <motion.div
                                                key={item.key}
                                                initial={{ y: 20, opacity: 0 }}
                                                animate={{ y: 0, opacity: 1 }}
                                                className="flex justify-center my-4"
                                            >
                                                <div className="bg-gray-300 text-xs font-medium px-3 py-1 rounded-full shadow-sm">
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
                                                    className={`max-w-xs md:max-w-md p-2 rounded-xl relative shadow-sm ${isCurrentUser
                                                        ? 'bg-gray-200 rounded-br-none'
                                                        : 'bg-white rounded-bl-none border border-gray-200'
                                                        }`}
                                                    style={{
                                                        boxShadow: '0 1px 1px rgba(0,0,0,0.15)'
                                                    }}
                                                >
                                                    {/* Sender info for others' messages */}
                                                    {!isCurrentUser && (
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <img
                                                                src={message.sender_image || getImageSrc(message)}
                                                                alt={message.sender_name}
                                                                className="w-6 h-6 rounded-full object-cover"
                                                                onError={(e) => {
                                                                    e.target.src = getImageSrc(message);
                                                                }}
                                                            />
                                                            <span className="font-medium text-xs text-gray-600">
                                                                {message.sender_name}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {/* Message content */}
                                                    <p className="text-sm whitespace-pre-wrap break-words">
                                                        {message.message_content}
                                                    </p>

                                                    {/* Message timestamp */}
                                                    <div className={`flex justify-end items-center mt-1 ${isCurrentUser ? '' : ''}`}>
                                                        <p className="text-[11px] font-medium">
                                                            {format(new Date(message.created_at), 'h:mm a')}
                                                        </p>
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
                            className="flex flex-col items-center justify-center h-full text-center p-6"
                        >
                            <div className="w-24 h-24 rounded-full bg-teal-100 flex items-center justify-center mb-4">
                                <FaUserFriends className="text-4xl text-teal-600" />
                            </div>
                            <h3 className="text-xl font-medium mb-2 text-gray-800">
                                Welcome to Your Mentor Group
                            </h3>
                            <p className="text-gray-600 max-w-md">
                                {user.role === 'teacher'
                                    ? 'This is your private mentoring group where you can communicate with your students.'
                                    : 'This is your mentor group where you can communicate with your mentor and fellow students.'
                                } Start the conversation by sending a message!
                            </p>
                        </motion.div>
                    )}
                    <div ref={messagesEndRef} />
                </motion.div>

                {/* Message input */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="p-3 border-t border-gray-300 shadow-md"
                >
                    <form onSubmit={sendMessage} className="flex items-center gap-2">
                        <motion.div layout className="flex-1 relative">
                            <input
                                type="text"
                                placeholder="Type your message..."
                                className="w-full p-2 pl-5 border border-gray-400 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition-all placeholder:text-gray-500"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyPress={handleKeyPress}
                                disabled={!currentGroupId}
                            />
                        </motion.div>
                        <motion.button
                            type="submit"
                            disabled={!newMessage.trim() || isSending || !currentGroupId}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={`p-2.5 rounded-full ${newMessage.trim() && !isSending && currentGroupId
                                ? 'bg-teal-700 text-white hover:bg-teal-800'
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
            </div>
        </div>
    );
};

export default MentorGroup;


