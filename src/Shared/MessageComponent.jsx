import { useState, useEffect, useRef, useContext } from "react";
import { AuthContext } from "../Providers/AuthProviders";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import { FiSend } from "react-icons/fi";
import { PiCheckBold, PiChecksBold } from "react-icons/pi";

const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [receiverInfo, setReceiverInfo] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Fetch receiver info
    useEffect(() => {
        if (receiverEmail && user?.email && receiverEmail !== user.email) {
            const fetchReceiverInfo = async () => {
                try {
                    const res = await axiosSecure.get(`/users/${receiverEmail}`);
                    setReceiverInfo(res.data);
                } catch (err) {
                    console.error("Error fetching receiver info:", err);
                    setReceiverInfo({
                        first_name: "Recipient",
                        last_name: "",
                        image_url: null
                    });
                }
            };
            fetchReceiverInfo();
        }
    }, [receiverEmail, user?.email, axiosSecure]);

    // Fetch messages with counseling_id filter
    useEffect(() => {
        if (user?.email && receiverEmail) {
            setIsLoading(true);
            const fetchMessages = async () => {
                try {
                    const url = `/messages/${user.email}/${receiverEmail}?counseling_id=${counselingId}`;
                    const res = await axiosSecure.get(url);
                    setMessages(res.data);
                } catch (err) {
                    console.error("Error fetching messages:", err);
                } finally {
                    setIsLoading(false);
                }
            };
            fetchMessages();
        }
    }, [user?.email, receiverEmail, counselingId, axiosSecure]);

    // Mark messages as read when they become visible
    useEffect(() => {
        if (!user?.email || !receiverEmail || messages.length === 0) return;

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

        // Initial check
        markVisibleMessagesAsRead();

        // Add scroll event listener
        window.addEventListener('scroll', markVisibleMessagesAsRead);
        return () => window.removeEventListener('scroll', markVisibleMessagesAsRead);
    }, [messages, user?.email, receiverEmail]);

    const markMessagesAsRead = async (messageIds) => {
        try {
            await axiosSecure.put("/messages/mark-messages-read", {
                message_ids: messageIds,
                reader_email: user.email
            });

            setMessages(prev => prev.map(msg =>
                messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
            ));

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

    // Date and Time related functions
    const convertToBangladeshTime = (utcDate) => {
        return new Date(new Date(utcDate).toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
    };

    const convertToBangladeshTimeZone = (utcDate) => {
        const date = new Date(utcDate);
        return new Date(date.getTime() + 6 * 60 * 60 * 1000);
    }

    // Group messages by date (Bangladesh time)
    const groupMessagesByDate = () => {
        if (!messages.length) return [];

        const grouped = [];
        let currentDate = null;

        messages.forEach((message) => {
            const dateBD = convertToBangladeshTime(message.created_at);
            const messageDate = dateBD.toDateString();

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

    // Format date in Bangladesh time
    const formattedDate = (dateString) => {
        const today = convertToBangladeshTime(new Date());
        const dateBD = convertToBangladeshTime(dateString);

        // Create date-only objects for comparison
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
            month: 'numeric',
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
            setMessages([...messages, res.data]);
            setNewMessage("");
            inputRef.current.focus();

            if (updateUnreadCount) {
                updateUnreadCount(`${receiverEmail}_${counselingId}`, 0);
            }
        } catch (err) {
            console.error("Error sending message:", err);
        } finally {
            setIsSending(false);
        }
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
        <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-10 rounded-lg shadow-xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-br from-teal-800 to-gray-900 text-white p-3 flex items-center justify-between border-b border-[#008069]">
                <div className="flex items-center space-x-3">
                    {onClose && (
                        <button
                            onClick={onClose}
                            className="md:hidden text-white p-1 rounded-full hover:bg-[#075E54]"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                        </button>
                    )}
                    <div className="w-10 h-10 rounded-full bg-gray-300 overflow-hidden">
                        {receiverInfo?.image_url ? (
                            <img
                                src={receiverInfo.image_url}
                                alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full bg-gray-400 flex items-center justify-center">
                                <span className="text-white text-lg font-semibold">
                                    {getInitials(receiverInfo?.first_name)}
                                </span>
                            </div>
                        )}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold">
                            {receiverInfo ?
                                `${receiverInfo.first_name} ${receiverInfo.last_name}` :
                                "Recipient"}
                        </h3>
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-[#e5ddd5] bg-opacity-30">
                {isLoading ? (
                    <div className="space-y-3">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                                <div className="flex space-x-2 max-w-xs">
                                    {i % 2 === 0 && (
                                        <div className="w-8 h-8 rounded-full bg-gray-300 animate-pulse"></div>
                                    )}
                                    <div className={`rounded-lg p-3 ${i % 2 === 0 ? 'bg-gray-200' : 'bg-[#DCF8C6]'} animate-pulse w-40 h-12`}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : groupedMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                        <p>No messages yet</p>
                        <p className="text-sm">Start a conversation with {receiverInfo?.first_name || "the recipient"}</p>
                    </div>
                ) : (
                    groupedMessages.map((item) => {
                        if (item.type === 'date') {
                            return (
                                <div key={item.id} className="flex justify-center my-4">
                                    <div className="bg-[#008069] bg-opacity-20 text-teal-800 text-xs font-semibold px-2 py-1 rounded-full">
                                        {formattedDate(item.date)}
                                    </div>
                                </div>
                            );
                        }

                        const message = item;
                        return (
                            <div
                                key={message.id}
                                data-message-id={message.id}
                                className={`flex mb-4 ${message.sender_email === user.email ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`flex space-x-2 max-w-xs md:max-w-md ${message.sender_email === user.email ? 'flex-row-reverse' : ''}`}>
                                    <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-200 ml-2">
                                        {message.sender_email === user.email ? (
                                            user.image_url ? (
                                                <img
                                                    src={user.image_url}
                                                    alt={`${user.first_name} ${user.last_name}`}
                                                    className="w-full h-full object-cover rounded-full"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-teal-500 rounded-full flex items-center justify-center">
                                                    <span className="text-white text-sm font-semibold">
                                                        {getInitials(`${user.first_name} ${user.last_name}`)}
                                                    </span>
                                                </div>
                                            )
                                        ) : (
                                            receiverInfo?.image_url ? (
                                                <img
                                                    src={receiverInfo.image_url}
                                                    alt={`${receiverInfo.first_name} ${receiverInfo.last_name}`}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-gray-400 flex items-center justify-center">
                                                    <span className="text-white text-sm font-semibold">
                                                        {getInitials(receiverInfo?.first_name)}
                                                    </span>
                                                </div>
                                            )
                                        )}
                                    </div>

                                    {/* Message bubble */}
                                    <div
                                        className={`relative rounded-lg p-2 px-3 ${message.sender_email === user.email
                                            ? 'bg-[#DCF8C6] rounded-tr-none'
                                            : 'bg-white rounded-tl-none'
                                            }`}
                                        style={{
                                            boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)'
                                        }}
                                    >
                                        <p className="text-sm whitespace-pre-wrap text-gray-800">{message.message_text}</p>
                                        <div className="flex items-center justify-end mt-1 space-x-1">
                                            <span className={`text-[10px] ${message.sender_email === user.email
                                                ? 'text-[#667781]'
                                                : 'text-gray-500'
                                                }`}>
                                                {convertToBangladeshTimeZone(message.created_at).toLocaleTimeString('en-US', {
                                                    hour: 'numeric',
                                                    minute: '2-digit'
                                                })}
                                            </span>
                                            {/* Read receipt indicators */}
                                            {message.sender_email === user.email && (
                                                <span className="text-xs">
                                                    {message.is_read ? (
                                                        <PiChecksBold className="text-blue-600" />
                                                    ) : (
                                                        <PiCheckBold className="text-gray-500" />
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        {/* Bubble tip */}
                                        {message.sender_email === user.email ? (
                                            <div className="absolute right-0 top-0 w-2 h-3 overflow-hidden -translate-x-full">
                                                <div className="w-3 h-3 bg-[#DCF8C6] rotate-45 origin-bottom-right transform -translate-y-1/2"></div>
                                            </div>
                                        ) : (
                                            <div className="absolute left-0 top-0 w-2 h-3 overflow-hidden translate-x-full">
                                                <div className="w-3 h-3 bg-white rotate-45 origin-bottom-left transform -translate-y-1/2"></div>
                                            </div>
                                        )}
                                    </div>
                                </div>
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
                            className="w-full border-0 rounded-full py-2 px-4 pr-12 bg-white focus:outline-none focus:ring-1 focus:ring-[#008069]"
                            disabled={isSending}
                        />
                    </div>
                    <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || isSending}
                        className={`p-2 rounded-full ${newMessage.trim() && !isSending
                            ? 'bg-[#008069] text-white hover:bg-[#075E54]'
                            : 'text-gray-400 bg-gray-200'
                            }`}
                    >
                        {isSending ? (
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

export default MessageComponent;








// // ⚠️Please don't remove without permission.
// import { useState, useEffect, useRef, useContext } from "react";
// import { AuthContext } from "../Providers/AuthProviders";
// import useAxiosSecure from "../Hooks/useAxiosSecure";
// import { FiSend } from "react-icons/fi";
// import { PiCheckBold, PiChecksBold } from "react-icons/pi";

// const MessageComponent = ({ receiverEmail, counselingId, onClose, updateUnreadCount }) => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState("");
//     const [isLoading, setIsLoading] = useState(true);
//     const [isSending, setIsSending] = useState(false);
//     const [isInputFocused, setIsInputFocused] = useState(false);
//     const messagesEndRef = useRef(null);
//     const inputRef = useRef(null);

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
//             month: 'numeric',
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

//     // Get partner info
//     const partnerInfo = messages.find(m =>
//         m.sender_email !== user.email || m.receiver_email !== user.email
//     );
//     const partnerName = partnerInfo?.sender_email === user.email
//         ? partnerInfo?.receiver_name
//         : partnerInfo?.sender_name;
//     const partnerImage = partnerInfo?.sender_email === user.email
//         ? partnerInfo?.receiver_image
//         : partnerInfo?.sender_image;

//     const getUserInitials = () => {
//         if (partnerName) {
//             const names = partnerName.split(' ');
//             return names.map(n => n[0]).join('').toUpperCase();
//         }
//         return partnerInfo?.sender_email?.charAt(0).toUpperCase() || "?";
//     };

//     const groupedMessages = groupMessagesByDate();

//     return (
//         <div className="flex flex-col h-full bg-[#e5ddd5] bg-opacity-10 rounded-lg shadow-xl overflow-hidden">
//             {/* Header */}
//             <div className="bg-gradient-to-br from-teal-800 to-gray-900 text-white p-3 flex items-center justify-between border-b border-[#008069]">
//                 <div className="flex items-center space-x-3">
//                     {onClose && (
//                         <button
//                             onClick={onClose}
//                             className="md:hidden text-white p-1 rounded-full hover:bg-[#075E54]"
//                         >
//                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
//                                 <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
//                             </svg>
//                         </button>
//                     )}
//                     <div className="w-10 h-10 rounded-full bg-gray-300 overflow-hidden">
//                         {partnerImage ? (
//                             <img
//                                 src={partnerImage}
//                                 alt={partnerName}
//                                 className="w-full h-full object-cover"
//                             />
//                         ) : (
//                             <div className="w-full h-full bg-gray-400 flex items-center justify-center">
//                                 <span className="text-white text-lg font-semibold">
//                                     {getUserInitials()}
//                                 </span>
//                             </div>
//                         )}
//                     </div>
//                     <div>
//                         <h3 className="text-lg font-semibold">{partnerName || "Recipient"}</h3>
//                         {/* <p className="text-xs text-[#a7e6db]">online</p> */}
//                     </div>
//                 </div>
//             </div>

//             {/* Messages Area */}
//             <div className="flex-1 overflow-y-auto p-4 bg-[#e5ddd5] bg-opacity-30">
//                 {isLoading ? (
//                     <div className="space-y-3">
//                         {[...Array(5)].map((_, i) => (
//                             <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
//                                 <div className="flex space-x-2 max-w-xs">
//                                     {i % 2 === 0 && (
//                                         <div className="w-8 h-8 rounded-full bg-gray-300 animate-pulse"></div>
//                                     )}
//                                     <div className={`rounded-lg p-3 ${i % 2 === 0 ? 'bg-gray-200' : 'bg-[#DCF8C6]'} animate-pulse w-40 h-12`}></div>
//                                 </div>
//                             </div>
//                         ))}
//                     </div>
//                 ) : groupedMessages.length === 0 ? (
//                     <div className="flex flex-col items-center justify-center h-full text-gray-500">
//                         <p>No messages yet</p>
//                         <p className="text-sm">Start a conversation with {partnerName}</p>
//                     </div>
//                 ) : (
//                     groupedMessages.map((item) => {
//                         if (item.type === 'date') {
//                             return (
//                                 <div key={item.id} className="flex justify-center my-4">
//                                     <div className="bg-[#008069] bg-opacity-20 text-teal-800 text-xs font-semibold px-2 py-1 rounded-full">
//                                         {formattedDate(item.date)}
//                                     </div>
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
//                                 <div className={`flex space-x-2 max-w-xs md:max-w-md ${message.sender_email === user.email ? 'flex-row-reverse' : ''}`}>
//                                     <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-200 ml-2">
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
//                                                         {getUserInitials()}
//                                                     </span>
//                                                 </div>
//                                             )
//                                         ) : (
//                                             partnerImage ? (
//                                                 <img src={partnerImage} alt={partnerName} className="w-full h-full object-cover" />
//                                             ) : (
//                                                 <div className="w-full h-full bg-gray-400 flex items-center justify-center">
//                                                     <span className="text-white text-sm font-semibold">
//                                                         {partnerName?.charAt(0).toUpperCase() || "P"}
//                                                     </span>
//                                                 </div>
//                                             )
//                                         )}
//                                     </div>

//                                     {/* Message bubble */}
//                                     <div
//                                         className={`relative rounded-lg p-2 px-3 ${message.sender_email === user.email
//                                             ? 'bg-[#DCF8C6] rounded-tr-none'
//                                             : 'bg-white rounded-tl-none'
//                                             }`}
//                                         style={{
//                                             boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)'
//                                         }}
//                                     >
//                                         <p className="whitespace-pre-wrap text-gray-800">{message.message_text}</p>
//                                         <div className="flex items-center justify-end mt-1 space-x-1">
//                                             <span className={`text-xs ${message.sender_email === user.email
//                                                 ? 'text-[#667781]'
//                                                 : 'text-gray-500'
//                                                 }`}>
//                                                 {convertToBangladeshTimeZone(message.created_at).toLocaleTimeString('en-US', {
//                                                     hour: '2-digit',
//                                                     minute: '2-digit'
//                                                 })}
//                                             </span>
//                                             {/* Read receipt indicators */}
//                                             {message.sender_email === user.email && (
//                                                 <span>
//                                                     {message.is_read ? (
//                                                         <PiChecksBold className="text-blue-600" />
//                                                     ) : (
//                                                         <PiCheckBold className="text-gray-500" />
//                                                     )}
//                                                 </span>
//                                             )}
//                                         </div>

//                                         {/* Bubble tip */}
//                                         {message.sender_email === user.email ? (
//                                             <div className="absolute right-0 top-0 w-2 h-3 overflow-hidden -translate-x-full">
//                                                 <div className="w-3 h-3 bg-[#DCF8C6] rotate-45 origin-bottom-right transform -translate-y-1/2"></div>
//                                             </div>
//                                         ) : (
//                                             <div className="absolute left-0 top-0 w-2 h-3 overflow-hidden translate-x-full">
//                                                 <div className="w-3 h-3 bg-white rotate-45 origin-bottom-left transform -translate-y-1/2"></div>
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>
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
//                             className="w-full border-0 rounded-full py-2 px-4 pr-12 bg-white focus:outline-none focus:ring-1 focus:ring-[#008069]"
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
//         </div>
//     );
// };

// export default MessageComponent;