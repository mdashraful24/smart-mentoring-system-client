import React, { useState, useEffect, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthContext } from '../../../../../Providers/AuthProviders';
import useAxiosSecure from '../../../../../Hooks/useAxiosSecure';
import { FiUser, FiMail, FiPhone, FiChevronDown } from 'react-icons/fi';
import { RiShieldUserFill } from 'react-icons/ri';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { SquareUserRound } from 'lucide-react';
import Loading from '../../../../../Shared/Loading/Loading';

// Custom Dropdown Component
const DesignationDropdown = ({ value, onChange, options, disabled = false, id, label }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedOption, setSelectedOption] = useState(null);

    // Find the selected option object
    useEffect(() => {
        const option = options.find(opt => opt.value === value);
        setSelectedOption(option || null);
    }, [value, options]);

    // Sort options
    const sortedOptions = React.useMemo(() => {
        if (!selectedOption) return options;

        const selected = options.find(opt => opt.value === selectedOption.value);
        const others = options.filter(opt => opt.value !== selectedOption.value);

        return selected ? [selected, ...others] : options;
    }, [options, selectedOption]);

    const handleSelect = (option) => {
        onChange(option.value);
        setIsOpen(false);
    };

    return (
        <div className="relative w-full">
            {/* Hidden select for form submission and accessibility */}
            <select
                id={id}
                name={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                autoComplete="off"
            >
                <option value="">Select Designation...</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

            {/* Dropdown Trigger */}
            <button
                type="button"
                className={`w-full pl-14 p-3 text-left rounded-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-teal-400 cursor-pointer'
                    } ${isOpen ? 'border-teal-500 ring-2 ring-teal-100' : ''}`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-labelledby={label ? id : undefined}
            >
                <div className="flex items-center justify-between">
                    <span className={`${!selectedOption ? 'text-gray-500' : ''}`}>
                        {selectedOption ? selectedOption.label : 'Select Designation...'}
                    </span>
                    <FiChevronDown
                        className={`h-6 w-6 transition-transform duration-300 ${isOpen ? 'transform rotate-180' : ''
                            }`}
                    />
                </div>
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div
                    className="absolute z-50 w-full bottom-full mb-1 bg-white rounded-lg customized-shadow shadow-teal-500/20 backdrop-blur-sm max-h-60 overflow-y-auto animate-in fade-in-0 zoom-in-95"
                    role="listbox"
                    aria-labelledby={label ? id : undefined}
                >
                    <div>
                        {sortedOptions.map((option, index) => (
                            <button
                                key={option.value}
                                type="button"
                                className={`w-full px-4 py-2 text-left transition-all duration-200 hover:bg-teal-50 hover:text-teal-800 group ${selectedOption?.value === option.value
                                    ? 'bg-teal-50 text-teal-900 border-l-4 border-teal-700'
                                    : ''
                                    } ${index !== sortedOptions.length - 1 ? 'border-b border-gray-100' : ''}`}
                                onClick={() => handleSelect(option)}
                                role="option"
                                aria-selected={selectedOption?.value === option.value}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-medium">{option.label}</span>
                                    {selectedOption?.value === option.value && (
                                        <div className="w-2 h-2 bg-teal-600 rounded-full animate-pulse"></div>
                                    )}
                                </div>
                                <div className='text-xs mt-0.5'>
                                    {option.description || 'Faculty position'}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Backdrop for closing dropdown when clicking outside */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-transparent"
                    onClick={() => setIsOpen(false)}
                />
            )}
        </div>
    );
};

// Start Component
const TeacherInfoEdit = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const { data: initialStudentData, isLoading, isError, error } = useQuery({
        queryKey: ['student', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email,
    });

    // Enhanced Designation Options with descriptions
    const designationOptions = [
        {
            value: "Professor",
            label: "Professor",
            description: "Highest academic rank"
        },
        {
            value: "Associate Professor",
            label: "Associate Professor",
            description: "Senior faculty member"
        },
        {
            value: "Assistant Professor",
            label: "Assistant Professor",
            description: "Entry-level tenure track"
        },
        {
            value: "Associate Professor and Head",
            label: "Associate Professor and Head",
            description: "Department leadership role"
        },
        {
            value: "Lecturer",
            label: "Lecturer",
            description: "Teaching-focused position"
        },
        {
            value: "Lecturer (Senior Scale)",
            label: "Lecturer (Senior Scale)",
            description: "Experienced lecturer"
        },
        {
            value: "Visiting Faculty",
            label: "Visiting Faculty",
            description: "Temporary appointment"
        },
    ];

    // Updated state to match API response structure
    const [student, setStudent] = useState({
        first_name: '',
        last_name: '',
        nick_name: '',
        email: '',
        phone_number: '',
        date_of_birth: '',
        gender: '',
        blood_group: '',
        marital_status: '',
        role: '',
        department: '',
        designation: '',
        fathers_name: '',
        fathers_number: '',
        fathers_occupation: '',
        mothers_name: '',
        mothers_number: '',
        mothers_occupation: '',
        local_guardian_name: '',
        local_guardian_number: '',
        local_guardian_occupation: '',
        present_address: '',
        permanent_address: '',
        image_data: '',
        image_mimetype: '',
        nid_image_data: '',
        nid_image_mimetype: '',
        religion: '',
        nationality: '',
        social_network_id: '',
        student_level: '',
        mentor_name: '',
        id_card_issue_date: '',
        id_card_expiry_date: ''
    });

    // Others
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imagePreview, setImagePreview] = useState('');
    const [nidPreview, setNidPreview] = useState('');
    const [errors, setErrors] = useState({});
    const [isHoveringProfile, setIsHoveringProfile] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [profileImageFile, setProfileImageFile] = useState(null);
    const [nidFile, setNidFile] = useState(null);

    // Helper function to create data URL from base64 and mimetype
    const createDataUrl = (base64Data, mimeType) => {
        return base64Data ? `data:${mimeType};base64,${base64Data}` : '';
    };

    // Effect to set initial data
    useEffect(() => {
        if (initialStudentData) {
            setStudent(initialStudentData);

            // Set image previews from base64 data
            if (initialStudentData.image_data && initialStudentData.image_mimetype) {
                setImagePreview(createDataUrl(initialStudentData.image_data, initialStudentData.image_mimetype));
            }

            if (initialStudentData.nid_image_data && initialStudentData.nid_image_mimetype) {
                setNidPreview(createDataUrl(initialStudentData.nid_image_data, initialStudentData.nid_image_mimetype));
            }
        }
    }, [initialStudentData]);

    // Patch user info
    const mutation = useMutation({
        mutationFn: async (formData) => {
            return axiosSecure.patch(`/users/${student.user_id}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['student', user?.email]);
            Swal.fire({
                title: 'Success!',
                text: 'Profile updated successfully',
                icon: "success",
                iconColor: '#0d9488',
                showConfirmButton: false,
                timer: 1500,
                backdrop: `
                        url("/images/confetti-teal.svg")
                        rgba(16,185,129,0.1)
                        no-repeat
                        center top
                    `,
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
                    confirmButton: `
                            bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
                            text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                            transition-all duration-300 focus:outline-none focus:ring-2
                            focus:ring-red-600 focus:ring-opacity-50
                        `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-90 md:scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
                    htmlContainer: 'text-base',
                },
                backdrop: `
                        rgba(226, 55, 68, 0.1)
                        center top
                        no-repeat
                    `,
                buttonsStyling: false
            });
        }
    });

    // Validation
    const validate = () => {
        const newErrors = {};
        if (!student.first_name?.trim()) newErrors.firstName = 'First name is required';
        if (!student.email?.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
            newErrors.email = 'Invalid email format';
        }
        if (!student.phone_number?.trim()) newErrors.phoneNumber = 'Phone number is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Handle Change
    const handleChange = (e) => {
        const { name, value } = e.target;
        setStudent(prev => ({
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

    // Handle Select Change
    const handleSelectChange = (name, value) => {
        setStudent(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle File Change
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
                    confirmButton: `
                                bg-gradient-to-r from-amber-500 to-amber-600
                                text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                                transition-all duration-300 focus:outline-none focus:ring-2
                                focus:ring-red-600 focus:ring-opacity-50
                            `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                    htmlContainer: 'text-base',
                },
                backdrop: `
                        rgba(251,191,36,0.1)
                        center top
                        no-repeat
                    `,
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

            // Store the file for submission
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

    // Handle NID File Change
    const handleNidFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setErrors(prev => ({
                ...prev,
                nidImage: 'Document must be less than 5MB'
            }));
            Swal.fire({
                title: 'Warning',
                text: "Please document must be less than 5MB.",
                icon: 'warning',
                color: '#78350f',
                iconColor: '#d97706',
                confirmButtonText: 'Got it!',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                                bg-gradient-to-r from-amber-500 to-amber-600
                                text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                                transition-all duration-300 focus:outline-none focus:ring-2
                                focus:ring-red-600 focus:ring-opacity-50
                            `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                    htmlContainer: 'text-base',
                },
                backdrop: `
                        rgba(251,191,36,0.1)
                        center top
                        no-repeat
                    `,
                buttonsStyling: false
            });
            return;
        }

        try {
            setIsUploading(true);
            const reader = new FileReader();
            reader.onloadend = () => {
                setNidPreview(reader.result);
            };
            reader.readAsDataURL(file);

            // Store the file for submission
            setNidFile(file);

            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.nidImage;
                return newErrors;
            });
        } catch (error) {
            setErrors(prev => ({
                ...prev,
                nidImage: 'Failed to upload document. Please try again.'
            }));
        } finally {
            setIsUploading(false);
        }
    };

    // Update your hasChanges function to use the new field names
    const hasChanges = () => {
        if (!initialStudentData) return false;

        const fieldsToCompare = [
            'first_name', 'last_name', 'nick_name', 'email', 'phone_number',
            'gender', 'blood_group', 'marital_status', 'role',
            'department', 'designation', 'fathers_name', 'fathers_number',
            'fathers_occupation', 'mothers_name', 'mothers_number',
            'mothers_occupation', 'local_guardian_name', 'local_guardian_number',
            'local_guardian_occupation', 'present_address', 'permanent_address',
            'religion', 'nationality', 'social_network_id', 'student_level',
            'mentor_name'
        ];

        return fieldsToCompare.some(field => {
            return student[field] !== initialStudentData[field];
        }) || profileImageFile || nidFile;
    };

    // Handle Submit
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
                    confirmButton: `
                                bg-gradient-to-r from-amber-500 to-amber-600
                                text-white font-medium px-3 py-2 rounded-lg shadow-md hover:shadow-lg
                                transition-all duration-300 focus:outline-none focus:ring-2
                                focus:ring-red-600 focus:ring-opacity-50
                            `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#d97706]',
                    htmlContainer: 'text-base',
                },
                backdrop: `
                        rgba(251,191,36,0.1)
                        center top
                        no-repeat
                    `,
                buttonsStyling: false
            });
            return;
        }

        setIsSubmitting(true);
        Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Updating<span class="dot-animate inline-block w-[2ch] text-teal-700 text-left">.</span></span>',
            html: 'Please wait while we submit your request.',
            icon: 'info',
            iconColor: '#0d9488',
            allowOutsideClick: false,
            showConfirmButton: false,
            backdrop: `
                    url("/images/confetti-teal.svg")
                    rgba(16,185,129,0.1)
                    no-repeat
                    center top
                `,
            customClass: {
                popup: 'rounded-xl shadow-xl border border-white/30',
                icon: 'scale-100',
                htmlContainer: 'text-base',
            },
            didOpen: () => {
                // scroll to top-left
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });

                // animate dots
                const dotSpan = document.querySelector('.dot-animate');
                if (!dotSpan) return;
                let dots = 1;
                setInterval(() => {
                    dots = (dots % 3) + 1;
                    dotSpan.textContent = '.'.repeat(dots);
                }, 400);
            }
        });

        try {
            // Create FormData for submission
            const formData = new FormData();

            // Append all student data as JSON string
            const studentData = { ...student };
            // Remove any file references from the data object
            delete studentData.profileImage;
            delete studentData.nidImage;

            formData.append('data', JSON.stringify(studentData));

            // Append files if they exist
            if (profileImageFile) {
                formData.append('profileImage', profileImageFile);
            }

            if (nidFile) {
                formData.append('nidImage', nidFile);
            }

            await mutation.mutateAsync(formData);
        } catch (error) {
            console.error('Error updating profile:', error);
            Swal.fire({
                title: 'Error!',
                text: error || 'Error updating profile.',
                icon: 'error',
                color: '#9f1d24',
                iconColor: '#dc2626',
                confirmButtonText: 'Try again',
                width: '32rem',
                padding: '2rem',
                customClass: {
                    confirmButton: `
                            bg-gradient-to-r from-red-500 to-red-600 text-sm md:text-base
                            text-white font-medium px-4 py-2 rounded-lg shadow-md hover:shadow-lg
                            transition-all duration-300 focus:outline-none focus:ring-2
                            focus:ring-red-600 focus:ring-opacity-50
                        `,
                    popup: 'rounded-2xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-[#dc2626]',
                    htmlContainer: 'text-base',
                },
                backdrop: `
                        rgba(226, 55, 68, 0.1)
                        center top
                        no-repeat
                    `,
                buttonsStyling: false
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle Form Reset
    const handleReset = () => {
        setStudent(initialStudentData);

        // Reset image previews
        if (initialStudentData.image_data && initialStudentData.image_mimetype) {
            setImagePreview(createDataUrl(initialStudentData.image_data, initialStudentData.image_mimetype));
        } else {
            setImagePreview('');
        }

        if (initialStudentData.nid_image_data && initialStudentData.nid_image_mimetype) {
            setNidPreview(createDataUrl(initialStudentData.nid_image_data, initialStudentData.nid_image_mimetype));
        } else {
            setNidPreview('');
        }

        // Reset file states
        setProfileImageFile(null);
        setNidFile(null);

        setErrors({});
    };

    // Loading Spinner
    if (!user || isLoading) {
        return (
            <Loading />
        );
    }

    // Error Show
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

    // Warning
    if (!initialStudentData) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div>No student data found</div>
                <div className="p-4">Please update your profile. Otherwise not access this page.</div>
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
                            Edit {`${student.first_name || ''} ${student.last_name || ''}`}'s Profile
                        </h1>
                    </div>

                    <div className="p-5">
                        {/* Personal Info */}
                        <div className="flex flex-col justify-between items-center gap-10 mb-10">
                            <div className="mb-6 lg:mb-0">
                                {/* Left side image */}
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
                                                        alt={`${student.first_name} ${student.last_name}`}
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
                                                value={student.first_name || ''}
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
                                                value={student.last_name || ''}
                                                onChange={handleChange}
                                                className={`block w-full pl-3 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] ${errors.lastName ? 'border-red-500' : 'border-gray-400'}`}
                                                autoComplete="family-name"
                                            />
                                            {errors.lastName && (
                                                <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>
                                            )}
                                        </div>

                                        {/* Nick Name */}
                                        <div>
                                            <label htmlFor="nick_name" className="block font-medium mb-1">Nick Name</label>
                                            <input
                                                id="nick_name"
                                                type="text"
                                                name="nick_name"
                                                value={student.nick_name || ''}
                                                onChange={handleChange}
                                                className={`block w-full pl-3 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] ${errors.nickName ? 'border-red-500' : 'border-gray-400'}`}
                                                autoComplete="off"
                                            />
                                            {errors.nickName && (
                                                <p className="mt-1 text-sm text-red-600">{errors.nickName}</p>
                                            )}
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
                                                    value={student.email || ''}
                                                    onChange={handleChange}
                                                    readOnly
                                                    className={`block w-full pl-14 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 cursor-none ${errors.email ? 'border-red-500' : 'border-gray-400'}`}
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
                                                    value={student.phone_number || ''}
                                                    onChange={handleChange}
                                                    className={`block w-full pl-14 py-3 rounded-lg placeholder:text-gray-700 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)] ${errors.phoneNumber ? 'border-red-500' : 'border-gray-400'}`}
                                                    autoComplete="tel"
                                                />
                                            </div>
                                            {errors.phoneNumber && (
                                                <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
                                            )}
                                        </div>

                                        {/* Designation */}
                                        <div>
                                            <label htmlFor="designation" className="block font-medium mb-1">Designation</label>
                                            <div className='relative'>
                                                <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none z-10">
                                                    <SquareUserRound className="h-9 w-9 text-teal-600 mr-5 bg-teal-100/50 p-2 rounded-lg backdrop-blur-sm" />
                                                </div>
                                                <DesignationDropdown
                                                    id="designation"
                                                    label="Designation"
                                                    value={student.designation || ''}
                                                    onChange={(value) => handleSelectChange('designation', value)}
                                                    options={designationOptions}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Buttons */}
                        <div className="bg-gray-50 p-2 flex justify-between items-center gap-2">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-4 py-2 text-sm font-semibold bg-white border border-gray-400 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                                disabled={isUploading}
                            >
                                Reset
                            </button>

                            <div className="flex justify-between items-center gap-2 md:gap-5">
                                <button
                                    type="button"
                                    onClick={() => navigate('/')}
                                    className="px-4 py-2 text-sm font-semibold bg-white border border-gray-400 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                                    disabled={isUploading}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={isSubmitting || isUploading}
                                    className={`px-4 py-2 text-sm bg-gradient-to-l from-teal-800 to-teal-950 hover:bg-gradient-to-r text-white font-bold border border-transparent rounded-md shadow-sm hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 ${(isSubmitting || isUploading) ? 'opacity-70 cursor-not-allowed' : ''}`}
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
