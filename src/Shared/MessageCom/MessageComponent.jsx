import { useState, useEffect, useRef, useContext } from "react";
import { AuthContext } from "../../Providers/AuthProviders";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { motion } from "framer-motion";
import { FiSend } from "react-icons/fi";
import { PiCheckBold, PiChecksBold } from "react-icons/pi";
import { MdKeyboardArrowLeft } from "react-icons/md";
import { format } from "date-fns";

const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [receiverInfo, setReceiverInfo] = useState(null);
    const [hoveredDate, setHoveredDate] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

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

        // Function to check if element is in viewport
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

        // Mark visible unread messages as read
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

        // Initial check when messages load
        markVisibleMessagesAsRead();

        // Add scroll event listener for dynamic marking
        window.addEventListener('scroll', markVisibleMessagesAsRead);
        return () => window.removeEventListener('scroll', markVisibleMessagesAsRead);
    }, [messages, user?.email, receiverEmail]);

    // Function to mark messages as read in the database
    const markMessagesAsRead = async (messageIds) => {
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
            month: 'long',
            day: 'numeric',
            year: 'numeric'
        });
    };

    // Message sending function
    const handleSendMessage = async () => {
        if (!newMessage.trim() || isSending) return;

        try {
            setIsSending(true);
            const messageData = {
                sender_email: user.email,
                receiver_email: receiverEmail,
                message_text: newMessage,
                counseling_id: counselingId
            };

            const res = await axiosSecure.post("/messages", messageData);

            // Add source property to the new message
            const newMessageWithSource = {
                ...res.data,
                source: 'counseling'
            };

            setMessages(prev => [...prev, newMessageWithSource]);
            setNewMessage("");
            inputRef.current.focus();

            // Reset unread count for this conversation
            if (updateUnreadCount) {
                updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
            }
        } catch (err) {
            console.error("Error sending message:", err);
        } finally {
            setIsSending(false);
        }
    };

    // Handle Enter key press for sending messages
    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // Input focus handlers for better UX
    const handleInputFocus = () => {
        setIsInputFocused(true);
    };

    const handleInputBlur = () => {
        setIsInputFocused(false);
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

    return (
        <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
            {/* Header Section */}
            <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
                {/* Left side: User info (avatar and name) */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
                            <img
                                src={getAvatarUrl(receiverInfo)}
                                alt={receiverInfo ? `${receiverInfo.first_name} ${receiverInfo.last_name}` : "Recipient"}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=User&background=0D8ABC&color=fff`;
                                }}
                            />
                        </div>
                        <h3 className="font-semibold">
                            {receiverInfo
                                ? `${receiverInfo.first_name} ${receiverInfo.last_name}`
                                : "Recipient"}
                        </h3>
                    </div>
                </div>

                {/* Right side: Close button */}
                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-white rounded-full hover:bg-[#075E54]"
                    >
                        <MdKeyboardArrowLeft className="text-3xl" />
                    </button>
                )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30">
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
                ) : grouped.length === 0 ? (
                    // Empty state when no messages exist
                    <div className="flex flex-col items-center justify-center h-full gap-1">
                        <p className="font-medium">No messages yet</p>
                        <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
                    </div>
                ) : (
                    // Render grouped messages (date separators and messages)
                    grouped.map((item) => {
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
                                    // whileHover={{ scale: 1.1 }}
                                    >
                                        <div
                                            className={`bg-gray-300 bg-opacity-70 text-xs font-semibold px-2 py-1 rounded-full transition-all duration-200 cursor-context-menu border border-gray-300`}
                                            style={hoveredDate === item.id
                                                ? { boxShadow: hoveredDate ? '0 2px 6px rgba(0,0,0,0.50)' : 'none' }
                                                : {}
                                            }
                                        >
                                            {formattedDate(item.date)}
                                        </div>
                                    </motion.div>
                                </div>
                            );
                        }

                        const message = item;
                        const isCurrentUser = message.sender_email === user.email;
                        const isFromCounseling = message.source === 'counseling';
                        const isHovered = hoveredDate === message.dateGroupId;

                        return (
                            <div
                                key={message.id}
                                data-message-id={message.id}
                                className={`flex mb-4 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                            >
                                <motion.div
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.05 }}
                                    className={`flex max-w-xs md:max-w-sm lg:max-w-md ${isCurrentUser ? 'flex-row-reverse' : ''}`}>

                                    {/* Message bubble with animations */}
                                    <motion.div
                                        className={`relative rounded-xl p-2 transition-all duration-200 ${message.sender_email === user.email
                                            ? 'bg-gray-300 bg-opacity-50 rounded-tr-none'
                                            : 'bg-white rounded-tl-none border'
                                            }`}
                                        style={{
                                            boxShadow: isHovered
                                                ? '0 2px 6px rgba(0,0,0,0.50)'
                                                : '0 1px 1px rgba(0,0,0,0.25)'
                                        }}
                                    >
                                        {/* Message source indicator and sender name */}
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            {!isCurrentUser && (
                                                <span className="font-medium text-xs text-gray-700">
                                                    {message.sender_name || receiverInfo?.first_name || "Sender"}
                                                </span>
                                            )}
                                            {isCurrentUser && (
                                                <span className="font-medium text-xs text-gray-700">
                                                    You
                                                </span>
                                            )}
                                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling ? 'bg-blue-200 text-blue-700' : 'bg-green-200 text-green-800'}`}>
                                                {isFromCounseling ? 'CCounseling' : 'Open Discussion'}
                                            </span>
                                        </div>

                                        {/* Message content */}
                                        <p className="text-sm font-medium whitespace-pre-wrap">{message.message_content || message.message_text}</p>

                                        {/* Message timestamp and read receipts */}
                                        <div className="flex items-center justify-end mt-1 space-x-1">
                                            <span className="text-[11px] font-medium">
                                                {format(new Date(message.created_at), 'h:mm a')}
                                            </span>
                                            {/* Read receipt indicators (only for current user's messages) */}
                                            {isCurrentUser && (
                                                <span className="text-sm">
                                                    {message.is_read ? (
                                                        <PiChecksBold className="text-[16px] text-blue-600" />
                                                    ) : (
                                                        <PiCheckBold className="text-gray-500" />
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
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                            placeholder={!isInputFocused && !newMessage ? "Type a message" : ""}
                            className="w-full border border-gray-400 rounded-full py-2 px-5 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
                            disabled={isSending}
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








// // 🔴 Without hover date
// import { useState, useEffect, useRef, useContext } from "react";
// import { AuthContext } from "../../Providers/AuthProviders";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { motion } from "framer-motion";
// import { FiSend } from "react-icons/fi";
// import { PiCheckBold, PiChecksBold } from "react-icons/pi";
// import { MdKeyboardArrowLeft } from "react-icons/md";
// import { format } from "date-fns";

// const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [isLoading, setIsLoading] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [isInputFocused, setIsInputFocused] = useState(false);
//     const [receiverInfo, setReceiverInfo] = useState(null);
//     const messagesEndRef = useRef(null);
//     const inputRef = useRef(null);

//     const generateConversationId = (email1, email2) => {
//         const emails = [email1, email2].sort();
//         return emails.join('_');
//     };

//     // Function to convert base64 to data URL
//     const getImageDataUrl = (imageData, mimeType) => {
//         if (!imageData || !mimeType) return null;
//         return `data:${mimeType};base64,${imageData}`;
//     };

//     // Fetch receiver info
//     useEffect(() => {
//         if (receiverEmail && user?.email && receiverEmail !== user.email) {
//             const fetchReceiverInfo = async () => {
//                 try {
//                     const res = await axiosSecure.get(`/users/${receiverEmail}`);
//                     setReceiverInfo(res.data);
//                 } catch (err) {
//                     console.error("Error fetching receiver info:", err);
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

//     // Fetch messages with messages & counseling_id filter
//     useEffect(() => {
//         if (user?.email && receiverEmail) {
//             setIsLoading(true);
//             const fetchMessages = async () => {
//                 try {
//                     // Fetch from both endpoints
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

//                     // Combine and sort messages by timestamp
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

//     // Mark messages as read when they become visible
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || messages.length === 0) return;

//         // Function to check if element is in viewport
//         const isInViewport = (element) => {
//             if (!element) return false;
//             const rect = element.getBoundingClientRect();
//             return (
//                 rect.top >= 0 &&
//                 rect.left >= 0 &&
//                 rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
//                 rect.right <= (window.innerWidth || document.documentElement.clientWidth)
//             );
//         };

//         // Mark visible unread messages as read
//         const markVisibleMessagesAsRead = () => {
//             const unreadMessages = messages.filter(msg =>
//                 msg.receiver_email === user.email && !msg.is_read
//             );

//             const visibleUnreadMessages = unreadMessages.filter(msg => {
//                 const element = document.querySelector(`[data-message-id="${msg.id}"]`);
//                 return element && isInViewport(element);
//             });

//             if (visibleUnreadMessages.length > 0) {
//                 markMessagesAsRead(visibleUnreadMessages.map(m => m.id));
//             }
//         };

//         // Initial check
//         markVisibleMessagesAsRead();

//         // Add scroll event listener
//         window.addEventListener('scroll', markVisibleMessagesAsRead);
//         return () => window.removeEventListener('scroll', markVisibleMessagesAsRead);
//     }, [messages, user?.email, receiverEmail]);

//     const markMessagesAsRead = async (messageIds) => {
//         try {
//             await axiosSecure.put("/messages/mark-messages-read", {
//                 message_ids: messageIds,
//                 reader_email: user.email
//             });

//             setMessages(prev => prev.map(msg =>
//                 messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
//             ));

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

//     // Auto-scroll to bottom
//     useEffect(() => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//     }, [messages]);

//     // Date and Time related functions
//     const convertToBangladeshTime = (utcDate) => {
//         return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
//     };

//     const convertToBangladeshTimeZone = (utcDate) => {
//         const date = new Date(utcDate);
//         return new Date(date.getTime() + 6 * 60 * 60 * 1000);
//     }

//     // Group messages by date (Bangladesh time)
//     const groupMessagesByDate = () => {
//         if (!messages.length) return [];

//         const grouped = [];
//         let currentDate = null;

//         messages.forEach((message) => {
//             const dateBD = convertToBangladeshTime(message.created_at);
//             const messageDate = dateBD.toDateString();

//             if (messageDate !== currentDate) {
//                 grouped.push({
//                     type: 'date',
//                     date: message.created_at,
//                     id: `date-${messageDate}`
//                 });
//                 currentDate = messageDate;
//             }

//             grouped.push({
//                 ...message,
//                 type: 'message'
//             });
//         });

//         return grouped;
//     };

//     // Format date in Bangladesh time
//     const formattedDate = (dateString) => {
//         const today = convertToBangladeshTime(new Date());
//         const dateBD = convertToBangladeshTime(dateString);

//         // Create date-only objects for comparison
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
//             month: 'long',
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

//             setMessages([...messages, newMessageWithSource]);
//             setNewMessage("");
//             inputRef.current.focus();

//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
//             }
//         } catch (err) {
//             console.error("Error sending message:", err);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             handleSendMessage();
//         }
//     };

//     const handleInputFocus = () => {
//         setIsInputFocused(true);
//     };

//     const handleInputBlur = () => {
//         setIsInputFocused(false);
//     };

//     const getInitials = (name) => {
//         if (!name) return "?";
//         const names = name.split(' ');
//         return names.map(n => n[0]).join('').toUpperCase();
//     };

//     const getAvatarUrl = (userInfo) => {
//         if (userInfo?.image_data && userInfo?.image_mimetype) {
//             return getImageDataUrl(userInfo.image_data, userInfo.image_mimetype);
//         }
//         // Fallback to ui-avatars
//         const fullName = `${userInfo?.first_name || ""} ${userInfo?.last_name || ""}`.trim() || "User";
//         return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=cccccc&color=666666`;
//     };

//     const groupedMessages = groupMessagesByDate();

//     return (
//         <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 md:rounded-lg shadow-xl overflow-hidden">
//             {/* Header */}
//             <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
//                 {/* Left side: User img and name */}
//                 <div className="flex items-center gap-2">
//                     <div className="flex items-center gap-2">
//                         <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
//                             <img
//                                 src={getAvatarUrl(receiverInfo)}
//                                 alt={receiverInfo ? `${receiverInfo.first_name} ${receiverInfo.last_name}` : "Recipient"}
//                                 className="w-full h-full object-cover"
//                                 onError={(e) => {
//                                     e.target.src = `https://ui-avatars.com/api/?name=User&background=0D8ABC&color=fff`;
//                                 }}
//                             />
//                         </div>
//                         <h3 className="font-semibold">
//                             {receiverInfo
//                                 ? `${receiverInfo.first_name} ${receiverInfo.last_name}`
//                                 : "Recipient"}
//                         </h3>
//                     </div>
//                 </div>

//                 {/* Right side: Close button */}
//                 {onClose && (
//                     <button
//                         onClick={onClose}
//                         className="text-white rounded-full hover:bg-[#075E54]"
//                     >
//                         <MdKeyboardArrowLeft className="text-3xl" />
//                     </button>
//                 )}
//             </div>

//             {/* Messages Area */}
//             <div className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30">
//                 {isLoading ? (
//                     <div className="space-y-3">
//                         {/* Date Separator Skeleton */}
//                         <div className="flex justify-center pt-4">
//                             <div className="px-4 py-1 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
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

//                                 {/* <div
//                                     className={`rounded-lg p-3 ${i % 2 === 0 ? "bg-gray-300" : "bg-gray-300"} animate-pulse w-40 h-12`}
//                                 ></div> */}
//                                 {/* Date/Time Skeleton */}
//                                 {/* <div
//                                     className={`mt-1 h-3 w-16 rounded-full bg-gray-300 animate-pulse ${i % 2 === 0 ? "ml-0" : "mr-0"}`}
//                                 ></div> */}
//                             </div>
//                         ))}
//                     </div>
//                 ) : groupedMessages.length === 0 ? (
//                     <div className="flex flex-col items-center justify-center h-full gap-1">
//                         <p className="font-medium">No messages yet</p>
//                         <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
//                     </div>
//                 ) : (
//                     groupedMessages.map((item) => {
//                         if (item.type === 'date') {
//                             return (
//                                 <div key={item.id} className="flex justify-center my-4">
//                                     <motion.div
//                                         initial={{ y: 20, opacity: 0 }}
//                                         animate={{ y: 0, opacity: 1 }}
//                                         transition={{ delay: 0.05 }}
//                                         whileHover={{ scale: 1.1 }}
//                                     >
//                                         <div className="bg-gray-300 bg-opacity-90 text-xs font-semibold px-2 py-0.5 rounded-full">
//                                             {formattedDate(item.date)}
//                                         </div>
//                                     </motion.div>
//                                 </div>
//                             );
//                         }

//                         const message = item;
//                         const isCurrentUser = message.sender_email === user.email;
//                         const isFromCounseling = message.source === 'counseling';

//                         return (
//                             <div
//                                 key={message.id}
//                                 data-message-id={message.id}
//                                 className={`flex mb-4 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
//                             >
//                                 <motion.div
//                                     initial={{ y: 20, opacity: 0 }}
//                                     animate={{ y: 0, opacity: 1 }}
//                                     transition={{ delay: 0.05 }}
//                                     className={`flex max-w-xs md:max-w-sm lg:max-w-md ${isCurrentUser ? 'flex-row-reverse' : ''}`}>

//                                     {/* Message bubble */}
//                                     <motion.div
//                                         // whileHover={{ scale: 1.02 }}
//                                         // className={`relative rounded-xl p-2 border ${isCurrentUser
//                                         //     ? isFromCounseling
//                                         //         ? 'bg-blue-100 rounded-tr-none border-blue-200'
//                                         //         : 'bg-[#DCF8C6] rounded-tr-none border-green-200'
//                                         //     : isFromCounseling
//                                         //         ? 'bg-purple-100 rounded-tl-none border-purple-200'
//                                         //         : 'bg-gray-100 rounded-tl-none border-gray-200'
//                                         //     }`}
//                                         // style={{
//                                         //     boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
//                                         // }}
//                                         className={`relative rounded-xl p-2 ${message.sender_email === user.email
//                                             ? 'bg-gray-300 bg-opacity-50 rounded-tr-none' // bg-[#DCF8C6]
//                                             : 'bg-white rounded-tl-none'
//                                             }`}
//                                         style={{
//                                             boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
//                                         }}
//                                     >
//                                         {/* Message source indicator */}
//                                         <div className="flex items-center justify-between gap-2 mb-1">
//                                             {!isCurrentUser && (
//                                                 <span className="font-medium text-xs text-gray-700">
//                                                     {message.sender_name || receiverInfo?.first_name || "Sender"}
//                                                 </span>
//                                             )}
//                                             {isCurrentUser && (
//                                                 <span className="font-medium text-xs text-gray-700">
//                                                     You
//                                                 </span>
//                                             )}
//                                             <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isFromCounseling ? 'bg-blue-200 text-blue-700' : 'bg-green-200 text-green-800'}`}>
//                                                 {isFromCounseling ? 'Counseling' : 'Open Discussion'}
//                                             </span>
//                                         </div>

//                                         <p className="text-sm whitespace-pre-wrap">{message.message_content || message.message_text}</p>

//                                         <div className="flex items-center justify-end mt-1 space-x-1">
//                                             <span className="text-[11px]">
//                                                 {format(new Date(message.created_at), 'h:mm a')}
//                                             </span>
//                                             {/* Read receipt indicators */}
//                                             {isCurrentUser && (
//                                                 <span className="text-sm">
//                                                     {message.is_read ? (
//                                                         <PiChecksBold className="text-[16px] text-blue-600" />
//                                                     ) : (
//                                                         <PiCheckBold className="text-gray-500" />
//                                                     )}
//                                                 </span>
//                                             )}
//                                         </div>
//                                     </motion.div>
//                                 </motion.div>
//                             </div>
//                         );
//                     })
//                 )}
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
//                             className="w-full border border-gray-400 rounded-full py-2 px-5 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600"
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









// 🔴 With /messages api endpoint
// import { useState, useEffect, useRef, useContext } from "react";
// import { AuthContext } from "../../Providers/AuthProviders";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { motion } from "framer-motion";
// import { FiSend } from "react-icons/fi";
// import { PiCheckBold, PiChecksBold } from "react-icons/pi";
// import { MdKeyboardArrowLeft } from "react-icons/md";
// import { format } from "date-fns";

// const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [isLoading, setIsLoading] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [isInputFocused, setIsInputFocused] = useState(false);
//     const [receiverInfo, setReceiverInfo] = useState(null);
//     const messagesEndRef = useRef(null);
//     const inputRef = useRef(null);

//     // Function to convert base64 to data URL
//     const getImageDataUrl = (imageData, mimeType) => {
//         return `data:${mimeType};base64,${imageData}`;
//     };

//     // Fetch receiver info
//     useEffect(() => {
//         if (receiverEmail && user?.email && receiverEmail !== user.email) {
//             const fetchReceiverInfo = async () => {
//                 try {
//                     const res = await axiosSecure.get(`/users/${receiverEmail}`);
//                     setReceiverInfo(res.data);
//                 } catch (err) {
//                     console.error("Error fetching receiver info:", err);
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

//     // Fetch messages with counseling_id filter
//     useEffect(() => {
//         if (user?.email && receiverEmail) {
//             setIsLoading(true);
//             const fetchMessages = async () => {
//                 try {
//                     const url = `/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`;
//                     const res = await axiosSecure.get(url);
//                     setMessages(res.data);
//                 } catch (err) {
//                     console.error("Error fetching messages:", err);
//                 } finally {
//                     setIsLoading(false);
//                 }
//             };
//             fetchMessages();
//         }
//     }, [user?.email, receiverEmail, counselingId, axiosSecure]);

//     // Mark messages as read when they become visible
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || messages.length === 0) return;

//         // Function to check if element is in viewport
//         const isInViewport = (element) => {
//             if (!element) return false;
//             const rect = element.getBoundingClientRect();
//             return (
//                 rect.top >= 0 &&
//                 rect.left >= 0 &&
//                 rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
//                 rect.right <= (window.innerWidth || document.documentElement.clientWidth)
//             );
//         };

//         // Mark visible unread messages as read
//         const markVisibleMessagesAsRead = () => {
//             const unreadMessages = messages.filter(msg =>
//                 msg.receiver_email === user.email && !msg.is_read
//             );

//             const visibleUnreadMessages = unreadMessages.filter(msg => {
//                 const element = document.querySelector(`[data-message-id="${msg.id}"]`);
//                 return element && isInViewport(element);
//             });

//             if (visibleUnreadMessages.length > 0) {
//                 markMessagesAsRead(visibleUnreadMessages.map(m => m.id));
//             }
//         };

//         // Initial check
//         markVisibleMessagesAsRead();

//         // Add scroll event listener
//         window.addEventListener('scroll', markVisibleMessagesAsRead);
//         return () => window.removeEventListener('scroll', markVisibleMessagesAsRead);
//     }, [messages, user?.email, receiverEmail]);

//     const markMessagesAsRead = async (messageIds) => {
//         try {
//             await axiosSecure.put("/messages/mark-messages-read", {
//                 message_ids: messageIds,
//                 reader_email: user.email
//             });

//             setMessages(prev => prev.map(msg =>
//                 messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
//             ));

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

//     // Auto-scroll to bottom
//     useEffect(() => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//     }, [messages]);

//     // Date and Time related functions
//     const convertToBangladeshTime = (utcDate) => {
//         return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
//     };

//     const convertToBangladeshTimeZone = (utcDate) => {
//         const date = new Date(utcDate);
//         return new Date(date.getTime() + 6 * 60 * 60 * 1000);
//     }

//     // Group messages by date (Bangladesh time)
//     const groupMessagesByDate = () => {
//         if (!messages.length) return [];

//         const grouped = [];
//         let currentDate = null;

//         messages.forEach((message) => {
//             const dateBD = convertToBangladeshTime(message.created_at);
//             const messageDate = dateBD.toDateString();

//             if (messageDate !== currentDate) {
//                 grouped.push({
//                     type: 'date',
//                     date: message.created_at,
//                     id: `date-${messageDate}`
//                 });
//                 currentDate = messageDate;
//             }

//             grouped.push({
//                 ...message,
//                 type: 'message'
//             });
//         });

//         return grouped;
//     };

//     // Format date in Bangladesh time
//     const formattedDate = (dateString) => {
//         const today = convertToBangladeshTime(new Date());
//         const dateBD = convertToBangladeshTime(dateString);

//         // Create date-only objects for comparison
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
//             month: 'long',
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
//             setMessages([...messages, res.data]);
//             setNewMessage("");
//             inputRef.current.focus();

//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
//             }
//         } catch (err) {
//             console.error("Error sending message:", err);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             handleSendMessage();
//         }
//     };

//     const handleInputFocus = () => {
//         setIsInputFocused(true);
//     };

//     const handleInputBlur = () => {
//         setIsInputFocused(false);
//     };

//     const getInitials = (name) => {
//         if (!name) return "?";
//         const names = name.split(' ');
//         return names.map(n => n[0]).join('').toUpperCase();
//     };

//     const groupedMessages = groupMessagesByDate();

//     return (
//         <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
//             {/* Header */}
//             <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
//                 {/* Left side: User img and name */}
//                 <div className="flex items-center gap-2">
//                     <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
//                         {receiverInfo?.image_data ? (
//                             <img
//                                 src={getImageDataUrl(receiverInfo.image_data, receiverInfo.image_mimetype)}
//                                 alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
//                                 className="w-full h-full object-cover"
//                             />
//                         ) : (
//                             <div className="w-full h-full bg-gray-400 flex items-center justify-center">
//                                 <span className="text-white font-semibold">
//                                     {getInitials(receiverInfo?.first_name)}
//                                 </span>
//                             </div>
//                         )}
//                     </div>
//                     <h3 className="font-semibold">
//                         {receiverInfo
//                             ? `${receiverInfo.first_name} ${receiverInfo.last_name}`
//                             : "Recipient"}
//                     </h3>
//                 </div>

//                 {/* Right side: Close button */}
//                 {onClose && (
//                     <button
//                         onClick={onClose}
//                         className="text-white p-1 rounded-full hover:bg-[#075E54]"
//                     >
//                         <MdKeyboardArrowLeft className="text-2xl" />
//                     </button>
//                 )}
//             </div>

//             {/* Messages Area */}
//             <div className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30">
//                 {isLoading ? (
//                     <div className="space-y-3">
//                         {/* Date Separator Skeleton */}
//                         <div className="flex justify-center py-4">
//                             <div className="px-4 py-1 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
//                         </div>
//                         {[...Array(6)].map((_, i) => (
//                             <div
//                                 key={i}
//                                 className={`flex flex-col ${i % 2 === 0 ? "items-start" : "items-end"}`}
//                             >
//                                 {/* 🔴Not Remove */}
//                                 <div className="flex items-start space-x-2 max-w-xs">
//                                     {/* WhatsApp-Style Avatar Skeleton */}
//                                     {/* {i % 2 === 0 && (
//                                         <div className="w-12 h-12 rounded-full bg-gray-300 animate-pulse"></div>
//                                     )} */}
//                                     {/* Message Bubble Skeleton */}
//                                     <div
//                                         className={`rounded-lg p-3 ${i % 2 === 0 ? "bg-gray-200" : "bg-[#DCF8C6]"} animate-pulse w-40 h-12`}
//                                     ></div>
//                                     {/* Avatar on Right for sender */}
//                                     {/* {i % 2 !== 0 && (
//                                         <div className="w-12 h-12 rounded-full bg-gray-300 animate-pulse"></div>
//                                     )} */}
//                                 </div>

//                                 {/* Date/Time Skeleton */}
//                                 <div
//                                     className={`mt-1 h-3 w-16 rounded-full bg-gray-300 animate-pulse ${i % 2 === 0 ? "ml-0" : "mr-0" // "ml-14" : "mr-14"
//                                         }`}
//                                 ></div>
//                             </div>
//                         ))}
//                     </div>
//                 ) : groupedMessages.length === 0 ? (
//                     <div className="flex flex-col items-center justify-center h-full gap-1">
//                         <p className="font-medium">No messages yet</p>
//                         <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
//                     </div>
//                 ) : (
//                     groupedMessages.map((item) => {
//                         if (item.type === 'date') {
//                             return (
//                                 <div key={item.id} className="flex justify-center my-4">
//                                     <motion.div
//                                         initial={{ y: 20, opacity: 0 }}
//                                         animate={{ y: 0, opacity: 1 }}
//                                         transition={{ delay: 0.05 }}
//                                         whileHover={{ scale: 1.1 }}
//                                     >
//                                         <div className="bg-[#008069] bg-opacity-20 text-teal-900 text-xs font-semibold px-2 py-0.5 rounded-full">
//                                             {formattedDate(item.date)}
//                                         </div>
//                                     </motion.div>
//                                 </div>
//                             );
//                         }

//                         const message = item;
//                         return (
//                             <div
//                                 key={message.id}
//                                 data-message-id={message.id}
//                                 className={`flex mb-4 ${message.sender_email === user.email ? 'justify-end' : 'justify-start'}`}
//                             >
//                                 <motion.div
//                                     initial={{ y: 20, opacity: 0 }}
//                                     animate={{ y: 0, opacity: 1 }}
//                                     transition={{ delay: 0.05 }}
//                                     className={`flex max-w-xs md:max-w-md ${message.sender_email === user.email ? 'flex-row-reverse' : ''}`}>
//                                     {/* <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-200">
//                                         {message.sender_email === user.email ? (
//                                             user.image_data ? (
//                                                 <img
//                                                     src={getImageDataUrl(user.image_data, user.image_mimetype)}
//                                                     alt={`${user.first_name} ${user.last_name}`}
//                                                     className="w-full h-full object-cover rounded-full"
//                                                 />
//                                             ) : (
//                                                 <div className="w-full h-full bg-teal-500 rounded-full flex items-center justify-center">
//                                                     <span className="text-white text-sm font-semibold">
//                                                         {getInitials(`${user.first_name} ${user.last_name}`)}
//                                                     </span>
//                                                 </div>
//                                             )
//                                         ) : (
//                                             receiverInfo?.image_data ? (
//                                                 <img
//                                                     src={getImageDataUrl(receiverInfo.image_data, receiverInfo.image_mimetype)}
//                                                     alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
//                                                     className="w-full h-full object-cover"
//                                                 />
//                                             ) : (
//                                                 <div className="w-full h-full bg-gray-400 flex items-center justify-center">
//                                                     <span className="text-white text-sm font-semibold">
//                                                         {getInitials(receiverInfo?.first_name)}
//                                                     </span>
//                                                 </div>
//                                             )
//                                         )}
//                                     </div> */}

//                                     {/* Message bubble */}
//                                     <motion.div
//                                         // whileHover={{ scale: 1.02 }}
//                                         className={`relative rounded-xl p-2 border ${message.sender_email === user.email
//                                             ? 'bg-[#DCF8C6] rounded-tr-none'
//                                             : 'bg-gray-100 rounded-tl-none'
//                                             }`}
//                                         style={{
//                                             // 🔴Not Remove
//                                             // boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)'
//                                             boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
//                                         }}
//                                     >
//                                         <p className="text-sm whitespace-pre-wrap">{message.message_text}</p>
//                                         <div className="flex items-center justify-end mt-1 space-x-1">
//                                             <span className="text-[11px]">
//                                                 {format(new Date(message.created_at), 'h:mm a')}
//                                                 {/* 🔴Not Remove
//                                                 <span className={`text-[11px] ${message.sender_email === user.email
//                                                 ? 'text-gray-700'
//                                                 : 'text-gray-700'
//                                                 }`}>
//                                                 {/* {convertToBangladeshTimeZone(message.created_at).toLocaleTimeString('en-US', {
//                                                     hour: 'numeric',
//                                                     minute: '2-digit'
//                                                 })} */}
//                                             </span>
//                                             {/* Read receipt indicators */}
//                                             {message.sender_email === user.email && (
//                                                 <span className="text-sm">
//                                                     {message.is_read ? (
//                                                         <PiChecksBold className="text-[16px] text-blue-600" />
//                                                     ) : (
//                                                         <PiCheckBold className="text-gray-500" />
//                                                     )}
//                                                 </span>
//                                             )}
//                                         </div>

//                                         {/* Bubble tip */}
//                                         {/* {message.sender_email === user.email ? (
//                                             <div className="absolute right-0 top-0 w-2 h-3 overflow-hidden -translate-x-full">
//                                                 <div className="w-3 h-3 bg-[#DCF8C6] rotate-45 origin-bottom-right transform -translate-y-1/2"></div>
//                                             </div>
//                                         ) : (
//                                             <div className="absolute left-0 top-0 w-2 h-3 overflow-hidden translate-x-full">
//                                                 <div className="w-3 h-3 bg-white rotate-45 origin-bottom-left transform -translate-y-1/2"></div>
//                                             </div>
//                                         )} */}
//                                     </motion.div>
//                                 </motion.div>
//                             </div>
//                         );
//                     })
//                 )}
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
//                             className="w-full border border-gray-300 rounded-full py-2 px-4 pr-12 bg-white focus:outline-none focus:ring-1 focus:ring-[#008069]"
//                             disabled={isSending}
//                         />
//                     </div>
//                     <button
//                         onClick={handleSendMessage}
//                         disabled={!newMessage.trim() || isSending}
//                         className={`p-2 rounded-full ${newMessage.trim() && !isSending
//                             ? 'bg-[#008069] text-white hover:bg-[#075E54]'
//                             : 'text-gray-400 bg-gray-200'
//                             }`}
//                     >
//                         {isSending ? (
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












// 🔴 With image_url
// import { useState, useEffect, useRef, useContext } from "react";
// import { AuthContext } from "../../Providers/AuthProviders";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { motion } from "framer-motion";
// import { FiSend } from "react-icons/fi";
// import { PiCheckBold, PiChecksBold } from "react-icons/pi";
// import { MdKeyboardArrowLeft } from "react-icons/md";
// import { format } from "date-fns";

// const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [isLoading, setIsLoading] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [isInputFocused, setIsInputFocused] = useState(false);
//     const [receiverInfo, setReceiverInfo] = useState(null);
//     const messagesEndRef = useRef(null);
//     const inputRef = useRef(null);

//     // Fetch receiver info
//     useEffect(() => {
//         if (receiverEmail && user?.email && receiverEmail !== user.email) {
//             const fetchReceiverInfo = async () => {
//                 try {
//                     const res = await axiosSecure.get(`/users/${receiverEmail}`);
//                     setReceiverInfo(res.data);
//                 } catch (err) {
//                     console.error("Error fetching receiver info:", err);
//                     setReceiverInfo({
//                         first_name: "Recipient",
//                         last_name: "",
//                         image_url: null
//                     });
//                 }
//             };
//             fetchReceiverInfo();
//         }
//     }, [receiverEmail, user?.email, axiosSecure]);

//     // Fetch messages with counseling_id filter
//     useEffect(() => {
//         if (user?.email && receiverEmail) {
//             setIsLoading(true);
//             const fetchMessages = async () => {
//                 try {
//                     const url = `/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`;
//                     const res = await axiosSecure.get(url);
//                     setMessages(res.data);
//                 } catch (err) {
//                     console.error("Error fetching messages:", err);
//                 } finally {
//                     setIsLoading(false);
//                 }
//             };
//             fetchMessages();
//         }
//     }, [user?.email, receiverEmail, counselingId, axiosSecure]);

//     // Mark messages as read when they become visible
//     useEffect(() => {
//         if (!user?.email || !receiverEmail || messages.length === 0) return;

//         // Function to check if element is in viewport
//         const isInViewport = (element) => {
//             if (!element) return false;
//             const rect = element.getBoundingClientRect();
//             return (
//                 rect.top >= 0 &&
//                 rect.left >= 0 &&
//                 rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
//                 rect.right <= (window.innerWidth || document.documentElement.clientWidth)
//             );
//         };

//         // Mark visible unread messages as read
//         const markVisibleMessagesAsRead = () => {
//             const unreadMessages = messages.filter(msg =>
//                 msg.receiver_email === user.email && !msg.is_read
//             );

//             const visibleUnreadMessages = unreadMessages.filter(msg => {
//                 const element = document.querySelector(`[data-message-id="${msg.id}"]`);
//                 return element && isInViewport(element);
//             });

//             if (visibleUnreadMessages.length > 0) {
//                 markMessagesAsRead(visibleUnreadMessages.map(m => m.id));
//             }
//         };

//         // Initial check
//         markVisibleMessagesAsRead();

//         // Add scroll event listener
//         window.addEventListener('scroll', markVisibleMessagesAsRead);
//         return () => window.removeEventListener('scroll', markVisibleMessagesAsRead);
//     }, [messages, user?.email, receiverEmail]);

//     const markMessagesAsRead = async (messageIds) => {
//         try {
//             await axiosSecure.put("/messages/mark-messages-read", {
//                 message_ids: messageIds,
//                 reader_email: user.email
//             });

//             setMessages(prev => prev.map(msg =>
//                 messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
//             ));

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

//     // Auto-scroll to bottom
//     useEffect(() => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//     }, [messages]);

//     // Date and Time related functions
//     const convertToBangladeshTime = (utcDate) => {
//         return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
//     };

//     const convertToBangladeshTimeZone = (utcDate) => {
//         const date = new Date(utcDate);
//         return new Date(date.getTime() + 6 * 60 * 60 * 1000);
//     }

//     // Group messages by date (Bangladesh time)
//     const groupMessagesByDate = () => {
//         if (!messages.length) return [];

//         const grouped = [];
//         let currentDate = null;

//         messages.forEach((message) => {
//             const dateBD = convertToBangladeshTime(message.created_at);
//             const messageDate = dateBD.toDateString();

//             if (messageDate !== currentDate) {
//                 grouped.push({
//                     type: 'date',
//                     date: message.created_at,
//                     id: `date-${messageDate}`
//                 });
//                 currentDate = messageDate;
//             }

//             grouped.push({
//                 ...message,
//                 type: 'message'
//             });
//         });

//         return grouped;
//     };

//     // Format date in Bangladesh time
//     const formattedDate = (dateString) => {
//         const today = convertToBangladeshTime(new Date());
//         const dateBD = convertToBangladeshTime(dateString);

//         // Create date-only objects for comparison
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
//             month: 'long',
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
//             setMessages([...messages, res.data]);
//             setNewMessage("");
//             inputRef.current.focus();

//             if (updateUnreadCount) {
//                 updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
//             }
//         } catch (err) {
//             console.error("Error sending message:", err);
//         } finally {
//             setIsSending(false);
//         }
//     };

//     const handleKeyPress = (e) => {
//         if (e.key === 'Enter' && !e.shiftKey) {
//             e.preventDefault();
//             handleSendMessage();
//         }
//     };

//     const handleInputFocus = () => {
//         setIsInputFocused(true);
//     };

//     const handleInputBlur = () => {
//         setIsInputFocused(false);
//     };

//     const getInitials = (name) => {
//         if (!name) return "?";
//         const names = name.split(' ');
//         return names.map(n => n[0]).join('').toUpperCase();
//     };

//     const groupedMessages = groupMessagesByDate();

//     return (
//         <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-20 rounded-lg shadow-xl overflow-hidden">
//             {/* Header */}
//             <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white p-3 flex items-center justify-between border-b border-[#008069]">
//                 {/* Left side: User img and name */}
//                 <div className="flex items-center gap-2">
//                     <div className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden">
//                         {receiverInfo?.image_url ? (
//                             <img
//                                 src={receiverInfo.image_url}
//                                 alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
//                                 className="w-full h-full object-cover"
//                             />
//                         ) : (
//                             <div className="w-full h-full bg-gray-400 flex items-center justify-center">
//                                 <span className="text-white font-semibold">
//                                     {getInitials(receiverInfo?.first_name)}
//                                 </span>
//                             </div>
//                         )}
//                     </div>
//                     <h3 className="font-semibold">
//                         {receiverInfo
//                             ? `${receiverInfo.first_name} ${receiverInfo.last_name}`
//                             : "Recipient"}
//                     </h3>
//                 </div>

//                 {/* Right side: Close button */}
//                 {onClose && (
//                     <button
//                         onClick={onClose}
//                         className="text-white p-1 rounded-full hover:bg-[#075E54]"
//                     >
//                         <MdKeyboardArrowLeft className="text-2xl" />
//                     </button>
//                 )}
//             </div>

//             {/* Messages Area */}
//             <div className="flex-1 overflow-y-auto px-4 bg-white bg-opacity-30">
//                 {isLoading ? (
//                     <div className="space-y-3">
//                         {/* Date Separator Skeleton */}
//                         <div className="flex justify-center py-4">
//                             <div className="px-4 py-1 rounded-full bg-gray-300 animate-pulse w-24 h-5"></div>
//                         </div>
//                         {[...Array(6)].map((_, i) => (
//                             <div
//                                 key={i}
//                                 className={`flex flex-col ${i % 2 === 0 ? "items-start" : "items-end"}`}
//                             >
//                                 {/* 🔴Not Remove */}
//                                 <div className="flex items-start space-x-2 max-w-xs">
//                                     {/* WhatsApp-Style Avatar Skeleton */}
//                                     {/* {i % 2 === 0 && (
//                                         <div className="w-12 h-12 rounded-full bg-gray-300 animate-pulse"></div>
//                                     )} */}
//                                     {/* Message Bubble Skeleton */}
//                                     <div
//                                         className={`rounded-lg p-3 ${i % 2 === 0 ? "bg-gray-200" : "bg-[#DCF8C6]"
//                                             } animate-pulse w-40 h-12`}
//                                     ></div>
//                                     {/* Avatar on Right for sender */}
//                                     {/* {i % 2 !== 0 && (
//                                         <div className="w-12 h-12 rounded-full bg-gray-300 animate-pulse"></div>
//                                     )} */}
//                                 </div>

//                                 {/* Date/Time Skeleton */}
//                                 <div
//                                     className={`mt-1 h-3 w-16 rounded-full bg-gray-300 animate-pulse ${i % 2 === 0 ? "ml-0" : "mr-0" // "ml-14" : "mr-14"
//                                         }`}
//                                 ></div>
//                             </div>
//                         ))}
//                     </div>
//                 ) : groupedMessages.length === 0 ? (
//                     <div className="flex flex-col items-center justify-center h-full gap-1">
//                         <p className="font-medium">No messages yet</p>
//                         <p className="text-sm text-gray-600">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
//                     </div>
//                 ) : (
//                     groupedMessages.map((item) => {
//                         if (item.type === 'date') {
//                             return (
//                                 <div key={item.id} className="flex justify-center my-4">
//                                     <motion.div
//                                         initial={{ y: 20, opacity: 0 }}
//                                         animate={{ y: 0, opacity: 1 }}
//                                         transition={{ delay: 0.05 }}
//                                         whileHover={{ scale: 1.1 }}
//                                     >
//                                         <div className="bg-[#008069] bg-opacity-20 text-teal-900 text-xs font-semibold px-2 py-0.5 rounded-full">
//                                             {formattedDate(item.date)}
//                                         </div>
//                                     </motion.div>
//                                 </div>
//                             );
//                         }

//                         const message = item;
//                         return (
//                             <div
//                                 key={message.id}
//                                 data-message-id={message.id}
//                                 className={`flex mb-4 ${message.sender_email === user.email ? 'justify-end' : 'justify-start'}`}
//                             >
//                                 <motion.div
//                                     initial={{ y: 20, opacity: 0 }}
//                                     animate={{ y: 0, opacity: 1 }}
//                                     transition={{ delay: 0.05 }}
//                                     className={`flex space-x-2 max-w-xs md:max-w-md ${message.sender_email === user.email ? 'flex-row-reverse' : ''}`}>
//                                     {/* 🔴Not Remove: User Image */}
//                                     {/* <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-200 ml-2">
//                                         {message.sender_email === user.email ? (
//                                             user.image_url ? (
//                                                 <img
//                                                     src={user.image_url}
//                                                     alt={`${user.first_name} ${user.last_name}`}
//                                                     className="w-full h-full object-cover rounded-full"
//                                                 />
//                                             ) : (
//                                                 <div className="w-full h-full bg-teal-500 rounded-full flex items-center justify-center">
//                                                     <span className="text-white text-sm font-semibold">
//                                                         {getInitials(`${user.first_name} ${user.last_name}`)}
//                                                     </span>
//                                                 </div>
//                                             )
//                                         ) : (
//                                             receiverInfo?.image_url ? (
//                                                 <img
//                                                     src={receiverInfo.image_url}
//                                                     alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
//                                                     className="w-full h-full object-cover"
//                                                 />
//                                             ) : (
//                                                 <div className="w-full h-full bg-gray-400 flex items-center justify-center">
//                                                     <span className="text-white text-sm font-semibold">
//                                                         {getInitials(receiverInfo?.first_name)}
//                                                     </span>
//                                                 </div>
//                                             )
//                                         )}
//                                     </div> */}

//                                     {/* Message bubble */}
//                                     <motion.div
//                                         // whileHover={{ scale: 1.02 }}
//                                         className={`relative rounded-xl p-2 border ${message.sender_email === user.email
//                                             ? 'bg-[#DCF8C6] rounded-tr-none'
//                                             : 'bg-gray-100 rounded-tl-none'
//                                             }`}
//                                         style={{
//                                             // 🔴Not Remove
//                                             // boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)'
//                                             boxShadow: '0 1px 1px rgba(0,0,0,0.25)'
//                                         }}
//                                     >
//                                         <p className="text-sm whitespace-pre-wrap">{message.message_text}</p>
//                                         <div className="flex items-center justify-end mt-1 space-x-1">
//                                             <span className="text-[11px]">
//                                                 {format(new Date(message.created_at), 'h:mm a')}
//                                                 {/* 🔴Not Remove
//                                                 <span className={`text-[11px] ${message.sender_email === user.email
//                                                 ? 'text-gray-700'
//                                                 : 'text-gray-700'
//                                                 }`}>
//                                                 {/* {convertToBangladeshTimeZone(message.created_at).toLocaleTimeString('en-US', {
//                                                     hour: 'numeric',
//                                                     minute: '2-digit'
//                                                 })} */}
//                                             </span>
//                                             {/* Read receipt indicators */}
//                                             {message.sender_email === user.email && (
//                                                 <span className="text-sm">
//                                                     {message.is_read ? (
//                                                         <PiChecksBold className="text-[16px] text-blue-600" />
//                                                     ) : (
//                                                         <PiCheckBold className="text-gray-500" />
//                                                     )}
//                                                 </span>
//                                             )}
//                                         </div>

//                                         {/* Bubble tip */}
//                                         {/* {message.sender_email === user.email ? (
//                                             <div className="absolute right-0 top-0 w-2 h-3 overflow-hidden -translate-x-full">
//                                                 <div className="w-3 h-3 bg-[#DCF8C6] rotate-45 origin-bottom-right transform -translate-y-1/2"></div>
//                                             </div>
//                                         ) : (
//                                             <div className="absolute left-0 top-0 w-2 h-3 overflow-hidden translate-x-full">
//                                                 <div className="w-3 h-3 bg-white rotate-45 origin-bottom-left transform -translate-y-1/2"></div>
//                                             </div>
//                                         )} */}
//                                     </motion.div>
//                                 </motion.div>
//                             </div>
//                         );
//                     })
//                 )}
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
//                             className="w-full border border-gray-300 rounded-full py-2 px-4 pr-12 bg-white focus:outline-none focus:ring-1 focus:ring-[#008069]"
//                             disabled={isSending}
//                         />
//                     </div>
//                     <button
//                         onClick={handleSendMessage}
//                         disabled={!newMessage.trim() || isSending}
//                         className={`p-2 rounded-full ${newMessage.trim() && !isSending
//                             ? 'bg-[#008069] text-white hover:bg-[#075E54]'
//                             : 'text-gray-400 bg-gray-200'
//                             }`}
//                     >
//                         {isSending ? (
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
