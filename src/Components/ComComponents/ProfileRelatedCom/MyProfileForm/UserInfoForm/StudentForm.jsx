import { useState, useRef, useContext, useEffect } from "react";
import { useForm } from "react-hook-form";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import departments from '../../../../../data/fromDepartment.json';
import { FaCloudUploadAlt, FaPhone, FaUser, FaMapMarkerAlt, FaVenusMars, FaHeart, FaGlobe, FaLink, FaChevronDown, FaChevronUp, FaGraduationCap, FaSchool, FaExclamationCircle } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { GiCheckMark } from "react-icons/gi";
import Swal from "sweetalert2";

const StudentForm = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(true);
    const [allFieldsFilled, setAllFieldsFilled] = useState(false);
    const [formData, setFormData] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Check if all required fields are filled
    const checkAllFieldsFilled = (data) => {
        const requiredFields = [
            'first_name',
            'phone_number',
            'date_of_birth',
            'gender',
            'blood_group',
            'marital_status',
            'religion',
            'nationality',
            'present_address',
            'permanent_address',
            'fathers_name',
            'fathers_number',
            'fathers_occupation',
            'mothers_name',
            'mothers_number',
            'mothers_occupation',
            'local_guardian_name',
            'local_guardian_number',
            'local_guardian_occupation',
            'student_level',
            'department',
            'semester',
            'id_card_issue_date',
            'id_card_expiry_date',
            'nid_image_data'
        ];

        return requiredFields.every(field => {
            const value = data[field];

            if (value === null || value === undefined) return false;
            if (typeof value === 'string' && value.trim() === '') return false;
            if (Array.isArray(value) && value.length === 0) return false;
            if (typeof value === 'object' && Object.keys(value).length === 0) return false;

            return true;
        });
    };

    // Check if student data exists and if all fields are filled
    useEffect(() => {
        const checkExistingData = async () => {
            if (user?.email) {
                try {
                    const res = await axiosSecure.get(`/users/${user.email}`);
                    if (res.data) {
                        // console.log("API Data:", res.data); // Debug log
                        setFormData(res.data);

                        const isComplete = checkAllFieldsFilled(res.data);
                        // console.log("Is Complete:", isComplete); // Debug log
                        setAllFieldsFilled(isComplete);
                    }
                } catch (error) {
                    console.error("Error checking student data:", error);
                } finally {
                    setTimeout(() => {
                        setIsLoading(false);
                    },);
                }
            } else {
                setTimeout(() => {
                    setIsLoading(false);
                },);
            }
        };
        checkExistingData();
    }, [user, axiosSecure]);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setValue,
        getValues,
        watch,
        reset,
        setError,
        clearErrors
    } = useForm({
        defaultValues: {
            firstName: "",
            lastName: "",
            userId: "",
            email: "",
            phoneNumber: "",
            role: "",
            fathersName: "",
            fathersNumber: "",
            mothersName: "",
            mothersNumber: "",
            localGuardianName: "",
            localGuardianNumber: "",
            bloodGroup: "",
            nidImage: null,
            dateOfBirth: "",
            gender: "",
            presentAddress: "",
            permanentAddress: "",
            nickName: "",
            maritalStatus: "",
            religion: "",
            nationality: "",
            socialNetworkId: "",
            department: "",
            semester: "",
            studentLevel: "",
            mentor: "",
            idCardIssueDate: "",
            idCardExpiryDate: "",
            fathersOccupation: "",
            mothersOccupation: "",
            localGuardianOccupation: "",
        },
        mode: "onChange"
    });

    // Set initial values from authenticated user
    useEffect(() => {
        if (user) {
            setValue("firstName", user.first_name || "");
            setValue("lastName", user.last_name || "");
            setValue("userId", user.user_id || "");
            setValue("email", user.email || "");
            setValue("phoneNumber", user.phone_number || "");
            setValue("role", user.role || "");
            setValue("mentorName", user.mentor_name || "");
        }
    }, [user, setValue]);

    const [focusedFields, setFocusedFields] = useState({
        fathersName: false,
        fathersNumber: false,
        mothersName: false,
        mothersNumber: false,
        localGuardianName: false,
        localGuardianNumber: false,
        presentAddress: false,
        permanentAddress: false,
        nickName: false,
        socialNetworkId: false,
        fathersOccupation: false,
        mothersOccupation: false,
        localGuardianOccupation: false
    });

    // State for collapsible sections
    const [openSections, setOpenSections] = useState({
        personalInfo: true,
        academicInfo: false,
        addressInfo: false,
        additionalInfo: false,
        familyInfo: false,
        documents: false
    });

    // Refs for each section
    const personalInfoRef = useRef(null);
    const academicInfoRef = useRef(null);
    const familyInfoRef = useRef(null);
    const documentsRef = useRef(null);

    const toggleSection = (section) => {
        setOpenSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));

        setTimeout(() => {
            let element;
            switch (section) {
                case 'personalInfo':
                    element = personalInfoRef.current;
                    break;
                case 'academicInfo':
                    element = academicInfoRef.current;
                    break;
                case 'familyInfo':
                    element = familyInfoRef.current;
                    break;
                case 'documents':
                    element = documentsRef.current;
                    break;
                default:
                    return;
            }

            if (element) {
                window.scrollTo({
                    top: element.offsetTop - 80,
                    behavior: "smooth",
                });
            }
        }, 50);
    };

    const handleFocus = (fieldName) => {
        setFocusedFields(prev => ({ ...prev, [fieldName]: true }));
    };

    const handleBlur = (fieldName) => {
        setFocusedFields(prev => ({ ...prev, [fieldName]: false }));
    };

    const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    const genders = ["Male", "Female"];
    const maritalStatuses = ["Single", "Married"];
    const religions = ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"];
    const nationalities = ["Bangladeshi", "Other"];
    const studentLevels = ["Undergraduate", "Graduate", "Diploma"];

    // Generate Automatically Semester
    const generateSemesters = () => {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth();
        const START_YEAR = 2024;
        const seasons = ['Spring', 'Summer', 'Fall'];

        // Determine current season
        let currentSeason;
        if (currentMonth >= 1 && currentMonth <= 4) {
            currentSeason = 'Spring';
        } else if (currentMonth >= 5 && currentMonth <= 8) {
            currentSeason = 'Summer';
        } else {
            currentSeason = 'Fall';
        }

        const semesters = [];

        for (let year = currentYear + 0; year >= START_YEAR; year--) {
            let seasonsForYear = [...seasons].reverse(); // Fall first

            for (let season of seasonsForYear) {
                let isCurrent = year === currentYear && season === currentSeason;

                // Only include up to current year + 1
                if (year > currentYear + 0) continue;

                semesters.push({
                    value: `${season} ${year}`,
                    label: `${season} ${year}`,
                    isCurrent
                });
            }
        }

        return semesters;
    };

    // Departments and semesters based on student level
    // const departments = {
    //     "Undergraduate": [
    //         "Computer Science and Engineering",
    //         "Electrical and Electronic Engineering",
    //         "Information and Communication Engineering"
    //     ],
    //     "Graduate": [
    //         "MSc in Computer Science"
    //     ],
    //     "Diploma": [
    //         "Diploma in Engineering"
    //     ]
    // };

    const semesters = {
        "Undergraduate": generateSemesters(),
        "Graduate": generateSemesters(),
        "Diploma": generateSemesters()
    };

    const [availableDepartments, setAvailableDepartments] = useState([]);
    const [availableSemesters, setAvailableSemesters] = useState([]);
    const [selectedDepartment, setSelectedDepartment] = useState("");
    const [selectedSemester, setSelectedSemester] = useState("");
    const [isDepartmentOpen, setIsDepartmentOpen] = useState(false);
    const [isSemesterOpen, setIsSemesterOpen] = useState(false);

    const handleStudentLevelChange = (level) => {
        setValue("studentLevel", level);
        setSelectedDepartment("");
        setSelectedSemester("");
        setValue("department", "");
        setValue("semester", "");
        setAvailableDepartments(departments[level] || []);
        setAvailableSemesters(semesters[level] || []);
    };

    const handleDepartmentSelect = (dept) => {
        setSelectedDepartment(dept);
        setValue("department", dept, { shouldValidate: true });
        setIsDepartmentOpen(false);
        const level = getValues("studentLevel");
        setAvailableSemesters(semesters[level] || []);
        setSelectedSemester("");
        setValue("semester", "", { shouldValidate: true });
        clearErrors("department");
    };

    const handleSemesterSelect = (semester) => {
        setSelectedSemester(semester);
        setValue("semester", semester, { shouldValidate: true });
        setIsSemesterOpen(false);
        clearErrors("semester");
    };

    const onSubmit = async (data) => {
        // Manual validation for department and semester
        if (!selectedDepartment) {
            setError("department", {
                type: "manual",
                message: "Department is required"
            });
            return;
        }

        if (!selectedSemester) {
            setError("semester", {
                type: "manual",
                message: "Semester is required"
            });
            return;
        }

        // Show loading notification
        const loadingSwal = Swal.fire({
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Updating<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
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
                htmlContainer: 'text-base text-gray-700',
            },
            didOpen: () => {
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
            const formData = new FormData();

            // Append all form data
            Object.keys(data).forEach(key => {
                if (key !== 'nidImage') {
                    formData.append(key, data[key]);
                }
            });

            // Append the file separately
            if (data.nidImage) {
                formData.append('nidImage', data.nidImage);
            }

            const response = await axiosSecure.put(`/users/${user.email}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            // Close loading notification
            loadingSwal.close();

            // Show success notification
            Swal.fire({
                title: "Success!",
                text: "Profile information saved successfully!",
                icon: "success",
                iconColor: '#0d9488',
                showConfirmButton: false,
                timer: 2000,
                backdrop: `
                    url("/images/confetti-teal.svg")
                    rgba(16,185,129,0.1)
                    no-repeat
                    center top
                `,
                customClass: {
                    popup: 'rounded-xl shadow-xl border border-white/30',
                    icon: 'scale-100',
                    title: 'text-xl md:text-2xl font-bold text-teal-700',
                    htmlContainer: 'text-base text-gray-700',
                }
            }).then(() => {
                setAllFieldsFilled(true);
                navigate("/");
                window.location.reload(true);
            });

        } catch (error) {
            console.error("Error submitting form:", error);
            loadingSwal.close();
            Swal.fire({
                title: "Error!",
                text: "Failed to save profile information. Please try again.",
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
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Check file type
        const validImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
        if (!validImageTypes.includes(file.type)) {
            // Show error toast
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'Invalid file type',
                text: 'Please select an image file (JPG, PNG, or WEBP)',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true,
                background: '#fef2f2',
                iconColor: '#dc2626',
                customClass: {
                    title: 'text-red-700 font-medium',
                    popup: 'rounded-lg shadow-lg border border-red-200',
                    htmlContainer: 'text-black',
                }
            });
            e.target.value = ''; // Clear the file input
            return;
        }

        // Check file size (5MB max)
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'File too large',
                text: 'Please select an image smaller than 5MB',
                showConfirmButton: false,
                timer: 2000,
                // timerProgressBar: true,
                background: '#fef2f2',
                iconColor: '#dc2626',
                customClass: {
                    title: 'text-red-700 font-medium',
                    popup: 'rounded-lg shadow-lg border border-red-200',
                    htmlContainer: 'text-black',
                }
            });
            e.target.value = ''; // Clear the file input
            return;
        }

        // If validation passes, set the file
        setValue("nidImage", file);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'File selected',
            // text: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
            showConfirmButton: false,
            timer: 2000,
            // timerProgressBar: true,
            background: '#f0fdfa',
            iconColor: '#0d9488',
            customClass: {
                title: 'text-teal-700 font-medium',
                popup: 'rounded-lg shadow-lg border border-teal-200',
                htmlContainer: 'text-black',
            }
        });
    };

    const nidImage = watch("nidImage");

    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
            </div>
        );
    }

    if (allFieldsFilled) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen px-4">
                <div className="bg-white p-8 rounded-lg shadow-lg max-w-xl text-center">
                    <h2 className="text-2xl font-bold text-teal-800 mb-4">Profile Complete</h2>
                    <p className="text-gray-700 mb-6">
                        Your profile information is complete. You can visit your profile page to view your information or visit the profile edit page to edit your information.
                    </p>
                    <button
                        onClick={() => navigate('/')}
                        className="bg-gradient-to-b from-teal-800 to-teal-950 text-white font-bold py-2 px-6 rounded-lg"
                    >
                        View Profile
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-6 text-center bg-teal-50 p-1 shadow-md">
                Student Information Form
            </h2>

            <div className="px-3">
                <div className="bg-white max-w-7xl mx-auto rounded-lg shadow-md p-5">
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        {/* Personal Information Section */}
                        <div ref={personalInfoRef} className="border border-teal-400 rounded-lg overflow-hidden">
                            <div
                                className="flex justify-between items-center p-4 bg-gradient-to-r from-teal-50/80 to-teal-100/80 rounded-lg cursor-pointer"
                                onClick={() => toggleSection("personalInfo")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Personal Information</h3>
                                {openSections.personalInfo ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.personalInfo && (
                                <div className="p-4 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
                                        {/* First Name */}
                                        <div>
                                            <label htmlFor="firstName" className="block font-medium">First Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="firstName"
                                                    type="text"
                                                    {...register("firstName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                    autoComplete="given-name"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>

                                        {/* Last Name */}
                                        <div>
                                            <label htmlFor="lastName" className="block font-medium">Last Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="lastName"
                                                    type="text"
                                                    {...register("lastName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                    autoComplete="family-name"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>

                                        {/* Nick Name (Optional) */}
                                        <div>
                                            <label htmlFor="nickName" className="block font-medium">Nick Name (Optional)</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="nickName"
                                                    type="text"
                                                    {...register("nickName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.nickName ? "" : "Enter your nickname"}
                                                    onFocus={() => handleFocus("nickName")}
                                                    onBlur={() => handleBlur("nickName")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
                                        {/* Email */}
                                        <div>
                                            <label htmlFor="email" className="block font-medium">Email</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="email"
                                                    type="email"
                                                    {...register("email")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                    autoComplete="email"
                                                />
                                            </div>
                                        </div>

                                        {/* Phone Number */}
                                        <div>
                                            <label htmlFor="phoneNumber" className="block font-medium">Phone Number</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="phoneNumber"
                                                    type="text"
                                                    {...register("phoneNumber")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                    autoComplete="tel"
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                        </div>

                                        {/* Date of Birth */}
                                        <div>
                                            <label htmlFor="dateOfBirth" className="block font-medium">Date of Birth <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="dateOfBirth"
                                                    type="date"
                                                    {...register("dateOfBirth", { required: "Date of birth is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    autoComplete="bday"
                                                />
                                            </div>
                                            {errors.dateOfBirth && (
                                                <p className="text-red-500 text-sm mt-1">{errors.dateOfBirth.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        {/* Present Address */}
                                        <div>
                                            <label htmlFor="presentAddress" className="block font-medium">Present Address <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="presentAddress"
                                                    {...register("presentAddress", { required: "Present address is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.presentAddress ? "" : "Enter present address"}
                                                    onFocus={() => handleFocus("presentAddress")}
                                                    onBlur={() => handleBlur("presentAddress")}
                                                    autoComplete="address-line1"
                                                />
                                                <FaMapMarkerAlt className="text-teal-800 self-start mt-2" />
                                            </div>
                                            {errors.presentAddress && (
                                                <p className="text-red-500 text-sm mt-1">{errors.presentAddress.message}</p>
                                            )}
                                        </div>

                                        {/* Permanent Address */}
                                        <div>
                                            <label htmlFor="permanentAddress" className="block font-medium">Permanent Address <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="permanentAddress"
                                                    {...register("permanentAddress", { required: "Permanent address is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.permanentAddress ? "" : "Enter address"}
                                                    onFocus={() => handleFocus("permanentAddress")}
                                                    onBlur={() => handleBlur("permanentAddress")}
                                                    autoComplete="address-line2"
                                                />
                                                <FaMapMarkerAlt className="text-teal-800 self-start mt-2" />
                                            </div>
                                            {errors.permanentAddress && (
                                                <p className="text-red-500 text-sm mt-1">{errors.permanentAddress.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:space-x-6">
                                        {/* Religion */}
                                        <div>
                                            <label className="block font-medium mb-2">Religion <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                                                {religions.map((religion) => (
                                                    <div key={religion} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`religion-${religion}`}
                                                            {...register("religion", { required: "Religion is required" })}
                                                            value={religion}
                                                            className="hidden peer"
                                                            autoComplete="off"
                                                        />
                                                        <label
                                                            htmlFor={`religion-${religion}`}
                                                            className="w-full py-2 px-2 text-center border border-teal-800 rounded-lg cursor-pointer 
                                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                        >
                                                            {religion}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.religion && (
                                                <p className="text-red-500 text-sm mt-1">{errors.religion.message}</p>
                                            )}
                                        </div>

                                        {/* Blood Group */}
                                        <div>
                                            <label className="block font-medium mb-2">Blood Group <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                                                {bloodGroups.map((group) => (
                                                    <div key={group} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`blood-${group}`}
                                                            {...register("bloodGroup", { required: "Blood group is required" })}
                                                            value={group}
                                                            className="hidden peer"
                                                            autoComplete="off"
                                                        />
                                                        <label
                                                            htmlFor={`blood-${group}`}
                                                            className="w-full py-2 px-2 text-center border border-teal-800 rounded-lg cursor-pointer peer-checked:bg-red-700 peer-checked:text-white peer-checked:border-red-700 hover:bg-red-200 hover:border-red-200 transition-colors"
                                                        >
                                                            {group}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.bloodGroup && (
                                                <p className="text-red-500 text-sm mt-1">{errors.bloodGroup.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:space-x-6">
                                        {/* Gender */}
                                        <div>
                                            <label className="block font-medium mb-2">Gender <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-2 gap-3">
                                                {genders.map((gender) => (
                                                    <div key={gender} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`gender-${gender}`}
                                                            {...register("gender", { required: "Gender is required" })}
                                                            value={gender}
                                                            className="hidden peer"
                                                            autoComplete="off"
                                                        />
                                                        <label
                                                            htmlFor={`gender-${gender}`}
                                                            className="w-full py-2 px-2 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                        >
                                                            {gender}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.gender && (
                                                <p className="text-red-500 text-sm mt-1">{errors.gender.message}</p>
                                            )}
                                        </div>

                                        {/* Marital Status */}
                                        <div>
                                            <label className="block font-medium mb-2">Marital Status <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-2 gap-3">
                                                {maritalStatuses.map((status) => (
                                                    <div key={status} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`marital-${status}`}
                                                            {...register("maritalStatus", { required: "Marital status is required" })}
                                                            value={status}
                                                            className="hidden peer"
                                                            autoComplete="off"
                                                        />
                                                        <label
                                                            htmlFor={`marital-${status}`}
                                                            className="w-full py-2 px-2 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                        >
                                                            {status}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.maritalStatus && (
                                                <p className="text-red-500 text-sm mt-1">{errors.maritalStatus.message}</p>
                                            )}
                                        </div>

                                        {/* Nationality */}
                                        <div>
                                            <label className="block font-medium mb-2">Nationality <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-2 gap-3">
                                                {nationalities.map((nationality) => (
                                                    <div key={nationality} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`nationality-${nationality}`}
                                                            {...register("nationality", { required: "Nationality is required" })}
                                                            value={nationality}
                                                            className="hidden peer"
                                                            autoComplete="country"
                                                        />
                                                        <label
                                                            htmlFor={`nationality-${nationality}`}
                                                            className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                        >
                                                            <FaGlobe className="mr-2 hidden md:block" />
                                                            {nationality}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.nationality && (
                                                <p className="text-red-500 text-sm mt-1">{errors.nationality.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Social Network ID (Optional) */}
                                    <div>
                                        <label htmlFor="socialNetworkId" className="block font-medium">Social Network ID (Optional)</label>
                                        <div className="flex items-center border-b border-teal-800">
                                            <input
                                                id="socialNetworkId"
                                                type="text"
                                                {...register("socialNetworkId")}
                                                className="w-full py-2 focus:outline-none bg-transparent"
                                                placeholder={focusedFields.socialNetworkId ? "" : "e.g., Facebook, Twitter username"}
                                                onFocus={() => handleFocus("socialNetworkId")}
                                                onBlur={() => handleBlur("socialNetworkId")}
                                                autoComplete="off"
                                            />
                                            <FaLink className="text-teal-800" />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Academic Information Section */}
                        <div ref={academicInfoRef} className="border border-teal-400 rounded-lg">
                            <div
                                className="flex justify-between items-center p-4 bg-gradient-to-r from-teal-50/80 to-teal-100/80 rounded-lg cursor-pointer"
                                onClick={() => toggleSection("academicInfo")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Academic Information</h3>
                                {openSections.academicInfo ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.academicInfo && (
                                <div className="p-4 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                                        {/* User ID */}
                                        <div>
                                            <label htmlFor="userId" className="block font-medium">Student ID</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="userId"
                                                    type="text"
                                                    {...register("userId")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                    autoComplete="username"
                                                />
                                            </div>
                                        </div>

                                        {/* Role */}
                                        <div>
                                            <label htmlFor="role" className="block font-medium">Role</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="role"
                                                    type="text"
                                                    {...register("role")}
                                                    className="w-full py-2 focus:outline-none bg-transparent capitalize cursor-not-allowed"
                                                    readOnly
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>

                                        {/* Mentor Name Input */}
                                        <div>
                                            <label htmlFor="mentorName" className="block font-medium">Mentor Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="mentorName"
                                                    type="text"
                                                    {...register("mentorName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent placeholder:text-gray-500 cursor-not-allowed"
                                                    placeholder="Mentor not assign"
                                                    readOnly
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* ID Card Dates */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        {/* ID Card Issue Date */}
                                        <div>
                                            <label htmlFor="idCardIssueDate" className="block font-medium">ID Card Issue Date <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="idCardIssueDate"
                                                    type="date"
                                                    {...register("idCardIssueDate", { required: "ID card issue date is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    autoComplete="off"
                                                />
                                            </div>
                                            {errors.idCardIssueDate && (
                                                <p className="text-red-500 text-sm mt-1">{errors.idCardIssueDate.message}</p>
                                            )}
                                        </div>

                                        {/* ID Card Expiry Date */}
                                        <div>
                                            <label htmlFor="idCardExpiryDate" className="block font-medium">ID Card Expiry Date <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="idCardExpiryDate"
                                                    type="date"
                                                    {...register("idCardExpiryDate", { required: "ID card expiry date is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    autoComplete="off"
                                                />
                                            </div>
                                            {errors.idCardExpiryDate && (
                                                <p className="text-red-500 text-sm mt-1">{errors.idCardExpiryDate.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Student Level */}
                                    <div>
                                        <label className="block font-medium mb-2">Student Level <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-10">
                                            {studentLevels.map((level) => (
                                                <div key={level} className="flex items-center">
                                                    <input
                                                        type="radio"
                                                        id={`level-${level}`}
                                                        {...register("studentLevel", {
                                                            required: "Student level is required",
                                                            onChange: (e) => handleStudentLevelChange(e.target.value)
                                                        })}
                                                        value={level}
                                                        className="hidden peer"
                                                        autoComplete="off"
                                                    />
                                                    <label
                                                        htmlFor={`level-${level}`}
                                                        className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                    >
                                                        {level === "Undergraduate" ? (
                                                            <FaSchool className="mr-2" />
                                                        ) : (
                                                            <FaGraduationCap className="mr-2" />
                                                        )}
                                                        {level}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                        {errors.studentLevel && (
                                            <p className="text-red-500 text-sm mt-1">{errors.studentLevel.message}</p>
                                        )}
                                    </div>

                                    {/* Department Semester */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        {/* Department Dropdown */}
                                        {getValues("studentLevel") && (
                                            <div className="relative">
                                                <label htmlFor="department" className="block font-medium">Department <span className="text-red-500">*</span></label>
                                                <div
                                                    id="department"
                                                    onClick={() => setIsDepartmentOpen(!isDepartmentOpen)}
                                                    className={`flex items-center justify-between py-2 border-b cursor-pointer ${errors.department ? "border-red-500" : "border-teal-800"
                                                        }`}
                                                    role="combobox"
                                                    aria-expanded={isDepartmentOpen}
                                                    aria-haspopup="listbox"
                                                    aria-labelledby="department-label"
                                                >
                                                    <span>{selectedDepartment || "Select Department"}</span>
                                                    <IoIosArrowDown className={`transition-transform ${isDepartmentOpen ? "transform rotate-180" : ""}`} />
                                                </div>

                                                {/* Hidden input for validation */}
                                                <input
                                                    type="hidden"
                                                    id="department-hidden"
                                                    {...register("department", { required: "Department is required" })}
                                                    autoComplete="off"
                                                />

                                                <AnimatePresence>
                                                    {isDepartmentOpen && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: -10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -10 }}
                                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'bottom-full mb-2' : 'mt-1'
                                                                }`}
                                                            role="listbox"
                                                            aria-labelledby="department-label"
                                                        >
                                                            {availableDepartments.map((dept) => (
                                                                <div
                                                                    key={dept}
                                                                    onClick={() => handleDepartmentSelect(dept)}
                                                                    className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer ${selectedDepartment === dept ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-700 font-semibold" : ""
                                                                        }`}
                                                                    role="option"
                                                                    aria-selected={selectedDepartment === dept}
                                                                >
                                                                    <div className="flex justify-between">
                                                                        {dept}
                                                                        {selectedDepartment === dept && (
                                                                            <span className="hidden lg:block bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                                {errors.department && (
                                                    <p className="text-red-500 text-sm mt-1">{errors.department.message}</p>
                                                )}
                                            </div>
                                        )}

                                        {/* Semester Dropdown */}
                                        {availableSemesters.length > 0 && (
                                            <div className="relative">
                                                <label htmlFor="semester" className="block font-medium">Semester <span className="text-red-500">*</span></label>
                                                <div
                                                    id="semester"
                                                    onClick={() => setIsSemesterOpen(!isSemesterOpen)}
                                                    className={`flex items-center justify-between py-2 border-b cursor-pointer ${errors.semester ? "border-red-500" : "border-teal-800"
                                                        }`}
                                                    role="combobox"
                                                    aria-expanded={isSemesterOpen}
                                                    aria-haspopup="listbox"
                                                    aria-labelledby="semester-label"
                                                >
                                                    <span>{selectedSemester || "Select Semester"}</span>
                                                    <IoIosArrowDown className={`transition-transform ${isSemesterOpen ? "transform rotate-180" : ""}`} />
                                                </div>

                                                {/* Hidden input for validation */}
                                                <input
                                                    type="hidden"
                                                    id="semester-hidden"
                                                    {...register("semester", { required: "Semester is required" })}
                                                    autoComplete="off"
                                                />

                                                <AnimatePresence>
                                                    {isSemesterOpen && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: -10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -10 }}
                                                            transition={{ duration: 0.2, ease: "easeOut" }}
                                                            className={`absolute z-10 w-full bg-white rounded-lg shadow-[0_8px_8px_1px_rgba(0,0,0,0.2)] border border-gray-200 max-h-52 overflow-auto ${isMobile ? 'bottom-full mb-2' : 'mt-1'
                                                                }`}
                                                            role="listbox"
                                                            aria-labelledby="semester-label"
                                                        >
                                                            {availableSemesters.map((semester) => (
                                                                <div
                                                                    key={semester.value}
                                                                    onClick={() => handleSemesterSelect(semester.value)}
                                                                    className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer ${selectedSemester === semester.value ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-700 font-semibold" : ""
                                                                        }`}
                                                                    role="option"
                                                                    aria-selected={selectedSemester === semester.value}
                                                                >
                                                                    <div className="flex justify-between">
                                                                        {semester.label}
                                                                        {selectedSemester === semester.value && (
                                                                            <span className="hidden lg:block bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full  shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                                                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                                {errors.semester && (
                                                    <p className="text-red-500 text-sm mt-1 flex items-center">
                                                        <FaExclamationCircle className="mr-1" /> {errors.semester.message}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Family Information Section */}
                        <div ref={familyInfoRef} className="border border-teal-400 rounded-lg overflow-hidden">
                            <div
                                className="flex justify-between items-center p-4 bg-gradient-to-r from-teal-50/80 to-teal-100/80 rounded-lg cursor-pointer"
                                onClick={() => toggleSection("familyInfo")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Family Information</h3>
                                {openSections.familyInfo ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.familyInfo && (
                                <div className="p-4 space-y-6">
                                    {/* Father's Information */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                                        <div>
                                            <label htmlFor="fathersName" className="block font-medium">Father's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="fathersName"
                                                    type="text"
                                                    {...register("fathersName", { required: "Father's name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.fathersName ? "" : "Enter father's name"}
                                                    onFocus={() => handleFocus("fathersName")}
                                                    onBlur={() => handleBlur("fathersName")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.fathersName && (
                                                <p className="text-red-500 text-sm mt-1">{errors.fathersName.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="fathersNumber" className="block font-medium">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="fathersNumber"
                                                    type="text"
                                                    {...register("fathersNumber", {
                                                        required: "Father's number is required",
                                                        pattern: {
                                                            // value: /^01[3-9]\d{8}$/,
                                                            message: "Invalid Bangladeshi mobile number"
                                                        }
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.fathersNumber ? "" : "01XXXXXXXXX"}
                                                    onFocus={() => handleFocus("fathersNumber")}
                                                    onBlur={() => handleBlur("fathersNumber")}
                                                    autoComplete="off"
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                            {errors.fathersNumber && (
                                                <p className="text-red-500 text-sm mt-1">{errors.fathersNumber.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="fathersOccupation" className="block font-medium">Father's Occupation <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="fathersOccupation"
                                                    type="text"
                                                    {...register("fathersOccupation", { required: "Father's occupation is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.fathersOccupation ? "" : "Enter guardian's occupation"}
                                                    onFocus={() => handleFocus("fathersOccupation")}
                                                    onBlur={() => handleBlur("fathersOccupation")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.fathersOccupation && (
                                                <p className="text-red-500 text-sm mt-1">{errors.fathersOccupation.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Mother's Information */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                                        <div>
                                            <label htmlFor="mothersName" className="block font-medium">Mother's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="mothersName"
                                                    type="text"
                                                    {...register("mothersName", { required: "Mother's name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.mothersName ? "" : "Enter mother's name"}
                                                    onFocus={() => handleFocus("mothersName")}
                                                    onBlur={() => handleBlur("mothersName")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.mothersName && (
                                                <p className="text-red-500 text-sm mt-1">{errors.mothersName.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="mothersNumber" className="block font-medium">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="mothersNumber"
                                                    type="text"
                                                    {...register("mothersNumber", {
                                                        required: "Mother's number is required",
                                                        pattern: {
                                                            // value: /^01[3-9]\d{8}$/,
                                                            message: "Invalid Bangladeshi mobile number"
                                                        }
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.mothersNumber ? "" : "01XXXXXXXXX"}
                                                    onFocus={() => handleFocus("mothersNumber")}
                                                    onBlur={() => handleBlur("mothersNumber")}
                                                    autoComplete="off"
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                            {errors.mothersNumber && (
                                                <p className="text-red-500 text-sm mt-1">{errors.mothersNumber.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="mothersOccupation" className="block font-medium">Mother's Occupation <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="mothersOccupation"
                                                    type="text"
                                                    {...register("mothersOccupation", { required: "Mother's occupation is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.mothersOccupation ? "" : "Enter mother's occupation"}
                                                    onFocus={() => handleFocus("mothersOccupation")}
                                                    onBlur={() => handleBlur("mothersOccupation")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.mothersOccupation && (
                                                <p className="text-red-500 text-sm mt-1">{errors.mothersOccupation.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Local Guardian Information */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                                        <div>
                                            <label htmlFor="localGuardianName" className="block font-medium">Local Guardian's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="localGuardianName"
                                                    type="text"
                                                    {...register("localGuardianName", {
                                                        required: "Local guardian name is required"
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.localGuardianName ? "" : "Enter guardian's name"}
                                                    onFocus={() => handleFocus("localGuardianName")}
                                                    onBlur={() => handleBlur("localGuardianName")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.localGuardianName && (
                                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianName.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="localGuardianNumber" className="block font-medium">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="localGuardianNumber"
                                                    type="text"
                                                    {...register("localGuardianNumber", {
                                                        required: "Local guardian number is required",
                                                        pattern: {
                                                            // value: /^01[3-9]\d{8}$/,
                                                            message: "Invalid Bangladeshi mobile number"
                                                        }
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.localGuardianNumber ? "" : "01XXXXXXXXX"}
                                                    onFocus={() => handleFocus("localGuardianNumber")}
                                                    onBlur={() => handleBlur("localGuardianNumber")}
                                                    autoComplete="off"
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                            {errors.localGuardianNumber && (
                                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianNumber.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="localGuardianOccupation" className="block font-medium">Local Guardian's Occupation <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    id="localGuardianOccupation"
                                                    type="text"
                                                    {...register("localGuardianOccupation", { required: "Local guardian's occupation is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.localGuardianOccupation ? "" : "Enter father's occupation"}
                                                    onFocus={() => handleFocus("localGuardianOccupation")}
                                                    onBlur={() => handleBlur("localGuardianOccupation")}
                                                    autoComplete="off"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.localGuardianOccupation && (
                                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianOccupation.message}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Documents Section */}
                        <div ref={documentsRef} className="border border-teal-400 rounded-lg overflow-hidden">
                            <div
                                className="flex justify-between items-center p-4 bg-gradient-to-r from-teal-50/80 to-teal-100/80 rounded-lg cursor-pointer"
                                onClick={() => toggleSection("documents")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Documents</h3>
                                {openSections.documents ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.documents && (
                                <div className="p-4">
                                    {/* NID Image Upload */}
                                    <div>
                                        <label htmlFor="nidImage" className="block font-medium mb-2">NID/Birth Certificate Upload <span className="text-red-500">*</span></label>
                                        <label htmlFor="nidImage" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-teal-600 rounded-lg cursor-pointer bg-gray-50 hover:bg-teal-50">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <FaCloudUploadAlt className="w-8 h-8 mb-3 text-teal-800" />
                                                <p className="text-sm text-center space-y-2">
                                                    {nidImage ? (
                                                        <span className="font-semibold">{nidImage.name}</span>
                                                    ) : (
                                                        <>
                                                            <span className="font-semibold">Click to upload document</span>
                                                            <p className="text-xs font-medium">JPG, JPEG, PNG, WEBP (MAX. 5MB)</p>
                                                        </>
                                                    )}
                                                </p>
                                            </div>
                                            <input
                                                id="nidImage"
                                                name="nidImage"
                                                type="file"
                                                onChange={handleFileChange}
                                                className="hidden"
                                                accept="image/*"
                                                aria-label="Upload NID or Birth Certificate"
                                                autoComplete="off"
                                            />
                                        </label>
                                        <input
                                            type="hidden"
                                            {...register("nidImage", { required: "NID/Birth Certificate is required" })}
                                            autoComplete="off"
                                        />
                                        {errors.nidImage && (
                                            <p className="text-red-500 text-sm mt-1">{errors.nidImage.message}</p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Submit Button */}
                        <div className="flex justify-between mt-8 gap-4">
                            <button
                                type="button"
                                onClick={() => navigate('/')}
                                className="bg-gray-300 hover:bg-gray-200 font-bold py-2 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-gradient-to-l from-teal-800 to-teal-950 hover:bg-gradient-to-r text-white font-bold py-2 px-4 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:opacity-70"
                            >
                                {isSubmitting ? "Submitting..." : "Submit Form"}
                            </button>
                        </div>
                    </form>
                </div>
            </div >
        </div >
    );
};

export default StudentForm;
