import { useState, useEffect, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthContext } from '../../../../../Providers/AuthProviders';
import useAxiosSecure from '../../../../../Hooks/useAxiosSecure';
import { FiUser, FiMail, FiPhone } from 'react-icons/fi';
import { RiShieldUserFill } from 'react-icons/ri';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import Loading from '../../../../../Shared/Loading/Loading';

// Start Component
const TeacherInfoEdit = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const { data: initialTeacherData, isLoading, isError, error } = useQuery({
        queryKey: ['teacher', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // State for teacher data
    const [teacher, setTeacher] = useState({
        first_name: '',
        last_name: '',
        nick_name: '',
        email: '',
        phone_number: '',
        image_data: '',
        image_mimetype: '',
    });

    // UI States
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imagePreview, setImagePreview] = useState('');
    const [errors, setErrors] = useState({});
    const [isHoveringProfile, setIsHoveringProfile] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [profileImageFile, setProfileImageFile] = useState(null);

    // Helper function to create data URL from base64 and mimetype
    const createDataUrl = (base64Data, mimeType) => {
        return base64Data ? `data:${mimeType};base64,${base64Data}` : '';
    };

    // Effect to set initial data
    useEffect(() => {
        if (initialTeacherData) {
            setTeacher(initialTeacherData);

            // Set image preview from base64 data
            if (initialTeacherData.image_data && initialTeacherData.image_mimetype) {
                setImagePreview(createDataUrl(initialTeacherData.image_data, initialTeacherData.image_mimetype));
            }
        }
    }, [initialTeacherData]);

    // Patch user info mutation
    const mutation = useMutation({
        mutationFn: async (formData) => {
            return axiosSecure.patch(`/users/${teacher.user_id}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['teacher', user?.email]);
            Swal.fire({
                title: 'Success!',
                text: 'Profile updated successfully',
                icon: "success",
                iconColor: '#0d9488',
                showConfirmButton: false,
                timer: 1500,
                backdrop: `url("/images/confetti-teal.svg") rgba(16,185,129,0.1) no-repeat center top`,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#0d9488]',
                    htmlContainer: 'text-base',
                }
            }).then(() => {
                navigate('/');
                window.location.reload(true);
            });
        },
        onError: (error) => {
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || 'Failed to update profile',
                icon: 'error',
                color: '#9f1d24',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-opacity-50`,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
                    htmlContainer: 'text-base',
                },
                backdrop: `rgba(226, 55, 68, 0.1) center top no-repeat`,
                buttonsStyling: false
            });
        }
    });

    // Validation
    const validate = () => {
        const newErrors = {};
        if (!teacher.first_name?.trim()) newErrors.firstName = 'First name is required';
        if (!teacher.email?.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(teacher.email)) {
            newErrors.email = 'Invalid email format';
        }
        if (!teacher.phone_number?.trim()) newErrors.phoneNumber = 'Phone number is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Handle Input Change
    const handleChange = (e) => {
        const { name, value } = e.target;
        setTeacher(prev => ({
            ...prev,
            [name]: value
        }));

        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    // Handle Profile Image Change
    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setErrors(prev => ({
                ...prev,
                imageUrl: 'Image must be less than 5MB'
            }));
            Swal.fire({
                title: 'Warning',
                text: "Please select an image smaller than 5MB",
                icon: 'warning',
                color: '#78350f',
                iconColor: '#d97706',
                confirmButtonText: 'Got it!',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `bg-gradient-to-r from-amber-500 to-amber-600 text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-opacity-50`,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                    htmlContainer: 'text-base',
                },
                backdrop: `rgba(251,191,36,0.1) center top no-repeat`,
                buttonsStyling: false
            });
            return;
        }

        try {
            setIsUploading(true);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);

            setProfileImageFile(file);

            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.imageUrl;
                return newErrors;
            });
        } catch (error) {
            setErrors(prev => ({
                ...prev,
                imageUrl: 'Failed to upload image. Please try again.'
            }));
        } finally {
            setIsUploading(false);
        }
    };

    // Check if there are any changes
    const hasChanges = () => {
        if (!initialTeacherData) return false;

        const fieldsToCompare = [
            'first_name', 'last_name', 'nick_name', 'email', 'phone_number'
        ];

        return fieldsToCompare.some(field => {
            return teacher[field] !== initialTeacherData[field];
        }) || profileImageFile;
    };

    // Handle Form Submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validate()) {
            return;
        }

        if (!hasChanges()) {
            Swal.fire({
                title: 'No Changes Made',
                text: "You haven't made any changes to your profile.",
                icon: 'warning',
                color: '#78350f',
                iconColor: '#d97706',
                confirmButtonText: 'Got it!',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `bg-gradient-to-r from-amber-500 to-amber-600 text-white font-medium px-3 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-opacity-50`,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                    htmlContainer: 'text-base',
                },
                backdrop: `rgba(251,191,36,0.1) center top no-repeat`,
                buttonsStyling: false
            });
            return;
        }

        setIsSubmitting(true);
        Swal.fire({
            title: '<span id="updating-text" class="text-xl md:text-2xl font-bold text-teal-700">Updating<span class="dot-animate inline-block w-[2ch] text-teal-700 text-left">.</span></span>',
            html: 'Please wait while we update your profile.',
            icon: 'info',
            iconColor: '#0d9488',
            allowOutsideClick: false,
            showConfirmButton: false,
            backdrop: `url("/images/confetti-teal.svg") rgba(16,185,129,0.1) no-repeat center top`,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-100',
                htmlContainer: 'text-base',
            },
            didOpen: () => {
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });

                const dotSpan = document.querySelector('.dot-animate');
                if (!dotSpan) return;
                let dots = 1;
                const interval = setInterval(() => {
                    dots = (dots % 3) + 1;
                    dotSpan.textContent = '.'.repeat(dots);
                }, 400);

                // Store interval ID to clear if needed
                window.updateInterval = interval;
            },
            willClose: () => {
                if (window.updateInterval) {
                    clearInterval(window.updateInterval);
                }
            }
        });

        try {
            const formData = new FormData();
            const teacherData = { ...teacher };
            delete teacherData.profileImage;

            formData.append('data', JSON.stringify(teacherData));

            if (profileImageFile) {
                formData.append('profileImage', profileImageFile);
            }

            await mutation.mutateAsync(formData);
        } catch (error) {
            console.error('Error updating profile:', error);
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || 'Error updating profile.',
                icon: 'error',
                color: '#9f1d24',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-opacity-50`,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
                    htmlContainer: 'text-base',
                },
                backdrop: `rgba(226, 55, 68, 0.1) center top no-repeat`,
                buttonsStyling: false
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle Form Reset
    const handleReset = () => {
        setTeacher(initialTeacherData);

        // Reset image preview
        if (initialTeacherData.image_data && initialTeacherData.image_mimetype) {
            setImagePreview(createDataUrl(initialTeacherData.image_data, initialTeacherData.image_mimetype));
        } else {
            setImagePreview('');
        }

        setProfileImageFile(null);
        setErrors({});
    };

    // Loading Spinner
    if (!user || isLoading) {
        return <Loading />;
    }

    // Error State
    if (isError) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="max-w-md w-full bg-gradient-to-br from-blue-50 to-teal-50 rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="p-6 text-center">
                        <div className="text-red-500 mb-4">
                            <RiShieldUserFill size={48} className="mx-auto" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Profile Error</h3>
                        <p className="text-gray-600 mb-6">{error.message}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-5 py-2 bg-gradient-to-r from-blue-500 to-teal-500 text-white rounded-full hover:shadow-md transition-all"
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // No Data State
    if (!initialTeacherData) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="text-center p-6 bg-yellow-50 rounded-lg">
                    <p className="text-yellow-800 font-medium">No teacher data found</p>
                    <p className="text-yellow-600 text-sm mt-2">Please update your profile to continue.</p>
                </div>
            </div>
        );
    }

    return (
        <div className='pt-20 pb-10 px-3 min-h-screen'>
            <div className="max-w-6xl mx-auto">
                <form onSubmit={handleSubmit} className="bg-white/30 md:bg-white/90 backdrop-blur-sm rounded-xl shadow-[0_4px_6px_1px_rgba(0,0,0,0.2)] overflow-hidden">
                    <div className="bg-gradient-to-b from-teal-800 to-gray-950 text-white px-3 py-2">
                        <h1 className="text-xl font-bold flex items-center">
                            <FiUser className="mr-2" />
                            Edit {`${teacher.first_name || ''} ${teacher.last_name || ''}`}'s Profile
                        </h1>
                    </div>

                    <div className="p-5">
                        {/* Profile Image Section */}
                        <div className="flex flex-col items-center mb-10">
                            <div className="relative">
                                <label
                                    htmlFor="profile-image"
                                    className="w-48 h-48 md:w-60 md:h-60 mx-auto rounded-full border-4 border-white shadow-[0_2px_6px_1px_rgba(0,0,0,0.2)] overflow-hidden bg-gray-200 relative block cursor-pointer"
                                    onMouseEnter={() => setIsHoveringProfile(true)}
                                    onMouseLeave={() => setIsHoveringProfile(false)}
                                >
                                    {isUploading ? (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
                                        </div>
                                    ) : (
                                        <>
                                            {imagePreview ? (
                                                <img
                                                    className="w-full h-full object-cover"
                                                    src={imagePreview}
                                                    alt={`${teacher.first_name} ${teacher.last_name}`}
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.src = "/default-avatar.png";
                                                    }}
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                                    <FiUser className="text-gray-400 text-6xl" />
                                                </div>
                                            )}

                                            {isHoveringProfile && (
                                                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full transition-opacity duration-300">
                                                    <span className="text-white font-medium">Change Photo</span>
                                                </div>
                                            )}
                                        </>
                                    )}
                                    <input
                                        id="profile-image"
                                        name="profileImage"
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleFileChange}
                                        disabled={isUploading}
                                        aria-label="Upload profile picture"
                                    />
                                </label>
                                {errors.imageUrl && (
                                    <p className="mt-2 text-sm text-red-600 text-center">{errors.imageUrl}</p>
                                )}
                            </div>
                        </div>

                        {/* Personal Information Form */}
                        <div className="w-full">
                            <div className='space-y-6'>
                                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
                                    {/* First Name */}
                                    <div>
                                        <label htmlFor="first_name" className="block font-medium mb-1">First Name</label>
                                        <input
                                            id="first_name"
                                            type="text"
                                            name="first_name"
                                            value={teacher.first_name || ''}
                                            onChange={handleChange}
                                            className={`block w-full pl-3 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] ${errors.firstName ? 'border-red-600' : 'border-gray-400'}`}
                                            autoComplete="given-name"
                                        />
                                        {errors.firstName && (
                                            <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>
                                        )}
                                    </div>

                                    {/* Last Name */}
                                    <div>
                                        <label htmlFor="last_name" className="block font-medium mb-1">Last Name</label>
                                        <input
                                            id="last_name"
                                            type="text"
                                            name="last_name"
                                            value={teacher.last_name || ''}
                                            onChange={handleChange}
                                            className="block w-full pl-3 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] border-gray-400"
                                            autoComplete="family-name"
                                        />
                                    </div>

                                    {/* Nick Name */}
                                    <div>
                                        <label htmlFor="nick_name" className="block font-medium mb-1">Nick Name</label>
                                        <input
                                            id="nick_name"
                                            type="text"
                                            name="nick_name"
                                            value={teacher.nick_name || ''}
                                            onChange={handleChange}
                                            className="block w-full pl-3 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] border-gray-400"
                                            autoComplete="off"
                                        />
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label htmlFor="email" className="block font-medium mb-1">Email</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                <FiMail className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                            </div>
                                            <input
                                                id="email"
                                                type="email"
                                                name="email"
                                                value={teacher.email || ''}
                                                onChange={handleChange}
                                                readOnly
                                                className={`block w-full pl-14 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 cursor-not-allowed bg-gray-50 ${errors.email ? 'border-red-500' : 'border-gray-400'}`}
                                                autoComplete="email"
                                            />
                                        </div>
                                        {errors.email && (
                                            <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                                        )}
                                    </div>

                                    {/* Phone Number */}
                                    <div>
                                        <label htmlFor="phone_number" className="block font-medium mb-1">Phone</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                <FiPhone className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                            </div>
                                            <input
                                                id="phone_number"
                                                type="tel"
                                                name="phone_number"
                                                value={teacher.phone_number || ''}
                                                onChange={handleChange}
                                                className={`block w-full pl-14 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] ${errors.phoneNumber ? 'border-red-500' : 'border-gray-400'}`}
                                                autoComplete="tel"
                                            />
                                        </div>
                                        {errors.phoneNumber && (
                                            <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="bg-gray-50 p-2 flex justify-between items-center gap-2 mt-8 rounded-lg">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-4 py-2 text-sm font-semibold bg-white border border-gray-400 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-600 transition-colors"
                                disabled={isUploading || isSubmitting}
                            >
                                Reset
                            </button>

                            <div className="flex justify-between items-center gap-2 md:gap-5">
                                <button
                                    type="button"
                                    onClick={() => navigate('/')}
                                    className="px-4 py-2 text-sm font-semibold bg-white border border-gray-400 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-600 transition-colors"
                                    disabled={isUploading || isSubmitting}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={isSubmitting || isUploading}
                                    className={`px-4 py-2 text-sm bg-gradient-to-l from-teal-800 to-teal-950 hover:bg-gradient-to-r text-white font-bold border border-transparent rounded-md shadow-sm hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${(isSubmitting || isUploading) ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                    {isSubmitting ? (
                                        <span className="flex items-center">
                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Saving...
                                        </span>
                                    ) : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default TeacherInfoEdit;
