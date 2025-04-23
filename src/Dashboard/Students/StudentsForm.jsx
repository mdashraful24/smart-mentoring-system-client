import { useState, useRef, useContext, useEffect } from "react";
import { useForm } from "react-hook-form";
import { FaCloudUploadAlt, FaPhone, FaUser, FaMapMarkerAlt, FaVenusMars, FaHeart, FaGlobe, FaLink, FaChevronDown, FaChevronUp, FaGraduationCap, FaSchool } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { toast } from "react-toastify";
import { IoIosArrowDown } from "react-icons/io";
import { AuthContext } from "../../Providers/AuthProviders";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

const StudentForm = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setValue,
        getValues,
        watch,
        reset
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
            // presentMobile: "",
            socialNetworkId: "",
            department: "",
            semester: "",
            studentLevel: "",
            mentor: "",
        }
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
        // presentMobile: false,
        socialNetworkId: false
    });

    // State for collapsible sections
    const [openSections, setOpenSections] = useState({
        personalInfo: false,
        academicInfo: false,
        addressInfo: false,
        additionalInfo: false,
        familyInfo: false,
        documents: false
    });

    // Refs for each section
    const personalInfoRef = useRef(null);
    const academicInfoRef = useRef(null);
    // const addressInfoRef = useRef(null);
    // const additionalInfoRef = useRef(null);
    const familyInfoRef = useRef(null);
    const documentsRef = useRef(null);

    const toggleSection = (section) => {
        setOpenSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));

        // Scroll to the section after a small delay to allow for the state update
        setTimeout(() => {
            let element;
            switch (section) {
                case 'personalInfo':
                    element = personalInfoRef.current;
                    break;
                case 'academicInfo':
                    element = academicInfoRef.current;
                    break;
                case 'addressInfo':
                    element = addressInfoRef.current;
                    break;
                case 'additionalInfo':
                    element = additionalInfoRef.current;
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
    const genders = ["Male", "Female", "Other"];
    const maritalStatuses = ["Single", "Married"];
    const religions = ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"];
    const nationalities = ["Bangladeshi", "Other"];
    const studentLevels = ["Undergraduate", "Graduate", "Diploma"];

    // Departments and semesters based on student level
    const departments = {
        "Undergraduate": [
            "Computer Science and Engineering",
            "Electrical and Electronic Engineering",
            "Mechanical Engineering",
            "Civil Engineering",
            "Information and Communication Engineering",
            "Architecture",
            "Business Administration",
            "Economics",
            "English",
            "Law"
        ],
        "Graduate": [
            "MSc in Computer Science",
            "MBA",
            "Masters in Economics",
            "Masters in English",
            "LLM"
        ],
        "Diploma": [
            "Diploma in Engineering",
            "Diploma in Business",
            "Diploma in Computer Applications"
        ]
    };

    const semesters = {
        "Undergraduate": Array.from({ length: 8 }, (_, i) => `Semester ${i + 1}`),
        "Graduate": Array.from({ length: 4 }, (_, i) => `Semester ${i + 1}`),
        "Diploma": Array.from({ length: 4 }, (_, i) => `Semester ${i + 1}`)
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
        setAvailableSemesters([]);
    };

    const handleDepartmentSelect = (dept) => {
        setSelectedDepartment(dept);
        setValue("department", dept);
        setIsDepartmentOpen(false);
        const level = getValues("studentLevel");
        setAvailableSemesters(semesters[level] || []);
        setSelectedSemester("");
        setValue("semester", "");
    };

    const handleSemesterSelect = (semester) => {
        setSelectedSemester(semester);
        setValue("semester", semester);
        setIsSemesterOpen(false);
    };

    const onSubmit = async (data) => {
        try {
            // First upload the image to imgBB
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

            // Then send all data to your server including the image URL
            const studentData = {
                firstName: data.firstName,
                lastName: data.lastName,
                userId: data.userId,
                email: data.email,
                phoneNumber: data.phoneNumber,
                role: data.role,
                imageUrl: data.imageUrl,
                fathersName: data.fathersName,
                fathersNumber: data.fathersNumber,
                mothersName: data.mothersName,
                mothersNumber: data.mothersNumber,
                localGuardianName: data.localGuardianName,
                localGuardianNumber: data.localGuardianNumber,
                bloodGroup: data.bloodGroup,
                nidImage: imageUrl,
                dateOfBirth: data.dateOfBirth,
                gender: data.gender,
                presentAddress: data.presentAddress,
                permanentAddress: data.permanentAddress,
                nickName: data.nickName,
                maritalStatus: data.maritalStatus,
                religion: data.religion,
                nationality: data.nationality,
                socialNetworkId: data.socialNetworkId,
                department: data.department,
                semester: data.semester,
                studentLevel: data.studentLevel,
                mentor: data.mentor
            };

            const response = await axiosSecure.post("/students", studentData);

            console.log("Form submitted successfully:", response.data);
            toast.success("Student information saved successfully!");

            // Reset form and redirect after successful submission
            reset();
            navigate("/studentsProfile");

        } catch (error) {
            console.error("Error submitting form:", error);
            toast.error("Failed to save student information. Please try again.");
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setValue("nidImage", file);
        }
    };

    const nidImage = watch("nidImage");

    return (
        <div className="pt-16 pb-8 min-h-screen">
            <Helmet>
                <title>Student Information Form | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-6 text-center bg-teal-50 p-3 shadow-md">
                Student Information Form
            </h2>

            <div className="px-5 bg-gray-100 mt-10">
                <div className="bg-white max-w-5xl mx-auto rounded-lg shadow-md p-5">
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        {/* Personal Information Section */}
                        <div ref={personalInfoRef} className="border border-teal-200 rounded-lg overflow-hidden">
                            <div
                                className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
                                onClick={() => toggleSection("personalInfo")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Personal Information</h3>
                                {openSections.personalInfo ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.personalInfo && (
                                <div className="p-6 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-10">
                                        {/* First Name */}
                                        <div>
                                            <label className="block">First Name</label>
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
                                            <label className="block">Last Name</label>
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
                                            <label className="block">Nick Name (Optional)</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("nickName")}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                                    placeholder={focusedFields.nickName ? "" : "Enter your nickname"}
                                                    onFocus={() => handleFocus("nickName")}
                                                    onBlur={() => handleBlur("nickName")}
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-10">
                                        {/* Email */}
                                        <div>
                                            <label className="block">Email</label>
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
                                            <label className="block">Phone Number</label>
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

                                        {/* Present Mobile */}
                                        {/* <div>
                                                <label className="block">Present Mobile Number <span className="text-red-500">*</span></label>
                                                <div className="flex items-center border-b border-teal-800">
                                                    <input
                                                        type="text"
                                                        {...register("presentMobile", {
                                                            required: "Mobile number is required",
                                                            pattern: {
                                                                value: /^01[3-9]\d{8}$/,
                                                                message: "Invalid Bangladeshi mobile number"
                                                            }
                                                        })}
                                                        className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                                        placeholder={focusedFields.presentMobile ? "" : "01XXXXXXXXX"}
                                                        onFocus={() => handleFocus("presentMobile")}
                                                        onBlur={() => handleBlur("presentMobile")}
                                                    />
                                                    <FaPhone className="text-teal-800" />
                                                </div>
                                                {errors.presentMobile && (
                                                    <p className="text-red-500 text-sm mt-1">{errors.presentMobile.message}</p>
                                                )}
                                            </div> */}

                                        {/* Date of Birth */}
                                        <div>
                                            <label className="block">Date of Birth <span className="text-red-500">*</span></label>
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

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-10">
                                        {/* Present Address */}
                                        <div>
                                            <label className="block">Present Address <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    {...register("presentAddress", { required: "Present address is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                            <label className="block">Permanent Address <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    {...register("permanentAddress", { required: "Permanent address is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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

                                    {/* Gender */}
                                    <div>
                                        <label className="block">Gender <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-3 gap-3 mt-2">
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
                                                        className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
                                                    >
                                                        <FaVenusMars className="mr-2 hidden md:block" />
                                                        {gender}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                        {errors.gender && (
                                            <p className="text-red-500 text-sm mt-1">{errors.gender.message}</p>
                                        )}
                                    </div>

                                    {/* Blood Group */}
                                    <div>
                                        <div className="flex items-center mb-3">
                                            <label className="block">Blood Group <span className="text-red-500">*</span></label>
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                                                        className="w-full py-2 px-3 text-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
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

                                    {/* Marital Status */}
                                    <div>
                                        <label className="block">Marital Status <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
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
                                                        className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
                                                    >
                                                        <FaHeart className="mr-2 hidden md:block" />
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
                                        <label className="block">Religion <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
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
                                                        className="w-full py-2 px-3 text-center border border-teal-800 rounded-lg cursor-pointer 
                                                    peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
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

                                    {/* Nationality */}
                                    <div>
                                        <label className="block">Nationality <span className="text-red-500">*</span></label>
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
                                                    peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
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
                                        <label className="block">Social Network ID (Optional)</label>
                                        <div className="flex items-center border-b border-teal-800">
                                            <input
                                                type="text"
                                                {...register("socialNetworkId")}
                                                className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                        <div ref={academicInfoRef} className="border border-teal-200 rounded-lg">
                            <div
                                className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
                                onClick={() => toggleSection("academicInfo")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Academic Information</h3>
                                {openSections.academicInfo ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.academicInfo && (
                                <div className="p-6 space-y-6">
                                    {/* Student Level */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {/* User ID */}
                                        <div>
                                            <label className="block">Student ID</label>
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
                                            <label className="block">Role</label>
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
                                            <label className="block">Mentor Name</label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    // {...register("mentor")}
                                                    {...register("mentor", { required: "Mentor name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent"
                                                    placeholder="Enter your mentor's name"
                                                />
                                                <FaUser className="text-teal-800" />
                                            </div>
                                            {errors.mentor && (
                                                <p className="text-red-500 text-sm mt-1">{errors.mentor.message}</p>
                                            )}
                                        </div>
                                    </div>

{/* Student Level */}
                                    <div>
                                        <label className="block">Student Level <span className="text-red-500">*</span></label>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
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
                                                        className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
                                peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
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
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-10">
                                        {/* Department Dropdown */}
                                        {getValues("studentLevel") && (
                                            <div className="relative">
                                                <label className="block">Department <span className="text-red-500">*</span></label>
                                                <div
                                                    onClick={() => setIsDepartmentOpen(!isDepartmentOpen)}
                                                    className="flex items-center justify-between py-2 border-b border-teal-800 cursor-pointer"
                                                >
                                                    <span>{selectedDepartment || "Select Department"}</span>
                                                    <IoIosArrowDown className={`transition-transform ${isDepartmentOpen ? "transform rotate-180" : ""}`} />
                                                </div>
                                                {isDepartmentOpen && (
                                                    <div className="absolute z-10 w-full mt-1 bg-white border border-teal-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                                        {availableDepartments.map((dept) => (
                                                            <div
                                                                key={dept}
                                                                onClick={() => handleDepartmentSelect(dept)}
                                                                className={`px-4 py-2 hover:bg-teal-800 hover:text-white cursor-pointer ${selectedDepartment === dept ? "bg-teal-800 text-white" : ""
                                                                    }`}
                                                            >
                                                                {dept}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {errors.department && (
                                                    <p className="text-red-500 text-sm mt-1">{errors.department.message}</p>
                                                )}
                                            </div>
                                        )}

                                        {/* Semester Dropdown */}
                                        {availableSemesters.length > 0 && (
                                            <div className="relative">
                                                <label className="block">Semester <span className="text-red-500">*</span></label>
                                                <div
                                                    onClick={() => setIsSemesterOpen(!isSemesterOpen)}
                                                    className="flex items-center justify-between py-2 border-b border-teal-800 cursor-pointer"
                                                >
                                                    <span>{selectedSemester || "Select Semester"}</span>
                                                    <IoIosArrowDown className={`transition-transform ${isSemesterOpen ? "transform rotate-180" : ""}`} />
                                                </div>
                                                {isSemesterOpen && (
                                                    <div className="absolute z-10 w-full mt-1 bg-white border border-teal-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                                        {availableSemesters.map((semester) => (
                                                            <div
                                                                key={semester}
                                                                onClick={() => handleSemesterSelect(semester)}
                                                                className={`px-4 py-2 hover:bg-teal-800 hover:text-white cursor-pointer ${selectedSemester === semester ? "bg-teal-800 text-white" : ""
                                                                    }`}
                                                            >
                                                                {semester}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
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
                        <div ref={familyInfoRef} className="border border-teal-200 rounded-lg overflow-hidden">
                            <div
                                className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
                                onClick={() => toggleSection("familyInfo")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Family Information</h3>
                                {openSections.familyInfo ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.familyInfo && (
                                <div className="p-6 space-y-4">
                                    {/* Father's Information */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        <div>
                                            <label className="block">Father's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("fathersName", { required: "Father's name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                            <label className="block">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("fathersNumber", {
                                                        required: "Father's number is required",
                                                        pattern: {
                                                            value: /^01[3-9]\d{8}$/,
                                                            message: "Invalid Bangladeshi mobile number"
                                                        }
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                    </div>

                                    {/* Mother's Information */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        <div>
                                            <label className="block">Mother's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("mothersName", { required: "Mother's name is required" })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                            <label className="block">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("mothersNumber", {
                                                        required: "Mother's number is required",
                                                        pattern: {
                                                            value: /^01[3-9]\d{8}$/,
                                                            message: "Invalid Bangladeshi mobile number"
                                                        }
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                    </div>

                                    {/* Local Guardian Information */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                                        <div>
                                            <label className="block">Local Guardian's Name <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("localGuardianName", {
                                                        required: "Local guardian name is required"
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                            <label className="block">Mobile Number <span className="text-red-500">*</span></label>
                                            <div className="flex items-center border-b border-teal-800">
                                                <input
                                                    type="text"
                                                    {...register("localGuardianNumber", {
                                                        required: "Local guardian number is required",
                                                        pattern: {
                                                            value: /^01[3-9]\d{8}$/,
                                                            message: "Invalid Bangladeshi mobile number"
                                                        }
                                                    })}
                                                    className="w-full py-2 focus:outline-none bg-transparent 
             [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
             [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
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
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Documents Section */}
                        <div ref={documentsRef} className="border border-teal-200 rounded-lg overflow-hidden">
                            <div
                                className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
                                onClick={() => toggleSection("documents")}
                            >
                                <h3 className="text-lg font-semibold text-teal-800">Documents</h3>
                                {openSections.documents ? <FaChevronUp /> : <FaChevronDown />}
                            </div>

                            {openSections.documents && (
                                <div className="p-6">
                                    {/* NID Image Upload */}
                                    <div>
                                        <label className="block mb-2">NID/Birth Certificate Upload <span className="text-red-500">*</span></label>
                                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-teal-800 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <FaCloudUploadAlt className="w-8 h-8 mb-3 text-teal-800" />
                                                <p className="mb-2 text-sm text-gray-500">
                                                    {nidImage ? (
                                                        <span className="font-semibold">{nidImage.name}</span>
                                                    ) : (
                                                        <>
                                                            <span className="font-semibold">Click to upload</span> or drag and drop
                                                        </>
                                                    )}
                                                </p>
                                                <p className="text-xs text-gray-500">JPG, PNG (MAX. 5MB)</p>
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
                        <div className="flex justify-center mt-8">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-teal-800 hover:bg-teal-700 text-white font-bold py-3 px-8 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:opacity-70"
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











// // ⚠️Reserve code
// import { useState, useRef } from "react";
// import { useForm } from "react-hook-form";
// import { FaCloudUploadAlt, FaPhone, FaUser, FaMapMarkerAlt, FaVenusMars, FaHeart, FaGlobe, FaLink, FaChevronDown, FaChevronUp, FaGraduationCap, FaSchool } from "react-icons/fa";
// import useAxiosSecure from "../../Hooks/useAxiosSecure";
// import { toast } from "react-toastify";
// import { IoIosArrowDown } from "react-icons/io";

// const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
// const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

// const StudentForm = () => {
//     const axiosSecure = useAxiosSecure();
//     const {
//         register,
//         handleSubmit,
//         formState: { errors, isSubmitting },
//         setValue,
//         getValues,
//         watch,
//         reset
//     } = useForm({
//         defaultValues: {
//             fathersName: "",
//             fathersNumber: "",
//             mothersName: "",
//             mothersNumber: "",
//             localGuardianName: "",
//             localGuardianNumber: "",
//             bloodGroup: "",
//             nidImage: null,
//             dateOfBirth: "",
//             gender: "",
//             presentAddress: "",
//             permanentAddress: "",
//             nickName: "",
//             maritalStatus: "",
//             religion: "",
//             nationality: "",
//             presentMobile: "",
//             socialNetworkId: "",
//             department: "",
//             semester: "",
//             studentLevel: ""
//         }
//     });

//     const [focusedFields, setFocusedFields] = useState({
//         fathersName: false,
//         fathersNumber: false,
//         mothersName: false,
//         mothersNumber: false,
//         localGuardianName: false,
//         localGuardianNumber: false,
//         presentAddress: false,
//         permanentAddress: false,
//         nickName: false,
//         presentMobile: false,
//         socialNetworkId: false
//     });

//     // State for collapsible sections
//     const [openSections, setOpenSections] = useState({
//         personalInfo: false,
//         academicInfo: false,
//         addressInfo: false,
//         additionalInfo: false,
//         familyInfo: false,
//         documents: false
//     });

//     // Refs for each section
//     const personalInfoRef = useRef(null);
//     const academicInfoRef = useRef(null);
//     const addressInfoRef = useRef(null);
//     const additionalInfoRef = useRef(null);
//     const familyInfoRef = useRef(null);
//     const documentsRef = useRef(null);

//     const toggleSection = (section) => {
//         setOpenSections(prev => ({
//             ...prev,
//             [section]: !prev[section]
//         }));

//         // Scroll to the section after a small delay to allow for the state update
//         setTimeout(() => {
//             let element;
//             switch (section) {
//                 case 'personalInfo':
//                     element = personalInfoRef.current;
//                     break;
//                 case 'academicInfo':
//                     element = academicInfoRef.current;
//                     break;
//                 case 'addressInfo':
//                     element = addressInfoRef.current;
//                     break;
//                 case 'additionalInfo':
//                     element = additionalInfoRef.current;
//                     break;
//                 case 'familyInfo':
//                     element = familyInfoRef.current;
//                     break;
//                 case 'documents':
//                     element = documentsRef.current;
//                     break;
//                 default:
//                     return;
//             }

//             if (element) {
//                 window.scrollTo({
//                     top: element.offsetTop - 80,
//                     behavior: "smooth",
//                 });
//             }
//         }, 50);
//     };

//     const handleFocus = (fieldName) => {
//         setFocusedFields(prev => ({ ...prev, [fieldName]: true }));
//     };

//     const handleBlur = (fieldName) => {
//         setFocusedFields(prev => ({ ...prev, [fieldName]: false }));
//     };

//     const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
//     const genders = ["Male", "Female", "Other"];
//     const maritalStatuses = ["Single", "Married"];
//     const religions = ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"];
//     const nationalities = ["Bangladeshi", "Other"];
//     const studentLevels = ["Undergraduate", "Graduate", "Diploma"];

//     // Departments and semesters based on student level
//     const departments = {
//         "Undergraduate": [
//             "Computer Science and Engineering",
//             "Electrical and Electronic Engineering",
//             "Mechanical Engineering",
//             "Civil Engineering",
//             "Information and Communication Engineering",
//             "Architecture",
//             "Business Administration",
//             "Economics",
//             "English",
//             "Law"
//         ],
//         "Graduate": [
//             "MSc in Computer Science",
//             "MBA",
//             "Masters in Economics",
//             "Masters in English",
//             "LLM"
//         ],
//         "Diploma": [
//             "Diploma in Engineering",
//             "Diploma in Business",
//             "Diploma in Computer Applications"
//         ]
//     };

//     const semesters = {
//         "Undergraduate": Array.from({ length: 8 }, (_, i) => `Semester ${i + 1}`),
//         "Graduate": Array.from({ length: 4 }, (_, i) => `Semester ${i + 1}`),
//         "Diploma": Array.from({ length: 4 }, (_, i) => `Semester ${i + 1}`)
//     };
    
//     const [availableDepartments, setAvailableDepartments] = useState([]);
//     const [availableSemesters, setAvailableSemesters] = useState([]);
//     const [selectedDepartment, setSelectedDepartment] = useState("");
//     const [selectedSemester, setSelectedSemester] = useState("");
//     const [isDepartmentOpen, setIsDepartmentOpen] = useState(false);
//     const [isSemesterOpen, setIsSemesterOpen] = useState(false);

//     const handleStudentLevelChange = (level) => {
//         setValue("studentLevel", level);
//         setSelectedDepartment("");
//         setSelectedSemester("");
//         setValue("department", "");
//         setValue("semester", "");
//         setAvailableDepartments(departments[level] || []);
//         setAvailableSemesters([]);
//     };

//     const handleDepartmentSelect = (dept) => {
//         setSelectedDepartment(dept);
//         setValue("department", dept);
//         setIsDepartmentOpen(false);
//         const level = getValues("studentLevel");
//         setAvailableSemesters(semesters[level] || []);
//         setSelectedSemester("");
//         setValue("semester", "");
//     };

//     const handleSemesterSelect = (semester) => {
//         setSelectedSemester(semester);
//         setValue("semester", semester);
//         setIsSemesterOpen(false);
//     };

//     const onSubmit = async (data) => {
//         try {
//             // First upload the image to imgBB
//             let imageUrl = "";
//             if (data.nidImage) {
//                 const imageFormData = new FormData();
//                 imageFormData.append("image", data.nidImage);

//                 const imgResponse = await fetch(image_hosting_api, {
//                     method: "POST",
//                     body: imageFormData
//                 });

//                 const imgData = await imgResponse.json();

//                 if (!imgData.success) {
//                     throw new Error("Image upload failed");
//                 }

//                 imageUrl = imgData.data.url;
//             }

//             // Then send all data to your server including the image URL
//             const studentData = {
//                 fathersName: data.fathersName,
//                 fathersNumber: data.fathersNumber,
//                 mothersName: data.mothersName,
//                 mothersNumber: data.mothersNumber,
//                 localGuardianName: data.localGuardianName,
//                 localGuardianNumber: data.localGuardianNumber,
//                 bloodGroup: data.bloodGroup,
//                 nidImage: imageUrl,
//                 dateOfBirth: data.dateOfBirth,
//                 gender: data.gender,
//                 presentAddress: data.presentAddress,
//                 permanentAddress: data.permanentAddress,
//                 nickName: data.nickName,
//                 maritalStatus: data.maritalStatus,
//                 religion: data.religion,
//                 nationality: data.nationality,
//                 presentMobile: data.presentMobile,
//                 socialNetworkId: data.socialNetworkId,
//                 department: data.department,
//                 semester: data.semester,
//                 studentLevel: data.studentLevel
//             };

//             const response = await axiosSecure.post("/students", studentData);

//             console.log("Form submitted successfully:", response.data);
//             toast.success("Student information saved successfully!");
//             reset();
//         } catch (error) {
//             console.error("Error submitting form:", error);
//             toast.error("Failed to save student information. Please try again.");
//         }
//     };

//     const handleFileChange = (e) => {
//         const file = e.target.files[0];
//         if (file) {
//             setValue("nidImage", file);
//         }
//     };

//     const nidImage = watch("nidImage");
//     // const selectedStudentLevel = watch("studentLevel");

//     return (
//         <div className="pt-16 pb-8 min-h-screen">
//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-6 text-center bg-teal-50 p-3 shadow-md">
//                 Student Information Form
//             </h2>

//             <div className="px-4 bg-gray-100 ">
//                 <div className="bg-white max-w-5xl mx-auto rounded-lg shadow-md p-5">
//                     <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
//                         {/* Personal Information Section */}
//                         <div ref={personalInfoRef} className="border border-teal-200 rounded-lg overflow-hidden">
//                             <div
//                                 className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
//                                 onClick={() => toggleSection("personalInfo")}
//                             >
//                                 <h3 className="text-lg font-semibold text-teal-800">Personal Information</h3>
//                                 {openSections.personalInfo ? <FaChevronUp /> : <FaChevronDown />}
//                             </div>

//                             {openSections.personalInfo && (
//                                 <div className="p-6 space-y-6">
//                                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-10">
//                                         {/* Nick Name (Optional) */}
//                                         <div>
//                                             <label className="block">Nick Name (Optional)</label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("nickName")}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.nickName ? "" : "Enter your nickname"}
//                                                     onFocus={() => handleFocus("nickName")}
//                                                     onBlur={() => handleBlur("nickName")}
//                                                 />
//                                                 <FaUser className="text-teal-800" />
//                                             </div>
//                                         </div>

//                                         {/* Present Mobile */}
//                                         <div>
//                                             <label className="block">Present Mobile Number <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("presentMobile", {
//                                                         required: "Mobile number is required",
//                                                         pattern: {
//                                                             value: /^01[3-9]\d{8}$/,
//                                                             message: "Invalid Bangladeshi mobile number"
//                                                         }
//                                                     })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.presentMobile ? "" : "01XXXXXXXXX"}
//                                                     onFocus={() => handleFocus("presentMobile")}
//                                                     onBlur={() => handleBlur("presentMobile")}
//                                                 />
//                                                 <FaPhone className="text-teal-800" />
//                                             </div>
//                                             {errors.presentMobile && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.presentMobile.message}</p>
//                                             )}
//                                         </div>

//                                         {/* Date of Birth */}
//                                         <div>
//                                             <label className="block">Date of Birth <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="date"
//                                                     {...register("dateOfBirth", { required: "Date of birth is required" })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent"
//                                                 />
//                                             </div>
//                                             {errors.dateOfBirth && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.dateOfBirth.message}</p>
//                                             )}
//                                         </div>
//                                     </div>

//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-10">
//                                         {/* Present Address */}
//                                         <div>
//                                             <label className="block">Present Address <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     {...register("presentAddress", { required: "Present address is required" })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     rows="2"
//                                                     placeholder={focusedFields.presentAddress ? "" : "Enter present address"}
//                                                     onFocus={() => handleFocus("presentAddress")}
//                                                     onBlur={() => handleBlur("presentAddress")}
//                                                 />
//                                                 <FaMapMarkerAlt className="text-teal-800 self-start mt-2" />
//                                             </div>
//                                             {errors.presentAddress && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.presentAddress.message}</p>
//                                             )}
//                                         </div>

//                                         {/* Permanent Address */}
//                                         <div>
//                                             <label className="block">Permanent Address <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     {...register("permanentAddress", { required: "Permanent address is required" })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     rows="2"
//                                                     placeholder={focusedFields.permanentAddress ? "" : "Enter address"}
//                                                     onFocus={() => handleFocus("permanentAddress")}
//                                                     onBlur={() => handleBlur("permanentAddress")}
//                                                 />
//                                                 <FaMapMarkerAlt className="text-teal-800 self-start mt-2" />
//                                             </div>
//                                             {errors.permanentAddress && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.permanentAddress.message}</p>
//                                             )}
//                                         </div>
//                                     </div>

//                                     {/* Gender */}
//                                     <div>
//                                         <label className="block">Gender <span className="text-red-500">*</span></label>
//                                         <div className="grid grid-cols-3 gap-3 mt-2">
//                                             {genders.map((gender) => (
//                                                 <div key={gender} className="flex items-center">
//                                                     <input
//                                                         type="radio"
//                                                         id={`gender-${gender}`}
//                                                         {...register("gender", { required: "Gender is required" })}
//                                                         value={gender}
//                                                         className="hidden peer"
//                                                     />
//                                                     <label
//                                                         htmlFor={`gender-${gender}`}
//                                                         className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
//                                                     peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
//                                                     >
//                                                         <FaVenusMars className="mr-2 hidden md:block" />
//                                                         {gender}
//                                                     </label>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         {errors.gender && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.gender.message}</p>
//                                         )}
//                                     </div>

//                                     {/* Blood Group */}
//                                     <div>
//                                         <div className="flex items-center mb-3">
//                                             <label className="block">Blood Group <span className="text-red-500">*</span></label>
//                                         </div>
//                                         <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
//                                             {bloodGroups.map((group) => (
//                                                 <div key={group} className="flex items-center">
//                                                     <input
//                                                         type="radio"
//                                                         id={`blood-${group}`}
//                                                         {...register("bloodGroup", { required: "Blood group is required" })}
//                                                         value={group}
//                                                         className="hidden peer"
//                                                     />
//                                                     <label
//                                                         htmlFor={`blood-${group}`}
//                                                         className="w-full py-2 px-3 text-center border border-teal-800 rounded-lg cursor-pointer 
//                                                     peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
//                                                     >
//                                                         {group}
//                                                     </label>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         {errors.bloodGroup && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.bloodGroup.message}</p>
//                                         )}
//                                     </div>

//                                     {/* Marital Status */}
//                                     <div>
//                                         <label className="block">Marital Status <span className="text-red-500">*</span></label>
//                                         <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
//                                             {maritalStatuses.map((status) => (
//                                                 <div key={status} className="flex items-center">
//                                                     <input
//                                                         type="radio"
//                                                         id={`marital-${status}`}
//                                                         {...register("maritalStatus", { required: "Marital status is required" })}
//                                                         value={status}
//                                                         className="hidden peer"
//                                                     />
//                                                     <label
//                                                         htmlFor={`marital-${status}`}
//                                                         className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
//                                                     peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
//                                                     >
//                                                         <FaHeart className="mr-2 hidden md:block" />
//                                                         {status}
//                                                     </label>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         {errors.maritalStatus && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.maritalStatus.message}</p>
//                                         )}
//                                     </div>

//                                     {/* Religion */}
//                                     <div>
//                                         <label className="block">Religion <span className="text-red-500">*</span></label>
//                                         <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
//                                             {religions.map((religion) => (
//                                                 <div key={religion} className="flex items-center">
//                                                     <input
//                                                         type="radio"
//                                                         id={`religion-${religion}`}
//                                                         {...register("religion", { required: "Religion is required" })}
//                                                         value={religion}
//                                                         className="hidden peer"
//                                                     />
//                                                     <label
//                                                         htmlFor={`religion-${religion}`}
//                                                         className="w-full py-2 px-3 text-center border border-teal-800 rounded-lg cursor-pointer 
//                                                     peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
//                                                     >
//                                                         {religion}
//                                                     </label>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         {errors.religion && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.religion.message}</p>
//                                         )}
//                                     </div>

//                                     {/* Nationality */}
//                                     <div>
//                                         <label className="block">Nationality <span className="text-red-500">*</span></label>
//                                         <div className="grid grid-cols-2 gap-3 mt-2">
//                                             {nationalities.map((nationality) => (
//                                                 <div key={nationality} className="flex items-center">
//                                                     <input
//                                                         type="radio"
//                                                         id={`nationality-${nationality}`}
//                                                         {...register("nationality", { required: "Nationality is required" })}
//                                                         value={nationality}
//                                                         className="hidden peer"
//                                                     />
//                                                     <label
//                                                         htmlFor={`nationality-${nationality}`}
//                                                         className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
//                                                     peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
//                                                     >
//                                                         <FaGlobe className="mr-2 hidden md:block" />
//                                                         {nationality}
//                                                     </label>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         {errors.nationality && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.nationality.message}</p>
//                                         )}
//                                     </div>

//                                     {/* Social Network ID (Optional) */}
//                                     <div>
//                                         <label className="block">Social Network ID (Optional)</label>
//                                         <div className="flex items-center border-b border-teal-800">
//                                             <input
//                                                 type="text"
//                                                 {...register("socialNetworkId")}
//                                                 className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                 placeholder={focusedFields.socialNetworkId ? "" : "e.g., Facebook, Twitter username"}
//                                                 onFocus={() => handleFocus("socialNetworkId")}
//                                                 onBlur={() => handleBlur("socialNetworkId")}
//                                             />
//                                             <FaLink className="text-teal-800" />
//                                         </div>
//                                     </div>
//                                 </div>
//                             )}
//                         </div>

//                         {/* Academic Information Section */}
//                         <div ref={academicInfoRef} className="border border-teal-200 rounded-lg">
//                             <div
//                                 className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
//                                 onClick={() => toggleSection("academicInfo")}
//                             >
//                                 <h3 className="text-lg font-semibold text-teal-800">Academic Information</h3>
//                                 {openSections.academicInfo ? <FaChevronUp /> : <FaChevronDown />}
//                             </div>

//                             {openSections.academicInfo && (
//                                 <div className="p-6 space-y-4">
//                                     {/* Student Level */}
//                                     <div>
//                                         <label className="block">Student Level <span className="text-red-500">*</span></label>
//                                         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
//                                             {studentLevels.map((level) => (
//                                                 <div key={level} className="flex items-center">
//                                                     <input
//                                                         type="radio"
//                                                         id={`level-${level}`}
//                                                         {...register("studentLevel", {
//                                                             required: "Student level is required",
//                                                             onChange: (e) => handleStudentLevelChange(e.target.value)
//                                                         })}
//                                                         value={level}
//                                                         className="hidden peer"
//                                                     />
//                                                     <label
//                                                         htmlFor={`level-${level}`}
//                                                         className="w-full py-2 px-3 flex items-center justify-center border border-teal-800 rounded-lg cursor-pointer 
//                                 peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
//                                                     >
//                                                         {level === "Undergraduate" ? (
//                                                             <FaSchool className="mr-2" />
//                                                         ) : (
//                                                             <FaGraduationCap className="mr-2" />
//                                                         )}
//                                                         {level}
//                                                     </label>
//                                                 </div>
//                                             ))}
//                                         </div>
//                                         {errors.studentLevel && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.studentLevel.message}</p>
//                                         )}
//                                     </div>

//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-10">
//                                         {/* Department Dropdown */}
//                                         {getValues("studentLevel") && (
//                                             <div className="relative">
//                                                 <label className="block">Department <span className="text-red-500">*</span></label>
//                                                 <div
//                                                     onClick={() => setIsDepartmentOpen(!isDepartmentOpen)}
//                                                     className="flex items-center justify-between mt-2 py-2 border-b border-teal-800 cursor-pointer"
//                                                 >
//                                                     <span>{selectedDepartment || "Select Department"}</span>
//                                                     <IoIosArrowDown className={`transition-transform ${isDepartmentOpen ? "transform rotate-180" : ""}`} />
//                                                 </div>
//                                                 {isDepartmentOpen && (
//                                                     <div className="absolute z-10 w-full mt-1 bg-white border border-teal-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
//                                                         {availableDepartments.map((dept) => (
//                                                             <div
//                                                                 key={dept}
//                                                                 onClick={() => handleDepartmentSelect(dept)}
//                                                                 className={`px-4 py-2 hover:bg-teal-800 hover:text-white cursor-pointer ${selectedDepartment === dept ? "bg-teal-800 text-white" : ""
//                                                                     }`}
//                                                             >
//                                                                 {dept}
//                                                             </div>
//                                                         ))}
//                                                     </div>
//                                                 )}
//                                                 {errors.department && (
//                                                     <p className="text-red-500 text-sm mt-1">{errors.department.message}</p>
//                                                 )}
//                                             </div>
//                                         )}

//                                         {/* Semester Dropdown */}
//                                         {availableSemesters.length > 0 && (
//                                             <div className="relative">
//                                                 <label className="block">Semester <span className="text-red-500">*</span></label>
//                                                 <div
//                                                     onClick={() => setIsSemesterOpen(!isSemesterOpen)}
//                                                     className="flex items-center justify-between mt-2 py-2 border-b border-teal-800 cursor-pointer"
//                                                 >
//                                                     <span>{selectedSemester || "Select Semester"}</span>
//                                                     <IoIosArrowDown className={`transition-transform ${isSemesterOpen ? "transform rotate-180" : ""}`} />
//                                                 </div>
//                                                 {isSemesterOpen && (
//                                                     <div className="absolute z-10 w-full mt-1 bg-white border border-teal-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
//                                                         {availableSemesters.map((semester) => (
//                                                             <div
//                                                                 key={semester}
//                                                                 onClick={() => handleSemesterSelect(semester)}
//                                                                 className={`px-4 py-2 hover:bg-teal-800 hover:text-white cursor-pointer ${selectedSemester === semester ? "bg-teal-800 text-white" : ""
//                                                                     }`}
//                                                             >
//                                                                 {semester}
//                                                             </div>
//                                                         ))}
//                                                     </div>
//                                                 )}
//                                                 {errors.semester && (
//                                                     <p className="text-red-500 text-sm mt-1">{errors.semester.message}</p>
//                                                 )}
//                                             </div>
//                                         )}
//                                     </div>
//                                 </div>
//                             )}
//                         </div>

//                         {/* Family Information Section */}
//                         <div ref={familyInfoRef} className="border border-teal-200 rounded-lg overflow-hidden">
//                             <div
//                                 className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
//                                 onClick={() => toggleSection("familyInfo")}
//                             >
//                                 <h3 className="text-lg font-semibold text-teal-800">Family Information</h3>
//                                 {openSections.familyInfo ? <FaChevronUp /> : <FaChevronDown />}
//                             </div>

//                             {openSections.familyInfo && (
//                                 <div className="p-6 space-y-4">
//                                     {/* Father's Information */}
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
//                                         <div>
//                                             <label className="block">Father's Name <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("fathersName", { required: "Father's name is required" })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.fathersName ? "" : "Enter father's name"}
//                                                     onFocus={() => handleFocus("fathersName")}
//                                                     onBlur={() => handleBlur("fathersName")}
//                                                 />
//                                                 <FaUser className="text-teal-800" />
//                                             </div>
//                                             {errors.fathersName && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.fathersName.message}</p>
//                                             )}
//                                         </div>

//                                         <div>
//                                             <label className="block">Mobile Number <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("fathersNumber", {
//                                                         required: "Father's number is required",
//                                                         pattern: {
//                                                             value: /^01[3-9]\d{8}$/,
//                                                             message: "Invalid Bangladeshi mobile number"
//                                                         }
//                                                     })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.fathersNumber ? "" : "01XXXXXXXXX"}
//                                                     onFocus={() => handleFocus("fathersNumber")}
//                                                     onBlur={() => handleBlur("fathersNumber")}
//                                                 />
//                                                 <FaPhone className="text-teal-800" />
//                                             </div>
//                                             {errors.fathersNumber && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.fathersNumber.message}</p>
//                                             )}
//                                         </div>
//                                     </div>

//                                     {/* Mother's Information */}
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
//                                         <div>
//                                             <label className="block">Mother's Name <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("mothersName", { required: "Mother's name is required" })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.mothersName ? "" : "Enter mother's name"}
//                                                     onFocus={() => handleFocus("mothersName")}
//                                                     onBlur={() => handleBlur("mothersName")}
//                                                 />
//                                                 <FaUser className="text-teal-800" />
//                                             </div>
//                                             {errors.mothersName && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.mothersName.message}</p>
//                                             )}
//                                         </div>

//                                         <div>
//                                             <label className="block">Mobile Number <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("mothersNumber", {
//                                                         required: "Mother's number is required",
//                                                         pattern: {
//                                                             value: /^01[3-9]\d{8}$/,
//                                                             message: "Invalid Bangladeshi mobile number"
//                                                         }
//                                                     })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.mothersNumber ? "" : "01XXXXXXXXX"}
//                                                     onFocus={() => handleFocus("mothersNumber")}
//                                                     onBlur={() => handleBlur("mothersNumber")}
//                                                 />
//                                                 <FaPhone className="text-teal-800" />
//                                             </div>
//                                             {errors.mothersNumber && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.mothersNumber.message}</p>
//                                             )}
//                                         </div>
//                                     </div>

//                                     {/* Local Guardian Information */}
//                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
//                                         <div>
//                                             <label className="block">Local Guardian's Name <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("localGuardianName", {
//                                                         required: "Local guardian name is required"
//                                                     })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.localGuardianName ? "" : "Enter guardian's name"}
//                                                     onFocus={() => handleFocus("localGuardianName")}
//                                                     onBlur={() => handleBlur("localGuardianName")}
//                                                 />
//                                                 <FaUser className="text-teal-800" />
//                                             </div>
//                                             {errors.localGuardianName && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.localGuardianName.message}</p>
//                                             )}
//                                         </div>

//                                         <div>
//                                             <label className="block">Mobile Number <span className="text-red-500">*</span></label>
//                                             <div className="flex items-center border-b border-teal-800">
//                                                 <input
//                                                     type="text"
//                                                     {...register("localGuardianNumber", {
//                                                         required: "Local guardian number is required",
//                                                         pattern: {
//                                                             value: /^01[3-9]\d{8}$/,
//                                                             message: "Invalid Bangladeshi mobile number"
//                                                         }
//                                                     })}
//                                                     className="w-full py-2 focus:outline-none bg-transparent 
//              [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
//              [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
//                                                     placeholder={focusedFields.localGuardianNumber ? "" : "01XXXXXXXXX"}
//                                                     onFocus={() => handleFocus("localGuardianNumber")}
//                                                     onBlur={() => handleBlur("localGuardianNumber")}
//                                                 />
//                                                 <FaPhone className="text-teal-800" />
//                                             </div>
//                                             {errors.localGuardianNumber && (
//                                                 <p className="text-red-500 text-sm mt-1">{errors.localGuardianNumber.message}</p>
//                                             )}
//                                         </div>
//                                     </div>
//                                 </div>
//                             )}
//                         </div>

//                         {/* Documents Section */}
//                         <div ref={documentsRef} className="border border-teal-200 rounded-lg overflow-hidden">
//                             <div
//                                 className="flex justify-between items-center p-4 bg-teal-50 cursor-pointer"
//                                 onClick={() => toggleSection("documents")}
//                             >
//                                 <h3 className="text-lg font-semibold text-teal-800">Documents</h3>
//                                 {openSections.documents ? <FaChevronUp /> : <FaChevronDown />}
//                             </div>
                            
//                             {openSections.documents && (
//                                 <div className="p-6">
//                                     {/* NID Image Upload */}
//                                     <div>
//                                         <label className="block mb-2">NID/Birth Certificate Upload <span className="text-red-500">*</span></label>
//                                         <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-teal-800 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
//                                             <div className="flex flex-col items-center justify-center pt-5 pb-6">
//                                                 <FaCloudUploadAlt className="w-8 h-8 mb-3 text-teal-800" />
//                                                 <p className="mb-2 text-sm text-gray-500">
//                                                     {nidImage ? (
//                                                         <span className="font-semibold">{nidImage.name}</span>
//                                                     ) : (
//                                                         <>
//                                                             <span className="font-semibold">Click to upload</span> or drag and drop
//                                                         </>
//                                                     )}
//                                                 </p>
//                                                 <p className="text-xs text-gray-500">JPG, PNG (MAX. 5MB)</p>
//                                             </div>
//                                             <input
//                                                 type="file"
//                                                 id="nidImage"
//                                                 onChange={handleFileChange}
//                                                 className="hidden"
//                                                 accept="image/*,.pdf"
//                                             />
//                                             <input
//                                                 type="hidden"
//                                                 {...register("nidImage", { required: "NID/Birth Certificate is required" })}
//                                             />
//                                         </label>
//                                         {errors.nidImage && (
//                                             <p className="text-red-500 text-sm mt-1">{errors.nidImage.message}</p>
//                                         )}
//                                     </div>
//                                 </div>
//                             )}
//                         </div>

//                         {/* Submit Button */}
//                         <div className="flex justify-center mt-8">
//                             <button
//                                 type="submit"
//                                 disabled={isSubmitting}
//                                 className="bg-teal-800 hover:bg-teal-700 text-white font-bold py-3 px-8 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:opacity-70"
//                             >
//                                 {isSubmitting ? "Submitting..." : "Submit Form"}
//                             </button>
//                         </div>
//                     </form>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default StudentForm;