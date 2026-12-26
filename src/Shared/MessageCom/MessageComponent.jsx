import { useState, useEffect, useRef, useContext } from "react";
import { AuthContext } from "../../Providers/AuthProviders";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { motion } from "framer-motion";
import { FiSend } from "react-icons/fi";
import { PiCheckBold, PiChecksBold } from "react-icons/pi";
import { format } from "date-fns";
import { X } from "react-feather";
import avatar from "../../assets/Users/default-avatar.jpg"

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

const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [receiverInfo, setReceiverInfo] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const messagesContainerRef = useRef(null);

    // Helper function to safely get display name
    const getDisplayName = (userInfo) => {
        if (!userInfo) return "Recipient";

        const firstName = userInfo.first_name || "";
        const lastName = userInfo.last_name || "";

        const fullName = `${firstName} ${lastName}`.trim();

        return fullName || "Recipient";
    };

    // Generate a unique conversation ID for open discussions
    const generateConversationId = (email1, email2) => {
        const emails = [email1, email2].sort();
        return emails.join('_');
    };

    // Function to convert base64 to data URL for profile images
    const getImageDataUrl = (imageData, mimeType) => {
        if (!imageData || !mimeType) return null;
        return `data:${mimeType};base64,${imageData}`;
    };

    // Focus input field when component opens and when receiver changes
    useEffect(() => {
        const focusInput = () => {
            if (inputRef.current) {
                inputRef.current.focus();
            }
        };

        // Focus immediately
        focusInput();

        // Also focus after a short delay to ensure it works
        const timeoutId = setTimeout(focusInput, 100);

        return () => clearTimeout(timeoutId);
    }, []);

    // Also focus when receiver changes
    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.focus();
        }
    }, [receiverEmail]);

    // Fetch receiver info (name, profile picture, etc.)
    useEffect(() => {
        if (receiverEmail && user?.email && receiverEmail !== user.email) {
            const fetchReceiverInfo = async () => {
                try {
                    const res = await axiosSecure.get(`/users/${receiverEmail}`);
                    setReceiverInfo(res.data);
                } catch (err) {
                    console.error("Error fetching receiver info:", err);
                    // Set fallback receiver info if fetch fails
                    setReceiverInfo({
                        first_name: "Recipient",
                        last_name: "",
                        image_data: null,
                        image_mimetype: null
                    });
                }
            };
            fetchReceiverInfo();
        }
    }, [receiverEmail, user?.email, axiosSecure]);

    // Fetch messages from both counseling and open discussion endpoints
    useEffect(() => {
        if (user?.email && receiverEmail) {
            setIsLoading(true);
            const fetchMessages = async () => {
                try {
                    // Fetch from both endpoints concurrently
                    const [counselingMessages, openDiscussionMessages] = await Promise.all([
                        axiosSecure.get(`/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`),
                        axiosSecure.get(`/open-discussion/${generateConversationId(user.email, receiverEmail)}`)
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

                    // Combine and sort messages by timestamp (oldest to newest)
                    const combinedMessages = [
                        ...counselingWithSource,
                        ...openDiscussionWithSource
                    ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

                    setMessages(combinedMessages);
                } catch (err) {
                    console.error("Error fetching messages:", err);
                } finally {
                    setIsLoading(false);
                }
            };
            fetchMessages();
        }
    }, [user?.email, receiverEmail, counselingId, axiosSecure]);

    // Mark messages as read when they become visible in the viewport
    useEffect(() => {
        if (!user?.email || !receiverEmail || !messages || messages.length === 0) return;

        // Get all unread messages sent to current user
        const unreadMessages = messages.filter(msg =>
            msg.receiver_email === user.email && !msg.is_read
        );

        if (unreadMessages.length > 0) {
            // Immediately mark all visible unread messages as read
            markMessagesAsRead(unreadMessages.map(m => m.id));
        }
    }, [messages, user?.email, receiverEmail]);

    // Mark messages as read when component mounts or when user focuses on the chat
    useEffect(() => {
        if (!user?.email || !receiverEmail || !messages || messages.length === 0) return;

        const handleFocus = () => {
            const unreadMessages = messages.filter(msg =>
                msg.receiver_email === user.email && !msg.is_read
            );

            if (unreadMessages.length > 0) {
                markMessagesAsRead(unreadMessages.map(m => m.id));
            }
        };

        // Mark as read when component mounts
        handleFocus();

        // Mark as read when window gains focus
        window.addEventListener('focus', handleFocus);

        return () => {
            window.removeEventListener('focus', handleFocus);
        };
    }, [messages, user?.email, receiverEmail]);

    // Function to mark messages as read in the database
    const markMessagesAsRead = async (messageIds) => {
        if (!messageIds || messageIds.length === 0) return;

        try {
            await axiosSecure.put("/messages/mark-messages-read", {
                message_ids: messageIds,
                reader_email: user.email
            });

            // Update local messages state to reflect read status
            setMessages(prev => prev.map(msg =>
                messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
            ));

            // Update unread count in parent component if provided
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

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

        // When new messages arrive and user is at bottom, mark them as read immediately
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;

            if (isAtBottom) {
                const unreadMessages = messages.filter(msg =>
                    msg.receiver_email === user.email && !msg.is_read
                );

                if (unreadMessages.length > 0) {
                    markMessagesAsRead(unreadMessages.map(m => m.id));
                }
            }
        }
    }, [messages]);

    // Date and Time related functions
    const convertToBangladeshTime = (utcDate) => {
        return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
    };

    const convertToBangladeshTimeZone = (utcDate) => {
        const date = new Date(utcDate);
        return new Date(date.getTime() + 6 * 60 * 60 * 1000);
    }

    // Group messages by date (Bangladesh time) with proper error handling
    const groupMessagesByDate = () => {
        // Return empty arrays if no messages or messages is undefined
        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return { grouped: [], dateMessageMap: {} };
        }

        const grouped = [];
        let currentDate = null;
        let currentDateId = null;
        const dateMessageMap = {};

        messages.forEach((message) => {
            // Skip invalid messages
            if (!message || !message.created_at) return;

            const dateBD = convertToBangladeshTime(message.created_at);
            const messageDate = dateBD.toDateString();

            if (messageDate !== currentDate) {
                currentDateId = `date-${messageDate}`;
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

    // Enhanced message grouping with optimistic message handling
    const groupMessagesWithOptimistic = () => {
        if (!messages || messages.length === 0) return [];

        const { grouped, dateMessageMap } = groupMessagesByDate();
        return groupConsecutiveMessages(grouped);
    };

    // Format date in Bangladesh time with relative labels (Today, Yesterday)
    const formattedDate = (dateString) => {
        const today = convertToBangladeshTime(new Date());
        const dateBD = convertToBangladeshTime(dateString);

        // Create date-only objects for comparison (ignore time)
        const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const messageDateOnly = new Date(dateBD.getFullYear(), dateBD.getMonth(), dateBD.getDate());

        if (messageDateOnly.getTime() === todayDateOnly.getTime()) {
            return 'Today';
        }

        const yesterdayDateOnly = new Date(todayDateOnly);
        yesterdayDateOnly.setDate(yesterdayDateOnly.getDate() - 1);

        if (messageDateOnly.getTime() === yesterdayDateOnly.getTime()) {
            return 'Yesterday';
        }

        return dateBD.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    // Message sending function - FIXED VERSION
    const handleSendMessage = async () => {
        if (!newMessage.trim() || isSending) return;

        // Store the message temporarily in case we need to revert
        const messageToSend = newMessage.trim();

        try {
            setIsSending(true);
            // Clear input immediately for better UX
            setNewMessage("");

            const messageData = {
                sender_email: user.email,
                receiver_email: receiverEmail,
                message_text: messageToSend,
                counseling_id: counselingId
            };

            const res = await axiosSecure.post("/messages", messageData);

            // Add source property to the new message
            const newMessageWithSource = {
                ...res.data,
                source: 'counseling'
            };

            setMessages(prev => [...prev, newMessageWithSource]);

            // Reset unread count for this conversation
            if (updateUnreadCount) {
                updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
            }
        } catch (err) {
            console.error("Error sending message:", err);
            // Restore the message if sending failed
            setNewMessage(messageToSend);
        } finally {
            setIsSending(false);
            // Use setTimeout to ensure the focus happens after the state updates and re-render
            setTimeout(() => {
                if (inputRef.current) {
                    inputRef.current.focus();
                }
            }, 0);
        }
    };

    // Handle Enter key press for sending messages
    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // Get user initials for fallback avatar
    const getInitials = (name) => {
        if (!name) return "?";
        const names = name.split(' ');
        return names.map(n => n[0]).join('').toUpperCase();
    };

    // Get avatar URL with fallback to UI avatars service
    const getAvatarUrl = (userInfo) => {
        if (userInfo?.image_data && userInfo?.image_mimetype) {
            return getImageDataUrl(userInfo.image_data, userInfo.image_mimetype);
        }
        // Fallback to ui-avatars if no custom image
        const fullName = `${userInfo?.first_name || ""} ${userInfo?.last_name || ""}`.trim() || "User";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=cccccc&color=666666`;
    };

    // Get grouped messages with proper error handling
    const { grouped = [], dateMessageMap = {} } = groupMessagesByDate();

    // Use enhanced message grouping
    const groupedMessages = groupMessagesWithOptimistic();

    return (
        <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
            {/* Header Section */}
            <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
                {/* Left side: User info (avatar and name) */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
                                <img
                                    src={getAvatarUrl(receiverInfo)}
                                    alt={getDisplayName(receiverInfo)}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.src = avatar;
                                    }}
                                />
                            </div>
                            <h3 className="font-semibold">
                                {getDisplayName(receiverInfo)}
                            </h3>
                        </div>
                    </div>
                </div>

                {/* Right side: Close button */}
                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-white p-1 rounded-full hover:bg-[#075E54]"
                    >
                        <X />
                    </button>
                )}
            </div>

            {/* Messages Area */}
            <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30"
            >
                {isLoading ? (
                    // Loading skeleton while messages are being fetched
                    <div className="space-y-3">
                        {/* Date Separator Skeleton */}
                        <div className="flex justify-center pt-4">
                            <div className="px-4 py-2 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
                        </div>
                        {[...Array(5)].map((_, i) => (
                            <div
                                key={i}
                                className={`flex flex-col ${i % 2 === 0 ? "items-start" : "items-end"}`}
                            >
                                <div className="flex justify-start">
                                    <div className="max-w-xs lg:max-w-md p-2 rounded-lg bg-gray-200">
                                        <div className="flex justify-between items-center mb-1">
                                            <div className="h-4 w-36 rounded bg-gray-300 mr-2 animate-pulse"></div>
                                            <div className="h-4 w-24 bg-gray-300 rounded animate-pulse"></div>
                                        </div>
                                        <div className="h-10 w-64 bg-gray-300 rounded mb-1 animate-pulse"></div>
                                        <div className="flex justify-end">
                                            <div className="h-3 w-16 bg-gray-300 rounded animate-pulse"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : groupedMessages && groupedMessages.length === 0 ? (
                    // Empty state when no messages exist
                    <div className="flex flex-col items-center justify-center h-full gap-1">
                        <p className="font-medium">No messages yet</p>
                        <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
                    </div>
                ) : (
                    // Render grouped messages (date separators and messages)
                    groupedMessages.map((item, groupIndex) => {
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
                                            className={`bg-gradient-to-b from-teal-700 to-teal-950 text-white border border-teal-700 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu`}
                                        >
                                            {formattedDate(item.date)}
                                        </div>
                                    </motion.div>
                                </div>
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
                                    className={`flex mb-2 ${isCurrentUser ? 'justify-end' : 'justify-start'} items-start gap-2`}
                                >
                                    {isCurrentUser && <div className="w-8 flex-shrink-0" />}

                                    <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
                                        {item.messages.map((message, messageIndex) => {
                                            const isFromCounseling = message.source === 'counseling';
                                            const isFirstInGroup = messageIndex === 0;
                                            const isLastInGroup = messageIndex === item.messages.length - 1;

                                            // Show timestamp only for the last message in the group
                                            const showTimestamp = isLastInGroup;

                                            return (
                                                <motion.div
                                                    key={`message-${message.id}-${messageIndex}`}
                                                    data-message-id={message.id}
                                                    className={`max-w-xs md:max-w-sm lg:max-w-md mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
                                                >
                                                    <motion.div
                                                        className={`relative rounded-xl p-2 transition-all duration-200 ${isCurrentUser
                                                            ? 'bg-gray-200 bg-opacity-50 border rounded-br-none'
                                                            : 'bg-white rounded-tl-none border'
                                                            }`}
                                                        style={{
                                                            boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
                                                        }}
                                                    >
                                                        {/* Message source indicator and sender name */}
                                                        <div className="flex items-center justify-between gap-2 mb-1">
                                                            <span className="font-medium text-xs text-gray-500">
                                                                {isCurrentUser ? "You" : message.sender_name}
                                                            </span>
                                                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling ? 'bg-blue-200 text-blue-700' : 'bg-green-200 text-green-800'}`}>
                                                                {isFromCounseling ? 'Counseling' : 'Open Discussion'}
                                                            </span>
                                                        </div>

                                                        {/* Message content */}
                                                        <p className="text-sm font-medium whitespace-pre-wrap">{message.message_content || message.message_text}</p>

                                                        {/* Message timestamp and read receipts - only show for last message in group */}
                                                        {showTimestamp && (
                                                            <div className="flex items-center justify-end mt-1 space-x-1">
                                                                <span className="text-[11px] font-medium">
                                                                    {format(new Date(message.created_at), 'h:mm a')}
                                                                </span>
                                                                {/* Read receipt indicators (only for current user's messages) */}
                                                                {isCurrentUser && (
                                                                    <span className="text-sm">
                                                                        {message.is_read ? (
                                                                            <PiChecksBold className="text-[16px] text-green-600" />
                                                                        ) : (
                                                                            <PiCheckBold className="text-gray-500" />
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
                    })
                )}
                {/* Scroll anchor for auto-scrolling to bottom */}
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
                            placeholder="Type a message"
                            className="w-full border border-gray-400 rounded-full py-2 px-5 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-gray-500"
                            autoFocus
                        />
                    </div>
                    <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || isSending}
                        className={`p-2 rounded-full ${newMessage.trim() && !isSending
                            ? 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'text-gray-400 bg-gray-200'
                            }`}
                    >
                        {isSending ? (
                            // Loading spinner when sending
                            <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-b-2 border-teal-700" />
                        ) : (
                            <FiSend className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>
        </div >
    );
};

export default MessageComponent;









// import { useState, useEffect, useRef, useContext } from "react";
// import { AuthContext } from "../../Providers/AuthProviders";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { motion } from "framer-motion";
// import { FiSend } from "react-icons/fi";
// import { PiCheckBold, PiChecksBold } from "react-icons/pi";
// import { format } from "date-fns";
// import { X } from "react-feather";
// import avatar from "../../assets/Users/default-avatar.jpg"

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
//                     sender_email: currentGroup[0].sender_email
//                 });
//                 currentGroup = [];
//             }
//             grouped.push(message);
//         } else {
//             const isSameSender = currentGroup.length > 0 &&
//                 currentGroup[currentGroup.length - 1].sender_email === message.sender_email;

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
//                     sender_email: currentGroup[0].sender_email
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
//             sender_email: currentGroup[0].sender_email
//         });
//     }

//     return grouped;
// };

// const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [isLoading, setIsLoading] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [receiverInfo, setReceiverInfo] = useState(null);
//     const messagesEndRef = useRef(null);
//     const inputRef = useRef(null);
//     const messagesContainerRef = useRef(null);

//     // Helper function to safely get display name
//     const getDisplayName = (userInfo) => {
//         if (!userInfo) return "Recipient";

//         const firstName = userInfo.first_name || "";
//         const lastName = userInfo.last_name || "";

//         const fullName = `${firstName} ${lastName}`.trim();

//         return fullName || "Recipient";
//     };

//     // Generate a unique conversation ID for open discussions
//     const generateConversationId = (email1, email2) => {
//         const emails = [email1, email2].sort();
//         return emails.join('_');
//     };

//     // Function to convert base64 to data URL for profile images
//     const getImageDataUrl = (imageData, mimeType) => {
//         if (!imageData || !mimeType) return null;
//         return `data:${mimeType};base64,${imageData}`;
//     };

//     // Focus input field when component opens and when receiver changes
//     useEffect(() => {
//         const focusInput = () => {
//             if (inputRef.current) {
//                 inputRef.current.focus();
//             }
//         };

//         // Focus immediately
//         focusInput();

//         // Also focus after a short delay to ensure it works
//         const timeoutId = setTimeout(focusInput, 100);

//         return () => clearTimeout(timeoutId);
//     }, []);

//     // Also focus when receiver changes
//     useEffect(() => {
//         if (inputRef.current) {
//             inputRef.current.focus();
//         }
//     }, [receiverEmail]);

//     // Fetch receiver info (name, profile picture, etc.)
//     useEffect(() => {
//         if (receiverEmail && user?.email && receiverEmail !== user.email) {
//             const fetchReceiverInfo = async () => {
//                 try {
//                     const res = await axiosSecure.get(`/users/${receiverEmail}`);
//                     setReceiverInfo(res.data);
//                 } catch (err) {
//                     console.error("Error fetching receiver info:", err);
//                     // Set fallback receiver info if fetch fails
//                     setReceiverInfo({
//                         first_name: "Recipient",
//                         last_name: "",
//                         image_data: null,
//                         image_mimetype: null
//                     });
//                 }
//             };
//             fetchReceiverInfo();
//         }
//     }, [receiverEmail, user?.email, axiosSecure]);

//     // Fetch messages from both counseling and open discussion endpoints
//     useEffect(() => {
//         if (user?.email && receiverEmail) {
//             setIsLoading(true);
//             const fetchMessages = async () => {
//                 try {
//                     // Fetch from both endpoints concurrently
//                     const [counselingMessages, openDiscussionMessages] = await Promise.all([
//                         axiosSecure.get(`/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`),
//                         axiosSecure.get(`/open-discussion/${generateConversationId(user.email, receiverEmail)}`)
//                     ]);

//                     // Add source property to identify where each message came from
//                     const counselingWithSource = counselingMessages.data.map(msg => ({
//                         ...msg,
//                         source: 'counseling'
//                     }));

//                     const openDiscussionWithSource = openDiscussionMessages.data.map(msg => ({
//                         ...msg,
//                         source: 'open_discussion'
//                     }));

//                     // Combine and sort messages by timestamp (oldest to newest)
//                     const combinedMessages = [
//                         ...counselingWithSource,
//                         ...openDiscussionWithSource
//                     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//                     setMessages(combinedMessages);
//                 } catch (err) {
//                     console.error("Error fetching messages:", err);
//                 } finally {
//                     setIsLoading(false);
//                 }
//             };
//             fetchMessages();
//         }
//     }, [user?.email, receiverEmail, counselingId, axiosSecure]);

//     // Mark messages as read when they become visible in the viewport
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || !messages || messages.length === 0) return;

//         // Get all unread messages sent to current user
//         const unreadMessages = messages.filter(msg =>
//             msg.receiver_email === user.email && !msg.is_read
//         );

//         if (unreadMessages.length > 0) {
//             // Immediately mark all visible unread messages as read
//             markMessagesAsRead(unreadMessages.map(m => m.id));
//         }
//     }, [messages, user?.email, receiverEmail]);

//     // Mark messages as read when component mounts or when user focuses on the chat
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || !messages || messages.length === 0) return;

//         const handleFocus = () => {
//             const unreadMessages = messages.filter(msg =>
//                 msg.receiver_email === user.email && !msg.is_read
//             );

//             if (unreadMessages.length > 0) {
//                 markMessagesAsRead(unreadMessages.map(m => m.id));
//             }
//         };

//         // Mark as read when component mounts
//         handleFocus();

//         // Mark as read when window gains focus
//         window.addEventListener('focus', handleFocus);

//         return () => {
//             window.removeEventListener('focus', handleFocus);
//         };
//     }, [messages, user?.email, receiverEmail]);

//     // Function to mark messages as read in the database
//     const markMessagesAsRead = async (messageIds) => {
//         if (!messageIds || messageIds.length === 0) return;

//         try {
//             await axiosSecure.put("/messages/mark-messages-read", {
//                 message_ids: messageIds,
//                 reader_email: user.email
//             });

//             // Update local messages state to reflect read status
//             setMessages(prev => prev.map(msg =>
//                 messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
//             ));

//             // Update unread count in parent component if provided
//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, prevCount => {
//                     const newCount = prevCount - messageIds.length;
//                     return newCount >= 0 ? newCount : 0;
//                 });
//             }
//         } catch (err) {
//             console.error("Error marking messages as read:", err);
//         }
//     };

//     // Auto-scroll to bottom when new messages arrive
//     useEffect(() => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

//         // When new messages arrive and user is at bottom, mark them as read immediately
//         if (messagesContainerRef.current) {
//             const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
//             const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;

//             if (isAtBottom) {
//                 const unreadMessages = messages.filter(msg =>
//                     msg.receiver_email === user.email && !msg.is_read
//                 );

//                 if (unreadMessages.length > 0) {
//                     markMessagesAsRead(unreadMessages.map(m => m.id));
//                 }
//             }
//         }
//     }, [messages]);

//     // Date and Time related functions
//     const convertToBangladeshTime = (utcDate) => {
//         return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
//     };

//     const convertToBangladeshTimeZone = (utcDate) => {
//         const date = new Date(utcDate);
//         return new Date(date.getTime() + 6 * 60 * 60 * 1000);
//     }

//     // Group messages by date (Bangladesh time) with proper error handling
//     const groupMessagesByDate = () => {
//         // Return empty arrays if no messages or messages is undefined
//         if (!messages || !Array.isArray(messages) || messages.length === 0) {
//             return { grouped: [], dateMessageMap: {} };
//         }

//         const grouped = [];
//         let currentDate = null;
//         let currentDateId = null;
//         const dateMessageMap = {};

//         messages.forEach((message) => {
//             // Skip invalid messages
//             if (!message || !message.created_at) return;

//             const dateBD = convertToBangladeshTime(message.created_at);
//             const messageDate = dateBD.toDateString();

//             if (messageDate !== currentDate) {
//                 currentDateId = `date-${messageDate}`;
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

//     // Enhanced message grouping with optimistic message handling
//     const groupMessagesWithOptimistic = () => {
//         if (!messages || messages.length === 0) return [];

//         const { grouped, dateMessageMap } = groupMessagesByDate();
//         return groupConsecutiveMessages(grouped);
//     };

//     // Format date in Bangladesh time with relative labels (Today, Yesterday)
//     const formattedDate = (dateString) => {
//         const today = convertToBangladeshTime(new Date());
//         const dateBD = convertToBangladeshTime(dateString);

//         // Create date-only objects for comparison (ignore time)
//         const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
//         const messageDateOnly = new Date(dateBD.getFullYear(), dateBD.getMonth(), dateBD.getDate());

//         if (messageDateOnly.getTime() === todayDateOnly.getTime()) {
//             return 'Today';
//         }

//         const yesterdayDateOnly = new Date(todayDateOnly);
//         yesterdayDateOnly.setDate(yesterdayDateOnly.getDate() - 1);

//         if (messageDateOnly.getTime() === yesterdayDateOnly.getTime()) {
//             return 'Yesterday';
//         }

//         return dateBD.toLocaleDateString('en-US', {
//             month: 'short',
//             day: 'numeric',
//             year: 'numeric'
//         });
//     };

//     // Message sending function
//     const handleSendMessage = async () => {
//         if (!newMessage.trim() || isSending) return;

//         try {
//             setIsSending(true);
//             const messageData = {
//                 sender_email: user.email,
//                 receiver_email: receiverEmail,
//                 message_text: newMessage,
//                 counseling_id: counselingId
//             };

//             const res = await axiosSecure.post("/messages", messageData);

//             // Add source property to the new message
//             const newMessageWithSource = {
//                 ...res.data,
//                 source: 'counseling'
//             };

//             setMessages(prev => [...prev, newMessageWithSource]);
//             setNewMessage("");

//             // Reset unread count for this conversation
//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
//             }
//         } catch (err) {
//             console.error("Error sending message:", err);
//         } finally {
//             setIsSending(false);
//             // Use setTimeout to ensure the focus happens after the state updates and re-render
//             setTimeout(() => {
//                 if (inputRef.current) {
//                     inputRef.current.focus();
//                 }
//             }, 0);
//         }
//     };

//     // Handle Enter key press for sending messages
//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             handleSendMessage();
//         }
//     };

//     // Get user initials for fallback avatar
//     const getInitials = (name) => {
//         if (!name) return "?";
//         const names = name.split(' ');
//         return names.map(n => n[0]).join('').toUpperCase();
//     };

//     // Get avatar URL with fallback to UI avatars service
//     const getAvatarUrl = (userInfo) => {
//         if (userInfo?.image_data && userInfo?.image_mimetype) {
//             return getImageDataUrl(userInfo.image_data, userInfo.image_mimetype);
//         }
//         // Fallback to ui-avatars if no custom image
//         const fullName = `${userInfo?.first_name || ""} ${userInfo?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=cccccc&color=666666`;
//     };

//     // Get grouped messages with proper error handling
//     const { grouped = [], dateMessageMap = {} } = groupMessagesByDate();

//     // Use enhanced message grouping
//     const groupedMessages = groupMessagesWithOptimistic();

//     return (
//         <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
//             {/* Header Section */}
//             <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
//                 {/* Left side: User info (avatar and name) */}
//                 <div className="flex items-center gap-2">
//                     <div className="flex items-center gap-2">
//                         <div className="flex items-center gap-2">
//                             <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
//                                 <img
//                                     src={getAvatarUrl(receiverInfo)}
//                                     alt={getDisplayName(receiverInfo)}
//                                     className="w-full h-full object-cover"
//                                     onError={(e) => {
//                                         e.target.src = avatar;
//                                     }}
//                                 />
//                             </div>
//                             <h3 className="font-semibold">
//                                 {getDisplayName(receiverInfo)}
//                             </h3>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Right side: Close button */}
//                 {onClose && (
//                     <button
//                         onClick={onClose}
//                         className="text-white p-1 rounded-full hover:bg-[#075E54]"
//                     >
//                         <X />
//                     </button>
//                 )}
//             </div>

//             {/* Messages Area */}
//             <div
//                 ref={messagesContainerRef}
//                 className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30"
//             >
//                 {isLoading ? (
//                     // Loading skeleton while messages are being fetched
//                     <div className="space-y-3">
//                         {/* Date Separator Skeleton */}
//                         <div className="flex justify-center pt-4">
//                             <div className="px-4 py-2 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
//                         </div>
//                         {[...Array(5)].map((_, i) => (
//                             <div
//                                 key={i}
//                                 className={`flex flex-col ${i % 2 === 0 ? "items-start" : "items-end"}`}
//                             >
//                                 <div className="flex justify-start">
//                                     <div className="max-w-xs lg:max-w-md p-2 rounded-lg bg-gray-200">
//                                         <div className="flex justify-between items-center mb-1">
//                                             <div className="h-4 w-36 rounded bg-gray-300 mr-2 animate-pulse"></div>
//                                             <div className="h-4 w-24 bg-gray-300 rounded animate-pulse"></div>
//                                         </div>
//                                         <div className="h-10 w-64 bg-gray-300 rounded mb-1 animate-pulse"></div>
//                                         <div className="flex justify-end">
//                                             <div className="h-3 w-16 bg-gray-300 rounded animate-pulse"></div>
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         ))}
//                     </div>
//                 ) : groupedMessages && groupedMessages.length === 0 ? (
//                     // Empty state when no messages exist
//                     <div className="flex flex-col items-center justify-center h-full gap-1">
//                         <p className="font-medium">No messages yet</p>
//                         <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
//                     </div>
//                 ) : (
//                     // Render grouped messages (date separators and messages)
//                     groupedMessages.map((item, groupIndex) => {
//                         if (item.type === 'date') {
//                             return (
//                                 <div
//                                     key={`date-${item.id}-${groupIndex}`}
//                                     className="w-[8.4rem] mx-auto flex justify-center my-4"
//                                 >
//                                     <motion.div
//                                         initial={{ y: 20, opacity: 0 }}
//                                         animate={{ y: 0, opacity: 1 }}
//                                         transition={{ delay: 0.05 }}
//                                     >
//                                         <div
//                                             className={`bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300`}
//                                         >
//                                             {formattedDate(item.date)}
//                                         </div>
//                                     </motion.div>
//                                 </div>
//                             );
//                         } else if (item.type === 'message-group') {
//                             const isCurrentUser = item.sender_email === user.email;
//                             const showAvatar = !isCurrentUser;

//                             return (
//                                 <motion.div
//                                     key={`message-group-${groupIndex}-${item.sender_id}`}
//                                     initial={{ y: 20, opacity: 0 }}
//                                     animate={{ y: 0, opacity: 1 }}
//                                     transition={{ delay: 0.05 }}
//                                     className={`flex mb-2 ${isCurrentUser ? 'justify-end' : 'justify-start'} items-start gap-2`}
//                                 >
//                                     {isCurrentUser && <div className="w-8 flex-shrink-0" />}

//                                     <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
//                                         {item.messages.map((message, messageIndex) => {
//                                             const isFromCounseling = message.source === 'counseling';
//                                             const isFirstInGroup = messageIndex === 0;
//                                             const isLastInGroup = messageIndex === item.messages.length - 1;

//                                             // Show timestamp only for the last message in the group
//                                             const showTimestamp = isLastInGroup;

//                                             return (
//                                                 <motion.div
//                                                     key={`message-${message.id}-${messageIndex}`}
//                                                     data-message-id={message.id}
//                                                     className={`max-w-xs md:max-w-sm lg:max-w-md mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                 >
//                                                     <motion.div
//                                                         className={`relative rounded-xl p-2 transition-all duration-200 ${isCurrentUser
//                                                             ? 'bg-gray-200 bg-opacity-50 border rounded-br-none'
//                                                             : 'bg-white rounded-tl-none border'
//                                                             }`}
//                                                         style={{
//                                                             boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
//                                                         }}
//                                                     >
//                                                         {/* Message source indicator and sender name */}
//                                                         <div className="flex items-center justify-between gap-2 mb-1">
//                                                             <span className="font-medium text-xs text-gray-500">
//                                                                 {isCurrentUser ? "You" : message.sender_name}
//                                                             </span>
//                                                             <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling ? 'bg-blue-200 text-blue-700' : 'bg-green-200 text-green-800'}`}>
//                                                                 {isFromCounseling ? 'Counseling' : 'Open Discussion'}
//                                                             </span>
//                                                         </div>

//                                                         {/* Message content */}
//                                                         <p className="text-sm font-medium whitespace-pre-wrap">{message.message_content || message.message_text}</p>

//                                                         {/* Message timestamp and read receipts - only show for last message in group */}
//                                                         {showTimestamp && (
//                                                             <div className="flex items-center justify-end mt-1 space-x-1">
//                                                                 <span className="text-[11px] font-medium">
//                                                                     {format(new Date(message.created_at), 'h:mm a')}
//                                                                 </span>
//                                                                 {/* Read receipt indicators (only for current user's messages) */}
//                                                                 {isCurrentUser && (
//                                                                     <span className="text-sm">
//                                                                         {message.is_read ? (
//                                                                             <PiChecksBold className="text-[16px] text-green-600" />
//                                                                         ) : (
//                                                                             <PiCheckBold className="text-gray-500" />
//                                                                         )}
//                                                                     </span>
//                                                                 )}
//                                                             </div>
//                                                         )}
//                                                     </motion.div>
//                                                 </motion.div>
//                                             );
//                                         })}
//                                     </div>
//                                 </motion.div>
//                             );
//                         }
//                         return null;
//                     })
//                 )}
//                 {/* Scroll anchor for auto-scrolling to bottom */}
//                 <div ref={messagesEndRef} />
//             </div>

//             {/* Input Area */}
//             <div className="bg-gray-100 p-3 border-t border-gray-300">
//                 <div className="flex items-center space-x-2">
//                     <div className="flex-1 relative">
//                         <input
//                             ref={inputRef}
//                             type="text"
//                             value={newMessage}
//                             onChange={(e) => setNewMessage(e.target.value)}
//                             onKeyPress={handleKeyPress}
//                             placeholder="Type a message"
//                             className="w-full border border-gray-400 rounded-full py-2 px-5 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-gray-500"
//                             disabled={isSending}
//                             autoFocus
//                         />
//                     </div>
//                     <button
//                         onClick={handleSendMessage}
//                         disabled={!newMessage.trim() || isSending}
//                         className={`p-2 rounded-full ${newMessage.trim() && !isSending
//                             ? 'bg-teal-700 text-white hover:bg-teal-800'
//                             : 'text-gray-400 bg-gray-200'
//                             }`}
//                     >
//                         {isSending ? (
//                             // Loading spinner when sending
//                             <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-b-2 border-teal-700" />
//                         ) : (
//                             <FiSend className="h-5 w-5" />
//                         )}
//                     </button>
//                 </div>
//             </div>
//         </div >
//     );
// };

// export default MessageComponent;







// // 🔴🔴 Final Code (Don't Remove)
// import { useState, useEffect, useRef, useContext } from "react";
// import { AuthContext } from "../../Providers/AuthProviders";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { motion } from "framer-motion";
// import { FiSend } from "react-icons/fi";
// import { PiCheckBold, PiChecksBold } from "react-icons/pi";
// import { format } from "date-fns";
// import { X } from "react-feather";
// import avatar from "../../assets/Users/default-avatar.jpg"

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
//                     sender_email: currentGroup[0].sender_email
//                 });
//                 currentGroup = [];
//             }
//             grouped.push(message);
//         } else {
//             const isSameSender = currentGroup.length > 0 &&
//                 currentGroup[currentGroup.length - 1].sender_email === message.sender_email;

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
//                     sender_email: currentGroup[0].sender_email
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
//             sender_email: currentGroup[0].sender_email
//         });
//     }

//     return grouped;
// };

// const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [isLoading, setIsLoading] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [isInputFocused, setIsInputFocused] = useState(false);
//     const [receiverInfo, setReceiverInfo] = useState(null);
//     const [hoveredDate, setHoveredDate] = useState(null);
//     const messagesEndRef = useRef(null);
//     const inputRef = useRef(null);
//     const messagesContainerRef = useRef(null);

//     // Helper function to safely get display name
//     const getDisplayName = (userInfo) => {
//         if (!userInfo) return "Recipient";

//         const firstName = userInfo.first_name || "";
//         const lastName = userInfo.last_name || "";

//         const fullName = `${firstName} ${lastName}`.trim();

//         return fullName || "Recipient";
//     };

//     // Generate a unique conversation ID for open discussions
//     const generateConversationId = (email1, email2) => {
//         const emails = [email1, email2].sort();
//         return emails.join('_');
//     };

//     // Function to convert base64 to data URL for profile images
//     const getImageDataUrl = (imageData, mimeType) => {
//         if (!imageData || !mimeType) return null;
//         return `data:${mimeType};base64,${imageData}`;
//     };

//     // Fetch receiver info (name, profile picture, etc.)
//     useEffect(() => {
//         if (receiverEmail && user?.email && receiverEmail !== user.email) {
//             const fetchReceiverInfo = async () => {
//                 try {
//                     const res = await axiosSecure.get(`/users/${receiverEmail}`);
//                     setReceiverInfo(res.data);
//                 } catch (err) {
//                     console.error("Error fetching receiver info:", err);
//                     // Set fallback receiver info if fetch fails
//                     setReceiverInfo({
//                         first_name: "Recipient",
//                         last_name: "",
//                         image_data: null,
//                         image_mimetype: null
//                     });
//                 }
//             };
//             fetchReceiverInfo();
//         }
//     }, [receiverEmail, user?.email, axiosSecure]);

//     // Fetch messages from both counseling and open discussion endpoints
//     useEffect(() => {
//         if (user?.email && receiverEmail) {
//             setIsLoading(true);
//             const fetchMessages = async () => {
//                 try {
//                     // Fetch from both endpoints concurrently
//                     const [counselingMessages, openDiscussionMessages] = await Promise.all([
//                         axiosSecure.get(`/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`),
//                         axiosSecure.get(`/open-discussion/${generateConversationId(user.email, receiverEmail)}`)
//                     ]);

//                     // Add source property to identify where each message came from
//                     const counselingWithSource = counselingMessages.data.map(msg => ({
//                         ...msg,
//                         source: 'counseling'
//                     }));

//                     const openDiscussionWithSource = openDiscussionMessages.data.map(msg => ({
//                         ...msg,
//                         source: 'open_discussion'
//                     }));

//                     // Combine and sort messages by timestamp (oldest to newest)
//                     const combinedMessages = [
//                         ...counselingWithSource,
//                         ...openDiscussionWithSource
//                     ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

//                     setMessages(combinedMessages);
//                 } catch (err) {
//                     console.error("Error fetching messages:", err);
//                 } finally {
//                     setIsLoading(false);
//                 }
//             };
//             fetchMessages();
//         }
//     }, [user?.email, receiverEmail, counselingId, axiosSecure]);

//     // Mark messages as read when they become visible in the viewport
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || !messages || messages.length === 0) return;

//         // Get all unread messages sent to current user
//         const unreadMessages = messages.filter(msg =>
//             msg.receiver_email === user.email && !msg.is_read
//         );

//         if (unreadMessages.length > 0) {
//             // Immediately mark all visible unread messages as read
//             markMessagesAsRead(unreadMessages.map(m => m.id));
//         }
//     }, [messages, user?.email, receiverEmail]);

//     // Mark messages as read when component mounts or when user focuses on the chat
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || !messages || messages.length === 0) return;

//         const handleFocus = () => {
//             const unreadMessages = messages.filter(msg =>
//                 msg.receiver_email === user.email && !msg.is_read
//             );

//             if (unreadMessages.length > 0) {
//                 markMessagesAsRead(unreadMessages.map(m => m.id));
//             }
//         };

//         // Mark as read when component mounts
//         handleFocus();

//         // Mark as read when window gains focus
//         window.addEventListener('focus', handleFocus);

//         return () => {
//             window.removeEventListener('focus', handleFocus);
//         };
//     }, [messages, user?.email, receiverEmail]);

//     // Function to mark messages as read in the database
//     const markMessagesAsRead = async (messageIds) => {
//         if (!messageIds || messageIds.length === 0) return;

//         try {
//             await axiosSecure.put("/messages/mark-messages-read", {
//                 message_ids: messageIds,
//                 reader_email: user.email
//             });

//             // Update local messages state to reflect read status
//             setMessages(prev => prev.map(msg =>
//                 messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
//             ));

//             // Update unread count in parent component if provided
//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, prevCount => {
//                     const newCount = prevCount - messageIds.length;
//                     return newCount >= 0 ? newCount : 0;
//                 });
//             }
//         } catch (err) {
//             console.error("Error marking messages as read:", err);
//         }
//     };

//     // Auto-scroll to bottom when new messages arrive
//     useEffect(() => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

//         // When new messages arrive and user is at bottom, mark them as read immediately
//         if (messagesContainerRef.current) {
//             const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
//             const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;

//             if (isAtBottom) {
//                 const unreadMessages = messages.filter(msg =>
//                     msg.receiver_email === user.email && !msg.is_read
//                 );

//                 if (unreadMessages.length > 0) {
//                     markMessagesAsRead(unreadMessages.map(m => m.id));
//                 }
//             }
//         }
//     }, [messages]);

//     // Date and Time related functions
//     const convertToBangladeshTime = (utcDate) => {
//         return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
//     };

//     const convertToBangladeshTimeZone = (utcDate) => {
//         const date = new Date(utcDate);
//         return new Date(date.getTime() + 6 * 60 * 60 * 1000);
//     }

//     // Group messages by date (Bangladesh time) with proper error handling
//     const groupMessagesByDate = () => {
//         // Return empty arrays if no messages or messages is undefined
//         if (!messages || !Array.isArray(messages) || messages.length === 0) {
//             return { grouped: [], dateMessageMap: {} };
//         }

//         const grouped = [];
//         let currentDate = null;
//         let currentDateId = null;
//         const dateMessageMap = {};

//         messages.forEach((message) => {
//             // Skip invalid messages
//             if (!message || !message.created_at) return;

//             const dateBD = convertToBangladeshTime(message.created_at);
//             const messageDate = dateBD.toDateString();

//             if (messageDate !== currentDate) {
//                 currentDateId = `date-${messageDate}`;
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

//     // Enhanced message grouping with optimistic message handling
//     const groupMessagesWithOptimistic = () => {
//         if (!messages || messages.length === 0) return [];

//         const { grouped, dateMessageMap } = groupMessagesByDate();
//         return groupConsecutiveMessages(grouped);
//     };

//     // Format date in Bangladesh time with relative labels (Today, Yesterday)
//     const formattedDate = (dateString) => {
//         const today = convertToBangladeshTime(new Date());
//         const dateBD = convertToBangladeshTime(dateString);

//         // Create date-only objects for comparison (ignore time)
//         const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
//         const messageDateOnly = new Date(dateBD.getFullYear(), dateBD.getMonth(), dateBD.getDate());

//         if (messageDateOnly.getTime() === todayDateOnly.getTime()) {
//             return 'Today';
//         }

//         const yesterdayDateOnly = new Date(todayDateOnly);
//         yesterdayDateOnly.setDate(yesterdayDateOnly.getDate() - 1);

//         if (messageDateOnly.getTime() === yesterdayDateOnly.getTime()) {
//             return 'Yesterday';
//         }

//         return dateBD.toLocaleDateString('en-US', {
//             month: 'short',
//             day: 'numeric',
//             year: 'numeric'
//         });
//     };

//     // Message sending function
//     const handleSendMessage = async () => {
//         if (!newMessage.trim() || isSending) return;

//         try {
//             setIsSending(true);
//             const messageData = {
//                 sender_email: user.email,
//                 receiver_email: receiverEmail,
//                 message_text: newMessage,
//                 counseling_id: counselingId
//             };

//             const res = await axiosSecure.post("/messages", messageData);

//             // Add source property to the new message
//             const newMessageWithSource = {
//                 ...res.data,
//                 source: 'counseling'
//             };

//             setMessages(prev => [...prev, newMessageWithSource]);
//             setNewMessage("");
//             inputRef.current.focus();

//             // Reset unread count for this conversation
//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
//             }
//         } catch (err) {
//             console.error("Error sending message:", err);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     // Handle Enter key press for sending messages
//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             handleSendMessage();
//         }
//     };

//     // Input focus handlers for better UX
//     const handleInputFocus = () => {
//         setIsInputFocused(true);
//     };

//     const handleInputBlur = () => {
//         setIsInputFocused(false);
//     };

//     // Get user initials for fallback avatar
//     const getInitials = (name) => {
//         if (!name) return "?";
//         const names = name.split(' ');
//         return names.map(n => n[0]).join('').toUpperCase();
//     };

//     // Get avatar URL with fallback to UI avatars service
//     const getAvatarUrl = (userInfo) => {
//         if (userInfo?.image_data && userInfo?.image_mimetype) {
//             return getImageDataUrl(userInfo.image_data, userInfo.image_mimetype);
//         }
//         // Fallback to ui-avatars if no custom image
//         const fullName = `${userInfo?.first_name || ""} ${userInfo?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=cccccc&color=666666`;
//     };

//     // Get grouped messages with proper error handling
//     const { grouped = [], dateMessageMap = {} } = groupMessagesByDate();

//     // Use enhanced message grouping
//     const groupedMessages = groupMessagesWithOptimistic();

//     return (
//         <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
//             {/* Header Section */}
//             <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
//                 {/* Left side: User info (avatar and name) */}
//                 <div className="flex items-center gap-2">
//                     <div className="flex items-center gap-2">
//                         <div className="flex items-center gap-2">
//                             <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
//                                 <img
//                                     src={getAvatarUrl(receiverInfo)}
//                                     alt={getDisplayName(receiverInfo)}
//                                     className="w-full h-full object-cover"
//                                     onError={(e) => {
//                                         e.target.src = avatar;
//                                     }}
//                                 />
//                             </div>
//                             <h3 className="font-semibold">
//                                 {getDisplayName(receiverInfo)}
//                             </h3>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Right side: Close button */}
//                 {onClose && (
//                     <button
//                         onClick={onClose}
//                         className="text-white p-1 rounded-full hover:bg-[#075E54]"
//                     >
//                         <X />
//                     </button>
//                 )}
//             </div>

//             {/* Messages Area */}
//             <div
//                 ref={messagesContainerRef}
//                 className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30"
//             >
//                 {isLoading ? (
//                     // Loading skeleton while messages are being fetched
//                     <div className="space-y-3">
//                         {/* Date Separator Skeleton */}
//                         <div className="flex justify-center pt-4">
//                             <div className="px-4 py-2 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
//                         </div>
//                         {[...Array(5)].map((_, i) => (
//                             <div
//                                 key={i}
//                                 className={`flex flex-col ${i % 2 === 0 ? "items-start" : "items-end"}`}
//                             >
//                                 <div className="flex justify-start">
//                                     <div className="max-w-xs lg:max-w-md p-2 rounded-lg bg-gray-200">
//                                         <div className="flex justify-between items-center mb-1">
//                                             <div className="h-4 w-36 rounded bg-gray-300 mr-2 animate-pulse"></div>
//                                             <div className="h-4 w-24 bg-gray-300 rounded animate-pulse"></div>
//                                         </div>
//                                         <div className="h-10 w-64 bg-gray-300 rounded mb-1 animate-pulse"></div>
//                                         <div className="flex justify-end">
//                                             <div className="h-3 w-16 bg-gray-300 rounded animate-pulse"></div>
//                                         </div>
//                                     </div>
//                                 </div>
//                             </div>
//                         ))}
//                     </div>
//                 ) : groupedMessages && groupedMessages.length === 0 ? (
//                     // Empty state when no messages exist
//                     <div className="flex flex-col items-center justify-center h-full gap-1">
//                         <p className="font-medium">No messages yet</p>
//                         <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
//                     </div>
//                 ) : (
//                     // Render grouped messages (date separators and messages)
//                     groupedMessages.map((item, groupIndex) => {
//                         if (item.type === 'date') {
//                             return (
//                                 <div
//                                     key={`date-${item.id}-${groupIndex}`}
//                                     className="w-[8.4rem] mx-auto flex justify-center my-4"
//                                     onMouseEnter={() => setHoveredDate(item.id)}
//                                     onMouseLeave={() => setHoveredDate(null)}
//                                 >
//                                     <motion.div
//                                         initial={{ y: 20, opacity: 0 }}
//                                         animate={{ y: 0, opacity: 1 }}
//                                         transition={{ delay: 0.05 }}
//                                     // whileHover={{ scale: 1.1 }}
//                                     >
//                                         <div
//                                             className={`bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300`}
//                                             style={hoveredDate === item.id
//                                                 ? { boxShadow: hoveredDate ? '0 2px 6px rgba(0,0,0,0.50)' : 'none' }
//                                                 : {}
//                                             }
//                                         >
//                                             {formattedDate(item.date)}
//                                         </div>
//                                     </motion.div>
//                                 </div>
//                             );
//                         } else if (item.type === 'message-group') {
//                             const isCurrentUser = item.sender_email === user.email;
//                             const showAvatar = !isCurrentUser;

//                             return (
//                                 <motion.div
//                                     key={`message-group-${groupIndex}-${item.sender_id}`}
//                                     initial={{ y: 20, opacity: 0 }}
//                                     animate={{ y: 0, opacity: 1 }}
//                                     transition={{ delay: 0.05 }}
//                                     className={`flex mb-2 ${isCurrentUser ? 'justify-end' : 'justify-start'} items-start gap-2`}
//                                 >
//                                     {/* {showAvatar && (
//                                         <div className="flex flex-col items-center gap-1 flex-shrink-0">
//                                             <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
//                                                 <img
//                                                     src={getAvatarUrl({
//                                                         first_name: item.sender_name,
//                                                         image_data: null,
//                                                         image_mimetype: null
//                                                     })}
//                                                     alt={item.sender_name}
//                                                     className="w-full h-full object-cover"
//                                                     onError={(e) => {
//                                                         e.target.src = avatar;
//                                                     }}
//                                                 />
//                                             </div>
//                                         </div>
//                                     )} */}

//                                     {isCurrentUser && <div className="w-8 flex-shrink-0" />}

//                                     <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} flex-1`}>
//                                         {item.messages.map((message, messageIndex) => {
//                                             const isFromCounseling = message.source === 'counseling';
//                                             const isHovered = hoveredDate === message.dateGroupId;
//                                             const isFirstInGroup = messageIndex === 0;
//                                             const isLastInGroup = messageIndex === item.messages.length - 1;

//                                             // Show timestamp only for the last message in the group
//                                             const showTimestamp = isLastInGroup;

//                                             return (
//                                                 <motion.div
//                                                     key={`message-${message.id}-${messageIndex}`}
//                                                     data-message-id={message.id}
//                                                     className={`max-w-xs md:max-w-sm lg:max-w-md mb-1 ${isCurrentUser ? 'ml-auto' : ''}`}
//                                                 >
//                                                     <motion.div
//                                                         className={`relative rounded-xl p-2 transition-all duration-200 ${isCurrentUser
//                                                             ? 'bg-gray-200 bg-opacity-50 border rounded-br-none'
//                                                             : 'bg-white rounded-tl-none border'
//                                                             }`}
//                                                         style={{
//                                                             boxShadow: isHovered
//                                                                 ? '0 2px 6px rgba(0,0,0,0.50)'
//                                                                 : '0 1px 1px rgba(0,0,0,0.25)'
//                                                         }}
//                                                     >
//                                                         {/* Message source indicator and sender name */}
//                                                         <div className="flex items-center justify-between gap-2 mb-1">
//                                                             {/* {!isCurrentUser && isFirstInGroup && (
//                                                                 <span className="font-medium text-xs text-gray-500">
//                                                                     {message.sender_name || receiverInfo?.first_name || "Sender"}
//                                                                 </span>
//                                                             )}
//                                                             {isCurrentUser && isFirstInGroup && (
//                                                                 <span className="font-medium text-xs text-gray-500">
//                                                                     You
//                                                                 </span>
//                                                             )} */}
//                                                             <span className="font-medium text-xs text-gray-500">
//                                                                 {isCurrentUser ? "You" : message.sender_name}
//                                                             </span>
//                                                             <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling ? 'bg-blue-200 text-blue-700' : 'bg-green-200 text-green-800'}`}>
//                                                                 {isFromCounseling ? 'Counseling' : 'Open Discussion'}
//                                                             </span>
//                                                         </div>

//                                                         {/* Message content */}
//                                                         <p className="text-sm font-medium whitespace-pre-wrap">{message.message_content || message.message_text}</p>

//                                                         {/* Message timestamp and read receipts - only show for last message in group */}
//                                                         {showTimestamp && (
//                                                             <div className="flex items-center justify-end mt-1 space-x-1">
//                                                                 <span className="text-[11px] font-medium">
//                                                                     {format(new Date(message.created_at), 'h:mm a')}
//                                                                 </span>
//                                                                 {/* Read receipt indicators (only for current user's messages) */}
//                                                                 {isCurrentUser && (
//                                                                     <span className="text-sm">
//                                                                         {message.is_read ? (
//                                                                             <PiChecksBold className="text-[16px] text-green-600" />
//                                                                         ) : (
//                                                                             <PiCheckBold className="text-gray-500" />
//                                                                         )}
//                                                                     </span>
//                                                                 )}
//                                                             </div>
//                                                         )}
//                                                     </motion.div>
//                                                 </motion.div>
//                                             );
//                                         })}
//                                     </div>
//                                 </motion.div>
//                             );
//                         }
//                         return null;
//                     })
//                 )}
//                 {/* Scroll anchor for auto-scrolling to bottom */}
//                 <div ref={messagesEndRef} />
//             </div>

//             {/* Input Area */}
//             <div className="bg-gray-100 p-3 border-t border-gray-300">
//                 <div className="flex items-center space-x-2">
//                     <div className="flex-1 relative">
//                         <input
//                             ref={inputRef}
//                             type="text"
//                             value={newMessage}
//                             onChange={(e) => setNewMessage(e.target.value)}
//                             onKeyPress={handleKeyPress}
//                             onFocus={handleInputFocus}
//                             onBlur={handleInputBlur}
//                             placeholder={!isInputFocused && !newMessage ? "Type a message" : ""}
//                             className="w-full border border-gray-400 rounded-full py-2 px-5 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600 placeholder:text-gray-500"
//                             disabled={isSending}
//                         />
//                     </div>
//                     <button
//                         onClick={handleSendMessage}
//                         disabled={!newMessage.trim() || isSending}
//                         className={`p-2 rounded-full ${newMessage.trim() && !isSending
//                             ? 'bg-teal-700 text-white hover:bg-teal-800'
//                             : 'text-gray-400 bg-gray-200'
//                             }`}
//                     >
//                         {isSending ? (
//                             // Loading spinner when sending
//                             <div className="h-5 w-5 animate-spin rounded-full border-t-2 border-b-2 border-teal-700" />
//                         ) : (
//                             <FiSend className="h-5 w-5" />
//                         )}
//                     </button>
//                 </div>
//             </div>
//         </div >
//     );
// };

// export default MessageComponent;
