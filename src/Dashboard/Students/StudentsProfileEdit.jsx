import { useState, useRef, useEffect } from 'react';
import { FiUser, FiMail, FiPhone, FiCalendar, FiEdit, FiUpload, FiX, FiCheck, FiChevronDown } from 'react-icons/fi';
import { FaIdCard, FaUniversity, FaHome, FaUsers, FaFileAlt } from 'react-icons/fa';

const CustomSelect = ({ options, value, onChange, icon: Icon, className = '', error }) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectRef = useRef(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (selectRef.current && !selectRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Handle option selection
    const handleSelect = (option) => {
        onChange(option);
        setIsOpen(false);
    };

    return (
        <div
            ref={selectRef}
            className={`relative ${className}`}
        >
            {/* Select button that toggles dropdown visibility */}
            <button
                type="button"
                className={`w-full p-2 border-b-2 flex items-center justify-between ${error ? 'border-red-500' : 'border-gray-300'} focus:border-teal-500 focus:outline-none`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center">
                    {Icon && <Icon className="text-gray-400 mr-2" />}
                    {value}
                </div>
                {/* Chevron icon that rotates when dropdown is open */}
                <FiChevronDown className={`transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
            </button>

            {/* Dropdown options list */}
            {isOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                    <ul className="py-1 max-h-60 overflow-auto">
                        {options.map((option) => (
                            <li
                                key={option.value}
                                className={`px-3 py-2 cursor-pointer hover:bg-teal-50 ${value === option.value ? 'bg-teal-100 text-teal-800' : 'text-gray-700'}`}
                                onClick={() => handleSelect(option.value)}
                            >
                                {option.label}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const StudentsProfileEdit = () => {
    //Fake data: Initial student data with default values
    const initialStudent = {
        firstName: "Alex",
        lastName: "Johnson",
        nickName: "AJ",
        id: "STU-2023-045",
        email: "alex.johnson@university.edu",
        role: "Undergraduate Student",
        phone: "+1 (555) 987-6543",
        presentMobile: "+1 (555) 987-6543",
        imageUrl: "https://randomuser.me/api/portraits/men/32.jpg",
        nidImage: "https://example.com/nid.jpg",
        department: "Computer Science",
        semester: "4",
        fathersName: "Michael Johnson",
        fathersNumber: "+1 (555) 123-4567",
        mothersName: "Sarah Johnson",
        mothersNumber: "+1 (555) 234-5678",
        localGuardianName: "David Wilson",
        localGuardianNumber: "+1 (555) 345-6789",
        bloodGroup: "B+",
        gender: "Male",
        dateOfBirth: "2002-05-15",
        presentAddress: "123 University Ave, Campus Town",
        permanentAddress: "456 Family Home, Hometown",
        maritalStatus: "Single",
        religion: "Christianity",
        nationality: "American",
        socialNetworkId: "@alexjohnson"
    };

    // Options for all select dropdowns
    const roleOptions = [
        { value: "Undergraduate Student", label: "Undergraduate Student" },
        { value: "Graduate Student", label: "Graduate Student" },
        { value: "PhD Candidate", label: "PhD Candidate" }
    ];

    const departmentOptions = [
        { value: "Computer Science", label: "Computer Science" },
        { value: "Electrical Engineering", label: "Electrical Engineering" },
        { value: "Mechanical Engineering", label: "Mechanical Engineering" },
        { value: "Business Administration", label: "Business Administration" }
    ];

    // Generate semester options (1st to 8th)
    const semesterOptions = Array.from({ length: 8 }, (_, i) => ({
        value: `${i + 1}`,
        label: `${i + 1}${getOrdinalSuffix(i + 1)} Semester`
    }));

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

    const genderOptions = [
        { value: "Male", label: "Male" },
        { value: "Female", label: "Female" },
        { value: "Other", label: "Other" }
    ];

    const maritalStatusOptions = [
        { value: "Single", label: "Single" },
        { value: "Married", label: "Married" },
        { value: "Divorced", label: "Divorced" },
        { value: "Widowed", label: "Widowed" }
    ];

    // State management
    const [student, setStudent] = useState(initialStudent);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imagePreview, setImagePreview] = useState(student.imageUrl);
    const [nidPreview, setNidPreview] = useState(student.nidImage);
    const [errors, setErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState('');
    const [isHoveringProfile, setIsHoveringProfile] = useState(false);

    const validate = () => {
        const newErrors = {};

        // Required field validation
        if (!student.firstName.trim()) newErrors.firstName = 'First name is required';
        if (!student.lastName.trim()) newErrors.lastName = 'Last name is required';
        if (!student.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
            newErrors.email = 'Invalid email format';
        }
        if (!student.presentMobile.trim()) newErrors.presentMobile = 'Phone number is required';
        if (!student.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Handle input field changes
    const handleChange = (e) => {
        const { name, value } = e.target;
        setStudent(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear error if field is now valid
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    // Handle select dropdown changes
    const handleSelectChange = (name, value) => {
        setStudent(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle profile image file upload
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file size (2MB max)
            if (file.size > 2 * 1024 * 1024) {
                setErrors(prev => ({
                    ...prev,
                    imageUrl: 'Image must be less than 2MB'
                }));
                return;
            }

            // Create preview and update state
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
                setStudent(prev => ({
                    ...prev,
                    imageUrl: reader.result
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle NID document file upload
    const handleNidFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file size (5MB max)
            if (file.size > 5 * 1024 * 1024) {
                setErrors(prev => ({
                    ...prev,
                    nidImage: 'Document must be less than 5MB'
                }));
                return;
            }

            // Create preview and update state
            const reader = new FileReader();
            reader.onloadend = () => {
                setNidPreview(reader.result);
                setStudent(prev => ({
                    ...prev,
                    nidImage: reader.result
                }));
                // Clear any previous error
                setErrors(prev => {
                    const newErrors = { ...prev };
                    delete newErrors.nidImage;
                    return newErrors;
                });
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle form submission
    const handleSubmit = (e) => {
        e.preventDefault();

        // Validate before submission
        if (!validate()) {
            return;
        }

        // Simulate API call
        setIsSubmitting(true);
        setSuccessMessage('');

        setTimeout(() => {
            console.log('Updated student data:', student);
            setIsSubmitting(false);
            setSuccessMessage('Profile updated successfully!');
            // Scroll to top to show success message
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 1500);
    };

    // Reset form to initial values
    const handleReset = () => {
        setStudent(initialStudent);
        setImagePreview(initialStudent.imageUrl);
        setNidPreview(initialStudent.nidImage);
        setErrors({});
    };

    return (
        <div className='pt-20 pb-5 px-5 bg-gray-50 min-h-screen'>
            <div className="max-w-6xl mx-auto">
                {/* Success message display with close button */}
                {successMessage && (
                    <div className="mb-6 p-2 bg-green-100 border border-green-400 text-green-700 rounded-lg flex items-center justify-between">
                        <div className="flex items-center">
                            <FiCheck className="mr-2" />
                            {successMessage}
                        </div>
                        <button
                            onClick={() => setSuccessMessage('')}
                            className="text-green-700 hover:text-red-600 focus:outline-none"
                            aria-label="Close success message"
                        >
                            <FiX className="h-5 w-5" />
                        </button>
                    </div>
                )}

                {/* Main form container */}
                <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md overflow-hidden">
                    {/* Form header with gradient background */}
                    <div className="bg-gradient-to-r from-teal-700 to-teal-900 p-6 text-white">
                        <h1 className="text-2xl font-bold flex items-center">
                            <FiUser className="mr-2" />
                            Edit Student Profile
                        </h1>
                        <p className="text-teal-100 mt-1">Update your personal and academic information</p>
                    </div>

                    {/* Form content */}
                    <div className="p-6">
                        {/* Profile section with image and basic info */}
                        <div className="md:flex gap-8 mb-8">
                            {/* Profile picture section */}
                            <div className="md:w-1/4 mb-6 md:mb-0">
                                <div className="relative">
                                    {/* Clickable image area with hover effect */}
                                    <label
                                        htmlFor="profile-image"
                                        className="w-48 h-48 mx-auto rounded-full border-4 border-white shadow-lg overflow-hidden bg-gray-200 relative block cursor-pointer"
                                        onMouseEnter={() => setIsHoveringProfile(true)}
                                        onMouseLeave={() => setIsHoveringProfile(false)}
                                    >
                                        {/* Profile image */}
                                        <img
                                            className="w-full h-full object-cover"
                                            src={imagePreview}
                                            alt={`${student.firstName} ${student.lastName}`}
                                        />

                                        {/* Hover overlay */}
                                        {isHoveringProfile && (
                                            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full transition-opacity duration-300">
                                                <span className="text-white font-medium">Change Photo</span>
                                            </div>
                                        )}

                                        {/* Hidden file input */}
                                        <input
                                            id="profile-image"
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleFileChange}
                                        />
                                    </label>

                                    {/* Error message for image upload */}
                                    {errors.imageUrl && (
                                        <p className="mt-2 text-sm text-red-600 text-center">{errors.imageUrl}</p>
                                    )}
                                </div>
                            </div>

                            {/* Basic information fields */}
                            <div className="md:w-3/4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* First Name */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                                        <input
                                            type="text"
                                            name="firstName"
                                            value={student.firstName}
                                            onChange={handleChange}
                                            className={`w-full p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.firstName ? 'border-red-500' : 'border-gray-300'} 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]`}
                                        />
                                        {errors.firstName && (
                                            <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>
                                        )}
                                    </div>

                                    {/* Last Name */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                                        <input
                                            type="text"
                                            name="lastName"
                                            value={student.lastName}
                                            onChange={handleChange}
                                            className={`w-full p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.lastName ? 'border-red-500' : 'border-gray-300'} 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]`}
                                        />
                                        {errors.lastName && (
                                            <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>
                                        )}
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FiMail className="text-gray-400" />
                                            </div>
                                            <input
                                                type="email"
                                                name="email"
                                                value={student.email}
                                                onChange={handleChange}
                                                className={`w-full pl-10 p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.email ? 'border-red-500' : 'border-gray-300'} 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]`}
                                            />
                                        </div>
                                        {errors.email && (
                                            <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                                        )}
                                    </div>

                                    {/* Phone */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FiPhone className="text-gray-400" />
                                            </div>
                                            <input
                                                type="tel"
                                                name="presentMobile"
                                                value={student.presentMobile}
                                                onChange={handleChange}
                                                className={`w-full pl-10 p-2 border-b-2 focus:border-teal-500 focus:outline-none ${errors.presentMobile ? 'border-red-500' : 'border-gray-300'} 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]`}
                                            />
                                        </div>
                                        {errors.presentMobile && (
                                            <p className="mt-1 text-sm text-red-600">{errors.presentMobile}</p>
                                        )}
                                    </div>

                                    {/* Date of Birth */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth *</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FiCalendar className="text-gray-400" />
                                            </div>
                                            <input
                                                type="date"
                                                name="dateOfBirth"
                                                value={student.dateOfBirth}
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
                                            value={student.gender}
                                            onChange={(value) => handleSelectChange('gender', value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Academic Information Section */}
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
                                            value={student.id}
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
                                        value={student.department}
                                        onChange={(value) => handleSelectChange('department', value)}
                                    />
                                </div>

                                {/* Semester */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                                    <CustomSelect
                                        options={semesterOptions}
                                        value={semesterOptions.find(opt => opt.value === student.semester)?.label || ''}
                                        onChange={(value) => handleSelectChange('semester', value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Family Information Section */}
                        <div className="mb-8">
                            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                                <FaUsers className="mr-2 text-teal-700" />
                                Family Information
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Father's Name */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Father's Name</label>
                                    <input
                                        type="text"
                                        name="fathersName"
                                        value={student.fathersName}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>

                                {/* Father's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Father's Phone</label>
                                    <input
                                        type="tel"
                                        name="fathersNumber"
                                        value={student.fathersNumber}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>

                                {/* Mother's Name */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mother's Name</label>
                                    <input
                                        type="text"
                                        name="mothersName"
                                        value={student.mothersName}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>

                                {/* Mother's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mother's Phone</label>
                                    <input
                                        type="tel"
                                        name="mothersNumber"
                                        value={student.mothersNumber}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>

                                {/* Local Guardian */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Local Guardian</label>
                                    <input
                                        type="text"
                                        name="localGuardianName"
                                        value={student.localGuardianName}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>

                                {/* Guardian's Phone */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Guardian's Phone</label>
                                    <input
                                        type="tel"
                                        name="localGuardianNumber"
                                        value={student.localGuardianNumber}
                                        onChange={handleChange}
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Address Information Section */}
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
                                        name="presentAddress"
                                        value={student.presentAddress}
                                        onChange={handleChange}
                                        rows="3"
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>

                                {/* Permanent Address */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Permanent Address</label>
                                    <input
                                        name="permanentAddress"
                                        value={student.permanentAddress}
                                        onChange={handleChange}
                                        rows="3"
                                        className="w-full p-2 border-b-2 border-gray-300 focus:border-teal-500 focus:outline-none 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Documents Section */}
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
                                        {nidPreview ? (
                                            <a
                                                href={nidPreview}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-teal-700 hover:text-teal-900 underline mr-4"
                                            >
                                                View Current Document
                                            </a>
                                        ) : (
                                            <span className="text-gray-500 mr-4">No document uploaded</span>
                                        )}
                                        <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded-md text-sm font-medium text-gray-700 transition-colors">
                                            <FiUpload className="inline mr-1" />
                                            Upload New
                                            <input
                                                type="file"
                                                accept="image/*,.pdf"
                                                className="hidden"
                                                onChange={handleNidFileChange}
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

                    {/* Form action buttons */}
                    <div className="bg-gray-50 px-6 py-4 border-t flex justify-between items-center">
                        {/* Reset button */}
                        <button
                            type="button"
                            onClick={handleReset}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                            Reset
                        </button>

                        <div className="space-x-3">
                            {/* Cancel button */}
                            <button
                                type="button"
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
                            >
                                Cancel
                            </button>

                            {/* Submit button */}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className={`px-4 py-2 text-sm font-medium text-white bg-teal-700 border border-transparent rounded-md shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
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

// Helper function to get ordinal suffix for numbers(1st, 2nd, 3rd, etc.)
function getOrdinalSuffix(i) {
    const j = i % 10;
    const k = i % 100;
    if (j === 1 && k !== 11) {
        return "st";
    }
    if (j === 2 && k !== 12) {
        return "nd";
    }
    if (j === 3 && k !== 13) {
        return "rd";
    }
    return "th";
}

export default StudentsProfileEdit;