import { useState, useRef, useContext, useEffect } from "react";
import { useForm } from "react-hook-form";
import { AuthContext } from "../../../../../Providers/AuthProviders";
import useAxiosSecure from "../../../../../Hooks/useAxiosSecure";
import departments from '../../../../../data/fromDepartment.json';
import { FaCloudUploadAlt, FaPhone, FaUser, FaMapMarkerAlt, FaVenusMars, FaHeart, FaGlobe, FaLink, FaChevronDown, FaChevronUp, FaGraduationCap, FaSchool } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { GiCheckMark } from "react-icons/gi";
import Swal from "sweetalert2";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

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
            'nid_image_url'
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
            imageUrl: "",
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
            setValue("imageUrl", user.image_url || "");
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
    const religions = ["Islam", "Hinduism", "Other"];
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
            title: '<span id="deleting-text" class="text-xl md:text-2xl font-bold text-teal-700">Processing<span class="dot-animate inline-block w-[2ch] text-[#0d9488] text-left">.</span></span>',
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
            let imageUrl = "";
            if (data.nidImage) {
                const imageFormData = new FormData();
                imageFormData.append("image", data.nidImage);

                const imgResponse = await fetch(image_hosting_api, {
                    method: "POST",
                    body: imageFormData
                });

                const imgData = await imgResponse.json();

                if (!imgData.success) {
                    throw new Error("Image upload failed");
                }

                imageUrl = imgData.data.url;
            }

            const response = await axiosSecure.put(`/users/${user.email}`, {
                ...data,
                nidImage: imageUrl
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
            });

        } catch (error) {
            console.error("Error submitting form:", error);
            loadingSwal.close();
            Swal.fire({
                title: "Error!",
                text: "Failed to save profile information. Please try again.",
                icon: "error",
                confirmButtonColor: '#0d9488',
            });
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            setValue("nidImage", file);
        }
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
                                            <label className="block font-medium">First Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("firstName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>

                                        {/* Last Name */}
                                        <div>
                                            <label className="block font-medium">Last Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("lastName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>

                                        {/* Nick Name (Optional) */}
                                        <div>
                                            <label className="block font-medium">Nick Name (Optional)</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("nickName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.nickName ? "" : "Enter your nickname"}
                                                    onFocus={() => handleFocus("nickName")}
                                                    onBlur={() => handleBlur("nickName")}
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
                                        {/* Email */}
                                        <div>
                                            <label className="block font-medium">Email</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="email"
                                                    {...register("email")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                />
                                            </div>
                                        </div>

                                        {/* Phone Number */}
                                        <div>
                                            <label className="block font-medium">Phone Number</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("phoneNumber")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                        </div>

                                        {/* Date of Birth */}
                                        <div>
                                            <label className="block font-medium">Date of Birth <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="date"
                                                    {...register("dateOfBirth", { required: "Date of birth is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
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
                                            <label className="block font-medium">Present Address <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    {...register("presentAddress", { required: "Present address is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    rows="2"
                                                    placeholder={focusedFields.presentAddress ? "" : "Enter present address"}
                                                    onFocus={() => handleFocus("presentAddress")}
                                                    onBlur={() => handleBlur("presentAddress")}
                                                />
                                                <FaMapMarkerAlt className="text-teal-800 self-start mt-2" />
                                            </div>
                                            {errors.presentAddress && (
                                                <p className="text-red-500 text-sm mt-1">{errors.presentAddress.message}</p>
                                            )}
                                        </div>

                                        {/* Permanent Address */}
                                        <div>
                                            <label className="block font-medium">Permanent Address <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    {...register("permanentAddress", { required: "Permanent address is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    rows="2"
                                                    placeholder={focusedFields.permanentAddress ? "" : "Enter address"}
                                                    onFocus={() => handleFocus("permanentAddress")}
                                                    onBlur={() => handleBlur("permanentAddress")}
                                                />
                                                <FaMapMarkerAlt className="text-teal-800 self-start mt-2" />
                                            </div>
                                            {errors.permanentAddress && (
                                                <p className="text-red-500 text-sm mt-1">{errors.permanentAddress.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Blood Group */}
                                    <div>
                                        <div className="flex items-center mb-3">
                                            <label className="block font-medium">Blood Group <span className="text-red-500">*</span></label>
                                        </div>
                                        <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                                            {bloodGroups.map((group) => (
                                                <div key={group} className="flex items-center">
                                                    <input
                                                        type="radio"
                                                        id={`blood-${group}`}
                                                        {...register("bloodGroup", { required: "Blood group is required" })}
                                                        value={group}
                                                        className="hidden peer"
                                                    />
                                                    <label
                                                        htmlFor={`blood-${group}`}
                                                        className="w-full py-2 px-2 text-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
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

                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:space-x-6">
                                        {/* Gender */}
                                        <div>
                                            <label className="block font-medium">Gender <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-2 gap-3 mt-2">
                                                {genders.map((gender) => (
                                                    <div key={gender} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`gender-${gender}`}
                                                            {...register("gender", { required: "Gender is required" })}
                                                            value={gender}
                                                            className="hidden peer"
                                                        />
                                                        <label
                                                            htmlFor={`gender-${gender}`}
                                                            className="w-full py-2 px-2 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                        >
                                                            {/* <FaVenusMars className="mr-2 hidden md:block" /> */}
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
                                            <label className="block font-medium">Marital Status <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-2 gap-3 mt-2">
                                                {maritalStatuses.map((status) => (
                                                    <div key={status} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`marital-${status}`}
                                                            {...register("maritalStatus", { required: "Marital status is required" })}
                                                            value={status}
                                                            className="hidden peer"
                                                        />
                                                        <label
                                                            htmlFor={`marital-${status}`}
                                                            className="w-full py-2 px-2 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white hover:bg-teal-200 hover:border-teal-200 transition-colors"
                                                        >
                                                            {/* <FaHeart className="mr-2 hidden md:block" /> */}
                                                            {status}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.maritalStatus && (
                                                <p className="text-red-500 text-sm mt-1">{errors.maritalStatus.message}</p>
                                            )}
                                        </div>

                                        {/* Religion */}
                                        <div>
                                            <label className="block font-medium">Religion <span className="text-red-500">*</span></label>
                                            <div className="grid grid-cols-3 gap-3 mt-2">
                                                {religions.map((religion) => (
                                                    <div key={religion} className="flex items-center">
                                                        <input
                                                            type="radio"
                                                            id={`religion-${religion}`}
                                                            {...register("religion", { required: "Religion is required" })}
                                                            value={religion}
                                                            className="hidden peer"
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
                                    </div>

                                    {/* Nationality */}
                                    <div>
                                        <label className="block font-medium">Nationality <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-2 gap-3 mt-2">
                                            {nationalities.map((nationality) => (
                                                <div key={nationality} className="flex items-center">
                                                    <input
                                                        type="radio"
                                                        id={`nationality-${nationality}`}
                                                        {...register("nationality", { required: "Nationality is required" })}
                                                        value={nationality}
                                                        className="hidden peer"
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

                                    {/* Social Network ID (Optional) */}
                                    <div>
                                        <label className="block font-medium">Social Network ID (Optional)</label>
                                        <div className="flex items-center border-b border-teal-800">
                                            <input
                                                type="text"
                                                {...register("socialNetworkId")}
                                                className="w-full py-2 focus:outline-none bg-transparent"
                                                placeholder={focusedFields.socialNetworkId ? "" : "e.g., Facebook, Twitter username"}
                                                onFocus={() => handleFocus("socialNetworkId")}
                                                onBlur={() => handleBlur("socialNetworkId")}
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
                                            <label className="block font-medium">Student ID</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("userId")}
                                                    className="w-full py-2 focus:outline-none bg-transparent cursor-not-allowed"
                                                    readOnly
                                                />
                                            </div>
                                        </div>

                                        {/* Role */}
                                        <div>
                                            <label className="block font-medium">Role</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("role")}
                                                    className="w-full py-2 focus:outline-none bg-transparent capitalize cursor-not-allowed"
                                                    readOnly
                                                />
                                            </div>
                                        </div>

                                        {/* Mentor Name Input */}
                                        <div>
                                            <label className="block font-medium">Mentor Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("mentorName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent placeholder:text-gray-500 cursor-not-allowed"
                                                    placeholder="Mentor not assign"
                                                    readOnly
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* ID Card Dates */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        {/* ID Card Issue Date */}
                                        <div>
                                            <label className="block font-medium">ID Card Issue Date <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="date"
                                                    {...register("idCardIssueDate", { required: "ID card issue date is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                />
                                            </div>
                                            {errors.idCardIssueDate && (
                                                <p className="text-red-500 text-sm mt-1">{errors.idCardIssueDate.message}</p>
                                            )}
                                        </div>

                                        {/* ID Card Expiry Date */}
                                        <div>
                                            <label className="block font-medium">ID Card Expiry Date <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="date"
                                                    {...register("idCardExpiryDate", { required: "ID card expiry date is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                />
                                            </div>
                                            {errors.idCardExpiryDate && (
                                                <p className="text-red-500 text-sm mt-1">{errors.idCardExpiryDate.message}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Student Level */}
                                    <div>
                                        <label className="block font-medium">Student Level <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-10 mt-2">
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
                                                <label className="block font-medium">Department <span className="text-red-500">*</span></label>
                                                <div
                                                    onClick={() => setIsDepartmentOpen(!isDepartmentOpen)}
                                                    className={`flex items-center justify-between py-2 border-b cursor-pointer ${errors.department ? "border-red-500" : "border-teal-800"
                                                        }`}
                                                >
                                                    <span>{selectedDepartment || "Select Department"}</span>
                                                    <IoIosArrowDown className={`transition-transform ${isDepartmentOpen ? "transform rotate-180" : ""}`} />
                                                </div>

                                                {/* Hidden input for validation */}
                                                <input
                                                    type="hidden"
                                                    {...register("department", { required: "Department is required" })}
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
                                                        >
                                                            {availableDepartments.map((dept) => (
                                                                <div
                                                                    key={dept}
                                                                    onClick={() => handleDepartmentSelect(dept)}
                                                                    className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer ${selectedDepartment === dept ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-700 font-semibold" : ""
                                                                        }`}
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
                                                <label className="block font-medium">Semester <span className="text-red-500">*</span></label>
                                                <div
                                                    onClick={() => setIsSemesterOpen(!isSemesterOpen)}
                                                    className={`flex items-center justify-between py-2 border-b cursor-pointer ${errors.semester ? "border-red-500" : "border-teal-800"
                                                        }`}
                                                >
                                                    <span>{selectedSemester || "Select Semester"}</span>
                                                    <IoIosArrowDown className={`transition-transform ${isSemesterOpen ? "transform rotate-180" : ""}`} />
                                                </div>

                                                {/* Hidden input for validation */}
                                                <input
                                                    type="hidden"
                                                    {...register("semester", { required: "Semester is required" })}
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
                                                        >
                                                            {availableSemesters.map((semester) => (
                                                                <div
                                                                    key={semester.value}
                                                                    onClick={() => handleSemesterSelect(semester.value)}
                                                                    className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer ${selectedSemester === semester.value ? "bg-gradient-to-r from-teal-100/80 to-teal-50/80 text-teal-700 font-semibold" : ""
                                                                        }`}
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
                                                    <p className="text-red-500 text-sm mt-1">{errors.semester.message}</p>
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
                                            <label className="block font-medium">Father's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("fathersName", { required: "Father's name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.fathersName ? "" : "Enter father's name"}
                                                    onFocus={() => handleFocus("fathersName")}
                                                    onBlur={() => handleBlur("fathersName")}
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.fathersName && (
                                                <p className="text-red-500 text-sm mt-1">{errors.fathersName.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block font-medium">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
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
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                            {errors.fathersNumber && (
                                                <p className="text-red-500 text-sm mt-1">{errors.fathersNumber.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block font-medium">Father's Occupation <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("fathersOccupation", { required: "Father's occupation is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.fathersOccupation ? "" : "Enter guardian's occupation"}
                                                    onFocus={() => handleFocus("fathersOccupation")}
                                                    onBlur={() => handleBlur("fathersOccupation")}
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
                                            <label className="block font-medium">Mother's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("mothersName", { required: "Mother's name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.mothersName ? "" : "Enter mother's name"}
                                                    onFocus={() => handleFocus("mothersName")}
                                                    onBlur={() => handleBlur("mothersName")}
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.mothersName && (
                                                <p className="text-red-500 text-sm mt-1">{errors.mothersName.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block font-medium">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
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
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                            {errors.mothersNumber && (
                                                <p className="text-red-500 text-sm mt-1">{errors.mothersNumber.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block font-medium">Mother's Occupation <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("mothersOccupation", { required: "Mother's occupation is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.mothersOccupation ? "" : "Enter mother's occupation"}
                                                    onFocus={() => handleFocus("mothersOccupation")}
                                                    onBlur={() => handleBlur("mothersOccupation")}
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
                                            <label className="block font-medium">Local Guardian's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("localGuardianName", {
                                                        required: "Local guardian name is required"
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.localGuardianName ? "" : "Enter guardian's name"}
                                                    onFocus={() => handleFocus("localGuardianName")}
                                                    onBlur={() => handleBlur("localGuardianName")}
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.localGuardianName && (
                                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianName.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block font-medium">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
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
                                                />
                                                <FaPhone className="text-teal-800" />
                                            </div>
                                            {errors.localGuardianNumber && (
                                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianNumber.message}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block font-medium">Local Guardian's Occupation <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("localGuardianOccupation", { required: "Local guardian's occupation is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder={focusedFields.localGuardianOccupation ? "" : "Enter father's occupation"}
                                                    onFocus={() => handleFocus("localGuardianOccupation")}
                                                    onBlur={() => handleBlur("localGuardianOccupation")}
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
                                        <label className="block font-medium mb-2">NID/Birth Certificate Upload <span className="text-red-500">*</span></label>
                                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-teal-600 rounded-lg cursor-pointer bg-gray-50 hover:bg-teal-50">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <FaCloudUploadAlt className="w-8 h-8 mb-3 text-teal-800" />
                                                <p className="mb-2 text-sm">
                                                    {nidImage ? (
                                                        <span className="font-semibold">{nidImage.name}</span>
                                                    ) : (
                                                        <>
                                                            <span className="font-semibold">Click to upload document</span>
                                                        </>
                                                    )}
                                                </p>
                                                <p className="text-xs font-medium">JPG, PNG (MAX. 5MB)</p>
                                            </div>
                                            <input
                                                type="file"
                                                id="nidImage"
                                                onChange={handleFileChange}
                                                className="hidden"
                                                accept="image/*,.pdf"
                                            />
                                            <input
                                                type="hidden"
                                                {...register("nidImage", { required: "NID/Birth Certificate is required" })}
                                            />
                                        </label>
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
            </div>
        </div>
    );
};

export default StudentForm;