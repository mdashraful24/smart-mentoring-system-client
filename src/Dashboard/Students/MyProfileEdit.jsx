import { useState, useEffect, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiUser, FiMail, FiPhone, FiCalendar, FiUpload } from 'react-icons/fi';
import { FaIdCard, FaUniversity, FaHome, FaUsers, FaFileAlt } from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import { AuthContext } from '../../Providers/AuthProviders';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import CustomSelect from './CustomSelect/CustomSelect';

// ImageBB
const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

// Start Component
const MyProfileEdit = () => {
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

    const departmentOptions = [
        { value: "Computer Science", label: "Computer Science" },
        { value: "Electrical Engineering", label: "Electrical Engineering" },
        { value: "Mechanical Engineering", label: "Mechanical Engineering" },
        { value: "Business Administration", label: "Business Administration" },
        { value: "Information and Communication Engineering", label: "Information and Communication Engineering" },
    ];

    // // Helper function to generate seasonal semesters (1st, 2nd...)
    // const semesterOptions = Array.from({ length: 8 }, (_, i) => ({
    //     value: `${i + 1}${getOrdinalSuffix(i + 1)}`,
    //     label: `${i + 1}${getOrdinalSuffix(i + 1)} Semester`
    // }));

    // const semesterOptions = Array.from({ length: 8 }, (_, i) => ({
    //     value: `${i + 1}${getOrdinalSuffix(i + 1)}`,
    //     label: `${i + 1}${getOrdinalSuffix(i + 1)} Semester`
    // }));

    
    // Helper function to generate seasonal semesters (Spring 2025, Fall 2025...)
    const generateSeasonalSemesters = (yearsToShow = 3) => {
        const currentYear = new Date().getFullYear();
        const seasons = ["Spring", "Summer", "Fall"];
        const semesters = [];

        for (let i = 0; i < yearsToShow; i++) {
            const year = currentYear + i;
            seasons.forEach(season => {
                semesters.push({
                    value: `${season} ${year}`,
                    label: `${season} ${year}`
                });
            });
        }

        return semesters;
    };

    const semesterOptions = generateSeasonalSemesters();

    // Blood Group
    const bloodGroupOptions = [
        { value: "A+", label: "A+" },
        { value: "A-", label: "A-" },
        { value: "B+", label: "B+" },
        { value: "B-", label: "B-" },
        { value: "AB+", label: "AB+" },
        { value: "AB-", label: "AB-" },
        { value: "O+", label: "O+" },
        { value: "O-", label: "O-" }
    ];

    // Gender
    const genderOptions = [
        { value: "Male", label: "Male" },
        { value: "Female", label: "Female" },
        { value: "Other", label: "Other" }
    ];

    // Marital Status
    const maritalStatusOptions = [
        { value: "Single", label: "Single" },
        { value: "Married", label: "Married" },
        { value: "Divorced", label: "Divorced" },
        { value: "Widowed", label: "Widowed" }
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
        department: '',
        semester: '',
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
        image_url: '',
        nid_image_url: '',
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

    // Birth date related effect
    useEffect(() => {
        if (initialStudentData) {
            const formattedData = {
                ...initialStudentData,
                date_of_birth: initialStudentData.date_of_birth
                    ? formatDateForInput(initialStudentData.date_of_birth)
                    : ''
            };
            setStudent(formattedData);
            setImagePreview(initialStudentData.image_url || '');
            setNidPreview(initialStudentData.nid_image_url || '');
        }
    }, [initialStudentData]);

    // Patch user info
    const mutation = useMutation({
        mutationFn: (updatedStudent) => {
            console.log(updatedStudent)
            return axiosSecure.patch(`/users/${updatedStudent.user_id}`, updatedStudent);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['student', user?.email]);
            Swal.fire({
                title: 'Success!',
                text: 'Profile updated successfully',
                icon: 'success',
                confirmButtonText: 'OK',
                customClass: {
                    confirmButton: 'bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-md'
                }
            }).then(() => {
                navigate('/studentsProfile');
            });
        },
        onError: (error) => {
            Swal.fire({
                title: 'Error!',
                text: error.response?.data?.error || 'Failed to update profile',
                icon: 'error',
                confirmButtonText: 'OK',
                customClass: {
                    confirmButton: 'bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-md'
                }
            });
        }
    });

    // Validation
    const validate = () => {
        const newErrors = {};
        if (!student.first_name?.trim()) newErrors.firstName = 'First name is required';
        if (!student.last_name?.trim()) newErrors.lastName = 'Last name is required';
        if (!student.nick_name?.trim()) newErrors.nickName = 'Nick name is required';
        if (!student.email?.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
            newErrors.email = 'Invalid email format';
        }
        if (!student.phone_number?.trim()) newErrors.phoneNumber = 'Phone number is required';
        if (!student.date_of_birth) newErrors.dateOfBirth = 'Date of birth is required';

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

    // Uploading Image
    const uploadImage = async (file) => {
        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await fetch(image_hosting_api, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error('Image upload failed');
            }

            const data = await response.json();
            return data.data.url;
        } catch (error) {
            console.error('Error uploading image:', error);
            throw error;
        }
    };

    // Handle File Change
    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            setErrors(prev => ({
                ...prev,
                imageUrl: 'Image must be less than 2MB'
            }));
            return;
        }

        try {
            setIsUploading(true);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);

            const imageUrl = await uploadImage(file);

            setStudent(prev => ({
                ...prev,
                image_url: imageUrl
            }));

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
            return;
        }

        try {
            setIsUploading(true);
            const reader = new FileReader();
            reader.onloadend = () => {
                setNidPreview(reader.result);
            };
            reader.readAsDataURL(file);

            const nidImage = await uploadImage(file);

            setStudent(prev => ({
                ...prev,
                nid_image_url: nidImage
            }));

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

    // // Unused important code
    // const areObjectsEqual = (obj1, obj2) => {
    //     const keys1 = Object.keys(obj1);
    //     const keys2 = Object.keys(obj2);

    //     if (keys1.length !== keys2.length) {
    //         return false;
    //     }

    //     for (const key of keys1) {
    //         if (obj1[key] !== obj2[key]) {
    //             return false;
    //         }
    //     }

    //     return true;
    // };

    // Update your hasChanges function to use the new field names
    const hasChanges = () => {
        if (!initialStudentData) return false;

        const fieldsToCompare = [
            'first_name', 'last_name', 'nick_name', 'email', 'phone_number',
            'date_of_birth', 'gender', 'blood_group', 'marital_status',
            'department', 'semester', 'fathers_name', 'fathers_number',
            'mothers_name', 'mothers_number', 'local_guardian_name',
            'local_guardian_number', 'present_address', 'permanent_address',
            'image_url', 'nid_image_url', 'religion', 'nationality',
            'social_network_id', 'student_level', 'mentor_name'
        ];

        return fieldsToCompare.some(field => {
            if (field === 'date_of_birth') {
                const formattedInitialDate = initialStudentData.date_of_birth
                    ? formatDateForInput(initialStudentData.date_of_birth)
                    : '';
                return student[field] !== formattedInitialDate;
            }
            return student[field] !== initialStudentData[field];
        });
    };

    // Handle Submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validate()) {
            return;
        }

        if (!hasChanges()) {
            Swal.fire({
                // title: 'No Changes Made',
                html: `
                    <div class="text-center">
                        <svg class="mx-auto mb-4 w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <h3 class="text-lg font-medium text-gray-900">No changes detected</h3>
                        <div class="mt-2 text-sm text-gray-500">
                            You haven't made any changes to your profile.
                        </div>
                    </div>
                `,
                showConfirmButton: true,
                confirmButtonText: 'OK',
                confirmButtonColor: '#0d9488',
                customClass: {
                    confirmButton: 'px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500'
                }
            });
            return;
        }

        setIsSubmitting(true);

        try {
            await mutation.mutateAsync(student);
        } catch (error) {
            console.error('Error updating profile:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle Form Reset
    const handleReset = () => {
        const formattedData = {
            ...initialStudentData,
            date_of_birth: initialStudentData.date_of_birth
                ? formatDateForInput(initialStudentData.date_of_birth)
                : ''
        };
        setStudent(formattedData);
        setImagePreview(initialStudentData?.reg_image_url || '');
        setNidPreview(initialStudentData?.nid_image_url || '');
        setErrors({});
    };

    // Date Formatter
    function formatDateForInput(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
    }

    // Loading Spinner
    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                <p className="mt-3 text-gray-600">Loading profile...</p>
            </div>
        );
    }

    // Error Show
    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                {/* <div className="text-red-500">Error: {error.message}</div> */}
                <div className="bg-yellow-100 p-4">Please update your profile. Otherwise not access this page.</div>
            </div>
        );
    }

    // Warning
    if (!initialStudentData) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                {/* <div className="text-gray-500">No student data found</div> */}
                <div className="bg-yellow-100 p-4">Please update your profile. Otherwise not access this page.</div>
            </div>
        );
    }

    return (
        <div className='pt-20 pb-10 px-5 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Edit {`${student.first_name || ''} ${student.last_name || ''}`}'s Profile | Smart Mentoring System</title>
            </Helmet>

            <div className="max-w-6xl mx-auto">
                <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md overflow-hidden">
                    <div className="bg-gradient-to-r from-teal-700 to-teal-900 p-6 text-white">
                        <h1 className="text-2xl font-bold flex items-center">
                            <FiUser className="mr-2" />
                            {/* Edit Student Profile */}
                            Edit {`${student.first_name || ''} ${student.last_name || ''}`}'s Profile
                        </h1>
                        <p className="text-teal-100 mt-1">Update your personal and academic information</p>
                    </div>

                    <div className="p-6">
                        <div className="md:flex gap-10 mb-8">
                            <div className="md:w-1/4 mb-6 md:mb-0">
                                {/* Left side image */}
                                <div className="relative">
                                    <label
                                        htmlFor="profile-image"
                                        className="w-48 h-48 mx-auto rounded-full border-4 border-white shadow-lg overflow-hidden bg-gray-200 relative block cursor-pointer"
                                        onMouseEnter={() => setIsHoveringProfile(true)}
                                        onMouseLeave={() => setIsHoveringProfile(false)}
                                    >
                                        {isUploading ? (
                                            <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
                                            </div>
                                        ) : (
                                            <>
                                                {imagePreview || student.reg_image_url || user?.image_url ? (
                                                    <img
                                                        className="w-full h-full object-cover"
                                                        src={imagePreview || student.reg_image_url || user?.image_url}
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
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleFileChange}
                                            disabled={isUploading}
                                        />
                                    </label>
                                    {errors.imageUrl && (
                                        <p className="mt-2 text-sm text-red-600 text-center">{errors.imageUrl}</p>
                                    )}
                                </div>
                            </div>

                            <div className="md:w-3/4">
                                <div className='space-y-6'>
                                    <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
                                        {/* First Name */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                                            <input
                                                type="text"
                                                name="first_name"
                                                value={student.first_name || ''}
                                                onChange={handleChange}
                                                className={`w-full p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.firstName ? 'border-red-500' : 'border-gray-300'}`}
                                            />
                                            {errors.firstName && (
                                                <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>
                                            )}
                                        </div>

                                        {/* Last Name */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                                            <input
                                                type="text"
                                                name="last_name"
                                                value={student.last_name || ''}
                                                onChange={handleChange}
                                                className={`w-full p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.lastName ? 'border-red-500' : 'border-gray-300'}`}
                                            />
                                            {errors.lastName && (
                                                <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>
                                            )}
                                        </div>

                                        {/* Nick Name */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Nick Name</label>
                                            <input
                                                type="text"
                                                name="nick_name"
                                                value={student.nick_name || ''}
                                                onChange={handleChange}
                                                className={`w-full p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.nickName ? 'border-red-500' : 'border-gray-300'}`}
                                            />
                                            {errors.nickName && (
                                                <p className="mt-1 text-sm text-red-600">{errors.nickName}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Email */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <FiMail className="text-gray-400" />
                                                </div>
                                                <input
                                                    type="email"
                                                    name="email"
                                                    value={student.email || ''}
                                                    onChange={handleChange}
                                                    readOnly
                                                    className={`w-full pl-10 p-2 border-b-2 focus:outline-none cursor-not-allowed ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
                                                />
                                            </div>
                                            {errors.email && (
                                                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                                            )}
                                        </div>

                                        {/* Phone Number */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <FiPhone className="text-gray-400" />
                                                </div>
                                                <input
                                                    type="tel"
                                                    name="phone_number"
                                                    value={student.phone_number || ''}
                                                    onChange={handleChange}
                                                    className={`w-full pl-10 p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.phoneNumber ? 'border-red-500' : 'border-gray-300'}`}
                                                />
                                            </div>
                                            {errors.phoneNumber && (
                                                <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
                                            )}
                                        </div>

                                        {/* Birthday */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <FiCalendar className="text-gray-400" />
                                                </div>
                                                <input
                                                    type="date"
                                                    name="date_of_birth"
                                                    value={student.date_of_birth || ''}
                                                    onChange={handleChange}
                                                    className={`w-full pl-10 p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.dateOfBirth ? 'border-red-500' : 'border-gray-300'}`}
                                                />
                                            </div>
                                            {errors.dateOfBirth && (
                                                <p className="mt-1 text-sm text-red-600">{errors.dateOfBirth}</p>
                                            )}
                                        </div>

                                        {/* Gender */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                                            <CustomSelect
                                                options={genderOptions}
                                                value={student.gender || ''}
                                                onChange={(value) => handleSelectChange('gender', value)}
                                            />
                                        </div>

                                        {/* Blood Group */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Blood Group</label>
                                            <CustomSelect
                                                options={bloodGroupOptions}
                                                value={student.blood_group || ''}
                                                onChange={(value) => handleSelectChange('blood_group', value)}
                                            />
                                        </div>

                                        {/* Marital Status */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Marital Status</label>
                                            <CustomSelect
                                                options={maritalStatusOptions}
                                                value={student.marital_status || ''}
                                                onChange={(value) => handleSelectChange('marital_status', value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                                <FaUniversity className="mr-2 text-teal-700" />
                                Academic Information
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Student ID */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Student ID</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FaIdCard className="text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            value={student.user_id || ''}
                                            readOnly
                                            className="w-full pl-10 p-2 border-b-2 border-gray-300 focus:outline-none cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                {/* Department */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                                    <CustomSelect
                                        options={departmentOptions}
                                        value={student.department || ''}
                                        onChange={(value) => handleSelectChange('department', value)}
                                    />
                                </div>

                                {/* Semester */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                                    <CustomSelect
                                        options={semesterOptions}
                                        value={student.semester || ''}
                                        onChange={(value) => handleSelectChange('semester', value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                                <FaUsers className="mr-2 text-teal-700" />
                                Family Information
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                                {/* Father's Name */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Father's Name</label>
                                    <input
                                        type="text"
                                        name="fathers_name"
                                        value={student.fathers_name || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Father's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Father's Phone</label>
                                    <input
                                        type="tel"
                                        name="fathers_number"
                                        value={student.fathers_number || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Father's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Father's Occupation</label>
                                    <input
                                        type="tel"
                                        name="fathers_occupation"
                                        value={student.fathers_occupation || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Mother's Name */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mother's Name</label>
                                    <input
                                        type="text"
                                        name="mothers_name"
                                        value={student.mothers_name || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Mother's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mother's Phone</label>
                                    <input
                                        type="tel"
                                        name="mothers_number"
                                        value={student.mothers_number || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Mother's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mother's Occupation</label>
                                    <input
                                        type="tel"
                                        name="mothers_occupation"
                                        value={student.mothers_occupation || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Local Guardian */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Local Guardian</label>
                                    <input
                                        type="text"
                                        name="local_guardian_name"
                                        value={student.local_guardian_name || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Guardian's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Local Guardian Phone</label>
                                    <input
                                        type="tel"
                                        name="local_guardian_number"
                                        value={student.local_guardian_number || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Guardian's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Local Guardian Occupation</label>
                                    <input
                                        type="tel"
                                        name="local_guardian_occupation"
                                        value={student.local_guardian_occupation || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                                <FaHome className="mr-2 text-teal-700" />
                                Address Information
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Present Address */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Present Address</label>
                                    <input
                                        name="present_address"
                                        value={student.present_address || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>

                                {/* Permanent Address */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Permanent Address</label>
                                    <input
                                        name="permanent_address"
                                        value={student.permanent_address || ''}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                                <FaFileAlt className="mr-2 text-teal-700" />
                                Documents
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* NID/Birth Certificate */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">NID/Birth Certificate</label>
                                    <div className="flex items-center">
                                        {isUploading ? (
                                            <div className="flex items-center">
                                                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-teal-500 mr-2"></div>
                                                <span>Uploading...</span>
                                            </div>
                                        ) : student.nid_image_url ? (
                                            <a
                                                href={student.nid_image_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-teal-700 hover:text-teal-900 underline mr-4"
                                            >
                                                View Document
                                            </a>
                                        ) : (
                                            <span className="text-gray-500 mr-4">No document uploaded</span>
                                        )}
                                        <label className={`cursor-pointer bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded-md text-sm font-medium text-gray-700 transition-colors ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                            <FiUpload className="inline mr-1" />
                                            {student.nid_image_url ? 'Change' : 'Upload'}
                                            <input
                                                type="file"
                                                accept="image/*,.pdf"
                                                className="hidden"
                                                onChange={handleNidFileChange}
                                                disabled={isUploading}
                                            />
                                        </label>
                                    </div>
                                    {errors.nidImage && (
                                        <p className="mt-1 text-sm text-red-600">{errors.nidImage}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="bg-gray-50 px-3 py-4 border-t flex justify-between items-center gap-2">
                        <button
                            type="button"
                            onClick={handleReset}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
                            disabled={isUploading}
                        >
                            Reset
                        </button>

                        <div className="flex justify-between items-center gap-2 md:gap-5">
                            <button
                                type="button"
                                onClick={() => navigate('/studentsProfile')}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                disabled={isUploading}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={isSubmitting || isUploading}
                                className={`px-4 py-2 text-sm font-medium text-white bg-teal-700 border border-transparent rounded-md shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 ${(isSubmitting || isUploading) ? 'opacity-70 cursor-not-allowed' : ''}`}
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
                </form>
            </div>
        </div>
    );
};

// Importance unused code
// function getOrdinalSuffix(i) {
//     const j = i % 10;
//     const k = i % 100;
//     if (j === 1 && k !== 11) {
//         return "st";
//     }
//     if (j === 2 && k !== 12) {
//         return "nd";
//     }
//     if (j === 3 && k !== 13) {
//         return "rd";
//     }
//     return "th";
// }

export default MyProfileEdit;
