import { useState, useEffect, useRef } from "react";
import useAuth from "../Hooks/useAuth";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import { motion } from "framer-motion";
import { FiSend } from "react-icons/fi";
import { PiCheckBold, PiChecksBold } from "react-icons/pi";
import { MdKeyboardArrowLeft } from "react-icons/md";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const CounsellingMessage = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [newMessage, setNewMessage] = useState("");
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [hoveredDate, setHoveredDate] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Fetch receiver info with react-query
    const { data: receiverInfo = {
        first_name: "Recipient",
        last_name: "",
        image_url: null
    }, isLoading: isLoadingReceiver } = useQuery({
        queryKey: ['receiverInfo', receiverEmail],
        queryFn: async () => {
            try {
                const res = await axiosSecure.get(`/users/${receiverEmail}`);
                return res.data;
            } catch (err) {
                console.error("Error fetching receiver info:", err);
                return {
                    first_name: "Recipient",
                    last_name: "",
                    image_url: null
                };
            }
        },
        enabled: !!receiverEmail && !!user?.email && receiverEmail !== user.email
    });

    // Fetch messages with useQuery
    const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
        queryKey: ['messages', user?.email, receiverEmail, counselingId],
        queryFn: async () => {
            const url = `/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`;
            const res = await axiosSecure.get(url);
            return res.data;
        },
        enabled: !!user?.email && !!receiverEmail,
        refetchInterval: 30000,
    });

    // Mark messages as read when they become visible
    useEffect(() => {
        if (!user?.email || !receiverEmail || messages.length === 0) return;

        const isInViewport = (element) => {
            if (!element) return false;
            const rect = element.getBoundingClientRect();
            return (
                rect.top >= 0 &&
                rect.left >= 0 &&
                rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
                rect.right <= (window.innerWidth || document.documentElement.clientWidth)
            );
        };

        const markVisibleMessagesAsRead = () => {
            const unreadMessages = messages.filter(msg =>
                msg.receiver_email === user.email && !msg.is_read
            );

            const visibleUnreadMessages = unreadMessages.filter(msg => {
                const element = document.querySelector(`[data-message-id="${msg.id}"]`);
                return element && isInViewport(element);
            });

            if (visibleUnreadMessages.length > 0) {
                markMessagesAsRead(visibleUnreadMessages.map(m => m.id));
            }
        };

        markVisibleMessagesAsRead();
        window.addEventListener('scroll', markVisibleMessagesAsRead);
        return () => window.removeEventListener('scroll', markVisibleMessagesAsRead);
    }, [messages, user?.email, receiverEmail]);

    const markMessagesAsRead = async (messageIds) => {
        try {
            await axiosSecure.put("/messages/mark-messages-read", {
                message_ids: messageIds,
                reader_email: user.email
            });

            queryClient.invalidateQueries(['messages', user?.email, receiverEmail, counselingId]);

            if (updateUnreadCount) {
                updateUnreadCount(`${receiverEmail}_${counselingId}`, prevCount => {
                    const newCount = prevCount - messageIds.length;
                    return newCount >= 0 ? newCount : 0;
                });
            }
        } catch (err) {
            console.error("Error marking messages as read:", err);
        }
    };

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Message sending mutation
    const sendMessageMutation = useMutation({
        mutationFn: async (messageData) => {
            // Add minimal delay to ensure spinner visibility
            const [res] = await Promise.all([
                axiosSecure.post("/messages", messageData),
                new Promise(resolve => setTimeout(resolve, 300)) // 300ms minimum delay
            ]);
            return res.data;
        },
        onMutate: async (newMessage) => {
            // Optimistic update
            await queryClient.cancelQueries(['messages', user?.email, receiverEmail, counselingId]);

            const previousMessages = queryClient.getQueryData(['messages', user?.email, receiverEmail, counselingId]);

            queryClient.setQueryData(
                ['messages', user?.email, receiverEmail, counselingId],
                (oldData) => [...(oldData || []), {
                    ...newMessage,
                    id: Date.now().toString(), // temporary ID
                    created_at: new Date().toISOString(),
                    is_read: false
                }]
            );

            return { previousMessages };
        },
        onError: (err, newMessage, context) => {
            console.error("Error sending message:", err);
            queryClient.setQueryData(
                ['messages', user?.email, receiverEmail, counselingId],
                context.previousMessages
            );
        },
        onSettled: () => {
            queryClient.invalidateQueries(['messages', user?.email, receiverEmail, counselingId]);
        }
    });

    // Check if two dates are the same day
    const isSameDate = (date1, date2) => {
        if (!date1 || !date2) return false;
        const d1 = new Date(date1);
        const d2 = new Date(date2);
        return (
            d1.getFullYear() === d2.getFullYear() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getDate() === d2.getDate()
        );
    };

    // Group messages by date
    const groupMessagesByDate = () => {
        if (!messages.length) return [];

        const grouped = [];
        let currentDate = null;

        messages.forEach((message) => {
            const messageDate = new Date(message.created_at).toDateString();

            if (messageDate !== currentDate) {
                grouped.push({
                    type: 'date',
                    date: message.created_at,
                    id: `date-${messageDate}`
                });
                currentDate = messageDate;
            }

            grouped.push({
                ...message,
                type: 'message'
            });
        });

        return grouped;
    };

    // Format date
    const formattedDate = (dateString) => {
        const today = new Date();
        const date = new Date(dateString);

        // Create date-only objects for comparison
        const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const messageDateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

        if (messageDateOnly.getTime() === todayDateOnly.getTime()) {
            return 'Today';
        }

        const yesterdayDateOnly = new Date(todayDateOnly);
        yesterdayDateOnly.setDate(yesterdayDateOnly.getDate() - 1);

        if (messageDateOnly.getTime() === yesterdayDateOnly.getTime()) {
            return 'Yesterday';
        }

        return date.toLocaleDateString('en-US', {
            month: 'numeric',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || sendMessageMutation.isLoading) return;

        const messageData = {
            sender_email: user.email,
            receiver_email: receiverEmail,
            message_text: newMessage,
            counseling_id: counselingId
        };

        // Clear input immediately
        setNewMessage("");
        // Focus the input again
        inputRef.current?.focus();

        // Then send the message
        sendMessageMutation.mutate(messageData);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleInputFocus = () => {
        setIsInputFocused(true);
    };

    const handleInputBlur = () => {
        setIsInputFocused(false);
    };

    const getInitials = (name) => {
        if (!name) return "?";
        const names = name.split(' ');
        return names.map(n => n[0]).join('').toUpperCase();
    };

    const groupedMessages = groupMessagesByDate();

    return (
        <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
                {/* Left side: User img and name with loading state */}
                <div className="flex items-center gap-2">
                    {isLoadingReceiver ? (
                        <>
                            <div className="w-8 h-8 rounded-full bg-gray-300 animate-pulse"></div>
                            <div className="h-4 w-24 bg-gray-300 rounded animate-pulse"></div>
                        </>
                    ) : (
                        <>
                            <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
                                {receiverInfo?.image_url ? (
                                    <img
                                        src={receiverInfo.image_url}
                                        alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-gray-400 flex items-center justify-center">
                                        <span className="text-white font-semibold">
                                            {getInitials(receiverInfo?.first_name)}
                                        </span>
                                    </div>
                                )}
                            </div>
                            <h3 className="font-semibold">
                                {`${receiverInfo.first_name} ${receiverInfo.last_name}`}
                            </h3>
                        </>
                    )}
                </div>

                {/* Right side: Close button */}
                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-white p-1 rounded-full hover:bg-[#075E54]"
                    >
                        <MdKeyboardArrowLeft className="text-2xl" />
                    </button>
                )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30">
                {isLoadingMessages ? (
                    <div className="space-y-3">
                        {/* Date Separator Skeleton */}
                        <div className="flex justify-center py-4">
                            <div className="px-4 py-1 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
                        </div>
                        {[...Array(6)].map((_, i) => (
                            <div
                                key={i}
                                className={`flex flex-col ${i % 2 === 0 ? "items-start" : "items-end"}`}
                            >
                                <div className="flex items-start space-x-2 max-w-xs">
                                    <div
                                        className={`rounded-lg p-3 ${i % 2 === 0 ? "bg-gray-200" : "bg-[#DCF8C6]"
                                            } animate-pulse w-40 h-12`}
                                    ></div>
                                </div>
                                <div
                                    className={`mt-1 h-3 w-16 rounded-full bg-gray-300 animate-pulse ${i % 2 === 0 ? "ml-0" : "mr-0"}`}
                                ></div>
                            </div>
                        ))}
                    </div>
                ) : groupedMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-1">
                        <p className="font-medium">No messages yet</p>
                        <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
                    </div>
                ) : (
                    groupedMessages.map((item) => {
                        if (item.type === 'date') {
                            return (
                                <div
                                    key={item.id}
                                    className="w-20 self-stretch mx-auto text-center my-4"
                                    onMouseEnter={() => setHoveredDate(item.date)}
                                    onMouseLeave={() => setHoveredDate(null)}
                                >
                                    <motion.div
                                        whileHover={{ scale: 1.05 }}
                                    >
                                        <div className={`bg-[#008069] text-teal-900 text-xs font-semibold px-2 py-0.5 rounded-full transition-all duration-200 ${hoveredDate && isSameDate(hoveredDate, item.date)
                                            ? 'bg-opacity-20'
                                            : 'bg-opacity-20'
                                            }`}>
                                            {formattedDate(item.date)}
                                        </div>
                                    </motion.div>
                                </div>
                            );
                        }

                        const message = item;
                        const isHovered = hoveredDate && isSameDate(hoveredDate, message.created_at);

                        return (
                            <div
                                key={message.id}
                                data-message-id={message.id}
                                className={`flex mb-4 ${message.sender_email === user.email ? 'justify-end' : 'justify-start'} ${isHovered ? 'opacity-100' : 'opacity-90 hover:opacity-100'
                                    } transition-opacity duration-200`}
                            >
                                <motion.div
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.05 }}
                                    className={`flex space-x-2 max-w-xs md:max-w-md ${message.sender_email === user.email ? 'flex-row-reverse' : ''}`}>
                                    <motion.div
                                        // whileHover={{ scale: 1.02 }}
                                        className={`relative rounded-xl p-2 border ${message.sender_email === user.email
                                            ? 'bg-[#DCF8C6] rounded-tr-none'
                                            : 'bg-gray-100 rounded-tl-none'
                                            } ${isHovered ? 'bg-gray-200 ring-2 ring-[#008069] ring-opacity-50' : ''
                                            }`}
                                        style={{
                                            boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
                                        }}
                                    >
                                        <p className={`text-sm font-medium whitespace-pre-wrap ${isHovered ? '' : ''}`}>
                                            {message.message_text}
                                        </p>
                                        <div className={`flex items-center justify-end mt-1 space-x-1 ${isHovered ? '' : ''}`}>
                                            <span className="text-[11px] font-medium">
                                                {format(new Date(message.created_at), 'h:mm a')}
                                            </span>
                                            {message.sender_email === user.email && (
                                                <span className="text-sm">
                                                    {message.is_read ? (
                                                        <PiChecksBold className={`text-[16px] ${isHovered ? 'text-blue-600' : 'text-blue-600'}`} />
                                                    ) : (
                                                        <PiCheckBold className={`${isHovered ? 'text-blue-600' : 'text-gray-600'}`} />
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </motion.div>
                                </motion.div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-gray-100 p-3 border-t border-gray-300">
                <div className="flex items-center space-x-2">
                    <div className="flex-1 relative">
                        <input
                            ref={inputRef}
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyPress={handleKeyPress}
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                            placeholder={!isInputFocused && !newMessage ? "Type a message" : ""}
                            className="w-full border border-gray-300 rounded-full py-2 px-4 pr-12 bg-white focus:outline-none focus:ring-1 focus:ring-[#008069]"
                            disabled={sendMessageMutation.isLoading}
                        />
                    </div>
                    <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || sendMessageMutation.isLoading}
                        className={`p-2 rounded-full transition-colors ${(newMessage.trim() && !sendMessageMutation.isLoading)
                            ? 'bg-[#008069] text-white hover:bg-[#075E54]'
                            : 'text-gray-400 bg-gray-200'
                            }`}
                    >
                        {sendMessageMutation.isLoading ? (
                            <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-b-2 border-teal-700" />
                        ) : (
                            <FiSend className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CounsellingMessage;
