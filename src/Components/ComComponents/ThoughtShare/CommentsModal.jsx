import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { FaPaperPlane, FaSpinner, FaTimes, FaRegComment } from "react-icons/fa";
import { format, isValid } from "date-fns";

// Safe date formatting function
const formatDateSafely = (dateString, fallback = 'Recently') => {
    if (!dateString) return fallback;

    try {
        const date = new Date(dateString);
        return isValid(date) ? format(date, 'MMMM d, yyyy, h:mm a') : fallback;
    } catch (error) {
        return fallback;
    }
};

// Helper function to generate base64 image URL
const getBase64ImageUrl = (imageData) => {
    if (!imageData) return null;
    return imageData;
};

// Helper function to check if comment is temporary
const isTempComment = (commentId) => {
    if (!commentId) return false;
    const idString = String(commentId);
    return idString.startsWith('temp-');
};

const CommentsModal = ({ isOpen, onClose, thought, onAddComment, currentUser }) => {
    const [commentText, setCommentText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [localComments, setLocalComments] = useState([]);
    const [localCommentsCount, setLocalCommentsCount] = useState(0);
    const modalRef = useRef(null);
    const inputRef = useRef(null);
    const commentsEndRef = useRef(null);

    // Update local state when thought prop changes
    useEffect(() => {
        if (thought) {
            // Sort comments with NEWEST first (same as ThoughtShare), then reverse for display
            const sortedComments = (thought.comments || [])
                .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

            setLocalComments(sortedComments);
            setLocalCommentsCount(thought.comments_count || 0);
        }
    }, [thought]);

    // Scroll to bottom when comments change
    useEffect(() => {
        if (commentsEndRef.current) {
            commentsEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [localComments]);

    // Close modal on ESC key and focus input when opened
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden'; // Prevent background scrolling

            // Focus input when modal opens
            setTimeout(() => {
                if (inputRef.current) {
                    inputRef.current.focus();
                }
            }, 300);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    // Close modal when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (modalRef.current && !modalRef.current.contains(event.target)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (commentText.trim() && !isSubmitting && thought) {
            setIsSubmitting(true);
            try {
                // Optimistically update the UI
                const tempComment = {
                    id: `temp-${Date.now()}`,
                    user_id: currentUser?.user_id,
                    user_name: `${currentUser?.first_name} ${currentUser?.last_name}`,
                    user_image: getBase64ImageUrl(currentUser?.image_data) || `https://ui-avatars.com/api/?name=${currentUser?.first_name}+${currentUser?.last_name}&background=0D8ABC&color=fff`,
                    comment: commentText.trim(),
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                // Add new comment at the BEGINNING of the array (newest first)
                // This maintains the same order as ThoughtShare
                setLocalComments(prev => [tempComment, ...prev]);
                setLocalCommentsCount(prev => prev + 1);

                // Clear input
                setCommentText("");

                // Send to server
                await onAddComment(thought.id, commentText.trim());

                // Keep focus on input after submission
                if (inputRef.current) {
                    inputRef.current.focus();
                }
            } catch (error) {
                console.error("Failed to add comment:", error);
                // Revert optimistic update on error
                if (thought) {
                    const sortedComments = (thought.comments || [])
                        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
                    setLocalComments(sortedComments);
                    setLocalCommentsCount(thought.comments_count || 0);
                }
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    if (!isOpen || !thought) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ duration: 0.3 }}
                className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-teal-50 to-gray-50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">All Comments</h2>
                        <p className="text-sm text-gray-600 mt-1">
                            {localCommentsCount} comment{localCommentsCount !== 1 ? 's' : ''}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-200 rounded-full transition-colors duration-200"
                        aria-label="Close modal"
                    >
                        <FaTimes className="w-5 h-5 text-gray-600 hover:text-gray-800" />
                    </button>
                </div>

                {/* Modal Body - Comments List */}
                <div className="flex-1 overflow-y-auto p-6">
                    {localComments.length > 0 ? (
                        <div className="space-y-4">
                            {/* Reverse the display order so newest appears at bottom */}
                            {[...localComments].reverse().map(comment => {
                                const commentImageUrl = getBase64ImageUrl(comment.user_image);
                                const tempComment = isTempComment(comment.id);

                                return (
                                    <motion.div
                                        key={comment.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className={`flex gap-3 p-4 rounded-lg hover:bg-gray-50 transition-colors duration-200 border ${tempComment ? 'border-blue-200 bg-blue-50' : 'border-gray-100'
                                            }`}
                                    >
                                        <img
                                            src={commentImageUrl || `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`}
                                            alt={comment.user_name}
                                            className="w-10 h-10 rounded-full object-cover border-2 border-gray-300 flex-shrink-0"
                                            loading="lazy"
                                            onError={(e) => {
                                                e.target.src = `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`;
                                            }}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between mb-2">
                                                <span className="font-semibold text-gray-800 text-sm">{comment.user_name}</span>
                                                <div className="flex items-center gap-2">
                                                    {tempComment && (
                                                        <FaSpinner className="animate-spin text-blue-500 text-xs" />
                                                    )}
                                                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                                                        {formatDateSafely(comment.updated_at)}
                                                    </span>
                                                </div>
                                            </div>
                                            <p className={`text-sm leading-relaxed p-2 rounded-md border ${tempComment
                                                ? 'text-blue-700 bg-white border-blue-200'
                                                : 'text-gray-700 bg-white border-gray-200'
                                                }`}>
                                                {comment.comment}
                                            </p>
                                        </div>
                                    </motion.div>
                                );
                            })}
                            <div ref={commentsEndRef} />
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-r from-teal-100 to-blue-100 rounded-full flex items-center justify-center">
                                <FaRegComment className="w-8 h-8 text-teal-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-700 mb-2">No comments yet</h3>
                            <p className="text-gray-500 text-sm max-w-sm mx-auto">
                                Be the first to share your thoughts on this post.
                            </p>
                        </div>
                    )}
                </div>

                {/* Modal Footer - Comment Input */}
                <div className="border-t border-gray-200 p-6 bg-gray-50">
                    <form onSubmit={handleSubmit} className="flex gap-3">
                        <input
                            ref={inputRef}
                            type="text"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Write your comment here..."
                            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all duration-200"
                            disabled={isSubmitting}
                        />
                        <button
                            type="submit"
                            disabled={!commentText.trim() || isSubmitting}
                            className="px-6 py-3 bg-gradient-to-r from-teal-600 to-teal-700 text-white rounded-lg hover:from-teal-700 hover:to-teal-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md hover:shadow-lg"
                        >
                            {isSubmitting ? (
                                <FaSpinner className="animate-spin" />
                            ) : (
                                <FaPaperPlane className="text-sm" />
                            )}
                            <span className="hidden sm:inline font-medium">Post</span>
                        </button>
                    </form>
                </div>
            </motion.div>
        </div>
    );
};

export default CommentsModal;