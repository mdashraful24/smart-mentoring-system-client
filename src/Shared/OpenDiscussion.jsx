import { useState, useRef, useContext, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../Hooks/useAxiosSecure';
import { AuthContext } from '../Providers/AuthProviders';

const OpenDiscussion = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const messagesEndRef = useRef(null);

    // State
    const [selectedUser, setSelectedUser] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [activeConversation, setActiveConversation] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);

    // Fetch all users (excluding current user)
    const { data: allUsers = [], isLoading: usersLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            return res.data.filter(u => u.user_id !== user?.user_id);
        },
        onSuccess: (users) => {
            // Initialize conversations from localStorage or create empty ones
            const savedConversations = JSON.parse(localStorage.getItem('conversations')) || [];
            const userConversations = savedConversations.filter(conv =>
                conv.participants.includes(user?.user_id)
            );

            // Merge with existing users
            const mergedConversations = userConversations.map(conv => {
                const otherUserId = conv.participants.find(id => id !== user?.user_id);
                const otherUser = users.find(u => u.user_id === otherUserId);
                return {
                    ...conv,
                    otherUser: otherUser || {
                        user_id: otherUserId,
                        first_name: 'Unknown',
                        last_name: 'User',
                        image_url: '/default-avatar.png'
                    }
                };
            });

            setConversations(mergedConversations);
        }
    });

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
        : allUsers;

    // Load messages for active conversation
    useEffect(() => {
        if (activeConversation) {
            const savedMessages = JSON.parse(localStorage.getItem('messages')) || [];
            const conversationMessages = savedMessages
                .filter(msg => msg.conversationId === activeConversation)
                .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            setMessages(conversationMessages);
        } else {
            setMessages([]);
        }
    }, [activeConversation]);

    // Send message
    const sendMessage = () => {
        if (!newMessage.trim() || !selectedUser || !user) return;

        const conversationId = activeConversation || Date.now().toString();
        const newMsg = {
            id: Date.now().toString(),
            sender_id: user.user_id,
            receiver_id: selectedUser.user_id,
            content: newMessage,
            conversationId,
            created_at: new Date().toISOString()
        };

        // Update messages
        const updatedMessages = [...messages, newMsg];
        setMessages(updatedMessages);

        // Save to localStorage
        const allMessages = JSON.parse(localStorage.getItem('messages')) || [];
        localStorage.setItem('messages', JSON.stringify([...allMessages, newMsg]));

        // Update conversations if new
        if (!activeConversation) {
            const newConversation = {
                conversation_id: conversationId,
                participants: [user.user_id, selectedUser.user_id],
                last_message: newMessage,
                created_at: new Date().toISOString(),
                otherUser: selectedUser
            };

            const updatedConversations = [...conversations, newConversation];
            setConversations(updatedConversations);

            const allConversations = JSON.parse(localStorage.getItem('conversations')) || [];
            localStorage.setItem('conversations', JSON.stringify([...allConversations, newConversation]));

            setActiveConversation(conversationId);
        } else {
            // Update last message in conversation
            const updatedConversations = conversations.map(conv => {
                if (conv.conversation_id === activeConversation) {
                    return {
                        ...conv,
                        last_message: newMessage,
                        created_at: new Date().toISOString()
                    };
                }
                return conv;
            });
            setConversations(updatedConversations);

            const allConversations = JSON.parse(localStorage.getItem('conversations')) || [];
            localStorage.setItem('conversations', JSON.stringify(
                allConversations.map(conv => {
                    if (conv.conversation_id === activeConversation) {
                        return {
                            ...conv,
                            last_message: newMessage,
                            created_at: new Date().toISOString()
                        };
                    }
                    return conv;
                })
            ));
        }

        setNewMessage('');
        setTimeout(scrollToBottom, 100);
    };

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const startNewConversation = (user) => {
        setSelectedUser(user);
        setActiveConversation(null);
        setSearchTerm('');
        setMessages([]);
    };

    const loadConversation = (conversationId, otherUser) => {
        setSelectedUser(otherUser);
        setActiveConversation(conversationId);
        setSearchTerm('');
    };

    const scrollToBottom = () => {
        // messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className = 'pt-16 pb-8 bg-gray-50 min-h-screen'>
            <div className="flex h-[calc(100vh-80px)] bg-gray-100">
                {/* Sidebar */}
                <div className="w-full md:w-1/3 lg:w-1/4 bg-white border-r border-gray-200 px-4 py-2 overflow-y-auto">
                    <h2 className="text-xl font-bold mb-4">Conversations</h2>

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

                    {/* Users List - Always visible */}
                    <div className="mb-6">
                        <h3 className="font-medium mb-2">All Users</h3>
                        {usersLoading ? (
                            <div className="flex justify-center py-2">
                                <span className="inline-block h-4 w-4 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></span>
                            </div>
                        ) : filteredUsers.length > 0 ? (
                            <div className="space-y-2 overflow-y-auto">
                                {filteredUsers.map((userItem) => (
                                    <div
                                        key={userItem.user_id}
                                        className="p-2 rounded cursor-pointer flex items-center hover:bg-gray-100 transition-colors"
                                        onClick={() => startNewConversation(userItem)}
                                    >
                                        <img
                                            src={userItem.image_url || '/default-avatar.png'}
                                            alt={userItem.first_name}
                                            className="w-8 h-8 rounded-full mr-2 object-cover"
                                        />
                                        <div>
                                            <p className="font-medium">{userItem.first_name} {userItem.last_name}</p>
                                            <p className="text-xs text-gray-500">ID: {userItem.user_id}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-2">
                                {searchTerm ? "No matching users found" : "No users available"}
                            </p>
                        )}
                    </div>

                    {/* Conversation list */}
                    {/* <div className="space-y-2">
                        <h3 className="font-medium mb-2">Your Conversations</h3>
                        {conversations.length === 0 ? (
                            <p className="text-gray-500 text-center py-4">No conversations yet</p>
                        ) : (
                            conversations.map((conv) => (
                                <div
                                    key={conv.conversation_id}
                                    className={`p-2 rounded cursor-pointer flex items-center ${activeConversation === conv.conversation_id ? 'bg-teal-100' : 'hover:bg-gray-100'
                                        } transition-colors`}
                                    onClick={() => loadConversation(conv.conversation_id, conv.otherUser)}
                                >
                                    <img
                                        src={conv.otherUser.image_url || '/default-avatar.png'}
                                        alt={conv.otherUser.first_name}
                                        className="w-8 h-8 rounded-full mr-2 object-cover"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium truncate">{conv.otherUser.first_name} {conv.otherUser.last_name}</p>
                                        <p className="text-sm text-gray-600 truncate">{conv.last_message || 'No messages yet'}</p>
                                    </div>
                                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                                        {conv.created_at ? new Date(conv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                </div>
                            ))
                        )}
                    </div> */}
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
                            <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
                                {messages.length > 0 ? (
                                    messages.map((message) => (
                                        <div
                                            key={message.id}
                                            className={`mb-4 flex ${message.sender_id === user.user_id ? 'justify-end' : 'justify-start'
                                                }`}
                                        >
                                            <div
                                                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${message.sender_id === user.user_id
                                                    ? 'bg-teal-500 text-white'
                                                    : 'bg-white border border-gray-200'
                                                    }`}
                                            >
                                                <p>{message.content}</p>
                                                <p className={`text-xs mt-1 ${message.sender_id === user.user_id ? 'text-teal-100' : 'text-gray-500'
                                                    }`}>
                                                    {new Date(message.created_at).toLocaleTimeString([], {
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <p className="text-gray-500">
                                            {activeConversation
                                                ? "No messages yet. Start the conversation!"
                                                : "New conversation with " + selectedUser.first_name}
                                        </p>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Message input */}
                            <div className="p-4 border-t border-gray-200 bg-white">
                                <div className="flex">
                                    <input
                                        type="text"
                                        placeholder="Type your message..."
                                        className="flex-1 p-2 border rounded-l focus:outline-none focus:ring-1 focus:ring-teal-500"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                    />
                                    <button
                                        onClick={sendMessage}
                                        disabled={!newMessage.trim()}
                                        className={`px-4 rounded-r ${newMessage.trim()
                                            ? 'bg-teal-500 text-white hover:bg-teal-600'
                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                            } transition-colors`}
                                    >
                                        Send
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center p-6 max-w-md">
                                <h3 className="text-xl font-medium text-gray-700 mb-2">No conversation selected</h3>
                                <p className="text-gray-500 mb-4">
                                    Select a user or conversation to start chatting
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OpenDiscussion;