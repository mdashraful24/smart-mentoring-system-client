import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { FaPaperPlane, FaSpinner, FaTimes, FaRegComment } from "react-icons/fa";
import { format, isValid } from "date-fns";
import { CircleAlert, TriangleAlert, X } from "lucide-react";

// Compress image
const compressImage = async (base64Data, mimetype, maxDimension = 100, quality = 0.7) => {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = base64Data;

        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Calculate new dimensions
            let width = img.width;
            let height = img.height;

            if (width > height && width > maxDimension) {
                height = (height * maxDimension) / width;
                width = maxDimension;
            } else if (height > maxDimension) {
                width = (width * maxDimension) / height;
                height = maxDimension;
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            // Get compressed base64
            const compressedBase64 = canvas.toDataURL(mimetype, quality);
            resolve(compressedBase64);
        };

        img.onerror = () => {
            console.warn("Image compression failed, using original");
            resolve(base64Data); // Fallback to original
        };
    });
};

// Safe date formatting function
const formatDateSafely = (dateString, fallback = 'Recently') => {
    if (!dateString) return fallback;

    try {
        const date = new Date(dateString);
        return isValid(date) ? format(date, 'h:mm a') : fallback;
    } catch (error) {
        return fallback;
    }
};

// Format date for grouping (just the date part)
const formatDateForGrouping = (dateString) => {
    if (!dateString) return 'Unknown Date';

    try {
        const date = new Date(dateString);
        return isValid(date) ? format(date, 'MMMM d, yyyy') : 'Unknown Date';
    } catch (error) {
        return 'Unknown Date';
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

// Group comments by date
const groupCommentsByDate = (comments) => {
    const grouped = {};

    comments.forEach(comment => {
        const dateKey = formatDateForGrouping(comment.updated_at);
        if (!grouped[dateKey]) {
            grouped[dateKey] = [];
        }
        grouped[dateKey].push(comment);
    });

    return grouped;
};

const CommentsModal = ({ isOpen, onClose, thought, onAddComment, currentUser }) => {
    const [commentText, setCommentText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [localComments, setLocalComments] = useState([]);
    const [localCommentsCount, setLocalCommentsCount] = useState(0);
    const modalRef = useRef(null);
    const inputRef = useRef(null);

    // Update local state when thought prop changes
    useEffect(() => {
        if (thought) {
            // Sort comments with NEWEST first (for display at top)
            const sortedComments = (thought.comments || [])
                .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

            setLocalComments(sortedComments);
            setLocalCommentsCount(thought.comments_count || 0);
        }
    }, [thought]);

    // Group comments by date
    const groupedComments = groupCommentsByDate(localComments);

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

    // // Close modal when clicking outside
    // useEffect(() => {
    //     const handleClickOutside = (event) => {
    //         if (modalRef.current && !modalRef.current.contains(event.target)) {
    //             onClose();
    //         }
    //     };

    //     if (isOpen) {
    //         document.addEventListener('mousedown', handleClickOutside);
    //     }

    //     return () => {
    //         document.removeEventListener('mousedown', handleClickOutside);
    //     };
    // }, [isOpen, onClose]);

    // Compress user image for comment
    const getCompressedUserImage = async () => {
        if (currentUser?.image_data && currentUser?.image_mimetype) {
            try {
                const fullImageUrl = `data:${currentUser.image_mimetype};base64,${currentUser.image_data}`;
                const compressedImage = await compressImage(fullImageUrl, currentUser.image_mimetype, 80, 0.6);
                return compressedImage;
            } catch (error) {
                console.warn("Image compression failed, using fallback:", error);
            }
        }

        // Fallback to UI avatar
        const fullName = `${currentUser?.first_name || ""} ${currentUser?.last_name || ""}`.trim() || "User";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff&size=80`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (commentText.trim() && !isSubmitting && thought) {
            setIsSubmitting(true);
            try {
                // Get compressed user image
                const compressedUserImage = await getCompressedUserImage();

                // Optimistically update the UI
                const tempComment = {
                    id: `temp-${Date.now()}`,
                    user_id: currentUser?.user_id,
                    user_name: `${currentUser?.first_name} ${currentUser?.last_name}`,
                    user_image: compressedUserImage,
                    comment: commentText.trim(),
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                // Add new comment at the TOP of the array (newest first)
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black bg-opacity-50 backdrop-blur-sm">
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] flex flex-col"
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-teal-100 to-gray-50 rounded-t-lg customized-shadow">
                    <div>
                        <h2 className="text-lg font-semibold">All Comments <strong>({localCommentsCount})</strong></h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-gray-200 rounded-full transition-colors duration-200"
                        aria-label="Close modal"
                    >
                        <X className="" />
                    </button>
                </div>

                {/* Permanent Note Banner */}
                <div className="mx-4 mt-3 mb-2 p-2 bg-red-50 border-l-4 border-red-500 rounded-r-md">
                    <div className="text-sm text-red-800">
                        <span className="font-semibold">Note:</span> Comments cannot be edited or deleted once posted. Please review before submitting.
                    </div>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto px-4 pb-4 modal-body-scroll">
                    {localComments.length > 0 ? (
                        <div className="space-y-6">
                            {/* Display comments grouped by date */}
                            {Object.entries(groupedComments).map(([date, comments]) => (
                                <div key={date} className="space-y-4">
                                    {/* Date Header */}
                                    <div className="flex justify-end text-sm font-bold drop-shadow">
                                        {date}
                                    </div>

                                    {/* Comments for this date */}
                                    <div className="space-y-4">
                                        {comments.map(comment => {
                                            const commentImageUrl = getBase64ImageUrl(comment.user_image);
                                            const tempComment = isTempComment(comment.id);

                                            return (
                                                <motion.div
                                                    key={comment.id}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className={`flex gap-3 transition-colors duration-200 ${tempComment ? 'p-2 border border-blue-200 bg-blue-50 rounded-lg' : ''
                                                        }`}
                                                >
                                                    <img
                                                        src={commentImageUrl || `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`}
                                                        alt={comment.user_name}
                                                        className="w-10 h-10 rounded-full object-cover border-2 border-gray-300 flex-shrink-0 drop-shadow"
                                                        loading="lazy"
                                                        onError={(e) => {
                                                            e.target.src = `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`;
                                                        }}
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-start justify-between">
                                                            <span className="font-semibold text-sm">{comment.user_name}</span>
                                                            <div className="flex items-center justify-center gap-2">
                                                                {tempComment && (
                                                                    <FaSpinner className="animate-spin text-blue-500 text-xs" />
                                                                )}
                                                                <span className="text-xs font-medium whitespace-nowrap">
                                                                    {formatDateSafely(comment.updated_at, 'Just now')}
                                                                </span>
                                                                {/* Permanent note for each comment */}
                                                                <div className="text-xs text-gray-500">
                                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                                    </svg>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <p className={`text-sm ${tempComment
                                                            ? 'p-2 text-blue-700 bg-white border border-blue-200 rounded-md'
                                                            : ''
                                                            }`}>
                                                            {comment.comment}
                                                        </p>
                                                        {/* Permanent note for each comment */}
                                                        {/* <div className="mt-1 text-xs text-gray-400 flex items-center gap-1">
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                            </svg>
                                                            <span>Permanent - cannot be edited or deleted</span>
                                                        </div> */}
                                                    </div>
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-r from-teal-100 to-blue-100 rounded-full flex items-center justify-center">
                                <FaRegComment className="w-8 h-8 text-teal-600" />
                            </div>
                            <h3 className="text-lg font-semibold mb-2">No comments yet</h3>
                            <p className="text-sm max-w-sm mx-auto">
                                Be the first to share your thoughts on this post.
                            </p>
                        </div>
                    )}
                </div>

                {/* Modal Footer - Comment Input */}
                <div className="border-t border-gray-300 p-3 bg-gray-100 rounded-b-lg customized-shadow">
                    <form onSubmit={handleSubmit} className="flex">
                        <input
                            ref={inputRef}
                            type="text"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Write your comment here... (Note: Comments cannot be edited or deleted)"
                            className="block w-full pl-4 pr-3 py-2.5 text-sm md:text-base rounded-l-full placeholder:text-gray-600 focus:outline-none focus:ring-0 border-2 border-r-0 border-gray-400 focus:border-teal-700"
                            disabled={isSubmitting}
                            autoFocus
                            onFocus={(e) => {
                                // Remove all focus styles
                                e.target.style.outline = 'none';
                                e.target.style.boxShadow = 'none';
                            }}
                            style={{ outline: 'none', boxShadow: 'none' }}
                        />
                        <button
                            type="submit"
                            disabled={!commentText.trim() || isSubmitting}
                            className="px-5 py-2 bg-gradient-to-t from-teal-800 to-gray-950 text-white rounded-r-full hover:bg-gradient-to-tr disabled:opacity-50 disabled:cursor-not-allowed flex items-center shadow-md"
                        >
                            {isSubmitting ? (
                                <FaSpinner className="animate-spin" />
                            ) : (
                                <FaPaperPlane className="text-base" />
                            )}
                            {/* <span className="hidden sm:inline font-medium">Post</span> */}
                        </button>
                    </form>
                </div>
            </motion.div>
        </div>
    );
};

export default CommentsModal;
