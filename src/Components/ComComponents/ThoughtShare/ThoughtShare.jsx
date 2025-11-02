import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback, useEffect, useRef } from "react";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { motion, AnimatePresence } from "framer-motion";
import { FaEdit, FaHeart, FaLightbulb, FaPaperPlane, FaRegComment, FaSpinner, FaThumbsUp, FaTrash, FaChevronDown, FaChevronUp } from "react-icons/fa";
import { FaHandsClapping } from "react-icons/fa6";
import { BsEmojiAstonishedFill } from "react-icons/bs";
import { ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, SquarePen } from "lucide-react";
import Swal from "sweetalert2";
import { debounce } from "lodash";
import ThoughtSkeleton from "./ThoughtSkeleton";
import { format, isValid } from "date-fns";
import CommentsModal from "./CommentsModal";
import { ImFolderDownload } from "react-icons/im";
import useDataFetch from "../../../Hooks/useDataFetch";

// Custom SweetAlert2 configuration
const showAlert = {
    success: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'success',
            iconColor: '#10B981',
            confirmButtonColor: '#10B981',
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#10B981]',
                htmlContainer: 'text-base',
                confirmButton: `
                    bg-gradient-to-r from-green-600 to-green-500
                    text-white font-medium py-2 px-4 rounded-md
                    shadow-md hover:shadow-lg transition-all duration-300
                `
            },
        });
    },
    error: (title, text) => {
        Swal.fire({
            title: title,
            text: text,
            icon: 'error',
            iconColor: '#EF4444',
            confirmButtonColor: '#EF4444',
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#EF4444]',
                htmlContainer: 'text-base',
                confirmButton: `
                    bg-gradient-to-r from-red-600 to-red-500
                    text-white font-medium py-2 px-4 rounded-md
                    shadow-md hover:shadow-lg transition-all duration-300
                `
            },
        });
    }
};

// Helper function to get user avatar
const getImageSrc = (userItem) => {
    if (userItem?.image_data && userItem?.image_mimetype) {
        return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
    }
    const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
};

// Helper function to compress image (using old version logic)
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

// Custom hook for screen size detection
const useScreenSize = () => {
    const [screenSize, setScreenSize] = useState({
        width: window.innerWidth,
        height: window.innerHeight,
    });

    useEffect(() => {
        const handleResize = () => {
            setScreenSize({
                width: window.innerWidth,
                height: window.innerHeight,
            });
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return {
        isLargeScreen: screenSize.width >= 1024,
        screenSize
    };
};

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

const ThoughtShare = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { profileImage } = useDataFetch();
    const queryClient = useQueryClient();
    const { isLargeScreen } = useScreenSize();

    // Existing states
    const [commentText, setCommentText] = useState("");
    const [activeCommentSections, setActiveCommentSections] = useState({});
    const [commentLoading, setCommentLoading] = useState({});
    const [reactionLoading, setReactionLoading] = useState({});
    const [showReactionPicker, setShowReactionPicker] = useState({});
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [isManualRefreshing, setIsManualRefreshing] = useState(false);
    const [showSkeletonOnRefresh, setShowSkeletonOnRefresh] = useState(false);
    const [reactionPickerTimeout, setReactionPickerTimeout] = useState({});
    const [showReactionDetails, setShowReactionDetails] = useState({});
    const [showOnlyMyPosts, setShowOnlyMyPosts] = useState(false);
    const [hasUserPosts, setHasUserPosts] = useState(false);
    const [commentsModal, setCommentsModal] = useState({ isOpen: false, thought: null });

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [showPageDropdown, setShowPageDropdown] = useState(false);
    const [showItemsPerPageDropdown, setShowItemsPerPageDropdown] = useState(false);

    // Refs for click outside detection
    const reactionPickerRefs = useRef({});
    const reactionDetailsRefs = useRef({});
    const pageDropdownRef = useRef(null);
    const itemsPerPageDropdownRef = useRef(null);

    // Fetch thoughts with optimized settings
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
            const response = await axiosSecure.get(`/thoughts?department=${user.department}&timestamp=${Date.now()}`);

            // Validate dates in the response
            const thoughtsWithValidDates = response.data.map(thought => ({
                ...thought,
                updated_at: thought.updated_at || new Date().toISOString(),
                comments: (thought.comments || [])
                    .map(comment => ({
                        ...comment,
                        updated_at: comment.updated_at || new Date().toISOString()
                    }))
                    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)) // Sort comments newest first
            }));

            return thoughtsWithValidDates;
        },
        enabled: !!user?.department,
        staleTime: 0,
        cacheTime: 5 * 60 * 1000,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
    });

    // Check if user has any posts
    useEffect(() => {
        if (thoughts.length > 0 && user) {
            const userHasPosts = thoughts.some(thought =>
                thought.author_id === user.user_id || thought.author_email === user.email
            );
            setHasUserPosts(userHasPosts);
        } else {
            setHasUserPosts(false);
        }
    }, [thoughts, user]);

    // Filter thoughts to show only user's posts if filter is enabled
    const filteredThoughts = showOnlyMyPosts
        ? thoughts.filter(thought => isAuthor(thought))
        : thoughts;

    // Pagination calculations
    const totalItems = filteredThoughts.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentThoughts = filteredThoughts.slice(startIndex, endIndex);

    // Available items per page options
    const itemsPerPageOptions = [5, 10, 15, 20, 25, 50];

    // Initialize active comment sections when thoughts load
    useEffect(() => {
        if (thoughts.length > 0) {
            const initialActiveSections = {};
            thoughts.forEach(thought => {
                // Automatically open comments section if comments exist
                if (thought.comments && thought.comments.length > 0) {
                    initialActiveSections[thought.id] = "list";
                }
            });
            setActiveCommentSections(initialActiveSections);
        }
    }, [thoughts]);

    // Reset to first page when filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [showOnlyMyPosts, itemsPerPage]);

    // Add click outside listener for dropdowns
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Close reaction pickers
            Object.entries(reactionPickerRefs.current).forEach(([thoughtId, ref]) => {
                if (ref && !ref.contains(event.target)) {
                    // Check if the click is not on the react button itself
                    const reactButton = document.querySelector(`button[data-thought-id="${thoughtId}"]`);
                    if (!reactButton || !reactButton.contains(event.target)) {
                        setShowReactionPicker(prev => ({ ...prev, [thoughtId]: false }));
                    }
                }
            });

            // Close reaction details
            Object.entries(reactionDetailsRefs.current).forEach(([thoughtId, ref]) => {
                if (ref && !ref.contains(event.target)) {
                    // Check if the click is not on the reaction count itself
                    const reactionCount = document.querySelector(`span[data-reaction-count="${thoughtId}"]`);
                    if (!reactionCount || !reactionCount.contains(event.target)) {
                        setShowReactionDetails(prev => ({ ...prev, [thoughtId]: false }));
                    }
                }
            });

            // Close page dropdown
            if (pageDropdownRef.current && !pageDropdownRef.current.contains(event.target)) {
                setShowPageDropdown(false);
            }

            // Close items per page dropdown
            if (itemsPerPageDropdownRef.current && !itemsPerPageDropdownRef.current.contains(event.target)) {
                setShowItemsPerPageDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Cleanup timeouts on unmount
    useEffect(() => {
        return () => {
            Object.values(reactionPickerTimeout).forEach(timeoutId => {
                clearTimeout(timeoutId);
            });
        };
    }, [reactionPickerTimeout]);

    // Debounced refresh function
    const debouncedRefresh = useCallback(
        debounce(async () => {
            setIsManualRefreshing(true);
            setShowSkeletonOnRefresh(true);
            try {
                await refetch();
            } finally {
                setIsManualRefreshing(false);
                setTimeout(() => setShowSkeletonOnRefresh(false), 300);
            }
        }, 300),
        []
    );

    // Handle manual refresh
    const handleRefresh = () => {
        if (!isManualRefreshing) {
            debouncedRefresh();
        }
    };

    // Toggle show only my posts filter
    const toggleShowOnlyMyPosts = () => {
        setShowOnlyMyPosts(prev => !prev);
    };

    // Pagination handlers
    const goToPage = (pageNumber) => {
        setCurrentPage(pageNumber);
        setShowPageDropdown(false);
    };

    const handleItemsPerPageChange = (newItemsPerPage) => {
        setItemsPerPage(newItemsPerPage);
        setCurrentPage(1); // Reset to first page when changing items per page
        setShowItemsPerPageDropdown(false);
    };

    const nextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    };

    const prevPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    // Generate page numbers for dropdown
    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
    }

    // Mutation for adding a comment with optimistic updates
    const addCommentMutation = useMutation({
        mutationFn: async ({ thoughtId, comment }) => {
            let compressedImage = null;

            // Compress user image before sending (using old version logic)
            if (user?.image_data && user?.image_mimetype) {
                const fullImageUrl = `data:${user.image_mimetype};base64,${user.image_data}`;
                compressedImage = await compressImage(fullImageUrl, user.image_mimetype, 80, 0.6);
            } else {
                // Fallback to UI avatar if no user image
                const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || "User";
                compressedImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff&size=80`;
            }

            const requestData = {
                userId: user.user_id,
                userName: `${user.first_name} ${user.last_name}`,
                userImage: compressedImage,
                comment: comment
            };

            const response = await axiosSecure.post(`/thoughts/${thoughtId}/comment`, requestData);
            return response.data;
        },
        onMutate: async (variables) => {
            await queryClient.cancelQueries(['thoughts', user?.department]);
            const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

            queryClient.setQueryData(['thoughts', user?.department], (old) => {
                return old.map(thought => {
                    if (thought.id === variables.thoughtId) {
                        // Add new comment at the beginning of the array instead of the end
                        return {
                            ...thought,
                            comments: [
                                {
                                    id: `temp-${Date.now()}`,
                                    user_id: user.user_id,
                                    user_name: `${user.first_name} ${user.last_name}`,
                                    user_image: getImageSrc(user),
                                    comment: variables.comment,
                                    created_at: new Date().toISOString(),
                                    updated_at: new Date().toISOString()
                                },
                                ...(thought.comments || []) // Spread existing comments after the new one
                            ],
                            comments_count: (thought.comments_count || 0) + 1
                        };
                    }
                    return thought;
                });
            });

            return { previousThoughts };
        },
        onError: (err, variables, context) => {
            queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
            showAlert.error("Error", err.response?.data?.error || "Failed to add comment. Please try again.");
        },
        onSettled: () => {
            queryClient.invalidateQueries(['thoughts', user?.department]);
        }
    });

    // Mutation for adding/updating a reaction with optimistic updates
    const addReactionMutation = useMutation({
        mutationFn: async ({ thoughtId, reaction }) => {
            setReactionLoading(prev => ({ ...prev, [thoughtId]: true }));
            const response = await axiosSecure.post(`/thoughts/${thoughtId}/react`, {
                userId: user.user_id,
                reaction: reaction
            });
            return response.data;
        },
        onMutate: async (variables) => {
            await queryClient.cancelQueries(['thoughts', user?.department]);
            const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

            queryClient.setQueryData(['thoughts', user?.department], (old) => {
                return old.map(thought => {
                    if (thought.id === variables.thoughtId) {
                        const existingReactionIndex = thought.reactions?.findIndex(r => r.user_id === user.user_id) || -1;

                        let newReactions;
                        if (existingReactionIndex >= 0) {
                            newReactions = [...thought.reactions];
                            newReactions[existingReactionIndex] = {
                                ...newReactions[existingReactionIndex],
                                reaction: variables.reaction
                            };
                        } else {
                            newReactions = [
                                ...(thought.reactions || []),
                                {
                                    user_id: user.user_id,
                                    reaction: variables.reaction
                                }
                            ];
                        }

                        return {
                            ...thought,
                            reactions: newReactions
                        };
                    }
                    return thought;
                });
            });

            return { previousThoughts };
        },
        onError: (err, variables, context) => {
            queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
        },
        onSettled: (data, error, variables) => {
            queryClient.invalidateQueries(['thoughts', user?.department]);
            setReactionLoading(prev => ({ ...prev, [variables.thoughtId]: false }));
        }
    });

    // Mutation for deleting a thought with optimistic updates
    const deleteThoughtMutation = useMutation({
        mutationFn: async (thoughtId) => {
            const response = await axiosSecure.delete(`/thoughts/${thoughtId}`);
            return response.data;
        },
        onMutate: async (thoughtId) => {
            await queryClient.cancelQueries(['thoughts', user?.department]);
            const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

            queryClient.setQueryData(['thoughts', user?.department], (old) => {
                return old.filter(thought => thought.id !== thoughtId);
            });

            return { previousThoughts };
        },
        onError: (err, variables, context) => {
            queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
            showAlert.error("Error", err.response?.data?.error || "Failed to delete thought. Please try again.");
        },
        onSettled: () => {
            queryClient.invalidateQueries(['thoughts', user?.department]);
            setDeleteConfirm(null);
        }
    });

    // Open comments modal
    const openCommentsModal = (thought) => {
        setCommentsModal({ isOpen: true, thought });
    };

    // Close comments modal
    const closeCommentsModal = () => {
        setCommentsModal({ isOpen: false, thought: null });
    };

    // Handle comment submission from modal
    const handleModalCommentSubmit = async (thoughtId, commentText) => {
        return new Promise((resolve, reject) => {
            addCommentMutation.mutate(
                { thoughtId, comment: commentText },
                {
                    onSuccess: (data) => {
                        resolve(data);
                    },
                    onError: (error) => {
                        reject(error);
                    }
                }
            );
        });
    };

    // Toggle comment section visibility - show only input field when clicking Comment button
    const toggleCommentInput = (thoughtId) => {
        setActiveCommentSections(prev => ({
            ...prev,
            [thoughtId]: prev[thoughtId] === "input" ? null : "input"
        }));
    };

    // Toggle comments list visibility - show all comments when clicking comments count
    const toggleCommentsList = (thoughtId) => {
        setActiveCommentSections(prev => {
            // If already showing list, close it
            if (prev[thoughtId] === "list") {
                return { ...prev, [thoughtId]: null };
            }
            // Otherwise, show the list
            return { ...prev, [thoughtId]: "list" };
        });
    };

    // Toggle reaction picker
    const toggleReactionPicker = (thoughtId) => {
        setShowReactionPicker(prev => ({
            ...prev,
            [thoughtId]: !prev[thoughtId]
        }));
    };

    // Toggle reaction details
    const toggleReactionDetails = (thoughtId) => {
        setShowReactionDetails(prev => ({
            ...prev,
            [thoughtId]: !prev[thoughtId]
        }));
    };

    // Handle comment submission
    const handleCommentSubmit = (thoughtId, e) => {
        e.preventDefault();
        if (commentText.trim()) {
            setCommentLoading(prev => ({ ...prev, [thoughtId]: true }));
            addCommentMutation.mutate(
                { thoughtId, comment: commentText.trim() },
                {
                    onSettled: () => {
                        setCommentLoading(prev => ({ ...prev, [thoughtId]: false }));
                        setCommentText("");
                    }
                }
            );
        }
    };

    // Handle reaction selection
    const handleReaction = (thoughtId, reaction) => {
        addReactionMutation.mutate({ thoughtId, reaction });
        setShowReactionPicker(prev => ({ ...prev, [thoughtId]: false }));
    };

    // Handle file download
    const handleFileDownload = async (thought) => {
        if (!thought.file_data || !thought.file_name) {
            showAlert.error("Error", "File not available for download");
            return;
        }

        try {
            // Create a blob from base64 data
            const byteCharacters = atob(thought.file_data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: thought.file_type });

            // Create download link
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = thought.file_name;
            document.body.appendChild(link);
            link.click();

            // Clean up
            window.URL.revokeObjectURL(url);
            document.body.removeChild(link);
        } catch (error) {
            console.error("Error downloading file:", error);
            showAlert.error("Error", "Failed to download file");
        }
    };

    // Confirm delete
    const confirmDelete = (thoughtId) => {
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'question',
            iconColor: '#0d9488',
            showCancelButton: true,
            confirmButtonColor: '#0d9488',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, delete it!',
            backdrop: `
                rgba(16,185,129,0.1)
                no-repeat
                center top
            `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-90 md:scale-100',
                title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
                htmlContainer: 'text-base',
                confirmButton: `
                    bg-gradient-to-r from-teal-600 to-teal-500
                    text-white font-medium py-2 px-4 rounded-md
                    shadow-md hover:shadow-lg transition-all duration-300
                `,
                cancelButton: `
                    py-2 px-4 rounded-md transition-colors
                `
            },
        }).then((result) => {
            if (result.isConfirmed) {
                deleteThoughtMutation.mutate(thoughtId);
            }
        });
    };

    // Using function declaration (gets hoisted)
    function isAuthor(thought) {
        return user && (thought.author_id === user.user_id || thought.author_email === user.email);
    }

    // Get user's reaction for a thought
    const getUserReaction = (thought) => {
        if (!thought.reactions || !user) return null;
        return thought.reactions.find(r => r.user_id === user.user_id);
    };

    // Get reaction icon based on type
    const getReactionIcon = (reactionType) => {
        switch (reactionType) {
            case 'like': return <FaThumbsUp className="text-blue-600" />;
            case 'love': return <FaHeart className="text-red-600" />;
            case 'celebrate': return <FaHandsClapping className="text-green-600" />;
            case 'insightful': return <FaLightbulb className="text-yellow-500" />;
            case 'wow': return <BsEmojiAstonishedFill className="text-sky-600" />;
            default: return <FaThumbsUp className="text-blue-600" />;
        }
    };

    // Get reaction count text
    const getReactionCountText = (thought) => {
        if (!thought.reactions || thought.reactions.length === 0) return null;

        const count = thought.reactions.length;
        if (count === 1) return "1 reaction";
        return `${count} reactions`;
    };

    // Get individual reaction counts
    const getIndividualReactionCounts = (thought) => {
        if (!thought.reactions || thought.reactions.length === 0) return null;

        const counts = {
            like: 0,
            love: 0,
            celebrate: 0,
            insightful: 0,
            wow: 0,
        };

        thought.reactions.forEach(reaction => {
            if (counts.hasOwnProperty(reaction.reaction)) {
                counts[reaction.reaction]++;
            }
        });

        return counts;
    };

    // Get the latest thought data for the modal
    const currentThought = thoughts.find(t => t.id === commentsModal.thought?.id) || commentsModal.thought;

    return (
        <div className='pt-20 pb-8 px-3 min-h-screen'>
            <Helmet>
                <title>Thought Share | Smart Mentoring System</title>
            </Helmet>

            <div className="max-w-6xl w-full mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-row sm:items-center justify-between gap-4 mb-6"
                >
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold">Thought Share</h1>
                    </div>
                    <div className="flex flex-row flex-wrap items-center gap-3 lg:gap-5">
                        <button
                            onClick={handleRefresh}
                            disabled={isLoading || isManualRefreshing}
                            className={`px-3 py-2 font-medium rounded-lg transition-all duration-0 flex flex-wrap items-center justify-center gap-2 shadow-sm ${isManualRefreshing
                                ? 'bg-teal-100 text-teal-800 border-b-2 border-teal-700'
                                : 'bg-gray-300 hover:bg-gray-200'
                                }`}
                        >
                            <span className={`${isManualRefreshing ? 'animate-spin' : ''}`}><RefreshCw className="w-4 h-4" /></span>
                            <span className="hidden md:block">{isManualRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                        </button>

                        {hasUserPosts && (
                            <button
                                onClick={toggleShowOnlyMyPosts}
                                className={`px-3 py-2 font-medium rounded-lg transition-all duration-0 flex items-center justify-center gap-2 shadow-sm ${showOnlyMyPosts
                                    ? 'bg-teal-100 text-teal-800 border-b-2 border-teal-700'
                                    : 'bg-gray-300 hover:bg-gray-200'
                                    }`}
                            >
                                <ShieldCheck className="w-4 h-4" />
                                <span className="hidden md:block">{showOnlyMyPosts ? 'Showing Posts' : 'My Posts'}</span>
                            </button>
                        )}

                        <Link
                            to="/thought-share/post-thought"
                            className="px-3 py-2 bg-gradient-to-t from-teal-700 to-gray-800 text-white font-medium rounded-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:from-teal-800 hover:to-teal-950"
                        >
                            <SquarePen className="w-4 h-4" />
                            <span className="hidden md:block">Post Thought</span>
                        </Link>
                    </div>
                </motion.div>

                {/* Filter Status Message */}
                {showOnlyMyPosts && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-gradient-to-r from-teal-100/80 to-teal-50/80 border-l-4 border-teal-700 text-teal-800 p-4 mb-6 rounded-lg flex items-center justify-between"
                    >
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            <p>Showing only your posts</p>
                        </div>
                        <button
                            onClick={toggleShowOnlyMyPosts}
                            className="text-teal-700 hover:text-teal-900 text-sm font-medium underline"
                        >
                            Show all posts
                        </button>
                    </motion.div>
                )}

                {/* Error Message */}
                {isError && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border-l-4 border-red-500 text-red-700 font-medium p-4 mb-6 rounded-lg"
                    >
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p>{error?.response?.data?.error || "Failed to load thoughts. Please try again."}</p>
                        </div>
                        <button
                            onClick={handleRefresh}
                            className="mt-2 px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-sm font-medium rounded-lg transition-colors duration-200"
                        >
                            Retry
                        </button>
                    </motion.div>
                )}

                {/* Loading State - Initial load OR manual refresh with skeleton */}
                {(isLoading || showSkeletonOnRefresh) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid gap-6"
                    >
                        {[...Array(3)].map((_, i) => (
                            <ThoughtSkeleton key={i} />
                        ))}
                    </motion.div>
                )}

                {/* Empty State - Only show when not loading and not refreshing */}
                {!isLoading && !isError && !showSkeletonOnRefresh && !isManualRefreshing && filteredThoughts.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-xl shadow-sm p-8 text-center"
                    >
                        <div className="max-w-lg mx-auto">
                            <div className="w-14 h-14 mx-auto mb-6 bg-gradient-to-r from-teal-100/80 to-teal-300/80 shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                            </div>
                            <h3 className="text-lg md:text-xl font-semibold mb-2">
                                {showOnlyMyPosts
                                    ? "You haven't posted any thoughts yet"
                                    : "No thoughts yet in your department"
                                }
                            </h3>
                            <p className="text-gray-600 mb-6">
                                {showOnlyMyPosts
                                    ? "Share your first thoughts with everyone in your department."
                                    : "Share your initial thoughts with everyone in your department."
                                }
                            </p>
                            {showOnlyMyPosts && (
                                <button
                                    onClick={toggleShowOnlyMyPosts}
                                    className="px-4 py-2 bg-gradient-to-l hover:bg-gradient-to-r from-teal-100/80 to-teal-300/80 text-teal-800 font-medium rounded-lg transition-colors"
                                >
                                    View all posts
                                </button>
                            )}
                        </div>
                    </motion.div>
                )}

                {/* Thoughts List - Only show when not loading and not refreshing */}
                {!isLoading && !isError && !showSkeletonOnRefresh && !isManualRefreshing && filteredThoughts.length > 0 && (
                    <>
                        <div className="grid gap-6">
                            <AnimatePresence>
                                {currentThoughts.map((thought, index) => {
                                    const userReaction = getUserReaction(thought);
                                    const isThoughtAuthor = isAuthor(thought);
                                    const isReactionLoading = reactionLoading[thought.id];
                                    const hasComments = thought.comments && thought.comments.length > 0;
                                    const authorImageUrl = getBase64ImageUrl(thought.author_image);

                                    return (
                                        <motion.div
                                            key={thought.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            transition={{ duration: 0.3, delay: index * 0.05 }}
                                            className="bg-white rounded-xl shadow-md overflow-hidden hover:border-b hover:border-teal-500 hover:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-all duration-0"
                                        >
                                            <div className="p-4 md:p-6">
                                                {/* Author Info and Actions */}
                                                <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
                                                    <div className="flex items-center gap-2 md:gap-4 flex-1">
                                                        <img
                                                            src={authorImageUrl || `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`}
                                                            alt={thought.author_name}
                                                            className="w-12 h-12 rounded-full object-cover border-2 border-gray-300 customized-shadow"
                                                            loading="lazy"
                                                            onError={(e) => {
                                                                e.target.src = `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`;
                                                            }}
                                                        />
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <h3 className="font-semibold text-gray-800 truncate">{thought.author_name}</h3>
                                                                {thought.author_designation && (
                                                                    <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full whitespace-nowrap">
                                                                        {thought.author_designation}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-sm font-medium truncate mt-0.5">{thought.author_department}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-between items-center gap-2">
                                                        <div className="text-sm whitespace-nowrap sm:text-right sm:pl-2 font-medium">
                                                            {formatDateSafely(thought.updated_at)}
                                                        </div>
                                                        {isThoughtAuthor && (
                                                            <div className="flex gap-1">
                                                                <Link
                                                                    to={`/thought-share/edit-thought/${thought.id}`}
                                                                    className="p-1.5 hover:text-blue-600 transition-colors rounded-md hover:bg-blue-50"
                                                                    title="Edit thought"
                                                                >
                                                                    <FaEdit />
                                                                </Link>
                                                                <button
                                                                    onClick={() => confirmDelete(thought.id)}
                                                                    className="p-1.5 hover:text-red-600 transition-colors rounded-md hover:bg-red-50"
                                                                    title="Delete thought"
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Thought Content */}
                                                <div className="text-sm lg:text-base font-medium whitespace-pre-line bg-gray-100 p-4 rounded-lg space-y-3">
                                                    <div>
                                                        {thought.content}
                                                    </div>

                                                    {/* File Attachment */}
                                                    {thought.file_name && thought.file_data && (
                                                        <div className="flex justify-end">
                                                            <button
                                                                onClick={() => handleFileDownload(thought)}
                                                                className="hover:scale-105"
                                                                title={`Download file ${Math.round(thought.file_size / 1024)} kb`}
                                                            >
                                                                <ImFolderDownload className="w-7 h-7 text-teal-900" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Reactions and Comments Count */}
                                                <div className="mt-4 flex justify-between items-center text-sm font-medium">
                                                    <div className="flex items-center relative">
                                                        {thought.reactions && thought.reactions.length > 0 && (
                                                            <>
                                                                <div className="flex -space-x-1.5">
                                                                    {Object.entries(
                                                                        thought.reactions.reduce((acc, reaction) => {
                                                                            acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
                                                                            return acc;
                                                                        }, {})
                                                                    )
                                                                        .slice(0, 3)
                                                                        .map(([reactionType, count], idx) => (
                                                                            <div
                                                                                key={idx}
                                                                                className="w-5 h-5 rounded-full bg-gray-100 drop-shadow flex items-center justify-center relative group"
                                                                                title={`${count} ${reactionType} reaction${count > 1 ? 's' : ''}`}
                                                                            >
                                                                                {getReactionIcon(reactionType)}
                                                                            </div>
                                                                        ))}
                                                                    {Object.entries(
                                                                        thought.reactions.reduce((acc, reaction) => {
                                                                            acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
                                                                            return acc;
                                                                        }, {})
                                                                    ).length > 3 && (
                                                                            <div className="w-5 h-5 rounded-full bg-gray-100 border border-white shadow-sm flex items-center justify-center text-xs font-medium">
                                                                                +{Object.entries(
                                                                                    thought.reactions.reduce((acc, reaction) => {
                                                                                        acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
                                                                                        return acc;
                                                                                    }, {})
                                                                                ).length - 3}
                                                                            </div>
                                                                        )}
                                                                </div>
                                                                <span
                                                                    onClick={() => toggleReactionDetails(thought.id)}
                                                                    data-reaction-count={thought.id}
                                                                    className="ml-2 cursor-pointer text-teal-800 text-sm lg:text-base font-semibold transition-colors"
                                                                >
                                                                    {getReactionCountText(thought)}
                                                                </span>

                                                                {showReactionDetails[thought.id] && (
                                                                    <div
                                                                        ref={el => reactionDetailsRefs.current[thought.id] = el}
                                                                        className="absolute bottom-full left-0 mb-2 bg-white rounded-lg shadow-lg px-3 py-2 z-10 border border-gray-200 min-w-[115px]"
                                                                    >
                                                                        <div className="space-y-2">
                                                                            {Object.entries(getIndividualReactionCounts(thought) || {}).map(([reaction, count]) => (
                                                                                count > 0 && (
                                                                                    <div key={reaction} className="flex items-center justify-between drop-shadow">
                                                                                        <span className="flex items-center gap-2">
                                                                                            {getReactionIcon(reaction)}
                                                                                        </span>
                                                                                        <span className="font-semibold">{count}</span>
                                                                                    </div>
                                                                                )
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                    {thought.comments_count > 0 && (
                                                        <button
                                                            onClick={() => openCommentsModal(thought)}
                                                            className="text-teal-800 text-sm lg:text-base font-semibold cursor-pointer"
                                                        >
                                                            {thought.comments_count} comment{thought.comments_count !== 1 ? 's' : ''}
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Action Buttons */}
                                                <div className="flex justify-between lg:justify-around mt-3 border-y border-gray-100 py-2">
                                                    <div className="relative">
                                                        <button
                                                            onClick={() => {
                                                                // On small/medium screens, toggle on click
                                                                if (!isLargeScreen) {
                                                                    toggleReactionPicker(thought.id);
                                                                }
                                                            }}
                                                            onMouseEnter={() => {
                                                                // On large screens, show on hover
                                                                if (isLargeScreen) {
                                                                    setShowReactionPicker(prev => ({ ...prev, [thought.id]: true }));
                                                                }

                                                                // Clear any existing timeout
                                                                if (reactionPickerTimeout[thought.id]) {
                                                                    clearTimeout(reactionPickerTimeout[thought.id]);
                                                                }
                                                            }}
                                                            onMouseLeave={() => {
                                                                // Set timeout to hide after a delay
                                                                const timeoutId = setTimeout(() => {
                                                                    setShowReactionPicker(prev => ({ ...prev, [thought.id]: false }));
                                                                }, 300);
                                                                setReactionPickerTimeout(prev => ({ ...prev, [thought.id]: timeoutId }));
                                                            }}
                                                            disabled={isReactionLoading}
                                                            data-thought-id={thought.id}
                                                            className={`flex items-center gap-2 text-xl hover:bg-gray-100 font-medium px-3 py-2 rounded-lg transition-colors drop-shadow ${userReaction
                                                                ? userReaction.reaction === 'like' ? 'text-blue-700 bg-blue-100'
                                                                    : userReaction.reaction === 'love' ? 'text-red-700 bg-red-100'
                                                                        : userReaction.reaction === 'celebrate' ? 'text-green-700 bg-green-100'
                                                                            : userReaction.reaction === 'wow' ? 'text-sky-700 bg-sky-50'
                                                                                : userReaction.reaction === 'insightful' ? 'text-yellow-700 bg-yellow-50'
                                                                                    : 'text-gray-500 hover:bg-gray-100'
                                                                : 'hover:bg-gray-100'
                                                                } disabled:opacity-50`}
                                                        >
                                                            {isReactionLoading ? (
                                                                <FaSpinner className="animate-spin text-lg" />
                                                            ) : userReaction ? (
                                                                getReactionIcon(userReaction.reaction)
                                                            ) : (
                                                                <FaThumbsUp />
                                                            )}
                                                        </button>

                                                        {showReactionPicker[thought.id] && (
                                                            <div
                                                                ref={el => reactionPickerRefs.current[thought.id] = el}
                                                                className="absolute bottom-full left-0 mb-2 bg-white rounded-full shadow-lg p-2 flex items-center gap-1 z-10 border border-gray-200"
                                                                onMouseEnter={() => {
                                                                    // Clear timeout when entering the picker
                                                                    if (reactionPickerTimeout[thought.id]) {
                                                                        clearTimeout(reactionPickerTimeout[thought.id]);
                                                                    }
                                                                }}
                                                                onMouseLeave={() => {
                                                                    // Hide the picker when leaving
                                                                    const timeoutId = setTimeout(() => {
                                                                        setShowReactionPicker(prev => ({ ...prev, [thought.id]: false }));
                                                                    }, 300);
                                                                    setReactionPickerTimeout(prev => ({ ...prev, [thought.id]: timeoutId }));
                                                                }}
                                                            >
                                                                {/* LIKE */}
                                                                <button
                                                                    onClick={() => handleReaction(thought.id, 'like')}
                                                                    className="p-2"
                                                                    disabled={isReactionLoading}
                                                                >
                                                                    {isReactionLoading ? (
                                                                        <FaSpinner className="animate-spin text-blue-600 text-lg" />
                                                                    ) : (
                                                                        <div className="relative group inline-block">
                                                                            <FaThumbsUp
                                                                                className="text-blue-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
                                                                            />
                                                                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                                                                                Like
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </button>

                                                                {/* LOVE */}
                                                                <button
                                                                    onClick={() => handleReaction(thought.id, 'love')}
                                                                    className="p-2"
                                                                    disabled={isReactionLoading}
                                                                >
                                                                    {isReactionLoading ? (
                                                                        <FaSpinner className="animate-spin text-red-600 text-lg" />
                                                                    ) : (
                                                                        <div className="relative group inline-block">
                                                                            <FaHeart
                                                                                className="text-red-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
                                                                            />
                                                                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                                                                                Love
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </button>

                                                                {/* CELEBRATE */}
                                                                <button
                                                                    onClick={() => handleReaction(thought.id, 'celebrate')}
                                                                    className="p-2"
                                                                    disabled={isReactionLoading}
                                                                >
                                                                    {isReactionLoading ? (
                                                                        <FaSpinner className="animate-spin text-green-600 text-lg" />
                                                                    ) : (
                                                                        <div className="relative group inline-block">
                                                                            <FaHandsClapping
                                                                                className="text-green-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
                                                                            />
                                                                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                                                                                Celebrate
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </button>

                                                                {/* INSIGHTFUL */}
                                                                <button
                                                                    onClick={() => handleReaction(thought.id, 'insightful')}
                                                                    className="p-2"
                                                                    disabled={isReactionLoading}
                                                                >
                                                                    {isReactionLoading ? (
                                                                        <FaSpinner className="animate-spin text-yellow-600 text-lg" />
                                                                    ) : (
                                                                        <div className="relative group inline-block">
                                                                            <FaLightbulb
                                                                                className="text-yellow-500 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
                                                                            />
                                                                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                                                                                Insightful
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </button>

                                                                {/* WOW */}
                                                                <button
                                                                    onClick={() => handleReaction(thought.id, 'wow')}
                                                                    className="p-2"
                                                                    disabled={isReactionLoading}
                                                                >
                                                                    {isReactionLoading ? (
                                                                        <FaSpinner className="animate-spin text-yellow-600 text-lg" />
                                                                    ) : (
                                                                        <div className="relative group inline-block">
                                                                            <BsEmojiAstonishedFill
                                                                                className="text-sky-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
                                                                            />
                                                                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                                                                                Wow
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Comments Button */}
                                                    <button
                                                        onClick={() => toggleCommentInput(thought.id)}
                                                        className="hidden md:flex items-center gap-2 text-sm lg:text-base font-semibold px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors"
                                                    >
                                                        <FaRegComment />
                                                        <span>Comment</span>
                                                    </button>

                                                    <button
                                                        onClick={() => toggleCommentInput(thought.id)}
                                                        className="md:hidden hover:text-teal-700 text-sm lg:text-base font-semibold flex items-center gap-1"
                                                    >
                                                        <FaRegComment />
                                                        <span>Comment</span>
                                                    </button>
                                                </div>

                                                {/* Comment Input Field (shown when clicking Comment button) */}
                                                {activeCommentSections[thought.id] === "input" && (
                                                    <div className="my-4">
                                                        <form onSubmit={(e) => handleCommentSubmit(thought.id, e)} className="flex gap-2">
                                                            <input
                                                                type="text"
                                                                value={commentText}
                                                                onChange={(e) => setCommentText(e.target.value)}
                                                                placeholder="Write a comment..."
                                                                className="block w-full pl-3 pr-3 py-2.5 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                                                disabled={addCommentMutation.isLoading}
                                                            />
                                                            <button
                                                                type="submit"
                                                                disabled={!commentText.trim() || addCommentMutation.isLoading || commentLoading[thought.id]}
                                                                className="px-3.5 bg-gradient-to-t from-teal-800 to-gray-950 text-white rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                                            >
                                                                {commentLoading[thought.id] ? (
                                                                    <FaSpinner className="animate-spin" />
                                                                ) : (
                                                                    <FaPaperPlane className="text-sm" />
                                                                )}
                                                            </button>
                                                        </form>
                                                    </div>
                                                )}

                                                {/* Comments List (shown automatically when comments exist or when clicking comments count) */}
                                                {(activeCommentSections[thought.id] === "list" || hasComments) && (
                                                    <div className="pt-4">
                                                        <h4 className="text-sm lg:text-base font-bold mb-4">Recent Comments</h4>

                                                        {/* Comments List */}
                                                        {thought.comments && thought.comments.length > 0 ? (
                                                            <div className="space-y-4 mb-4">
                                                                {thought.comments.slice(0, 3).map(comment => {
                                                                    const commentImageUrl = getBase64ImageUrl(comment.user_image);

                                                                    return (
                                                                        <div key={comment.id} className="flex gap-3 lg:gap-5 transition-shadow duration-300 rounded-lg p-1 md:px-3 md:py-1 hover:shadow-md">
                                                                            <img
                                                                                src={commentImageUrl || `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`}
                                                                                alt={comment.user_name}
                                                                                className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-gray-300"
                                                                                loading="lazy"
                                                                                onError={(e) => {
                                                                                    e.target.src = `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`;
                                                                                }}
                                                                            />
                                                                            <div className="flex-1">
                                                                                <div className="flex justify-between items-start">
                                                                                    <span className="text-xs lg:text-sm font-semibold">{comment.user_name}</span>
                                                                                    <span className="text-xs">{formatDateSafely(comment.updated_at)}</span>
                                                                                </div>
                                                                                <p className="text-xs lg:text-sm">{comment.comment}</p>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        ) : (
                                                            <p className="text-sm italic mb-4">No comments yet. Be the first to comment!</p>
                                                        )}

                                                        <div>
                                                            {/* View All Comments Button */}
                                                            {thought.comments.length > 3 && (
                                                                <button
                                                                    onClick={() => openCommentsModal(thought)}
                                                                    className="text-sm text-teal-800 font-semibold drop-shadow flex items-center gap-1"
                                                                >
                                                                    See more ({thought.comments.length - 3})
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3 }}
                                className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 p-4 bg-white rounded-xl shadow-sm"
                            >
                                {/* Items per page selector */}
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">Show:</span>
                                    <div className="relative" ref={itemsPerPageDropdownRef}>
                                        <button
                                            onClick={() => setShowItemsPerPageDropdown(!showItemsPerPageDropdown)}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-400 rounded-lg shadow-sm hover:bg-teal-50 transition-colors"
                                        >
                                            <strong className="text-sm">{itemsPerPage}</strong>
                                            {showItemsPerPageDropdown ? (
                                                <FaChevronUp className="w-3 h-3 text-gray-600" />
                                            ) : (
                                                <FaChevronDown className="w-3 h-3 text-gray-600" />
                                            )}
                                        </button>
                                        {showItemsPerPageDropdown && (
                                            <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-400 rounded-lg customized-shadow z-10 overflow-hidden">
                                                {itemsPerPageOptions.map(option => (
                                                    <button
                                                        key={option}
                                                        onClick={() => handleItemsPerPageChange(option)}
                                                        className={`block w-full text-center px-3 py-2 text-sm hover:bg-teal-100 transition-colors ${itemsPerPage === option ? 'bg-teal-100 text-teal-800 font-semibold' : ''
                                                            }`}
                                                    >
                                                        {option}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-sm">per page</span>
                                </div>

                                {/* Page info and navigation */}
                                <div className="flex items-center gap-4">
                                    {/* Page info */}
                                    <div className="hidden md:block text-sm">
                                        Showing <strong>{startIndex + 1}</strong> to{' '}
                                        <strong>{Math.min(endIndex, totalItems)}</strong> of{' '}
                                        <strong>{totalItems}</strong> thoughts
                                    </div>

                                    {/* Page navigation */}
                                    <div className="flex items-center gap-2">
                                        {/* Previous button */}
                                        <button
                                            onClick={prevPage}
                                            disabled={currentPage === 1}
                                            className="p-2 bg-white border border-gray-400 rounded-lg shadow-sm hover:bg-teal-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                        </button>

                                        {/* Page dropdown */}
                                        <div className="relative" ref={pageDropdownRef}>
                                            <button
                                                onClick={() => setShowPageDropdown(!showPageDropdown)}
                                                className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-400 rounded-lg shadow-sm hover:bg-teal-50 transition-colors min-w-[100px] justify-center"
                                            >
                                                <strong className="text-sm">Page {currentPage}</strong>
                                                {showPageDropdown ? (
                                                    <FaChevronUp className="w-3 h-3 text-gray-600" />
                                                ) : (
                                                    <FaChevronDown className="w-3 h-3 text-gray-600" />
                                                )}
                                            </button>
                                            {showPageDropdown && (
                                                <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-400 rounded-lg  customized-shadow z-10 max-h-48 overflow-y-auto">
                                                    {pageNumbers.map(page => (
                                                        <button
                                                            key={page}
                                                            onClick={() => goToPage(page)}
                                                            className={`block w-full text-left px-4 py-2 text-sm hover:bg-teal-100 transition-colors ${currentPage === page ? 'bg-teal-100 text-teal-800 font-semibold' : ''
                                                                }`}
                                                        >
                                                            Page {page}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Next button */}
                                        <button
                                            onClick={nextPage}
                                            disabled={currentPage === totalPages}
                                            className="p-2 bg-white border border-gray-400 rounded-lg shadow-sm hover:bg-teal-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </>
                )}
            </div>

            {/* Comments Modal */}
            <CommentsModal
                isOpen={commentsModal.isOpen}
                onClose={closeCommentsModal}
                thought={currentThought}
                onAddComment={handleModalCommentSubmit}
                currentUser={user}
            />
        </div>
    );
};

export default ThoughtShare;









// // 🔴 Without pagination
// import { Helmet } from "react-helmet-async";
// import { Link } from "react-router-dom";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { useState, useCallback, useEffect, useRef } from "react";
// import useAuth from "../../../Hooks/useAuth";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { motion, AnimatePresence } from "framer-motion";
// import { FaEdit, FaHeart, FaLightbulb, FaPaperPlane, FaRegComment, FaSpinner, FaThumbsUp, FaTrash } from "react-icons/fa";
// import { FaHandsClapping } from "react-icons/fa6";
// import { BsEmojiAstonishedFill } from "react-icons/bs";
// import { RefreshCw, ShieldCheck, SquarePen } from "lucide-react";
// import Swal from "sweetalert2";
// import { debounce } from "lodash";
// import ThoughtSkeleton from "./ThoughtSkeleton";
// import { format, isValid } from "date-fns";
// import CommentsModal from "./CommentsModal";
// import { ImFolderDownload } from "react-icons/im";
// import useDataFetch from "../../../Hooks/useDataFetch";

// // Custom SweetAlert2 configuration
// const showAlert = {
//     success: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'success',
//             iconColor: '#10B981',
//             confirmButtonColor: '#10B981',
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#10B981]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-green-600 to-green-500
//                     text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `
//             },
//         });
//     },
//     error: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'error',
//             iconColor: '#EF4444',
//             confirmButtonColor: '#EF4444',
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#EF4444]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-red-600 to-red-500
//                     text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `
//             },
//         });
//     }
// };

// // Helper function to get user avatar
// const getImageSrc = (userItem) => {
//     if (userItem?.image_data && userItem?.image_mimetype) {
//         return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//     }
//     const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//     return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
// };

// // Helper function to compress image (using old version logic)
// const compressImage = async (base64Data, mimetype, maxDimension = 100, quality = 0.7) => {
//     return new Promise((resolve) => {
//         const img = new Image();
//         img.src = base64Data;

//         img.onload = () => {
//             const canvas = document.createElement('canvas');
//             const ctx = canvas.getContext('2d');

//             // Calculate new dimensions
//             let width = img.width;
//             let height = img.height;

//             if (width > height && width > maxDimension) {
//                 height = (height * maxDimension) / width;
//                 width = maxDimension;
//             } else if (height > maxDimension) {
//                 width = (width * maxDimension) / height;
//                 height = maxDimension;
//             }

//             canvas.width = width;
//             canvas.height = height;
//             ctx.drawImage(img, 0, 0, width, height);

//             // Get compressed base64
//             const compressedBase64 = canvas.toDataURL(mimetype, quality);
//             resolve(compressedBase64);
//         };

//         img.onerror = () => {
//             console.warn("Image compression failed, using original");
//             resolve(base64Data); // Fallback to original
//         };
//     });
// };

// // Custom hook for screen size detection
// const useScreenSize = () => {
//     const [screenSize, setScreenSize] = useState({
//         width: window.innerWidth,
//         height: window.innerHeight,
//     });

//     useEffect(() => {
//         const handleResize = () => {
//             setScreenSize({
//                 width: window.innerWidth,
//                 height: window.innerHeight,
//             });
//         };

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, []);

//     return {
//         isLargeScreen: screenSize.width >= 1024,
//         screenSize
//     };
// };

// // Safe date formatting function
// const formatDateSafely = (dateString, fallback = 'Recently') => {
//     if (!dateString) return fallback;

//     try {
//         const date = new Date(dateString);
//         return isValid(date) ? format(date, 'MMMM d, yyyy, h:mm a') : fallback;
//     } catch (error) {
//         return fallback;
//     }
// };

// // Helper function to generate base64 image URL
// const getBase64ImageUrl = (imageData) => {
//     if (!imageData) return null;
//     return imageData;
// };

// const ThoughtShare = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const { profileImage } = useDataFetch();
//     const queryClient = useQueryClient();
//     const { isLargeScreen } = useScreenSize();
//     const [commentText, setCommentText] = useState("");
//     const [activeCommentSections, setActiveCommentSections] = useState({});
//     const [commentLoading, setCommentLoading] = useState({});
//     const [reactionLoading, setReactionLoading] = useState({});
//     const [showReactionPicker, setShowReactionPicker] = useState({});
//     const [deleteConfirm, setDeleteConfirm] = useState(null);
//     const [isManualRefreshing, setIsManualRefreshing] = useState(false);
//     const [showSkeletonOnRefresh, setShowSkeletonOnRefresh] = useState(false);
//     const [reactionPickerTimeout, setReactionPickerTimeout] = useState({});
//     const [showReactionDetails, setShowReactionDetails] = useState({});
//     const [showOnlyMyPosts, setShowOnlyMyPosts] = useState(false);
//     const [hasUserPosts, setHasUserPosts] = useState(false);
//     const [commentsModal, setCommentsModal] = useState({ isOpen: false, thought: null });

//     // Refs for click outside detection
//     const reactionPickerRefs = useRef({});
//     const reactionDetailsRefs = useRef({});

//     // Fetch thoughts with optimized settings
//     const {
//         data: thoughts = [],
//         isLoading,
//         isError,
//         error,
//         refetch,
//         isFetching
//     } = useQuery({
//         queryKey: ['thoughts', user?.department],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/thoughts?department=${user.department}&timestamp=${Date.now()}`);

//             // Validate dates in the response
//             const thoughtsWithValidDates = response.data.map(thought => ({
//                 ...thought,
//                 updated_at: thought.updated_at || new Date().toISOString(),
//                 comments: (thought.comments || [])
//                     .map(comment => ({
//                         ...comment,
//                         updated_at: comment.updated_at || new Date().toISOString()
//                     }))
//                     .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)) // Sort comments newest first
//             }));

//             return thoughtsWithValidDates;
//         },
//         enabled: !!user?.department,
//         staleTime: 0,
//         cacheTime: 5 * 60 * 1000,
//         refetchOnMount: true,
//         refetchOnWindowFocus: true,
//     });

//     // Check if user has any posts
//     useEffect(() => {
//         if (thoughts.length > 0 && user) {
//             const userHasPosts = thoughts.some(thought =>
//                 thought.author_id === user.user_id || thought.author_email === user.email
//             );
//             setHasUserPosts(userHasPosts);
//         } else {
//             setHasUserPosts(false);
//         }
//     }, [thoughts, user]);

//     // Filter thoughts to show only user's posts if filter is enabled
//     const filteredThoughts = showOnlyMyPosts
//         ? thoughts.filter(thought => isAuthor(thought))
//         : thoughts;

//     // Initialize active comment sections when thoughts load
//     useEffect(() => {
//         if (thoughts.length > 0) {
//             const initialActiveSections = {};
//             thoughts.forEach(thought => {
//                 // Automatically open comments section if comments exist
//                 if (thought.comments && thought.comments.length > 0) {
//                     initialActiveSections[thought.id] = "list";
//                 }
//             });
//             setActiveCommentSections(initialActiveSections);
//         }
//     }, [thoughts]);

//     // Add click outside listener
//     useEffect(() => {
//         const handleClickOutside = (event) => {
//             // Close reaction pickers
//             Object.entries(reactionPickerRefs.current).forEach(([thoughtId, ref]) => {
//                 if (ref && !ref.contains(event.target)) {
//                     // Check if the click is not on the react button itself
//                     const reactButton = document.querySelector(`button[data-thought-id="${thoughtId}"]`);
//                     if (!reactButton || !reactButton.contains(event.target)) {
//                         setShowReactionPicker(prev => ({ ...prev, [thoughtId]: false }));
//                     }
//                 }
//             });

//             // Close reaction details
//             Object.entries(reactionDetailsRefs.current).forEach(([thoughtId, ref]) => {
//                 if (ref && !ref.contains(event.target)) {
//                     // Check if the click is not on the reaction count itself
//                     const reactionCount = document.querySelector(`span[data-reaction-count="${thoughtId}"]`);
//                     if (!reactionCount || !reactionCount.contains(event.target)) {
//                         setShowReactionDetails(prev => ({ ...prev, [thoughtId]: false }));
//                     }
//                 }
//             });
//         };

//         document.addEventListener('mousedown', handleClickOutside);
//         return () => {
//             document.removeEventListener('mousedown', handleClickOutside);
//         };
//     }, []);

//     // Cleanup timeouts on unmount
//     useEffect(() => {
//         return () => {
//             Object.values(reactionPickerTimeout).forEach(timeoutId => {
//                 clearTimeout(timeoutId);
//             });
//         };
//     }, [reactionPickerTimeout]);

//     // Debounced refresh function
//     const debouncedRefresh = useCallback(
//         debounce(async () => {
//             setIsManualRefreshing(true);
//             setShowSkeletonOnRefresh(true);
//             try {
//                 await refetch();
//             } finally {
//                 setIsManualRefreshing(false);
//                 setTimeout(() => setShowSkeletonOnRefresh(false), 300);
//             }
//         }, 300),
//         []
//     );

//     // Handle manual refresh
//     const handleRefresh = () => {
//         if (!isManualRefreshing) {
//             debouncedRefresh();
//         }
//     };

//     // Toggle show only my posts filter
//     const toggleShowOnlyMyPosts = () => {
//         setShowOnlyMyPosts(prev => !prev);
//     };

//     // Mutation for adding a comment with optimistic updates
//     const addCommentMutation = useMutation({
//         mutationFn: async ({ thoughtId, comment }) => {
//             let compressedImage = null;

//             // Compress user image before sending (using old version logic)
//             if (user?.image_data && user?.image_mimetype) {
//                 const fullImageUrl = `data:${user.image_mimetype};base64,${user.image_data}`;
//                 compressedImage = await compressImage(fullImageUrl, user.image_mimetype, 80, 0.6);
//             } else {
//                 // Fallback to UI avatar if no user image
//                 const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || "User";
//                 compressedImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff&size=80`;
//             }

//             const requestData = {
//                 userId: user.user_id,
//                 userName: `${user.first_name} ${user.last_name}`,
//                 userImage: compressedImage,
//                 comment: comment
//             };

//             const response = await axiosSecure.post(`/thoughts/${thoughtId}/comment`, requestData);
//             return response.data;
//         },
//         onMutate: async (variables) => {
//             await queryClient.cancelQueries(['thoughts', user?.department]);
//             const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

//             queryClient.setQueryData(['thoughts', user?.department], (old) => {
//                 return old.map(thought => {
//                     if (thought.id === variables.thoughtId) {
//                         // Add new comment at the beginning of the array instead of the end
//                         return {
//                             ...thought,
//                             comments: [
//                                 {
//                                     id: `temp-${Date.now()}`,
//                                     user_id: user.user_id,
//                                     user_name: `${user.first_name} ${user.last_name}`,
//                                     user_image: getImageSrc(user),
//                                     comment: variables.comment,
//                                     created_at: new Date().toISOString(),
//                                     updated_at: new Date().toISOString()
//                                 },
//                                 ...(thought.comments || []) // Spread existing comments after the new one
//                             ],
//                             comments_count: (thought.comments_count || 0) + 1
//                         };
//                     }
//                     return thought;
//                 });
//             });

//             return { previousThoughts };
//         },
//         onError: (err, variables, context) => {
//             queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
//             showAlert.error("Error", err.response?.data?.error || "Failed to add comment. Please try again.");
//         },
//         onSettled: () => {
//             queryClient.invalidateQueries(['thoughts', user?.department]);
//         }
//     });

//     // Mutation for adding/updating a reaction with optimistic updates
//     const addReactionMutation = useMutation({
//         mutationFn: async ({ thoughtId, reaction }) => {
//             setReactionLoading(prev => ({ ...prev, [thoughtId]: true }));
//             const response = await axiosSecure.post(`/thoughts/${thoughtId}/react`, {
//                 userId: user.user_id,
//                 reaction: reaction
//             });
//             return response.data;
//         },
//         onMutate: async (variables) => {
//             await queryClient.cancelQueries(['thoughts', user?.department]);
//             const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

//             queryClient.setQueryData(['thoughts', user?.department], (old) => {
//                 return old.map(thought => {
//                     if (thought.id === variables.thoughtId) {
//                         const existingReactionIndex = thought.reactions?.findIndex(r => r.user_id === user.user_id) || -1;

//                         let newReactions;
//                         if (existingReactionIndex >= 0) {
//                             newReactions = [...thought.reactions];
//                             newReactions[existingReactionIndex] = {
//                                 ...newReactions[existingReactionIndex],
//                                 reaction: variables.reaction
//                             };
//                         } else {
//                             newReactions = [
//                                 ...(thought.reactions || []),
//                                 {
//                                     user_id: user.user_id,
//                                     reaction: variables.reaction
//                                 }
//                             ];
//                         }

//                         return {
//                             ...thought,
//                             reactions: newReactions
//                         };
//                     }
//                     return thought;
//                 });
//             });

//             return { previousThoughts };
//         },
//         onError: (err, variables, context) => {
//             queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
//         },
//         onSettled: (data, error, variables) => {
//             queryClient.invalidateQueries(['thoughts', user?.department]);
//             setReactionLoading(prev => ({ ...prev, [variables.thoughtId]: false }));
//         }
//     });

//     // Mutation for deleting a thought with optimistic updates
//     const deleteThoughtMutation = useMutation({
//         mutationFn: async (thoughtId) => {
//             const response = await axiosSecure.delete(`/thoughts/${thoughtId}`);
//             return response.data;
//         },
//         onMutate: async (thoughtId) => {
//             await queryClient.cancelQueries(['thoughts', user?.department]);
//             const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

//             queryClient.setQueryData(['thoughts', user?.department], (old) => {
//                 return old.filter(thought => thought.id !== thoughtId);
//             });

//             return { previousThoughts };
//         },
//         onError: (err, variables, context) => {
//             queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
//             showAlert.error("Error", err.response?.data?.error || "Failed to delete thought. Please try again.");
//         },
//         onSettled: () => {
//             queryClient.invalidateQueries(['thoughts', user?.department]);
//             setDeleteConfirm(null);
//         }
//     });

//     // Open comments modal
//     const openCommentsModal = (thought) => {
//         setCommentsModal({ isOpen: true, thought });
//     };

//     // Close comments modal
//     const closeCommentsModal = () => {
//         setCommentsModal({ isOpen: false, thought: null });
//     };

//     // Handle comment submission from modal
//     const handleModalCommentSubmit = async (thoughtId, commentText) => {
//         return new Promise((resolve, reject) => {
//             addCommentMutation.mutate(
//                 { thoughtId, comment: commentText },
//                 {
//                     onSuccess: (data) => {
//                         resolve(data);
//                     },
//                     onError: (error) => {
//                         reject(error);
//                     }
//                 }
//             );
//         });
//     };

//     // Toggle comment section visibility - show only input field when clicking Comment button
//     const toggleCommentInput = (thoughtId) => {
//         setActiveCommentSections(prev => ({
//             ...prev,
//             [thoughtId]: prev[thoughtId] === "input" ? null : "input"
//         }));
//     };

//     // Toggle comments list visibility - show all comments when clicking comments count
//     const toggleCommentsList = (thoughtId) => {
//         setActiveCommentSections(prev => {
//             // If already showing list, close it
//             if (prev[thoughtId] === "list") {
//                 return { ...prev, [thoughtId]: null };
//             }
//             // Otherwise, show the list
//             return { ...prev, [thoughtId]: "list" };
//         });
//     };

//     // Toggle reaction picker
//     const toggleReactionPicker = (thoughtId) => {
//         setShowReactionPicker(prev => ({
//             ...prev,
//             [thoughtId]: !prev[thoughtId]
//         }));
//     };

//     // Toggle reaction details
//     const toggleReactionDetails = (thoughtId) => {
//         setShowReactionDetails(prev => ({
//             ...prev,
//             [thoughtId]: !prev[thoughtId]
//         }));
//     };

//     // Handle comment submission
//     const handleCommentSubmit = (thoughtId, e) => {
//         e.preventDefault();
//         if (commentText.trim()) {
//             setCommentLoading(prev => ({ ...prev, [thoughtId]: true }));
//             addCommentMutation.mutate(
//                 { thoughtId, comment: commentText.trim() },
//                 {
//                     onSettled: () => {
//                         setCommentLoading(prev => ({ ...prev, [thoughtId]: false }));
//                         setCommentText("");
//                     }
//                 }
//             );
//         }
//     };

//     // Handle reaction selection
//     const handleReaction = (thoughtId, reaction) => {
//         addReactionMutation.mutate({ thoughtId, reaction });
//         setShowReactionPicker(prev => ({ ...prev, [thoughtId]: false }));
//     };

//     // Handle file download
//     const handleFileDownload = async (thought) => {
//         if (!thought.file_data || !thought.file_name) {
//             showAlert.error("Error", "File not available for download");
//             return;
//         }

//         try {
//             // Create a blob from base64 data
//             const byteCharacters = atob(thought.file_data);
//             const byteNumbers = new Array(byteCharacters.length);
//             for (let i = 0; i < byteCharacters.length; i++) {
//                 byteNumbers[i] = byteCharacters.charCodeAt(i);
//             }
//             const byteArray = new Uint8Array(byteNumbers);
//             const blob = new Blob([byteArray], { type: thought.file_type });

//             // Create download link
//             const url = window.URL.createObjectURL(blob);
//             const link = document.createElement('a');
//             link.href = url;
//             link.download = thought.file_name;
//             document.body.appendChild(link);
//             link.click();

//             // Clean up
//             window.URL.revokeObjectURL(url);
//             document.body.removeChild(link);
//         } catch (error) {
//             console.error("Error downloading file:", error);
//             showAlert.error("Error", "Failed to download file");
//         }
//     };

//     // Confirm delete
//     const confirmDelete = (thoughtId) => {
//         Swal.fire({
//             title: 'Are you sure?',
//             text: "You won't be able to revert this!",
//             icon: 'question',
//             iconColor: '#0d9488',
//             showCancelButton: true,
//             confirmButtonColor: '#0d9488',
//             cancelButtonColor: '#d33',
//             confirmButtonText: 'Yes, delete it!',
//             backdrop: `
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-teal-600 to-teal-500
//                     text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `,
//                 cancelButton: `
//                     py-2 px-4 rounded-md transition-colors
//                 `
//             },
//         }).then((result) => {
//             if (result.isConfirmed) {
//                 deleteThoughtMutation.mutate(thoughtId);
//             }
//         });
//     };

//     // Using function declaration (gets hoisted)
//     function isAuthor(thought) {
//         return user && (thought.author_id === user.user_id || thought.author_email === user.email);
//     }

//     // Get user's reaction for a thought
//     const getUserReaction = (thought) => {
//         if (!thought.reactions || !user) return null;
//         return thought.reactions.find(r => r.user_id === user.user_id);
//     };

//     // Get reaction icon based on type
//     const getReactionIcon = (reactionType) => {
//         switch (reactionType) {
//             case 'like': return <FaThumbsUp className="text-blue-600" />;
//             case 'love': return <FaHeart className="text-red-600" />;
//             case 'celebrate': return <FaHandsClapping className="text-green-600" />;
//             case 'insightful': return <FaLightbulb className="text-yellow-500" />;
//             case 'wow': return <BsEmojiAstonishedFill className="text-sky-600" />;
//             default: return <FaThumbsUp className="text-blue-600" />;
//         }
//     };

//     // Get reaction count text
//     const getReactionCountText = (thought) => {
//         if (!thought.reactions || thought.reactions.length === 0) return null;

//         const count = thought.reactions.length;
//         if (count === 1) return "1 reaction";
//         return `${count} reactions`;
//     };

//     // Get individual reaction counts
//     const getIndividualReactionCounts = (thought) => {
//         if (!thought.reactions || thought.reactions.length === 0) return null;

//         const counts = {
//             like: 0,
//             love: 0,
//             celebrate: 0,
//             insightful: 0,
//             wow: 0,
//         };

//         thought.reactions.forEach(reaction => {
//             if (counts.hasOwnProperty(reaction.reaction)) {
//                 counts[reaction.reaction]++;
//             }
//         });

//         return counts;
//     };

//     // Get the latest thought data for the modal
//     const currentThought = thoughts.find(t => t.id === commentsModal.thought?.id) || commentsModal.thought;

//     return (
//         <div className='pt-20 pb-8 px-3 min-h-screen'>
//             <Helmet>
//                 <title>Thought Share | Smart Mentoring System</title>
//             </Helmet>

//             <div className="max-w-6xl w-full mx-auto">
//                 {/* Header */}
//                 <motion.div
//                     initial={{ opacity: 0, y: -20 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     transition={{ duration: 0.4 }}
//                     className="flex flex-row sm:items-center justify-between gap-4 mb-6"
//                 >
//                     <div>
//                         <h1 className="text-xl md:text-2xl font-bold">Thought Share</h1>
//                     </div>
//                     <div className="flex flex-row flex-wrap items-center gap-3 lg:gap-5">
//                         <button
//                             onClick={handleRefresh}
//                             disabled={isLoading || isManualRefreshing}
//                             className={`px-3 py-2 font-medium rounded-lg transition-all duration-0 flex flex-wrap items-center justify-center gap-2 shadow-sm ${isManualRefreshing
//                                 ? 'bg-teal-100 text-teal-800 border-b-2 border-teal-700'
//                                 : 'bg-gray-300 hover:bg-gray-200'
//                                 }`}
//                         >
//                             <span className={`${isManualRefreshing ? 'animate-spin' : ''}`}><RefreshCw className="w-4 h-4" /></span>
//                             <span className="hidden md:block">{isManualRefreshing ? 'Refreshing...' : 'Refresh'}</span>
//                         </button>

//                         {hasUserPosts && (
//                             <button
//                                 onClick={toggleShowOnlyMyPosts}
//                                 className={`px-3 py-2 font-medium rounded-lg transition-all duration-0 flex items-center justify-center gap-2 shadow-sm ${showOnlyMyPosts
//                                     ? 'bg-teal-100 text-teal-800 border-b-2 border-teal-700'
//                                     : 'bg-gray-300 hover:bg-gray-200'
//                                     }`}
//                             >
//                                 <ShieldCheck className="w-4 h-4" />
//                                 <span className="hidden md:block">{showOnlyMyPosts ? 'Showing Posts' : 'My Posts'}</span>
//                             </button>
//                         )}

//                         <Link
//                             to="/thought-share/post-thought"
//                             className="px-3 py-2 bg-gradient-to-t from-teal-700 to-gray-800 text-white font-medium rounded-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:from-teal-800 hover:to-teal-950"
//                         >
//                             <SquarePen className="w-4 h-4" />
//                             <span className="hidden md:block">Post Thought</span>
//                         </Link>
//                     </div>
//                 </motion.div>

//                 {/* Filter Status Message */}
//                 {showOnlyMyPosts && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-gradient-to-r from-teal-100/80 to-teal-50/80 border-l-4 border-teal-700 text-teal-800 p-4 mb-6 rounded-lg flex items-center justify-between"
//                     >
//                         <div className="flex items-center gap-2">
//                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
//                             </svg>
//                             <p>Showing only your posts</p>
//                         </div>
//                         <button
//                             onClick={toggleShowOnlyMyPosts}
//                             className="text-teal-700 hover:text-teal-900 text-sm font-medium underline"
//                         >
//                             Show all posts
//                         </button>
//                     </motion.div>
//                 )}

//                 {/* Error Message */}
//                 {isError && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-red-50 border-l-4 border-red-500 text-red-700 font-medium p-4 mb-6 rounded-lg"
//                     >
//                         <div className="flex items-center gap-2">
//                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
//                             </svg>
//                             <p>{error?.response?.data?.error || "Failed to load thoughts. Please try again."}</p>
//                         </div>
//                         <button
//                             onClick={handleRefresh}
//                             className="mt-2 px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-sm font-medium rounded-lg transition-colors duration-200"
//                         >
//                             Retry
//                         </button>
//                     </motion.div>
//                 )}

//                 {/* Loading State - Initial load OR manual refresh with skeleton */}
//                 {(isLoading || showSkeletonOnRefresh) && (
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         className="grid gap-6"
//                     >
//                         {[...Array(3)].map((_, i) => (
//                             <ThoughtSkeleton key={i} />
//                         ))}
//                     </motion.div>
//                 )}

//                 {/* Empty State - Only show when not loading and not refreshing */}
//                 {!isLoading && !isError && !showSkeletonOnRefresh && !isManualRefreshing && filteredThoughts.length === 0 && (
//                     <motion.div
//                         initial={{ opacity: 0, y: 20 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-white rounded-xl shadow-sm p-8 text-center"
//                     >
//                         <div className="max-w-lg mx-auto">
//                             <div className="w-14 h-14 mx-auto mb-6 bg-gradient-to-r from-teal-100/80 to-teal-300/80 shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] rounded-full flex items-center justify-center">
//                                 <svg className="w-8 h-8 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
//                                 </svg>
//                             </div>
//                             <h3 className="text-lg md:text-xl font-semibold mb-2">
//                                 {showOnlyMyPosts
//                                     ? "You haven't posted any thoughts yet"
//                                     : "No thoughts yet in your department"
//                                 }
//                             </h3>
//                             <p className="text-gray-600 mb-6">
//                                 {showOnlyMyPosts
//                                     ? "Share your first thoughts with everyone in your department."
//                                     : "Share your initial thoughts with everyone in your department."
//                                 }
//                             </p>
//                             {showOnlyMyPosts && (
//                                 <button
//                                     onClick={toggleShowOnlyMyPosts}
//                                     className="px-4 py-2 bg-gradient-to-l hover:bg-gradient-to-r from-teal-100/80 to-teal-300/80 text-teal-800 font-medium rounded-lg transition-colors"
//                                 >
//                                     View all posts
//                                 </button>
//                             )}
//                         </div>
//                     </motion.div>
//                 )}

//                 {/* Thoughts List - Only show when not loading and not refreshing */}
//                 {!isLoading && !isError && !showSkeletonOnRefresh && !isManualRefreshing && filteredThoughts.length > 0 && (
//                     <div className="grid gap-6">
//                         <AnimatePresence>
//                             {filteredThoughts.map((thought, index) => {
//                                 const userReaction = getUserReaction(thought);
//                                 const isThoughtAuthor = isAuthor(thought);
//                                 const isReactionLoading = reactionLoading[thought.id];
//                                 const hasComments = thought.comments && thought.comments.length > 0;
//                                 const authorImageUrl = getBase64ImageUrl(thought.author_image);

//                                 return (
//                                     <motion.div
//                                         key={thought.id}
//                                         initial={{ opacity: 0, y: 20 }}
//                                         animate={{ opacity: 1, y: 0 }}
//                                         exit={{ opacity: 0, y: -20 }}
//                                         transition={{ duration: 0.3, delay: index * 0.05 }}
//                                         className="bg-white rounded-xl shadow-md overflow-hidden hover:border-b hover:border-teal-500 hover:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-all duration-0"
//                                     >
//                                         <div className="p-4 md:p-6">
//                                             {/* Author Info and Actions */}
//                                             <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
//                                                 <div className="flex items-center gap-2 md:gap-4 flex-1">
//                                                     <img
//                                                         src={authorImageUrl || `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`}
//                                                         alt={thought.author_name}
//                                                         className="w-12 h-12 rounded-full object-cover border-2 border-gray-300 customized-shadow"
//                                                         loading="lazy"
//                                                         onError={(e) => {
//                                                             e.target.src = `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`;
//                                                         }}
//                                                     />
//                                                     <div className="flex-1 min-w-0">
//                                                         <div className="flex flex-wrap items-center gap-2">
//                                                             <h3 className="font-semibold text-gray-800 truncate">{thought.author_name}</h3>
//                                                             {thought.author_designation && (
//                                                                 <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full whitespace-nowrap">
//                                                                     {thought.author_designation}
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                         <p className="text-sm font-medium truncate mt-0.5">{thought.author_department}</p>
//                                                     </div>
//                                                 </div>
//                                                 <div className="flex justify-between items-center gap-2">
//                                                     <div className="text-sm whitespace-nowrap sm:text-right sm:pl-2 font-medium">
//                                                         {formatDateSafely(thought.updated_at)}
//                                                     </div>
//                                                     {isThoughtAuthor && (
//                                                         <div className="flex gap-1">
//                                                             <Link
//                                                                 to={`/thought-share/edit-thought/${thought.id}`}
//                                                                 className="p-1.5 hover:text-blue-600 transition-colors rounded-md hover:bg-blue-50"
//                                                                 title="Edit thought"
//                                                             >
//                                                                 <FaEdit />
//                                                             </Link>
//                                                             <button
//                                                                 onClick={() => confirmDelete(thought.id)}
//                                                                 className="p-1.5 hover:text-red-600 transition-colors rounded-md hover:bg-red-50"
//                                                                 title="Delete thought"
//                                                             >
//                                                                 <FaTrash />
//                                                             </button>
//                                                         </div>
//                                                     )}
//                                                 </div>
//                                             </div>

//                                             {/* Thought Content */}
//                                             <div className="text-sm lg:text-base font-medium whitespace-pre-line bg-gray-100 p-4 rounded-lg space-y-3">
//                                                 <div>
//                                                     {thought.content}
//                                                 </div>

//                                                 {/* File Attachment */}
//                                                 {thought.file_name && thought.file_data && (
//                                                     <div className="flex justify-end">
//                                                         {/* <button
//                                                             onClick={() => handleFileDownload(thought)}
//                                                             className="px-2 py-1.5 bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-white text-xs font-medium rounded-lg transition-colors duration-200 flex items-center gap-1"
//                                                             title="Download file"
//                                                         >
//                                                             <MdOutlineFileDownload className="w-4 h-4" />
//                                                             <span>
//                                                                 {Math.round(thought.file_size / 1024)} kb
//                                                             </span>
//                                                         </button> */}

//                                                         <button
//                                                             onClick={() => handleFileDownload(thought)}
//                                                             className="hover:scale-105"
//                                                             title={`Download file ${Math.round(thought.file_size / 1024)} kb`}
//                                                         >
//                                                             <ImFolderDownload className="w-6 h-6 text-teal-900" />
//                                                         </button>
//                                                     </div>
//                                                 )}
//                                             </div>

//                                             {/* Reactions and Comments Count */}
//                                             <div className="mt-4 flex justify-between items-center text-sm font-medium">
//                                                 <div className="flex items-center relative">
//                                                     {thought.reactions && thought.reactions.length > 0 && (
//                                                         <>
//                                                             <div className="flex -space-x-1.5">
//                                                                 {Object.entries(
//                                                                     thought.reactions.reduce((acc, reaction) => {
//                                                                         acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
//                                                                         return acc;
//                                                                     }, {})
//                                                                 )
//                                                                     .slice(0, 3)
//                                                                     .map(([reactionType, count], idx) => (
//                                                                         <div
//                                                                             key={idx}
//                                                                             className="w-5 h-5 rounded-full bg-gray-100 drop-shadow flex items-center justify-center relative group"
//                                                                             title={`${count} ${reactionType} reaction${count > 1 ? 's' : ''}`}
//                                                                         >
//                                                                             {getReactionIcon(reactionType)}
//                                                                         </div>
//                                                                     ))}
//                                                                 {Object.entries(
//                                                                     thought.reactions.reduce((acc, reaction) => {
//                                                                         acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
//                                                                         return acc;
//                                                                     }, {})
//                                                                 ).length > 3 && (
//                                                                         <div className="w-5 h-5 rounded-full bg-gray-100 border border-white shadow-sm flex items-center justify-center text-xs font-medium">
//                                                                             +{Object.entries(
//                                                                                 thought.reactions.reduce((acc, reaction) => {
//                                                                                     acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
//                                                                                     return acc;
//                                                                                 }, {})
//                                                                             ).length - 3}
//                                                                         </div>
//                                                                     )}
//                                                             </div>
//                                                             <span
//                                                                 onClick={() => toggleReactionDetails(thought.id)}
//                                                                 data-reaction-count={thought.id}
//                                                                 className="ml-2 cursor-pointer text-teal-800 text-sm lg:text-base font-semibold transition-colors"
//                                                             >
//                                                                 {getReactionCountText(thought)}
//                                                             </span>

//                                                             {showReactionDetails[thought.id] && (
//                                                                 <div
//                                                                     ref={el => reactionDetailsRefs.current[thought.id] = el}
//                                                                     className="absolute bottom-full left-0 mb-2 bg-white rounded-lg shadow-lg px-3 py-2 z-10 border border-gray-200 min-w-[115px]"
//                                                                 >
//                                                                     <div className="space-y-2">
//                                                                         {Object.entries(getIndividualReactionCounts(thought) || {}).map(([reaction, count]) => (
//                                                                             count > 0 && (
//                                                                                 <div key={reaction} className="flex items-center justify-between drop-shadow">
//                                                                                     <span className="flex items-center gap-2">
//                                                                                         {getReactionIcon(reaction)}
//                                                                                     </span>
//                                                                                     <span className="font-semibold">{count}</span>
//                                                                                 </div>
//                                                                             )
//                                                                         ))}
//                                                                     </div>
//                                                                 </div>
//                                                             )}
//                                                         </>
//                                                     )}
//                                                 </div>
//                                                 {thought.comments_count > 0 && (
//                                                     <button
//                                                         onClick={() => openCommentsModal(thought)}
//                                                         className="text-teal-800 text-sm lg:text-base font-semibold cursor-pointer"
//                                                     >
//                                                         {thought.comments_count} comment{thought.comments_count !== 1 ? 's' : ''}
//                                                     </button>
//                                                 )}
//                                             </div>

//                                             {/* Action Buttons */}
//                                             <div className="flex justify-between lg:justify-around mt-3 border-y border-gray-100 py-2">
//                                                 <div className="relative">
//                                                     <button
//                                                         onClick={() => {
//                                                             // On small/medium screens, toggle on click
//                                                             if (!isLargeScreen) {
//                                                                 toggleReactionPicker(thought.id);
//                                                             }
//                                                         }}
//                                                         onMouseEnter={() => {
//                                                             // On large screens, show on hover
//                                                             if (isLargeScreen) {
//                                                                 setShowReactionPicker(prev => ({ ...prev, [thought.id]: true }));
//                                                             }

//                                                             // Clear any existing timeout
//                                                             if (reactionPickerTimeout[thought.id]) {
//                                                                 clearTimeout(reactionPickerTimeout[thought.id]);
//                                                             }
//                                                         }}
//                                                         onMouseLeave={() => {
//                                                             // Set timeout to hide after a delay
//                                                             const timeoutId = setTimeout(() => {
//                                                                 setShowReactionPicker(prev => ({ ...prev, [thought.id]: false }));
//                                                             }, 300);
//                                                             setReactionPickerTimeout(prev => ({ ...prev, [thought.id]: timeoutId }));
//                                                         }}
//                                                         disabled={isReactionLoading}
//                                                         data-thought-id={thought.id}
//                                                         className={`flex items-center gap-2 text-xl hover:bg-gray-100 font-medium px-3 py-2 rounded-lg transition-colors drop-shadow ${userReaction
//                                                             ? userReaction.reaction === 'like' ? 'text-blue-700 bg-blue-100'
//                                                                 : userReaction.reaction === 'love' ? 'text-red-700 bg-red-100'
//                                                                     : userReaction.reaction === 'celebrate' ? 'text-green-700 bg-green-100'
//                                                                         : userReaction.reaction === 'wow' ? 'text-sky-700 bg-sky-50'
//                                                                             : userReaction.reaction === 'insightful' ? 'text-yellow-700 bg-yellow-50'
//                                                                                 : 'text-gray-500 hover:bg-gray-100'
//                                                             : 'hover:bg-gray-100'
//                                                             } disabled:opacity-50`}
//                                                     >
//                                                         {isReactionLoading ? (
//                                                             <FaSpinner className="animate-spin text-lg" />
//                                                         ) : userReaction ? (
//                                                             getReactionIcon(userReaction.reaction)
//                                                         ) : (
//                                                             <FaThumbsUp />
//                                                         )}
//                                                     </button>

//                                                     {showReactionPicker[thought.id] && (
//                                                         <div
//                                                             ref={el => reactionPickerRefs.current[thought.id] = el}
//                                                             className="absolute bottom-full left-0 mb-2 bg-white rounded-full shadow-lg p-2 flex items-center gap-1 z-10 border border-gray-200"
//                                                             onMouseEnter={() => {
//                                                                 // Clear timeout when entering the picker
//                                                                 if (reactionPickerTimeout[thought.id]) {
//                                                                     clearTimeout(reactionPickerTimeout[thought.id]);
//                                                                 }
//                                                             }}
//                                                             onMouseLeave={() => {
//                                                                 // Hide the picker when leaving
//                                                                 const timeoutId = setTimeout(() => {
//                                                                     setShowReactionPicker(prev => ({ ...prev, [thought.id]: false }));
//                                                                 }, 300);
//                                                                 setReactionPickerTimeout(prev => ({ ...prev, [thought.id]: timeoutId }));
//                                                             }}
//                                                         >
//                                                             {/* LIKE */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'like')}
//                                                                 className="p-2"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-blue-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaThumbsUp
//                                                                             className="text-blue-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Like
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* LOVE */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'love')}
//                                                                 className="p-2"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-red-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaHeart
//                                                                             className="text-red-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Love
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* CELEBRATE */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'celebrate')}
//                                                                 className="p-2"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-green-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaHandsClapping
//                                                                             className="text-green-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Celebrate
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* INSIGHTFUL */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'insightful')}
//                                                                 className="p-2"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-yellow-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaLightbulb
//                                                                             className="text-yellow-500 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Insightful
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* WOW */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'wow')}
//                                                                 className="p-2"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-yellow-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <BsEmojiAstonishedFill
//                                                                             className="text-sky-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Wow
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>
//                                                         </div>
//                                                     )}
//                                                 </div>

//                                                 {/* Comments Button */}
//                                                 <button
//                                                     onClick={() => toggleCommentInput(thought.id)}
//                                                     className="hidden md:flex items-center gap-2 text-sm lg:text-base font-semibold px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors"
//                                                 >
//                                                     <FaRegComment />
//                                                     <span>Comment</span>
//                                                 </button>

//                                                 <button
//                                                     onClick={() => toggleCommentInput(thought.id)}
//                                                     className="md:hidden hover:text-teal-700 text-sm lg:text-base font-semibold flex items-center gap-1"
//                                                 >
//                                                     <FaRegComment />
//                                                     <span>Comment</span>
//                                                 </button>
//                                             </div>

//                                             {/* Comment Input Field (shown when clicking Comment button) */}
//                                             {activeCommentSections[thought.id] === "input" && (
//                                                 <div className="my-4">
//                                                     <form onSubmit={(e) => handleCommentSubmit(thought.id, e)} className="flex gap-2">
//                                                         <input
//                                                             type="text"
//                                                             value={commentText}
//                                                             onChange={(e) => setCommentText(e.target.value)}
//                                                             placeholder="Write a comment..."
//                                                             className="block w-full pl-3 pr-3 py-2.5 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                                             disabled={addCommentMutation.isLoading}
//                                                         />
//                                                         <button
//                                                             type="submit"
//                                                             disabled={!commentText.trim() || addCommentMutation.isLoading || commentLoading[thought.id]}
//                                                             className="px-3.5 bg-gradient-to-t from-teal-800 to-gray-950 text-white rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
//                                                         >
//                                                             {commentLoading[thought.id] ? (
//                                                                 <FaSpinner className="animate-spin" />
//                                                             ) : (
//                                                                 <FaPaperPlane className="text-sm" />
//                                                             )}
//                                                         </button>
//                                                     </form>
//                                                 </div>
//                                             )}

//                                             {/* Comments List (shown automatically when comments exist or when clicking comments count) */}
//                                             {(activeCommentSections[thought.id] === "list" || hasComments) && (
//                                                 <div className="pt-4">
//                                                     <h4 className="text-sm lg:text-base font-bold mb-4">Recent Comments</h4>

//                                                     {/* Comments List */}
//                                                     {thought.comments && thought.comments.length > 0 ? (
//                                                         <div className="space-y-4 mb-4">
//                                                             {thought.comments.slice(0, 3).map(comment => {
//                                                                 const commentImageUrl = getBase64ImageUrl(comment.user_image);

//                                                                 return (
//                                                                     <div key={comment.id} className="flex gap-3 lg:gap-5 transition-shadow duration-300 rounded-lg p-1 md:px-3 md:py-1 hover:shadow-md">
//                                                                         <img
//                                                                             src={commentImageUrl || `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`}
//                                                                             alt={comment.user_name}
//                                                                             className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-gray-300"
//                                                                             loading="lazy"
//                                                                             onError={(e) => {
//                                                                                 e.target.src = `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`;
//                                                                             }}
//                                                                         />
//                                                                         <div className="flex-1">
//                                                                             <div className="flex justify-between items-start">
//                                                                                 <span className="text-xs lg:text-sm font-semibold">{comment.user_name}</span>
//                                                                                 <span className="text-xs">{formatDateSafely(comment.updated_at)}</span>
//                                                                             </div>
//                                                                             <p className="text-xs lg:text-sm">{comment.comment}</p>
//                                                                         </div>
//                                                                     </div>
//                                                                 );
//                                                             })}
//                                                         </div>
//                                                     ) : (
//                                                         <p className="text-sm italic mb-4">No comments yet. Be the first to comment!</p>
//                                                     )}

//                                                     <div>
//                                                         {/* View All Comments Button */}
//                                                         {thought.comments.length > 3 && (
//                                                             <button
//                                                                 onClick={() => openCommentsModal(thought)}
//                                                                 className="text-sm text-teal-800 font-semibold drop-shadow flex items-center gap-1"
//                                                             >
//                                                                 See more ({thought.comments.length - 3})
//                                                             </button>
//                                                         )}
//                                                     </div>
//                                                 </div>
//                                             )}
//                                         </div>
//                                     </motion.div>
//                                 );
//                             })}
//                         </AnimatePresence>
//                     </div>
//                 )}
//             </div>

//             {/* Comments Modal */}
//             <CommentsModal
//                 isOpen={commentsModal.isOpen}
//                 onClose={closeCommentsModal}
//                 thought={currentThought}
//                 onAddComment={handleModalCommentSubmit}
//                 currentUser={user}
//             />
//         </div>
//     );
// };

// export default ThoughtShare;













// // 🔴 Reserve code
// import { Helmet } from "react-helmet-async";
// import { Link } from "react-router-dom";
// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { useState, useCallback, useEffect, useRef } from "react";
// import useAuth from "../../../Hooks/useAuth";
// import useAxiosSecure from "../../../Hooks/useAxiosSecure";
// import { motion, AnimatePresence } from "framer-motion";
// import { FaEdit, FaHeart, FaLightbulb, FaPaperPlane, FaRegComment, FaSpinner, FaThumbsUp, FaTrash } from "react-icons/fa";
// import { MdOutlineFileDownload } from "react-icons/md";
// import { FaHandsClapping } from "react-icons/fa6";
// import { BsEmojiAstonishedFill } from "react-icons/bs";
// import { RefreshCw, ShieldCheck, SquarePen } from "lucide-react";
// import Swal from "sweetalert2";
// import { debounce } from "lodash";
// import ThoughtSkeleton from "./ThoughtSkeleton";
// import { format, isValid } from "date-fns";

// // Custom SweetAlert2 configuration
// const showAlert = {
//     success: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'success',
//             iconColor: '#10B981',
//             confirmButtonColor: '#10B981',
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#10B981]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-green-600 to-green-500
//                     text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `
//             },
//         });
//     },
//     error: (title, text) => {
//         Swal.fire({
//             title: title,
//             text: text,
//             icon: 'error',
//             iconColor: '#EF4444',
//             confirmButtonColor: '#EF4444',
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#EF4444]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-red-600 to-red-500
//                     text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `
//             },
//         });
//     }
// };

// // Helper function to get user avatar
// const getImageSrc = (userItem) => {
//     if (userItem?.image_data && userItem?.image_mimetype) {
//         return `data:${userItem.image_mimetype};base64,${userItem.image_data}`;
//     }
//     const fullName = `${userItem?.first_name || ""} ${userItem?.last_name || ""}`.trim() || "User";
//     return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;
// };

// // Helper function to compress image
// const compressImage = async (base64Data, mimetype, maxDimension = 100, quality = 0.7) => {
//     return new Promise((resolve) => {
//         const img = new Image();
//         img.src = base64Data;

//         img.onload = () => {
//             const canvas = document.createElement('canvas');
//             const ctx = canvas.getContext('2d');

//             // Calculate new dimensions
//             let width = img.width;
//             let height = img.height;

//             if (width > height && width > maxDimension) {
//                 height = (height * maxDimension) / width;
//                 width = maxDimension;
//             } else if (height > maxDimension) {
//                 width = (width * maxDimension) / height;
//                 height = maxDimension;
//             }

//             canvas.width = width;
//             canvas.height = height;
//             ctx.drawImage(img, 0, 0, width, height);

//             // Get compressed base64
//             const compressedBase64 = canvas.toDataURL(mimetype, quality);
//             resolve(compressedBase64);
//         };

//         img.onerror = () => {
//             console.warn("Image compression failed, using original");
//             resolve(base64Data); // Fallback to original
//         };
//     });
// };

// // Custom hook for screen size detection
// const useScreenSize = () => {
//     const [screenSize, setScreenSize] = useState({
//         width: window.innerWidth,
//         height: window.innerHeight,
//     });

//     useEffect(() => {
//         const handleResize = () => {
//             setScreenSize({
//                 width: window.innerWidth,
//                 height: window.innerHeight,
//             });
//         };

//         window.addEventListener('resize', handleResize);
//         return () => window.removeEventListener('resize', handleResize);
//     }, []);

//     return {
//         isLargeScreen: screenSize.width >= 1024,
//         screenSize
//     };
// };

// // Safe date formatting function
// const formatDateSafely = (dateString, fallback = 'Recently') => {
//     if (!dateString) return fallback;

//     try {
//         const date = new Date(dateString);
//         return isValid(date) ? format(date, 'MMMM d, yyyy, h:mm a') : fallback;
//     } catch (error) {
//         return fallback;
//     }
// };

// // Helper function to generate base64 image URL
// const getBase64ImageUrl = (imageData) => {
//     if (!imageData) return null;
//     return imageData;
// };

// const ThoughtShare = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const queryClient = useQueryClient();
//     const { isLargeScreen } = useScreenSize();
//     const [commentText, setCommentText] = useState("");
//     const [activeCommentSections, setActiveCommentSections] = useState({});
//     const [commentLoading, setCommentLoading] = useState({});
//     const [reactionLoading, setReactionLoading] = useState({});
//     const [showReactionPicker, setShowReactionPicker] = useState({});
//     const [deleteConfirm, setDeleteConfirm] = useState(null);
//     const [isManualRefreshing, setIsManualRefreshing] = useState(false);
//     const [showSkeletonOnRefresh, setShowSkeletonOnRefresh] = useState(false);
//     const [reactionPickerTimeout, setReactionPickerTimeout] = useState({});
//     const [showReactionDetails, setShowReactionDetails] = useState({});
//     const [expandedComments, setExpandedComments] = useState({});
//     const [showOnlyMyPosts, setShowOnlyMyPosts] = useState(false);
//     const [hasUserPosts, setHasUserPosts] = useState(false);

//     // Refs for click outside detection
//     const reactionPickerRefs = useRef({});
//     const reactionDetailsRefs = useRef({});

//     // Fetch thoughts with optimized settings
//     const {
//         data: thoughts = [],
//         isLoading,
//         isError,
//         error,
//         refetch,
//         isFetching
//     } = useQuery({
//         queryKey: ['thoughts', user?.department],
//         queryFn: async () => {
//             const response = await axiosSecure.get(`/thoughts?department=${user.department}&timestamp=${Date.now()}`);

//             // Validate dates in the response
//             const thoughtsWithValidDates = response.data.map(thought => ({
//                 ...thought,
//                 updated_at: thought.updated_at || new Date().toISOString(),
//                 comments: thought.comments?.map(comment => ({
//                     ...comment,
//                     updated_at: comment.updated_at || new Date().toISOString()
//                 })) || []
//             }));

//             return thoughtsWithValidDates;
//         },
//         enabled: !!user?.department,
//         staleTime: 0,
//         cacheTime: 5 * 60 * 1000,
//         refetchOnMount: true,
//         refetchOnWindowFocus: true,
//     });

//     // Check if user has any posts
//     useEffect(() => {
//         if (thoughts.length > 0 && user) {
//             const userHasPosts = thoughts.some(thought =>
//                 thought.author_id === user.user_id || thought.author_email === user.email
//             );
//             setHasUserPosts(userHasPosts);
//         } else {
//             setHasUserPosts(false);
//         }
//     }, [thoughts, user]);

//     // Filter thoughts to show only user's posts if filter is enabled
//     const filteredThoughts = showOnlyMyPosts
//         ? thoughts.filter(thought => isAuthor(thought))
//         : thoughts;

//     // Initialize active comment sections when thoughts load
//     useEffect(() => {
//         if (thoughts.length > 0) {
//             const initialActiveSections = {};
//             thoughts.forEach(thought => {
//                 // Automatically open comments section if comments exist
//                 if (thought.comments && thought.comments.length > 0) {
//                     initialActiveSections[thought.id] = "list";
//                 }
//             });
//             setActiveCommentSections(initialActiveSections);
//         }
//     }, [thoughts]);

//     // Add click outside listener
//     useEffect(() => {
//         const handleClickOutside = (event) => {
//             // Close reaction pickers
//             Object.entries(reactionPickerRefs.current).forEach(([thoughtId, ref]) => {
//                 if (ref && !ref.contains(event.target)) {
//                     // Check if the click is not on the react button itself
//                     const reactButton = document.querySelector(`button[data-thought-id="${thoughtId}"]`);
//                     if (!reactButton || !reactButton.contains(event.target)) {
//                         setShowReactionPicker(prev => ({ ...prev, [thoughtId]: false }));
//                     }
//                 }
//             });

//             // Close reaction details
//             Object.entries(reactionDetailsRefs.current).forEach(([thoughtId, ref]) => {
//                 if (ref && !ref.contains(event.target)) {
//                     // Check if the click is not on the reaction count itself
//                     const reactionCount = document.querySelector(`span[data-reaction-count="${thoughtId}"]`);
//                     if (!reactionCount || !reactionCount.contains(event.target)) {
//                         setShowReactionDetails(prev => ({ ...prev, [thoughtId]: false }));
//                     }
//                 }
//             });
//         };

//         document.addEventListener('mousedown', handleClickOutside);
//         return () => {
//             document.removeEventListener('mousedown', handleClickOutside);
//         };
//     }, []);

//     // Cleanup timeouts on unmount
//     useEffect(() => {
//         return () => {
//             Object.values(reactionPickerTimeout).forEach(timeoutId => {
//                 clearTimeout(timeoutId);
//             });
//         };
//     }, [reactionPickerTimeout]);

//     // Debounced refresh function
//     const debouncedRefresh = useCallback(
//         debounce(async () => {
//             setIsManualRefreshing(true);
//             setShowSkeletonOnRefresh(true);
//             try {
//                 await refetch();
//             } finally {
//                 setIsManualRefreshing(false);
//                 setTimeout(() => setShowSkeletonOnRefresh(false), 300);
//             }
//         }, 300),
//         []
//     );

//     // Handle manual refresh
//     const handleRefresh = () => {
//         if (!isManualRefreshing) {
//             debouncedRefresh();
//         }
//     };

//     // Toggle show only my posts filter
//     const toggleShowOnlyMyPosts = () => {
//         setShowOnlyMyPosts(prev => !prev);
//     };

//     // Mutation for adding a comment with optimistic updates
//     const addCommentMutation = useMutation({
//         mutationFn: async ({ thoughtId, comment }) => {
//             let compressedImage = null;

//             // Compress user image before sending
//             if (user?.image_data && user?.image_mimetype) {
//                 const fullImageUrl = `data:${user.image_mimetype};base64,${user.image_data}`;
//                 compressedImage = await compressImage(fullImageUrl, user.image_mimetype, 80, 0.6);
//             } else {
//                 // Fallback to UI avatar if no user image
//                 const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || "User";
//                 compressedImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff&size=80`;
//             }

//             const requestData = {
//                 userId: user.user_id,
//                 userName: `${user.first_name} ${user.last_name}`,
//                 userImage: compressedImage,
//                 comment: comment
//             };

//             const response = await axiosSecure.post(`/thoughts/${thoughtId}/comment`, requestData);
//             return response.data;
//         },
//         onMutate: async (variables) => {
//             await queryClient.cancelQueries(['thoughts', user?.department]);
//             const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

//             queryClient.setQueryData(['thoughts', user?.department], (old) => {
//                 return old.map(thought => {
//                     if (thought.id === variables.thoughtId) {
//                         // Add new comment at the beginning of the array instead of the end
//                         return {
//                             ...thought,
//                             comments: [
//                                 {
//                                     id: `temp-${Date.now()}`,
//                                     user_id: user.user_id,
//                                     user_name: `${user.first_name} ${user.last_name}`,
//                                     user_image: getImageSrc(user),
//                                     comment: variables.comment,
//                                     created_at: new Date().toISOString(),
//                                     updated_at: new Date().toISOString()
//                                 },
//                                 ...(thought.comments || []) // Spread existing comments after the new one
//                             ],
//                             comments_count: (thought.comments_count || 0) + 1
//                         };
//                     }
//                     return thought;
//                 });
//             });

//             return { previousThoughts };
//         },
//         onError: (err, variables, context) => {
//             queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
//             showAlert.error("Error", err.response?.data?.error || "Failed to add comment. Please try again.");
//         },
//         onSettled: () => {
//             queryClient.invalidateQueries(['thoughts', user?.department]);
//         }
//     });

//     // Mutation for adding/updating a reaction with optimistic updates
//     const addReactionMutation = useMutation({
//         mutationFn: async ({ thoughtId, reaction }) => {
//             setReactionLoading(prev => ({ ...prev, [thoughtId]: true }));
//             const response = await axiosSecure.post(`/thoughts/${thoughtId}/react`, {
//                 userId: user.user_id,
//                 reaction: reaction
//             });
//             return response.data;
//         },
//         onMutate: async (variables) => {
//             await queryClient.cancelQueries(['thoughts', user?.department]);
//             const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

//             queryClient.setQueryData(['thoughts', user?.department], (old) => {
//                 return old.map(thought => {
//                     if (thought.id === variables.thoughtId) {
//                         const existingReactionIndex = thought.reactions?.findIndex(r => r.user_id === user.user_id) || -1;

//                         let newReactions;
//                         if (existingReactionIndex >= 0) {
//                             newReactions = [...thought.reactions];
//                             newReactions[existingReactionIndex] = {
//                                 ...newReactions[existingReactionIndex],
//                                 reaction: variables.reaction
//                             };
//                         } else {
//                             newReactions = [
//                                 ...(thought.reactions || []),
//                                 {
//                                     user_id: user.user_id,
//                                     reaction: variables.reaction
//                                 }
//                             ];
//                         }

//                         return {
//                             ...thought,
//                             reactions: newReactions
//                         };
//                     }
//                     return thought;
//                 });
//             });

//             return { previousThoughts };
//         },
//         onError: (err, variables, context) => {
//             queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
//         },
//         onSettled: (data, error, variables) => {
//             queryClient.invalidateQueries(['thoughts', user?.department]);
//             setReactionLoading(prev => ({ ...prev, [variables.thoughtId]: false }));
//         }
//     });

//     // Mutation for deleting a thought with optimistic updates
//     const deleteThoughtMutation = useMutation({
//         mutationFn: async (thoughtId) => {
//             const response = await axiosSecure.delete(`/thoughts/${thoughtId}`);
//             return response.data;
//         },
//         onMutate: async (thoughtId) => {
//             await queryClient.cancelQueries(['thoughts', user?.department]);
//             const previousThoughts = queryClient.getQueryData(['thoughts', user?.department]);

//             queryClient.setQueryData(['thoughts', user?.department], (old) => {
//                 return old.filter(thought => thought.id !== thoughtId);
//             });

//             return { previousThoughts };
//         },
//         onError: (err, variables, context) => {
//             queryClient.setQueryData(['thoughts', user?.department], context.previousThoughts);
//             showAlert.error("Error", err.response?.data?.error || "Failed to delete thought. Please try again.");
//         },
//         onSettled: () => {
//             queryClient.invalidateQueries(['thoughts', user?.department]);
//             setDeleteConfirm(null);
//         }
//     });

//     // Toggle comment section visibility - show only input field when clicking Comment button
//     const toggleCommentInput = (thoughtId) => {
//         setActiveCommentSections(prev => ({
//             ...prev,
//             [thoughtId]: prev[thoughtId] === "input" ? null : "input"
//         }));
//     };

//     // Toggle comments list visibility - show all comments when clicking comments count
//     const toggleCommentsList = (thoughtId) => {
//         setActiveCommentSections(prev => {
//             // If already showing list, close it
//             if (prev[thoughtId] === "list") {
//                 return { ...prev, [thoughtId]: null };
//             }
//             // Otherwise, show the list
//             return { ...prev, [thoughtId]: "list" };
//         });
//     };

//     // Toggle reaction picker
//     const toggleReactionPicker = (thoughtId) => {
//         setShowReactionPicker(prev => ({
//             ...prev,
//             [thoughtId]: !prev[thoughtId]
//         }));
//     };

//     // Toggle reaction details
//     const toggleReactionDetails = (thoughtId) => {
//         setShowReactionDetails(prev => ({
//             ...prev,
//             [thoughtId]: !prev[thoughtId]
//         }));
//     };

//     // Toggle comments expansion
//     const toggleCommentsExpansion = (thoughtId) => {
//         setExpandedComments(prev => ({
//             ...prev,
//             [thoughtId]: !prev[thoughtId]
//         }));
//     };

//     // Handle comment submission
//     const handleCommentSubmit = (thoughtId, e) => {
//         e.preventDefault();
//         if (commentText.trim()) {
//             setCommentLoading(prev => ({ ...prev, [thoughtId]: true }));
//             addCommentMutation.mutate(
//                 { thoughtId, comment: commentText.trim() },
//                 {
//                     onSettled: () => {
//                         setCommentLoading(prev => ({ ...prev, [thoughtId]: false }));
//                         setCommentText("");
//                     }
//                 }
//             );
//         }
//     };

//     // Handle reaction selection
//     const handleReaction = (thoughtId, reaction) => {
//         addReactionMutation.mutate({ thoughtId, reaction });
//         setShowReactionPicker(prev => ({ ...prev, [thoughtId]: false }));
//     };

//     // Add this function inside the ThoughtShare component, before the return statement
//     const handleFileDownload = async (thought) => {
//         if (!thought.file_data || !thought.file_name) {
//             showAlert.error("Error", "File not available for download");
//             return;
//         }

//         try {
//             // Create a blob from base64 data
//             const byteCharacters = atob(thought.file_data);
//             const byteNumbers = new Array(byteCharacters.length);
//             for (let i = 0; i < byteCharacters.length; i++) {
//                 byteNumbers[i] = byteCharacters.charCodeAt(i);
//             }
//             const byteArray = new Uint8Array(byteNumbers);
//             const blob = new Blob([byteArray], { type: thought.file_type });

//             // Create download link
//             const url = window.URL.createObjectURL(blob);
//             const link = document.createElement('a');
//             link.href = url;
//             link.download = thought.file_name;
//             document.body.appendChild(link);
//             link.click();

//             // Clean up
//             window.URL.revokeObjectURL(url);
//             document.body.removeChild(link);
//         } catch (error) {
//             console.error("Error downloading file:", error);
//             showAlert.error("Error", "Failed to download file");
//         }
//     };

//     // Confirm delete
//     const confirmDelete = (thoughtId) => {
//         Swal.fire({
//             title: 'Are you sure?',
//             text: "You won't be able to revert this!",
//             icon: 'question',
//             iconColor: '#0d9488',
//             showCancelButton: true,
//             confirmButtonColor: '#0d9488',
//             cancelButtonColor: '#d33',
//             confirmButtonText: 'Yes, delete it!',
//             backdrop: `
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//             customClass: {
//                 popup: 'rounded-xl shadow-xl border border-white/30',
//                 icon: 'scale-90 md:scale-100',
//                 title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
//                 htmlContainer: 'text-base',
//                 confirmButton: `
//                     bg-gradient-to-r from-teal-600 to-teal-500
//                     text-white font-medium py-2 px-4 rounded-md
//                     shadow-md hover:shadow-lg transition-all duration-300
//                 `,
//                 cancelButton: `
//                     py-2 px-4 rounded-md transition-colors
//                 `
//             },
//         }).then((result) => {
//             if (result.isConfirmed) {
//                 deleteThoughtMutation.mutate(thoughtId);
//             }
//         });
//     };

//     // Using function declaration (gets hoisted)
//     function isAuthor(thought) {
//         return user && (thought.author_id === user.user_id || thought.author_email === user.email);
//     }

//     // Get user's reaction for a thought
//     const getUserReaction = (thought) => {
//         if (!thought.reactions || !user) return null;
//         return thought.reactions.find(r => r.user_id === user.user_id);
//     };

//     // Get reaction icon based on type
//     const getReactionIcon = (reactionType) => {
//         switch (reactionType) {
//             case 'like': return <FaThumbsUp className="text-blue-600" />;
//             case 'love': return <FaHeart className="text-red-600" />;
//             case 'celebrate': return <FaHandsClapping className="text-green-600" />;
//             case 'insightful': return <FaLightbulb className="text-yellow-500" />;
//             case 'wow': return <BsEmojiAstonishedFill className="text-sky-600" />;
//             default: return <FaThumbsUp className="text-blue-600" />;
//         }
//     };

//     // Get reaction count text
//     const getReactionCountText = (thought) => {
//         if (!thought.reactions || thought.reactions.length === 0) return null;

//         const count = thought.reactions.length;
//         if (count === 1) return "1 reaction";
//         return `${count} reactions`;
//     };

//     // Get individual reaction counts
//     const getIndividualReactionCounts = (thought) => {
//         if (!thought.reactions || thought.reactions.length === 0) return null;

//         const counts = {
//             like: 0,
//             love: 0,
//             celebrate: 0,
//             insightful: 0,
//             wow: 0,
//         };

//         thought.reactions.forEach(reaction => {
//             if (counts.hasOwnProperty(reaction.reaction)) {
//                 counts[reaction.reaction]++;
//             }
//         });

//         return counts;
//     };

//     return (
//         <div className='pt-20 pb-8 px-3 min-h-screen'>
//             <Helmet>
//                 <title>Thought Share | Smart Mentoring System</title>
//             </Helmet>

//             <div className="max-w-6xl w-full mx-auto">
//                 {/* Header */}
//                 <motion.div
//                     initial={{ opacity: 0, y: -20 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     transition={{ duration: 0.4 }}
//                     className="flex flex-row sm:items-center justify-between gap-4 mb-6"
//                 >
//                     <div>
//                         <h1 className="text-xl md:text-2xl font-bold">Thought Share</h1>
//                     </div>
//                     <div className="flex flex-row flex-wrap items-center gap-3 lg:gap-5">
//                         <button
//                             onClick={handleRefresh}
//                             disabled={isLoading || isManualRefreshing}
//                             className={`px-3 py-2 font-medium rounded-lg transition-all duration-0 flex flex-wrap items-center justify-center gap-2 shadow-sm ${isManualRefreshing
//                                 ? 'bg-teal-100 text-teal-800 border-b-2 border-teal-700'
//                                 : 'bg-gray-300 hover:bg-gray-200'
//                                 }`}
//                         >
//                             <span className={`${isManualRefreshing ? 'animate-spin' : ''}`}><RefreshCw className="w-4 h-4" /></span>
//                             <span className="hidden md:block">{isManualRefreshing ? 'Refreshing...' : 'Refresh'}</span>
//                         </button>

//                         {hasUserPosts && (
//                             <button
//                                 onClick={toggleShowOnlyMyPosts}
//                                 className={`px-3 py-2 font-medium rounded-lg transition-all duration-0 flex items-center justify-center gap-2 shadow-sm ${showOnlyMyPosts
//                                     ? 'bg-teal-100 text-teal-800 border-b-2 border-teal-700'
//                                     : 'bg-gray-300 hover:bg-gray-200'
//                                     }`}
//                             >
//                                 <ShieldCheck className="w-4 h-4" />
//                                 <span className="hidden md:block">{showOnlyMyPosts ? 'Showing Posts' : 'My Posts'}</span>
//                             </button>
//                         )}

//                         <Link
//                             to="/thought-share/post-thought"
//                             className="px-3 py-2 bg-gradient-to-t from-teal-700 to-gray-800 text-white font-medium rounded-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:from-teal-800 hover:to-teal-950"
//                         >
//                             <SquarePen className="w-4 h-4" />
//                             <span className="hidden md:block">Post Thought</span>
//                         </Link>
//                     </div>
//                 </motion.div>

//                 {/* Filter Status Message */}
//                 {showOnlyMyPosts && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-gradient-to-r from-teal-100/80 to-teal-50/80 border-l-4 border-teal-700 text-teal-800 p-4 mb-6 rounded-lg flex items-center justify-between"
//                     >
//                         <div className="flex items-center gap-2">
//                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
//                             </svg>
//                             <p>Showing only your posts</p>
//                         </div>
//                         <button
//                             onClick={toggleShowOnlyMyPosts}
//                             className="text-teal-700 hover:text-teal-900 text-sm font-medium underline"
//                         >
//                             Show all posts
//                         </button>
//                     </motion.div>
//                 )}

//                 {/* Error Message */}
//                 {isError && (
//                     <motion.div
//                         initial={{ opacity: 0, y: -10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-red-50 border-l-4 border-red-500 text-red-700 font-medium p-4 mb-6 rounded-lg"
//                     >
//                         <div className="flex items-center gap-2">
//                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
//                             </svg>
//                             <p>{error?.response?.data?.error || "Failed to load thoughts. Please try again."}</p>
//                         </div>
//                         <button
//                             onClick={handleRefresh}
//                             className="mt-2 px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-sm font-medium rounded-lg transition-colors duration-200"
//                         >
//                             Retry
//                         </button>
//                     </motion.div>
//                 )}

//                 {/* Loading State - Initial load OR manual refresh with skeleton */}
//                 {(isLoading || showSkeletonOnRefresh) && (
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         className="grid gap-6"
//                     >
//                         {[...Array(3)].map((_, i) => (
//                             <ThoughtSkeleton key={i} />
//                         ))}
//                     </motion.div>
//                 )}

//                 {/* Empty State - Only show when not loading and not refreshing */}
//                 {!isLoading && !isError && !showSkeletonOnRefresh && !isManualRefreshing && filteredThoughts.length === 0 && (
//                     <motion.div
//                         initial={{ opacity: 0, y: 20 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         className="bg-white rounded-xl shadow-sm p-8 text-center"
//                     >
//                         <div className="max-w-lg mx-auto">
//                             <div className="w-14 h-14 mx-auto mb-6 bg-gradient-to-r from-teal-100/80 to-teal-300/80 shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)] rounded-full flex items-center justify-center">
//                                 <svg className="w-8 h-8 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
//                                 </svg>
//                             </div>
//                             <h3 className="text-lg md:text-xl font-semibold mb-2">
//                                 {showOnlyMyPosts
//                                     ? "You haven't posted any thoughts yet"
//                                     : "No thoughts yet in your department"
//                                 }
//                             </h3>
//                             <p className="text-gray-600 mb-6">
//                                 {showOnlyMyPosts
//                                     ? "Share your first thoughts with everyone in your department."
//                                     : "Share your initial thoughts with everyone in your department."
//                                 }
//                             </p>
//                             {showOnlyMyPosts && (
//                                 <button
//                                     onClick={toggleShowOnlyMyPosts}
//                                     className="px-4 py-2 bg-gradient-to-l hover:bg-gradient-to-r from-teal-100/80 to-teal-300/80 text-teal-800 font-medium rounded-lg transition-colors"
//                                 >
//                                     View all posts
//                                 </button>
//                             )}
//                         </div>
//                     </motion.div>
//                 )}

//                 {/* Thoughts List - Only show when not loading and not refreshing */}
//                 {!isLoading && !isError && !showSkeletonOnRefresh && !isManualRefreshing && filteredThoughts.length > 0 && (
//                     <div className="grid gap-6">
//                         <AnimatePresence>
//                             {filteredThoughts.map((thought, index) => {
//                                 const userReaction = getUserReaction(thought);
//                                 const isThoughtAuthor = isAuthor(thought);
//                                 const isReactionLoading = reactionLoading[thought.id];
//                                 const hasComments = thought.comments && thought.comments.length > 0;
//                                 const authorImageUrl = getBase64ImageUrl(thought.author_image);

//                                 return (
//                                     <motion.div
//                                         key={thought.id}
//                                         initial={{ opacity: 0, y: 20 }}
//                                         animate={{ opacity: 1, y: 0 }}
//                                         exit={{ opacity: 0, y: -20 }}
//                                         transition={{ duration: 0.3, delay: index * 0.05 }}
//                                         className="bg-white rounded-xl shadow-md overflow-hidden hover:border-b hover:border-teal-500 hover:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] transition-all duration-0"
//                                     >
//                                         <div className="p-4 md:p-6">
//                                             {/* Author Info and Actions */}
//                                             <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
//                                                 <div className="flex items-center gap-2 md:gap-4 flex-1">
//                                                     <img
//                                                         src={authorImageUrl || `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`}
//                                                         alt={thought.author_name}
//                                                         className="w-12 h-12 rounded-full object-cover border-2 border-gray-300 customized-shadow"
//                                                         loading="lazy"
//                                                         onError={(e) => {
//                                                             e.target.src = `https://ui-avatars.com/api/?name=${thought.author_name}&background=0D8ABC&color=fff`;
//                                                         }}
//                                                     />
//                                                     <div className="flex-1 min-w-0">
//                                                         <div className="flex flex-wrap items-center gap-2">
//                                                             <h3 className="font-semibold text-gray-800 truncate">{thought.author_name}</h3>
//                                                             {thought.author_designation && (
//                                                                 <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full whitespace-nowrap">
//                                                                     {thought.author_designation}
//                                                                 </span>
//                                                             )}
//                                                         </div>
//                                                         <p className="text-sm truncate mt-0.5">{thought.author_department}</p>
//                                                     </div>
//                                                 </div>
//                                                 <div className="flex justify-between items-center gap-2">
//                                                     <div className="text-sm whitespace-nowrap sm:text-right sm:pl-2">
//                                                         {formatDateSafely(thought.updated_at)}
//                                                     </div>
//                                                     {isThoughtAuthor && (
//                                                         <div className="flex gap-1">
//                                                             <Link
//                                                                 to={`/thought-share/edit-thought/${thought.id}`}
//                                                                 className="p-1.5 hover:text-blue-600 transition-colors rounded-md hover:bg-blue-50"
//                                                                 title="Edit thought"
//                                                             >
//                                                                 <FaEdit />
//                                                             </Link>
//                                                             <button
//                                                                 onClick={() => confirmDelete(thought.id)}
//                                                                 className="p-1.5 hover:text-red-600 transition-colors rounded-md hover:bg-red-50"
//                                                                 title="Delete thought"
//                                                             >
//                                                                 <FaTrash />
//                                                             </button>
//                                                         </div>
//                                                     )}
//                                                 </div>
//                                             </div>

//                                             {/* Thought Content */}
//                                             <div className="text-sm lg:text-base whitespace-pre-line bg-gray-100 p-4 rounded-lg space-y-5">
//                                                 <div>
//                                                     {thought.content}
//                                                 </div>

//                                                 {/* File Attachment */}
//                                                 {thought.file_name && thought.file_data && (
//                                                     <div className="flex justify-end">
//                                                         <button
//                                                             onClick={() => handleFileDownload(thought)}
//                                                             className="px-2 py-1.5 bg-gradient-to-r from-teal-600 via-teal-800 to-teal-900 hover:bg-gradient-to-br text-white text-xs font-medium rounded-lg transition-colors duration-200 flex items-center gap-1"
//                                                             title="Download file"
//                                                         >
//                                                             <MdOutlineFileDownload className="w-4 h-4" />
//                                                             <span>
//                                                                 {Math.round(thought.file_size / 1024)} kb
//                                                             </span>
//                                                         </button>
//                                                     </div>
//                                                 )}
//                                             </div>

//                                             {/* Reactions and Comments Count */}
//                                             <div className="mt-4 flex justify-between items-center text-sm font-medium">
//                                                 <div className="flex items-center relative">
//                                                     {thought.reactions && thought.reactions.length > 0 && (
//                                                         <>
//                                                             <div className="flex -space-x-1.5">
//                                                                 {Object.entries(
//                                                                     thought.reactions.reduce((acc, reaction) => {
//                                                                         acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
//                                                                         return acc;
//                                                                     }, {})
//                                                                 )
//                                                                     .slice(0, 3)
//                                                                     .map(([reactionType, count], idx) => (
//                                                                         <div
//                                                                             key={idx}
//                                                                             className="w-5 h-5 rounded-full bg-gray-100 shadow-md flex items-center justify-center relative group"
//                                                                             title={`${count} ${reactionType} reaction${count > 1 ? 's' : ''}`}
//                                                                         >
//                                                                             {getReactionIcon(reactionType)}
//                                                                         </div>
//                                                                     ))}
//                                                                 {Object.entries(
//                                                                     thought.reactions.reduce((acc, reaction) => {
//                                                                         acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
//                                                                         return acc;
//                                                                     }, {})
//                                                                 ).length > 3 && (
//                                                                         <div className="w-5 h-5 rounded-full bg-gray-100 border border-white shadow-sm flex items-center justify-center text-xs font-medium">
//                                                                             +{Object.entries(
//                                                                                 thought.reactions.reduce((acc, reaction) => {
//                                                                                     acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
//                                                                                     return acc;
//                                                                                 }, {})
//                                                                             ).length - 3}
//                                                                         </div>
//                                                                     )}
//                                                             </div>
//                                                             <span
//                                                                 onClick={() => toggleReactionDetails(thought.id)}
//                                                                 data-reaction-count={thought.id}
//                                                                 className="ml-2 cursor-pointer hover:text-teal-800 transition-colors"
//                                                             >
//                                                                 {getReactionCountText(thought)}
//                                                             </span>

//                                                             {showReactionDetails[thought.id] && (
//                                                                 <div
//                                                                     ref={el => reactionDetailsRefs.current[thought.id] = el}
//                                                                     className="absolute bottom-full left-0 mb-2 bg-white rounded-lg shadow-lg px-3 py-2 z-10 border border-gray-200 min-w-[115px]"
//                                                                 >
//                                                                     <div className="space-y-2">
//                                                                         {Object.entries(getIndividualReactionCounts(thought) || {}).map(([reaction, count]) => (
//                                                                             count > 0 && (
//                                                                                 <div key={reaction} className="flex items-center justify-between">
//                                                                                     <span className="flex items-center gap-2">
//                                                                                         {getReactionIcon(reaction)}
//                                                                                     </span>
//                                                                                     <span className="font-medium">{count}</span>
//                                                                                 </div>
//                                                                             )
//                                                                         ))}
//                                                                     </div>
//                                                                 </div>
//                                                             )}
//                                                         </>
//                                                     )}
//                                                 </div>
//                                                 {thought.comments_count > 0 && (
//                                                     <div>
//                                                         {thought.comments_count} comments
//                                                     </div>
//                                                 )}
//                                             </div>

//                                             {/* Action Buttons */}
//                                             <div className="flex justify-between lg:justify-around mt-3 border-y border-gray-100 py-2">
//                                                 <div className="relative">
//                                                     <button
//                                                         onClick={() => {
//                                                             // On small/medium screens, toggle on click
//                                                             if (!isLargeScreen) {
//                                                                 toggleReactionPicker(thought.id);
//                                                             }
//                                                         }}
//                                                         onMouseEnter={() => {
//                                                             // On large screens, show on hover
//                                                             if (isLargeScreen) {
//                                                                 setShowReactionPicker(prev => ({ ...prev, [thought.id]: true }));
//                                                             }

//                                                             // Clear any existing timeout
//                                                             if (reactionPickerTimeout[thought.id]) {
//                                                                 clearTimeout(reactionPickerTimeout[thought.id]);
//                                                             }
//                                                         }}
//                                                         onMouseLeave={() => {
//                                                             // Set timeout to hide after a delay
//                                                             const timeoutId = setTimeout(() => {
//                                                                 setShowReactionPicker(prev => ({ ...prev, [thought.id]: false }));
//                                                             }, 300);
//                                                             setReactionPickerTimeout(prev => ({ ...prev, [thought.id]: timeoutId }));
//                                                         }}
//                                                         disabled={isReactionLoading}
//                                                         data-thought-id={thought.id}
//                                                         className={`flex items-center gap-2 text-xl hover:bg-gray-100 font-medium px-3 py-2 rounded-lg transition-colors ${userReaction
//                                                             ? userReaction.reaction === 'like' ? 'text-blue-700 bg-blue-100'
//                                                                 : userReaction.reaction === 'love' ? 'text-red-700 bg-red-100'
//                                                                     : userReaction.reaction === 'celebrate' ? 'text-green-700 bg-green-100'
//                                                                         : userReaction.reaction === 'wow' ? 'text-sky-700 bg-sky-50'
//                                                                             : userReaction.reaction === 'insightful' ? 'text-yellow-700 bg-yellow-50'
//                                                                                 : 'text-gray-500 hover:bg-gray-100'
//                                                             : 'hover:bg-gray-100'
//                                                             } disabled:opacity-50`}
//                                                     >
//                                                         {isReactionLoading ? (
//                                                             <FaSpinner className="animate-spin text-lg" />
//                                                         ) : userReaction ? (
//                                                             getReactionIcon(userReaction.reaction)
//                                                         ) : (
//                                                             <FaThumbsUp />
//                                                         )}
//                                                         {/* <span>React</span> */}
//                                                     </button>

//                                                     {showReactionPicker[thought.id] && (
//                                                         <div
//                                                             ref={el => reactionPickerRefs.current[thought.id] = el}
//                                                             className="absolute bottom-full left-0 mb-2 bg-white rounded-full shadow-lg p-2 flex items-center gap-1 z-10 border border-gray-200"
//                                                             onMouseEnter={() => {
//                                                                 // Clear timeout when entering the picker
//                                                                 if (reactionPickerTimeout[thought.id]) {
//                                                                     clearTimeout(reactionPickerTimeout[thought.id]);
//                                                                 }
//                                                             }}
//                                                             onMouseLeave={() => {
//                                                                 // Hide the picker when leaving
//                                                                 const timeoutId = setTimeout(() => {
//                                                                     setShowReactionPicker(prev => ({ ...prev, [thought.id]: false }));
//                                                                 }, 300);
//                                                                 setReactionPickerTimeout(prev => ({ ...prev, [thought.id]: timeoutId }));
//                                                             }}
//                                                         >
//                                                             {/* LIKE */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'like')}
//                                                                 className="p-2"
//                                                                 // className="p-2 hover:bg-blue-100 rounded-full transition-all duration-300 transform"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-blue-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaThumbsUp
//                                                                             className="text-blue-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Like
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* LOVE */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'love')}
//                                                                 className="p-2"
//                                                                 // className="p-2 hover:bg-red-100 rounded-full transition-all duration-300 transform hover:scale-150"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-red-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaHeart
//                                                                             className="text-red-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Love
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* CELEBRATE */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'celebrate')}
//                                                                 className="p-2"
//                                                                 // className="p-2 hover:bg-green-100 rounded-full transition-all duration-300 transform hover:scale-150"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-green-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaHandsClapping
//                                                                             className="text-green-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Celebrate
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* INSIGHTFUL */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'insightful')}
//                                                                 className="p-2"
//                                                                 // className="p-2 hover:bg-yellow-100 rounded-full transition-all duration-300 transform hover:scale-150"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-yellow-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <FaLightbulb
//                                                                             className="text-yellow-500 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Insightful
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>

//                                                             {/* WOW */}
//                                                             <button
//                                                                 onClick={() => handleReaction(thought.id, 'wow')}
//                                                                 className="p-2"
//                                                                 // className="p-2 hover:bg-sky-100 rounded-full transition-all duration-300 transform hover:scale-150"
//                                                                 disabled={isReactionLoading}
//                                                             >
//                                                                 {isReactionLoading ? (
//                                                                     <FaSpinner className="animate-spin text-yellow-600 text-lg" />
//                                                                 ) : (
//                                                                     <div className="relative group inline-block">
//                                                                         <BsEmojiAstonishedFill
//                                                                             className="text-sky-600 text-xl transition-transform duration-300 hover:scale-150 cursor-pointer"
//                                                                         />
//                                                                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
//                                                                             Wow
//                                                                         </div>
//                                                                     </div>
//                                                                 )}
//                                                             </button>
//                                                         </div>
//                                                     )}
//                                                 </div>

//                                                 {/* Comments Button */}
//                                                 <button
//                                                     onClick={() => toggleCommentInput(thought.id)}
//                                                     className="hidden md:flex items-center gap-2 text-sm lg:text-base px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors"
//                                                 >
//                                                     <FaRegComment />
//                                                     <span>Comment</span>
//                                                 </button>

//                                                 <button
//                                                     onClick={() => toggleCommentInput(thought.id)}
//                                                     className="md:hidden hover:text-teal-700 text-sm lg:text-base font-medium flex items-center gap-1"
//                                                 >
//                                                     <FaRegComment />
//                                                     <span>Comment</span>
//                                                 </button>
//                                             </div>

//                                             {/* Comment Input Field (shown when clicking Comment button) */}
//                                             {activeCommentSections[thought.id] === "input" && (
//                                                 <div className="my-4">
//                                                     <form onSubmit={(e) => handleCommentSubmit(thought.id, e)} className="flex gap-2">
//                                                         <input
//                                                             type="text"
//                                                             value={commentText}
//                                                             onChange={(e) => setCommentText(e.target.value)}
//                                                             placeholder="Write a comment..."
//                                                             className="block w-full pl-3 pr-3 py-2 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                                             disabled={addCommentMutation.isLoading}
//                                                         />
//                                                         <button
//                                                             type="submit"
//                                                             disabled={!commentText.trim() || addCommentMutation.isLoading || commentLoading[thought.id]}
//                                                             className="px-3 bg-gradient-to-t from-teal-800 to-gray-950 text-white rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
//                                                         >
//                                                             {commentLoading[thought.id] ? (
//                                                                 <FaSpinner className="animate-spin" />
//                                                             ) : (
//                                                                 <FaPaperPlane className="text-sm" />
//                                                             )}
//                                                         </button>
//                                                     </form>
//                                                 </div>
//                                             )}

//                                             {/* Comments List (shown automatically when comments exist or when clicking comments count) */}
//                                             {(activeCommentSections[thought.id] === "list" || hasComments) && (
//                                                 <div className="pt-4">
//                                                     <h4 className="text-sm lg:text-base font-bold mb-4">All Comments</h4>

//                                                     {/* Comments List */}
//                                                     {thought.comments && thought.comments.length > 0 ? (
//                                                         <div className="space-y-4 mb-4">
//                                                             {(expandedComments[thought.id]
//                                                                 ? thought.comments
//                                                                 : thought.comments.slice(0, 3)
//                                                             ).map(comment => {
//                                                                 const commentImageUrl = getBase64ImageUrl(comment.user_image);

//                                                                 return (
//                                                                     <div key={comment.id} className="flex gap-3 lg:gap-5 transition-shadow duration-300 rounded-lg p-1 md:px-3 md:py-1 hover:shadow-md">
//                                                                         <img
//                                                                             src={commentImageUrl || `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`}
//                                                                             alt={comment.user_name}
//                                                                             className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-gray-300"
//                                                                             loading="lazy"
//                                                                             onError={(e) => {
//                                                                                 e.target.src = `https://ui-avatars.com/api/?name=${comment.user_name}&background=0D8ABC&color=fff`;
//                                                                             }}
//                                                                         />
//                                                                         <div className="flex-1">
//                                                                             <div className="flex justify-between items-start mb-1">
//                                                                                 <span className="text-xs lg:text-sm font-semibold">{comment.user_name}</span>
//                                                                                 <span className="text-xs">{formatDateSafely(comment.updated_at)}</span>
//                                                                             </div>
//                                                                             <p className="text-xs lg:text-sm font-medium">{comment.comment}</p>
//                                                                         </div>
//                                                                     </div>
//                                                                 );
//                                                             })}
//                                                         </div>
//                                                     ) : (
//                                                         <p className="text-sm italic mb-4">No comments yet. Be the first to comment!</p>
//                                                     )}

//                                                     <div className="flex items-center justify-between">
//                                                         {/* Add Comment Button */}
//                                                         <div>
//                                                             <button
//                                                                 onClick={() => setActiveCommentSections(prev => ({ ...prev, [thought.id]: "input" }))}
//                                                                 className="text-sm text-teal-700 hover:text-teal-800 font-medium flex items-center gap-1"
//                                                             >
//                                                                 <FaRegComment className="text-xs" />
//                                                                 Add a comment
//                                                             </button>
//                                                         </div>

//                                                         {/* Comments expanded */}
//                                                         <div>
//                                                             {thought.comments.length > 3 && !expandedComments[thought.id] && (
//                                                                 <button
//                                                                     onClick={() => toggleCommentsExpansion(thought.id)}
//                                                                     className="text-sm text-teal-700 hover:text-teal-800 font-medium flex items-center gap-1"
//                                                                 >
//                                                                     See more ({thought.comments.length - 3})
//                                                                 </button>
//                                                             )}

//                                                             {expandedComments[thought.id] && thought.comments.length > 3 && (
//                                                                 <button
//                                                                     onClick={() => toggleCommentsExpansion(thought.id)}
//                                                                     className="text-sm text-teal-700 hover:text-teal-800 font-medium flex items-center gap-1"
//                                                                 >
//                                                                     See less
//                                                                 </button>
//                                                             )}
//                                                         </div>
//                                                     </div>
//                                                 </div>
//                                             )}
//                                         </div>
//                                     </motion.div>
//                                 );
//                             })}
//                         </AnimatePresence>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default ThoughtShare;
