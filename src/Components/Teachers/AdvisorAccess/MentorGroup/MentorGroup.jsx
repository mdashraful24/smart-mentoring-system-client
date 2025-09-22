import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import MessageSkeleton from '../../../ComComponents/OpenDiscussion/MessageSkeleton';
import { Helmet } from 'react-helmet-async';
import { FaUserFriends } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { IoIosSend } from 'react-icons/io';
import { MdKeyboardArrowLeft } from 'react-icons/md';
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
    const [optimisticMessages, setOptimisticMessages] = useState([]);
    const [sendNotice, setSendNotice] = useState(null);
    const [hasShownNoMentorToast, setHasShownNoMentorToast] = useState(false);

    // Skeleton loading state - Always show skeleton first when component opens
    const [showSkeleton, setShowSkeleton] = useState(true);
    const [hasDataLoaded, setHasDataLoaded] = useState(false);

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

            const mentorId = user.role === 'teacher' ? user.user_id : user.mentor_id;

            // Check if student has no mentor assigned
            if (!mentorId) {
                if (!hasShownNoMentorToast) {
                    toast.error('No mentor assigned');
                    setHasShownNoMentorToast(true);
                }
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

    // Fetch group members
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['mentor-group-members', user?.user_id, currentGroupId],
        queryFn: async () => {
            if (!user || !currentGroupId) return [];

            try {
                let users = [];

                if (user.role === 'teacher') {
                    const res = await axiosSecure.get(`/mentor-student/${user.user_id}`);
                    users = res.data;
                    users.push(user);
                } else if (user.role === 'student' && user.mentor_id) {
                    const res = await axiosSecure.get(`/mentor-student/${user.mentor_id}`);
                    users = res.data;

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

    // Fetch group messages
    const { data: messages = [], isLoading: messagesLoading } = useQuery({
        queryKey: ['mentor-group-messages', currentGroupId],
        queryFn: async () => {
            if (!currentGroupId) return [];

            try {
                const res = await axiosSecure.get(`/mentor-group-messages/${currentGroupId}`);

                // Merge server messages with existing optimistic messages
                setOptimisticMessages(prev =>
                    prev.map(optMsg => {
                        const realMsg = res.data.find(msg => msg.id === optMsg.id);
                        return realMsg ? { ...realMsg, isOptimistic: false, sending: false } : optMsg;
                    })
                );

                return res.data;
            } catch (error) {
                console.error("Error fetching group messages:", error);
                return [];
            }
        },
        refetchInterval: currentGroupId ? 3000 : false,
        enabled: !!currentGroupId
    });

    // Effect to control skeleton display - Always show skeleton first, then hide after data loads
    useEffect(() => {
        // If data has finished loading for the first time and we haven't marked it as loaded yet
        if ((!groupLoading && !messagesLoading) && !hasDataLoaded) {
            // Set a minimum display time for skeleton
            const timer = setTimeout(() => {
                setShowSkeleton(false);
                setHasDataLoaded(true);
            }, 600);

            return () => clearTimeout(timer);
        }
    }, [groupLoading, messagesLoading, hasDataLoaded]);

    // Reset skeleton when component mounts (when user opens it)
    useEffect(() => {
        // Always show skeleton when component first opens
        setShowSkeleton(true);
        setHasDataLoaded(false);

        // Cleanup when component unmounts
        return () => {
            setShowSkeleton(false);
            setHasDataLoaded(false);
        };
    }, []); // Empty dependency array = runs only on mount/unmount

    // Send message
    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !user || isSending || !currentGroupId) return;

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
            group_id: currentGroupId,
            created_at: new Date().toISOString(),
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
                group_id: currentGroupId
            };

            const res = await axiosSecure.post('/mentor-group-messages', messageData);

            // Replace optimistic message with real message
            setOptimisticMessages(prev =>
                prev.map(msg =>
                    msg.id === tempId
                        ? { ...res.data, isOptimistic: false, sending: false }
                        : msg
                )
            );

            setSendNotice("Message sent!");
            setTimeout(() => setSendNotice(null), 1200);

            queryClient.invalidateQueries(['mentor-group-messages', currentGroupId]);
        } catch (error) {
            console.error("Error sending message:", error);
            toast.error('Failed to send message');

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

    // Combine real and optimistic messages without duplicates
    const allMessages = [
        ...messages.map(msg => ({ ...msg, isOptimistic: false })),
        ...optimisticMessages.filter(optMsg => !messages.some(msg => msg.id === optMsg.id))
    ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    const groupedMessages = groupMessagesByDate(allMessages);

    // Auto-scroll
    useEffect(() => {
        if (isAutoScrollEnabled && messagesContainerRef.current && allMessages.length > 0) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
    }, [allMessages, isAutoScrollEnabled]);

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

    // Check if user is a student without a mentor
    const isStudentWithoutMentor = user?.role === 'student' && !user.mentor_id;

    // Show skeleton loading first when component opens, regardless of data loading state
    if (showSkeleton) {
        return (
            <div className="md:pt-3 md:px-3">
                <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
                <div className="flex flex-col h-screen md:h-[calc(97vh)] max-w-4xl mx-auto customized-shadow md:rounded-lg overflow-hidden">
                    <div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center">
                            <div className="w-10 h-10 rounded-full bg-gray-300 animate-pulse"></div>
                            <div className="ml-3">
                                <div className="h-4 w-40 bg-gray-300 rounded animate-pulse mb-2"></div>
                                <div className="h-3 w-32 bg-gray-400 rounded animate-pulse"></div>
                            </div>
                        </div>
                        <div className="w-8 h-8 bg-gray-300 rounded-full animate-pulse"></div>
                    </div>
                    <div className="flex-1 px-3 overflow-y-auto bg-[#f8f8f8]">
                        {[...Array(3)].map((_, i) => (
                            <MessageSkeleton key={i} isIncoming={i % 2 === 0} />
                        ))}
                    </div>
                    <div className="p-3 border-t border-gray-300 shadow-inner">
                        <div className="flex items-center gap-2">
                            <div className="flex-1 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                            <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Show no mentor assigned message (only after skeleton has been shown)
    if (isStudentWithoutMentor) {
        return (
            <div className="pt-3 lg:pt-5 px-3">
                <Helmet><title>Mentor Group | Smart Mentoring System</title></Helmet>
                <div className="flex flex-col h-screen md:h-[calc(97vh)] max-w-4xl mx-auto customized-shadow rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                        <div className="flex items-center">
                            <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-white font-bold">
                                <FaUserFriends className="text-2xl text-teal-700" />
                            </div>
                            <div className="ml-3">
                                <h3 className="font-semibold">Mentor Group</h3>
                                <p className="text-xs">No Mentor Assigned</p>
                            </div>
                        </div>
                        <button
                            onClick={() => window.history.back()}
                            className="p-0.5 rounded-full hover:bg-teal-800 transition-colors"
                        >
                            <MdKeyboardArrowLeft className="text-3xl" />
                        </button>
                    </div>
                    <div className="flex-1 flex items-center justify-center bg-[#f8f8f8] p-6">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center"
                        >
                            <div className="w-24 h-24 mx-auto bg-gray-200 rounded-full flex items-center justify-center mb-4">
                                <FaUserFriends className="text-4xl" />
                            </div>
                            <h3 className="text-lg md:text-xl font-medium mb-2">No Mentor Assigned</h3>
                            <p className="text-gray-700 max-w-md">
                                You don't have a mentor assigned yet. Please contact your administrator
                                or wait until a mentor is assigned to you to access the mentor group.
                            </p>
                        </motion.div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className='md:pt-3 md:px-3'>
            <Helmet>
                <title>Mentor Group | Smart Mentoring System</title>
            </Helmet>

            {/* Show send popup */}
            <div className='hidden lg:block'>
                {sendNotice && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="fixed top-8 left-1/2 transform -translate-x-1/2 bg-teal-700 text-sm text-white p-2 rounded shadow-lg z-50"
                    >
                        {sendNotice}
                    </motion.div>
                )}
            </div>

            <div className="flex flex-col h-screen md:h-[calc(97vh)] max-w-4xl mx-auto customized-shadow md:rounded-lg overflow-hidden">
                {/* Group header */}
                <motion.div className="p-3 bg-gradient-to-b from-teal-800 to-gray-950 text-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                    <div className="flex items-center">
                        <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-white font-bold">
                                <FaUserFriends className="text-2xl text-teal-700" />
                            </div>
                            {/* <span className="absolute -bottom-1 -right-1 bg-green-600 rounded-full w-5 h-5 flex items-center justify-center">
                                <span className="text-xs text-white font-bold">
                                    {allUsers.length > 9 ? '9+' : allUsers.length}
                                </span>
                            </span> */}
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
                                {user?.role === 'teacher' && (<span> {allUsers.length} members • </span>)}
                                {user?.role === 'teacher' ? 'Your Mentoring Group' : 'Your Mentor Group'}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => window.history.back()}
                        className="p-0.5 rounded-full hover:bg-teal-800 transition-colors"
                    >
                        <MdKeyboardArrowLeft className="text-3xl" />
                    </button>
                </motion.div>

                {/* Messages area */}
                <motion.div
                    ref={messagesContainerRef}
                    onScroll={handleScroll}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }} // Smooth transition after skeleton
                    className="flex-1 px-3 overflow-y-auto bg-[#f8f8f8]"
                >
                    {messagesLoading && allMessages.length === 0 ? (
                        // Show loading state if messages are still loading after skeleton
                        <div className="space-y-4">
                            {[...Array(3)].map((_, i) => (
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
                                                className="flex justify-center my-5"
                                            >
                                                <div className="bg-green-200 text-xs font-semibold px-3 py-1 rounded-full customized-shadow">
                                                    {item.date}
                                                </div>
                                            </motion.div>
                                        );
                                    } else {
                                        const message = item;
                                        const isCurrentUser = message.sender_email === user.email;
                                        const isOptimistic = message.isOptimistic;

                                        return (
                                            <motion.div
                                                key={isOptimistic ? `opt-${message.id}` : `msg-${message.id}`}
                                                initial={{ y: 20, opacity: 0 }}
                                                animate={{ y: 0, opacity: isOptimistic ? 0.8 : 1 }}
                                                transition={{ delay: 0.05 }}
                                                className={`mb-4 flex ${isCurrentUser ? 'justify-end' : 'justify-start'} items-end gap-2`}
                                            >
                                                {/* Show avatar for incoming messages on the left */}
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
                                                    className={`max-w-72 md:max-w-md lg:max-w-lg p-2 rounded-lg relative shadow-sm ${isCurrentUser
                                                        ? isOptimistic ? 'bg-gray-300 rounded-br-none' : 'bg-gray-200 rounded-br-none'
                                                        : isOptimistic ? 'bg-gray-100 rounded-bl-none border border-gray-200' : 'bg-white rounded-bl-none border border-gray-200'
                                                        } ${message.failed ? 'border border-red-300' : ''}`}
                                                    style={{ boxShadow: '0 1px 1px rgba(0,0,0,0.25)' }}
                                                >
                                                    {/* Show sender name for incoming messages inside the bubble */}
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

                                                    <div className="flex justify-end items-center mt-1">
                                                        <p className="text-[11px] font-medium">
                                                            {format(new Date(message.created_at), 'h:mm a')}
                                                            {message.sending && ' (sending...)'}
                                                        </p>
                                                    </div>
                                                </motion.div>

                                                {/* Show avatar for current user on the right */}
                                                {/* {isCurrentUser && (
                                                        <img
                                                            src={message.sender_image || getImageSrc(message)}
                                                            alt={message.sender_name}
                                                            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                                            onError={(e) => {
                                                                e.target.src = getImageSrc(message);
                                                            }}
                                                        />
                                                    )} */}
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
                            transition={{ duration: 0.3 }}
                            className="flex flex-col items-center justify-center h-full text-center p-6"
                        >
                            <div className="w-16 h-16 md:w-24 md:h-24 rounded-full bg-teal-100 flex items-center justify-center mb-4">
                                <FaUserFriends className="text-4xl text-teal-600" />
                            </div>
                            <h3 className="text-lg md:text-xl font-medium mb-2">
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
                    transition={{ duration: 0.3 }}
                    className="p-3 border-t border-gray-300 shadow-inner"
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
