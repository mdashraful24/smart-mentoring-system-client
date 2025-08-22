import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { motion } from "framer-motion";
import { FaPenToSquare, FaRegComment, FaPaperPlane } from "react-icons/fa6";
import { useState } from "react";

const ThoughtShare = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const [commentText, setCommentText] = useState("");
    const [activeCommentSections, setActiveCommentSections] = useState({});

    // Fetch thoughts filtered by department using React Query
    const {
        data: thoughts = [],
        isLoading,
        isError,
        error,
        refetch,
        isFetching
    } = useQuery({
        queryKey: ['thoughts', user?.department],
        queryFn: async () => {
            const response = await axiosSecure.get(`/thoughts?department=${user.department}`);
            return response.data;
        },
        enabled: !!user?.department,
        staleTime: 5 * 60 * 1000,
        cacheTime: 10 * 60 * 1000,
    });

    // Mutation for adding a comment
    const addCommentMutation = useMutation({
        mutationFn: async ({ thoughtId, comment }) => {
            const requestData = {
                userId: user.user_id,
                userName: `${user.first_name} ${user.last_name}`,
                userImage: user.image_url,
                comment: comment
            };
            const response = await axiosSecure.post(`/thoughts/${thoughtId}/comment`, requestData);
            return response.data;
        },
        onSuccess: () => {
            // Invalidate and refetch thoughts to get updated comments
            queryClient.invalidateQueries(['thoughts', user?.department]);
            setCommentText("");
        },
        onError: (error) => {
            console.error("Error adding comment:", error);
        }
    });

    // Format date function
    const formatDate = (dateString) => {
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    // Toggle comment section visibility
    const toggleCommentSection = (thoughtId) => {
        setActiveCommentSections(prev => ({
            ...prev,
            [thoughtId]: !prev[thoughtId]
        }));
    };

    // Handle comment submission
    const handleCommentSubmit = (thoughtId, e) => {
        e.preventDefault();
        if (commentText.trim()) {
            addCommentMutation.mutate({ thoughtId, comment: commentText.trim() });
        }
    };

    return (
        <div className='pt-20 pb-8 px-3 min-h-screen bg-gradient-to-br from-gray-50 to-gray-100'>
            <Helmet>
                <title>Thought Share | Smart Mentoring System</title>
            </Helmet>

            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-row md:items-center justify-between mb-4"
                >
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold">Thought Share</h1>
                    </div>
                    <div className="flex flex-row justify-between items-stretch sm:items-center gap-3">
                        <button
                            onClick={() => refetch()}
                            disabled={isLoading || isFetching}
                            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 font-medium rounded-md transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 text-sm sm:text-base"
                        >
                            <svg
                                className={`w-4 h-4 ${isLoading || isFetching ? 'animate-spin' : ''}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="hidden md:block">{isFetching ? 'Refreshing...' : 'Refresh'}</span>
                        </button>
                        <Link
                            to="/post-thought"
                            className="px-3 py-1.5 bg-gradient-to-b from-teal-700 to-teal-950 text-white font-medium rounded-md transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                        >
                            <FaPenToSquare />
                            <span className="hidden md:block whitespace-nowrap">Post</span>
                        </Link>
                    </div>
                </motion.div>

                {/* Show loading indicator when manually refreshing */}
                {isFetching && !isLoading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-blue-50 border-l-4 border-blue-500 text-blue-700 p-4 mb-6 rounded-lg flex items-center gap-3"
                    >
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-500"></div>
                        <p>Refreshing thoughts...</p>
                    </motion.div>
                )}

                {/* Error Message */}
                {isError && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-lg"
                    >
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p>{error?.response?.data?.error || "Failed to load thoughts. Please try again."}</p>
                        </div>
                        <button
                            onClick={() => refetch()}
                            className="mt-2 px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-sm rounded-lg transition-colors duration-200"
                        >
                            Retry
                        </button>
                    </motion.div>
                )}

                {/* Loading State - Initial load only */}
                {isLoading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex justify-center items-center h-64 bg-white rounded-2xl shadow-sm p-8"
                    >
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700 mx-auto mb-4"></div>
                            <p className="text-gray-600">Loading thoughts from your department...</p>
                        </div>
                    </motion.div>
                )}

                {/* Empty State */}
                {!isLoading && !isError && !isFetching && thoughts.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-2xl shadow-sm p-8 text-center"
                    >
                        <div className="max-w-md mx-auto">
                            <div className="w-20 h-20 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center">
                                <svg className="w-10 h-10 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">No thoughts yet in your department</h3>
                            <p className="text-gray-500 mb-6">
                                Be the first to share a thought with your colleagues.
                            </p>
                            <Link
                                to="/post-thought"
                                className="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white font-medium rounded-lg transition-all duration-300 inline-flex items-center gap-2 shadow-md hover:shadow-lg"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Share a Thought
                            </Link>
                        </div>
                    </motion.div>
                )}

                {/* Thoughts List */}
                {!isLoading && !isError && !isFetching && thoughts.length > 0 && (
                    <div className="grid gap-6">
                        {thoughts.map((thought, index) => (
                            <motion.div
                                key={thought.id}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-100 hover:shadow-lg transition-all duration-300"
                            >
                                <div className="p-6">
                                    {/* Author Info */}
                                    <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
                                        <div className="flex items-center gap-4 flex-1">
                                            <img
                                                src={thought.author_image || `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`}
                                                alt={thought.author_name}
                                                className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="font-semibold text-gray-800 truncate">{thought.author_name}</h3>
                                                    {thought.author_designation && (
                                                        <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full whitespace-nowrap">
                                                            {thought.author_designation}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-gray-500 truncate">{thought.author_department}</p>
                                            </div>
                                        </div>
                                        <div className="text-sm whitespace-nowrap sm:text-right sm:pl-2">
                                            {formatDate(thought.created_at)}
                                        </div>
                                    </div>

                                    {/* Thought Content */}
                                    <div className="text-gray-700 whitespace-pre-line bg-gray-50 p-4 rounded-xl mt-2">
                                        {thought.content}
                                    </div>

                                    {/* Comment Section Toggle */}
                                    <div className="mt-4 flex items-center justify-between">
                                        <button
                                            onClick={() => toggleCommentSection(thought.id)}
                                            className="flex items-center gap-2 text-gray-500 hover:text-teal-600 transition-colors"
                                        >
                                            <FaRegComment />
                                            <span>
                                                {thought.comments_count || 0} Comments
                                            </span>
                                        </button>
                                    </div>

                                    {/* Comments Section */}
                                    {activeCommentSections[thought.id] && (
                                        <div className="mt-4 border-t pt-4">
                                            <h4 className="font-medium text-gray-700 mb-3">Comments</h4>

                                            {/* Comments List */}
                                            {thought.comments && thought.comments.length > 0 ? (
                                                <div className="space-y-4 mb-4">
                                                    {thought.comments.map(comment => (
                                                        <div key={comment.id} className="flex gap-3">
                                                            <img
                                                                src={comment.user_image || `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`}
                                                                alt={comment.user_name}
                                                                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                                            />
                                                            <div className="flex-1 bg-gray-50 p-3 rounded-lg">
                                                                <div className="flex justify-between items-start mb-1">
                                                                    <span className="font-medium text-sm">{comment.user_name}</span>
                                                                    <span className="text-xs text-gray-500">{formatDate(comment.created_at)}</span>
                                                                </div>
                                                                <p className="text-gray-700 text-sm">{comment.comment}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-gray-500 text-sm italic mb-4">No comments yet.</p>
                                            )}

                                            {/* Add Comment Form */}
                                            <form onSubmit={(e) => handleCommentSubmit(thought.id, e)} className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={commentText}
                                                    onChange={(e) => setCommentText(e.target.value)}
                                                    placeholder="Write a comment..."
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                                                    disabled={addCommentMutation.isLoading}
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={!commentText.trim() || addCommentMutation.isLoading}
                                                    className="px-3 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                                >
                                                    <FaPaperPlane className="text-sm" />
                                                </button>
                                            </form>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ThoughtShare;