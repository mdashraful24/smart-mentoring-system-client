import { useContext, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope, FaPhone, FaIdCard } from "react-icons/fa";
import { GiCheckMark } from "react-icons/gi";
import { AuthContext } from "../Providers/AuthProviders";
import { IoIosArrowDown } from "react-icons/io";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import toast from "react-hot-toast";
import { Helmet } from "react-helmet-async";
import passwordRequirementsData from "../data/possibleSequences.json";

// Country code data
const countryCodes = [
  { code: '+88', flag: '🇧🇩' },
  // { code: '+1', flag: '🇺🇸' },
  // { code: '+44', flag: '🇬🇧' },
  // { code: '+91', flag: '🇮🇳' },
  // { code: '+966', flag: '🇸🇦' },
  // { code: '+971', flag: '🇦🇪' },
];

const Register = () => {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [id, setId] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [countryCode, setCountryCode] = useState("+88");
  const [isCountryCodeOpen, setIsCountryCodeOpen] = useState(false);

  // Form validation errors
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [idError, setIdError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [imageError, setImageError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [isFormValid, setIsFormValid] = useState(false);

  // Password requirements state
  const [passwordRequirements, setPasswordRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    specialChar: false,
    hasValue: false,
  });

  // Track password field focus
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Track if password success message was shown
  const [showPasswordSuccess, setShowPasswordSuccess] = useState(false);

  // Role selection state
  const [role, setRole] = useState("");
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

  // Input focus states
  const [inputFocus, setInputFocus] = useState({
    firstName: false,
    lastName: false,
    id: false,
    email: false,
    phone: false,
    password: false,
    confirmPassword: false
  });

  const roleOptions = [
    { value: "student", label: "Student" },
    // { value: "teacher", label: "Teacher" },
  ];

  const [requirementSequence, setRequirementSequence] = useState([]);

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * passwordRequirementsData.sequences.length);
    setRequirementSequence(passwordRequirementsData.sequences[randomIndex]);
  }, []);

  const handleFocus = (field) => {
    setInputFocus(prev => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field) => {
    setInputFocus(prev => ({ ...prev, [field]: false }));
  };

  const shouldShowPlaceholder = (field) => {
    const fieldValue = {
      firstName,
      lastName,
      id,
      email,
      phone,
      password,
      confirmPassword
    }[field];

    return !fieldValue && !inputFocus[field];
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    setPasswordError("");

    const newRequirements = {
      length: value.length >= 7,
      minLength: value.length >= 10,
      uppercase: /[A-Z]/.test(value),
      lowercase: /[a-z]/.test(value),
      number: (value.match(/[0-9]/g) || []).length >= 2,
      specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(value),
      hasValue: value.length > 0,
    };

    setPasswordRequirements(newRequirements);

    // Check if all requirements are met
    const allMet = newRequirements.minLength &&
      newRequirements.lowercase &&
      newRequirements.uppercase &&
      newRequirements.number &&
      newRequirements.specialChar;

    if (allMet && value.length > 0) {
      setShowPasswordSuccess(true);
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowPasswordSuccess(false);
      }, 3000);
    } else {
      setShowPasswordSuccess(false);
    }
  };

  const handlePasswordFocus = () => {
    setIsPasswordFocused(true);
  };

  const handlePasswordBlur = () => {
    setIsPasswordFocused(false);
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check if file is an image
      if (!file.type.startsWith('image/')) {
        setImageError("Please select an image file (JPEG, PNG, etc.)");
        setImageFile(null);
        toast.error("Please select a valid image file (JPEG, PNG, etc.)");
        // Clear the file input
        event.target.value = "";
        return;
      }

      // Check file size (bytes)
      if (file.size > 5 * 1024 * 1024) {
        setImageError("File size must be less than 5MB");
        setImageFile(null);
        toast("File size exceeds 5MB. Please choose a smaller file.",
          {
            duration: 5000,
            position: "top-center"
          }
        )
        // Clear the file input
        event.target.value = "";
      } else {
        setImageFile(file);
        setImageError("");
      }
    }
  };

  // Password relate functions
  const renderCurrentRequirement = () => {
    if (!isPasswordFocused && !passwordRequirements.hasValue) return null;

    const allMet = passwordRequirements.minLength &&
      passwordRequirements.lowercase &&
      passwordRequirements.uppercase &&
      passwordRequirements.number &&
      passwordRequirements.specialChar;

    if (allMet && showPasswordSuccess) {
      return (
        <div className="text-[0.8rem] mt-1 text-green-800 font-medium flex items-center">
          <FaCheck className="mr-1" />
          Password meets all requirements
        </div>
      );
    }

    if (allMet && !showPasswordSuccess) {
      return null;
    }

    if (isPasswordFocused && !passwordRequirements.hasValue) {
      return (
        <div className="text-[0.8rem] mt-1 text-blue-700 font-medium flex items-center">
          {requirementSequence[0]?.message || 'Start typing your password'}
        </div>
      );
    }

    let currentRequirement = null;
    for (const req of requirementSequence) {
      if (!passwordRequirements[req.key]) {
        currentRequirement = req;
        break;
      }
    }

    return (
      <div className="text-[0.8rem] mt-1 text-blue-700 font-medium flex items-center">
        {currentRequirement?.message || ''}
      </div>
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isFormValid) return;
    setLoading(true);

    // Reset errors
    setFirstNameError("");
    setLastNameError("");
    setIdError("");
    setEmailError("");
    setRoleError("");
    setPhoneError("");
    setImageError("");
    setPasswordError("");
    setConfirmPasswordError("");

    try {
      // Validate fields again
      let isValid = true;

      if (!firstName) {
        setFirstNameError("First Name is required.");
        isValid = false;
      }
      if (!id) {
        setIdError("ID is required.");
        isValid = false;
      }
      if (!email) {
        setEmailError("Email is required.");
        isValid = false;
      } else if (!/^[A-Za-z0-9._%+-]+@diu\.edu\.bd$/.test(email)) {
        setEmailError("Only @diu.edu.bd emails are allowed.");
        isValid = false;
      }
      if (!role) {
        setRoleError("Role is required.");
        isValid = false;
      }
      if (!phone) {
        setPhoneError("Phone Number is required.");
        isValid = false;
      } else if (!/^\d+$/.test(phone)) {
        setPhoneError("Phone Number must contain only digits.");
        isValid = false;
      } else if (phone.length < 10 || phone.length > 15) {
        setPhoneError("Phone Number must be between 10-15 digits.");
        isValid = false;
      }
      if (!password) {
        setPasswordError("Password is required.");
        isValid = false;
      }
      if (!confirmPassword) {
        setConfirmPasswordError("Please confirm your password.");
        isValid = false;
      }
      if (password !== confirmPassword) {
        setConfirmPasswordError("Passwords do not match.");
        isValid = false;
      }
      if (password.length < 10) {
        setPasswordError("Password must be at least 10 characters long.");
        isValid = false;
      } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=(.*\d){2})(?=.*[!@#$%^&*(),.?":{}|<>]).{10,}$/.test(password)) {
        setPasswordError(
          "Password must contain: 1 uppercase, 1 lowercase, 2 numbers, 1 special character"
        );
        isValid = false;
      }
      if (!imageFile) {
        setImageError("Profile picture is required.");
        isValid = false;
      }

      if (!isValid) {
        setLoading(false);
        return;
      }

      // Prepare form data to send the file
      const formData = new FormData();
      formData.append('firstName', firstName);
      formData.append('lastName', lastName || '');
      formData.append('id', id);
      formData.append('email', email);
      formData.append('phone', `${countryCode}${phone}`);
      formData.append('role', role);
      formData.append('password', password);
      formData.append('semester', "Fall 2025");
      formData.append('department', "Information and Communication Engineering");

      // Append the image file
      if (imageFile) {
        formData.append('profileImage', imageFile);
      }

      // Call register function from AuthContext with formData
      const result = await register(formData);

      if (result.success) {
        toast.success("Registration successful! You can now login.");
        // Pass the registered user's ID and email to login page
        navigate("/login", {
          state: {
            registeredId: id,
            registeredEmail: email
          }
        });
      } else {
        if (result.error.includes("Email already registered")) {
          setEmailError(result.error);
        }
        toast.error(result.error || "Registration failed");
      }
    } catch (error) {
      console.error("Registration error:", error);
      toast.error("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkFormValidity = () => {
      const basicFieldsValid = firstName && id && role && phone && password && confirmPassword && /^[A-Za-z0-9._%+-]+@diu\.edu\.bd$/.test(email);

      const passwordValid =
        password.length >= 10 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        (password.match(/[0-9]/g) || []).length >= 2 &&
        /[!@#$%^&*(),.?":{}|<>]/.test(password);

      const passwordMatch = password === confirmPassword;

      const phoneValid = phone && /^\d+$/.test(phone) && phone.length >= 10 && phone.length <= 15;

      setIsFormValid(basicFieldsValid && passwordValid && passwordMatch && phoneValid);
    };

    checkFormValidity();
  }, [firstName, id, email, role, phone, password, confirmPassword]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden p-4">
      <Helmet>
        <title>Register | Smart Mentoring System</title>
      </Helmet>

      {/* Decorative blurred circles */}
      <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
      <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

      <div className="w-full max-w-2xl lg:max-w-7xl grid lg:grid-cols-2 gap-5 items-center lg:px-0">
        {/* Left Side */}
        <div className="hidden lg:flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
          <img
            src={diuLogo}
            alt="Daffodil International University"
            className="h-12 md:h-14 drop-shadow"
          />
          <div className="flex flex-col gap-2">
            <h3 className="text-2xl md:text-3xl font-bold">Welcome to SMS</h3>
            <p className="max-w-xs lg:max-w-sm text-lg">Join our <span className="font-medium">Smart Mentoring System (SMS)</span> of students and teachers</p>
          </div>
        </div>

        {/* <div className="hidden lg:flex flex-col justify-center space-y-6 p-8 bg-gradient-to-br from-teal-600 to-teal-800 rounded-2xl text-white shadow-2xl">
          <div className="flex items-center gap-3">
            <img src={diuLogo} alt="DIU Logo" className="h-12 w-12 object-contain bg-white rounded-full p-1" />
            <div>
              <h2 className="text-xl font-bold">DIU</h2>
              <p className="text-xs text-teal-100">Daffodil International University</p>
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl font-bold leading-tight">Welcome to<br />Smart Mentoring System</h1>
            <p className="text-teal-100 leading-relaxed">
              Join our innovative platform connecting students and mentors for academic excellence and professional growth.
            </p>
          </div>

          <div className="space-y-3 pt-4">
            {[
              "Personalized mentorship matching",
              "Real-time progress tracking",
              "Resource sharing & collaboration",
              "24/7 learning support"
            ].map((feature, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm">
                <FaCheckCircle className="text-teal-300 text-xs" />
                <span>{feature}</span>
              </div>
            ))}
          </div>

          <div className="pt-8">
            <div className="flex items-center gap-2 text-sm text-teal-100">
              <FaGraduationCap />
              <span>Already have an account?</span>
              <Link to="/login" className="text-white font-semibold hover:underline flex items-center gap-1">
                Login <FaArrowRight className="text-xs" />
              </Link>
            </div>
          </div>
        </div> */}

        {/* Right Side */}
        <div className="bg-white/90 backdrop-blur-md p-5 md:p-8 rounded-lg frosted-card w-full">
          <div className="lg:hidden flex justify-center">
            <img src={diuLogo} alt="Daffodil International University" className="h-10 drop-shadow mb-4" />
          </div>
          <div className="text-center mb-10">
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 tracking-tight">
              Create a New Account
            </h2>
            <p className="mt-1">
              Join the Daffodil International University mentoring community.
            </p>
            <div className="max-w-sm h-[3px] mx-auto mt-3 bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 md:space-y-7">
            {/* Name Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {/* First Name */}
              <div className="form-control">
                <label htmlFor="firstName" className="block text-sm font-medium">
                  First Name <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-2 py-1.5 focus-within:border-teal-600 transition-colors">
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('firstName') ? 'Enter your first name' : ''}
                    value={firstName}
                    onChange={(e) => {
                      setFirstNameError("");
                      setFirstName(e.target.value);
                    }}
                    onFocus={() => handleFocus('firstName')}
                    onBlur={() => handleBlur('firstName')}
                    autoComplete="given-name"
                  />
                  <FaUser className="ml-3 text-slate-500" />
                </div>
                {firstNameError && (
                  <p className="text-red-500 text-xs mt-1">{firstNameError}</p>
                )}
              </div>

              {/* Last Name - Now Optional */}
              <div className="form-control">
                <label htmlFor="lastName" className="block text-sm font-medium">
                  Last Name (Optional)
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-2 py-1.5 focus-within:border-teal-600 transition-colors">
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('lastName') ? 'Enter your last name' : ''}
                    value={lastName}
                    onChange={(e) => {
                      setLastNameError("");
                      setLastName(e.target.value);
                    }}
                    onFocus={() => handleFocus('lastName')}
                    onBlur={() => handleBlur('lastName')}
                    autoComplete="family-name"
                  />
                  <FaUser className="ml-3 text-gray-500" />
                </div>
                {lastNameError && (
                  <p className="text-red-500 text-xs mt-1">{lastNameError}</p>
                )}
              </div>
            </div>

            {/* ID and Email */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {/* Employee/Student ID */}
              <div className="form-control">
                <label htmlFor="id" className="block text-sm font-medium">
                  Employee/Student ID <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-3 py-1.5 focus-within:border-teal-600 transition-colors">
                  <input
                    id="id"
                    name="id"
                    type="text"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('id') ? 'Enter your ID' : ''}
                    value={id}
                    onChange={(e) => {
                      setIdError("");
                      setId(e.target.value);
                    }}
                    onFocus={() => handleFocus('id')}
                    onBlur={() => handleBlur('id')}
                    autoComplete="username"
                  />
                  <FaIdCard className="ml-3 text-gray-500" />
                </div>
                {idError && (
                  <p className="text-red-500 text-xs mt-1">{idError}</p>
                )}
              </div>

              {/* Email */}
              <div className="form-control">
                <label htmlFor="email" className="block text-sm font-medium">
                  Employee/Student Email <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-2 py-1.5 focus-within:border-teal-600 transition-colors">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('email') ? 'example@diu.edu.bd' : ''}
                    value={email}
                    onChange={(e) => {
                      setEmailError("");
                      setEmail(e.target.value);
                    }}
                    onFocus={() => handleFocus('email')}
                    onBlur={() => handleBlur('email')}
                    autoComplete="email"
                  />
                  <FaEnvelope className="ml-3 text-gray-500" />
                </div>
                {emailError && (
                  <p className="text-red-500 text-xs mt-1">{emailError}</p>
                )}
              </div>
            </div>

            {/* Contact Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {/* Phone Number */}
              <div className="form-control">
                <label htmlFor="phone" className="block text-sm font-medium">
                  Phone Number <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-2 py-1.5 focus-within:border-teal-600 transition-colors">
                  <div className="relative">
                    <div
                      tabIndex={0}
                      className="flex items-center cursor-pointer pr-2"
                      onClick={() => setIsCountryCodeOpen(!isCountryCodeOpen)}
                      aria-label="Select country code"
                      role="button"
                      aria-expanded={isCountryCodeOpen}
                      aria-haspopup="listbox"
                    >
                      <span className="text-gray-700">{countryCode}</span>
                      <IoIosArrowDown className="ml-1 h-5 w-5 text-gray-500" />
                    </div>
                    {/* {isCountryCodeOpen && (
                      <div className="absolute z-10 bottom-full -left-3.5 mb-3 w-60 bg-white border border-teal-600 rounded-md shadow-lg max-h-48 overflow-auto">
                        {countryCodes.map((country) => (
                          <div
                            key={country.code}
                            className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center ${countryCode === country.code ? 'bg-teal-100' : ''}`}
                            onClick={() => {
                              setCountryCode(country.code);
                              setIsCountryCodeOpen(false);
                            }}
                          >
                            <div className="flex items-center">
                              <span className="mr-2">{country.flag}</span>
                              <span>{country.code}</span>
                            </div>
                            {countryCode === country.code && (
                              <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                <GiCheckMark className="h-4 w-4 text-teal-600" />
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )} */}

                    {isCountryCodeOpen && (
                      <div
                        className="absolute z-10 bottom-full -left-3.5 mb-3 bg-white border border-teal-600 rounded-lg customized-shadow max-h-48 overflow-auto"
                        role="listbox"
                        aria-label="Country codes"
                      >
                        {/* Show selected country first */}
                        {countryCodes
                          .filter(country => country.code === countryCode)
                          .map((country) => (
                            <div
                              key={country.code}
                              className="p-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center gap-3 bg-teal-100"
                              onClick={() => {
                                setCountryCode(country.code);
                                setIsCountryCodeOpen(false);
                              }}
                              role="option"
                              aria-selected="true"
                            >
                              <div className="flex items-center text-sm">
                                <span className="mr-1">{country.flag}</span>
                                <span>{country.code}</span>
                              </div>
                              <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                                <GiCheckMark className="h-3 w-3 text-teal-600" />
                              </span>
                            </div>
                          ))}
                        {/* Show other countries */}
                        {countryCodes
                          .filter(country => country.code !== countryCode)
                          .map((country) => (
                            <div
                              key={country.code}
                              className="p-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center"
                              onClick={() => {
                                setCountryCode(country.code);
                                setIsCountryCodeOpen(false);
                              }}
                              role="option"
                              aria-selected="false"
                            >
                              <div className="flex items-center text-sm">
                                <span className="mr-1">{country.flag}</span>
                                <span>{country.code}</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('phone') ? '01XXXXXXXXX' : ''}
                    value={phone}
                    onChange={(e) => {
                      setPhoneError("");
                      setPhone(e.target.value);
                    }}
                    onFocus={() => handleFocus('phone')}
                    onBlur={() => handleBlur('phone')}
                    autoComplete="tel"
                  />
                  <FaPhone className="ml-3 h-5 w-5 text-gray-500" />
                </div>
                {phoneError && (
                  <p className="text-red-500 text-xs mt-1">{phoneError}</p>
                )}
              </div>

              {/* Select Role */}
              <div className="form-control">
                <label htmlFor="role" className="block text-sm font-medium">
                  Role <span className="text-red-600">*</span>
                </label>

                {/* Hidden select for proper form submission and accessibility */}
                <select
                  id="role"
                  name="role"
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value);
                    setRoleError("");
                  }}
                  className="sr-only" // Visually hidden but accessible
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <option value="">Select Role</option>
                  {roleOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                {/* Custom dropdown for visual representation */}
                <div className="relative">
                  <div
                    tabIndex={0}
                    onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setIsRoleDropdownOpen(!isRoleDropdownOpen);
                      }
                    }}
                    className="flex items-center justify-between border-b-2 border-gray-400 rounded-lg px-2 py-1.5 cursor-pointer focus:border-teal-600 transition-colors"
                    role="combobox"
                    aria-expanded={isRoleDropdownOpen}
                    aria-haspopup="listbox"
                    aria-labelledby="role-label"
                    aria-controls="role-listbox"
                  >
                    <span className="capitalize">{role || "Select Role"}</span>
                    <IoIosArrowDown className={`transition-transform duration-200 h-5 w-5 text-gray-500 ${isRoleDropdownOpen ? 'transform rotate-180' : ''}`} />
                  </div>

                  {isRoleDropdownOpen && (
                    <ul
                      id="role-listbox"
                      className="absolute z-10 bottom-full w-full mb-1 bg-white border border-teal-600 rounded-lg customized-shadow max-h-60 overflow-y-auto"
                      role="listbox"
                      aria-labelledby="role-label"
                    >
                      {roleOptions.map((option) => (
                        <li
                          key={option.value}
                          onClick={() => {
                            setRole(option.value);
                            setIsRoleDropdownOpen(false);
                            setRoleError("");
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setRole(option.value);
                              setIsRoleDropdownOpen(false);
                              setRoleError("");
                            }
                          }}
                          className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center ${role === option.value ? 'bg-teal-100' : ''}`}
                          role="option"
                          aria-selected={role === option.value}
                          tabIndex={0}
                        >
                          <span className="capitalize">{option.label}</span>
                          {role === option.value && (
                            <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
                              <GiCheckMark className="h-4 w-4 text-teal-600" />
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {roleError && (
                  <p className="text-red-500 text-xs mt-1">{roleError}</p>
                )}
              </div>
            </div>

            {/* Profile Picture */}
            <div className="form-control">
              <label htmlFor="profileImage" className="block text-sm font-medium mb-1">
                Profile Picture <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center">
                <label htmlFor="profileImage" className="flex flex-col items-center w-full px-4 py-2 border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:border-teal-500 hover:bg-teal-50 transition-colors focus-within:border-teal-600">
                  {/* <div className="flex flex-col items-center justify-center">
                    <p className="text-sm text-center">
                      <span className="font-medium text-teal-800">Click to upload</span>
                    </p>
                    <p className="text-sm mt-1">
                      {imageFile ? imageFile.name : 'PNG, JPG up to 5MB'}
                    </p>
                  </div> */}

                  {!imageFile && (
                    <>
                      <p className="text-xs text-teal-800 text-center font-semibold">
                        Click to upload
                      </p>
                      <p className="text-xs pt-0.5">
                        PNG, JPG up to 5MB
                      </p>
                    </>
                  )}

                  {imageFile && (
                    <p className="text-sm max-w-[13rem] md:max-w-md truncate text-center">
                      {imageFile.name}
                    </p>
                  )}

                  <input
                    id="profileImage"
                    name="profileImage"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    aria-label="Profile picture upload"
                  />
                </label>
              </div>
              {imageError && (
                <p className="text-xs text-red-500 mt-1">{imageError}</p>
              )}
            </div>

            {/* Password Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {/* Password */}
              <div className="form-control">
                <label htmlFor="password" className="block text-sm font-medium">
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-2 py-1.5 focus-within:border-teal-600 transition-colors">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('password') ? 'Enter a strong password' : ''}
                    value={password}
                    onChange={handlePasswordChange}
                    onFocus={() => {
                      handleFocus('password');
                      handlePasswordFocus();
                    }}
                    onBlur={() => {
                      handleBlur('password');
                      handlePasswordBlur();
                    }}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="ml-3 focus:outline-none text-gray-500 hover:text-gray-600"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                <span>
                  {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}
                </span>
                {passwordError && (
                  <p className="text-xs text-red-500 mt-1">{passwordError}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="form-control">
                <label htmlFor="confirmPassword" className="block text-sm font-medium">
                  Confirm Password <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-b-2 border-gray-400 rounded-lg px-2 py-1.5 focus-within:border-teal-600 transition-colors">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('confirmPassword') ? 'Re-enter your password' : ''}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPasswordError("");
                      setConfirmPassword(e.target.value);
                    }}
                    onFocus={() => handleFocus('confirmPassword')}
                    onBlur={() => handleBlur('confirmPassword')}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="ml-3 focus:outline-none text-gray-500 hover:text-gray-600"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {confirmPassword && (
                  <p className={`text-[0.8rem] mt-1 flex items-center gap-1 ${password === confirmPassword ? 'text-green-700' : 'text-red-500'}`}>
                    {password === confirmPassword ? (
                      <>
                        <FaCheck className="h-3 w-3" />
                        Passwords match
                      </>
                    ) : (
                      <>
                        <span>✗</span>
                        Passwords do not match
                      </>
                    )}
                  </p>
                )}
                {confirmPasswordError && (
                  <p className="text-red-500 text-xs mt-1">{confirmPasswordError}</p>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={!isFormValid || loading}
                className={`w-full font-semibold py-2 rounded transition-colors flex justify-center items-center gap-2
                  ${isFormValid ?
                    "text-white bg-gradient-to-b from-teal-900 to-gray-950 cursor-pointer" :
                    "text-gray-400 bg-gray-200 cursor-none"
                  }`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  "Register Now"
                )}
              </button>
            </div>
          </form>

          {/* Login Link */}
          <p className="text-center text-sm md:text-base font-medium mt-4">
            Already have an account?{" "}
            <Link to="/login" className="text-red-600 hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;








// Final
// import { useContext, useState, useEffect } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope, FaPhone, FaIdCard } from "react-icons/fa";
// import { GiCheckMark } from "react-icons/gi";
// import { AuthContext } from "../Providers/AuthProviders";
// import { IoIosArrowDown } from "react-icons/io";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
// import toast from "react-hot-toast";
// import { Helmet } from "react-helmet-async";
// import passwordRequirementsData from "../data/possibleSequences.json";

// // Country code data
// const countryCodes = [
//   { code: '+88', flag: '🇧🇩' },
//   // { code: '+1', flag: '🇺🇸' },
//   // { code: '+44', flag: '🇬🇧' },
//   // { code: '+91', flag: '🇮🇳' },
//   // { code: '+966', flag: '🇸🇦' },
//   // { code: '+971', flag: '🇦🇪' },
// ];

// const Register = () => {
//   const { register } = useContext(AuthContext);
//   const navigate = useNavigate();
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [imageFile, setImageFile] = useState(null);
//   const [firstName, setFirstName] = useState("");
//   const [lastName, setLastName] = useState("");
//   const [id, setId] = useState("");
//   const [email, setEmail] = useState("");
//   const [phone, setPhone] = useState("");
//   const [password, setPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");
//   const [countryCode, setCountryCode] = useState("+88");
//   const [isCountryCodeOpen, setIsCountryCodeOpen] = useState(false);

//   // Form validation errors
//   const [firstNameError, setFirstNameError] = useState("");
//   const [lastNameError, setLastNameError] = useState("");
//   const [idError, setIdError] = useState("");
//   const [emailError, setEmailError] = useState("");
//   const [roleError, setRoleError] = useState("");
//   const [phoneError, setPhoneError] = useState("");
//   const [imageError, setImageError] = useState("");
//   const [passwordError, setPasswordError] = useState("");
//   const [confirmPasswordError, setConfirmPasswordError] = useState("");
//   const [isFormValid, setIsFormValid] = useState(false);

//   // Password requirements state
//   const [passwordRequirements, setPasswordRequirements] = useState({
//     length: false,
//     uppercase: false,
//     lowercase: false,
//     number: false,
//     specialChar: false,
//     hasValue: false,
//   });

//   // Track password field focus
//   const [isPasswordFocused, setIsPasswordFocused] = useState(false);

//   // Role selection state
//   const [role, setRole] = useState("");
//   const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

//   // Input focus states
//   const [inputFocus, setInputFocus] = useState({
//     firstName: false,
//     lastName: false,
//     id: false,
//     email: false,
//     phone: false,
//     password: false,
//     confirmPassword: false
//   });

//   const roleOptions = [
//     { value: "student", label: "Student" },
//     // { value: "teacher", label: "Teacher" },
//   ];

//   const [requirementSequence, setRequirementSequence] = useState([]);

//   useEffect(() => {
//     const randomIndex = Math.floor(Math.random() * passwordRequirementsData.sequences.length);
//     setRequirementSequence(passwordRequirementsData.sequences[randomIndex]);
//   }, []);

//   const handleFocus = (field) => {
//     setInputFocus(prev => ({ ...prev, [field]: true }));
//   };

//   const handleBlur = (field) => {
//     setInputFocus(prev => ({ ...prev, [field]: false }));
//   };

//   const shouldShowPlaceholder = (field) => {
//     const fieldValue = {
//       firstName,
//       lastName,
//       id,
//       email,
//       phone,
//       password,
//       confirmPassword
//     }[field];

//     return !fieldValue && !inputFocus[field];
//   };

//   const handlePasswordChange = (e) => {
//     const value = e.target.value;
//     setPassword(value);
//     setPasswordError("");

//     const newRequirements = {
//       length: value.length >= 7,
//       minLength: value.length >= 12,
//       uppercase: /[A-Z]/.test(value),
//       lowercase: /[a-z]/.test(value),
//       number: (value.match(/[0-9]/g) || []).length >= 2,
//       specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(value),
//       hasValue: value.length > 0,
//     };

//     setPasswordRequirements(newRequirements);
//   };

//   const handlePasswordFocus = () => {
//     setIsPasswordFocused(true);
//   };

//   const handlePasswordBlur = () => {
//     setIsPasswordFocused(false);
//   };

//   const handleImageUpload = (event) => {
//     const file = event.target.files[0];
//     if (file) {
//       // Check if file is an image
//       if (!file.type.startsWith('image/')) {
//         setImageError("Please select an image file (JPEG, PNG, etc.)");
//         setImageFile(null);
//         toast.error("Please select a valid image file (JPEG, PNG, etc.)");
//         // Clear the file input
//         event.target.value = "";
//         return;
//       }

//       // Check file size (bytes)
//       if (file.size > 5 * 1024 * 1024) {
//         setImageError("File size must be less than 5MB");
//         setImageFile(null);
//         toast("File size exceeds 5MB. Please choose a smaller file.",
//           {
//             duration: 5000,
//             position: "top-center"
//           }
//         )
//         // Clear the file input
//         event.target.value = "";
//       } else {
//         setImageFile(file);
//         setImageError("");
//       }
//     }
//   };

//   // Password relate functions
//   const renderCurrentRequirement = () => {
//     if (!isPasswordFocused && !passwordRequirements.hasValue) return null;

//     const allMet = passwordRequirements.minLength &&
//       passwordRequirements.lowercase &&
//       passwordRequirements.uppercase &&
//       passwordRequirements.number &&
//       passwordRequirements.specialChar;

//     if (allMet) {
//       return (
//         <div className="mt-2 text-sm text-green-700 font-medium flex items-center">
//           <FaCheck className="mr-1" />
//           Password meets all requirements
//         </div>
//       );
//     }

//     if (isPasswordFocused && !passwordRequirements.hasValue) {
//       return (
//         <div className="mt-2 text-sm text-blue-700 font-medium flex items-center">
//           {requirementSequence[0]?.message || 'Start typing your password'}
//         </div>
//       );
//     }

//     let currentRequirement = null;
//     for (const req of requirementSequence) {
//       if (!passwordRequirements[req.key]) {
//         currentRequirement = req;
//         break;
//       }
//     }

//     return (
//       <div className="mt-2 text-sm text-blue-700 font-medium flex items-center">
//         {currentRequirement?.message || ''}
//       </div>
//     );
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     if (!isFormValid) return;
//     setLoading(true);

//     // Reset errors
//     setFirstNameError("");
//     setLastNameError("");
//     setIdError("");
//     setEmailError("");
//     setRoleError("");
//     setPhoneError("");
//     setImageError("");
//     setPasswordError("");
//     setConfirmPasswordError("");

//     try {
//       // Validate fields again
//       let isValid = true;

//       if (!firstName) {
//         setFirstNameError("First Name is required.");
//         isValid = false;
//       }
//       if (!id) {
//         setIdError("ID is required.");
//         isValid = false;
//       }
//       if (!email) {
//         setEmailError("Email is required.");
//         isValid = false;
//       } else if (!/^[A-Za-z0-9._%+-]+@diu\.edu\.bd$/.test(email)) {
//         setEmailError("Only @diu.edu.bd emails are allowed.");
//         isValid = false;
//       }
//       if (!role) {
//         setRoleError("Role is required.");
//         isValid = false;
//       }
//       if (!phone) {
//         setPhoneError("Phone Number is required.");
//         isValid = false;
//       } else if (!/^\d+$/.test(phone)) {
//         setPhoneError("Phone Number must contain only digits.");
//         isValid = false;
//       } else if (phone.length < 10 || phone.length > 15) {
//         setPhoneError("Phone Number must be between 10-15 digits.");
//         isValid = false;
//       }
//       if (!password) {
//         setPasswordError("Password is required.");
//         isValid = false;
//       }
//       if (!confirmPassword) {
//         setConfirmPasswordError("Please confirm your password.");
//         isValid = false;
//       }
//       if (password !== confirmPassword) {
//         setConfirmPasswordError("Passwords do not match.");
//         isValid = false;
//       }
//       if (password.length < 12) {
//         setPasswordError("Password must be at least 12 characters long.");
//         isValid = false;
//       } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=(.*\d){2})(?=.*[!@#$%^&*(),.?":{}|<>]).{12,}$/.test(password)) {
//         setPasswordError(
//           "Password must contain: 1 uppercase, 1 lowercase, 2 numbers, 1 special character"
//         );
//         isValid = false;
//       }
//       if (!imageFile) {
//         setImageError("Profile picture is required.");
//         isValid = false;
//       }

//       if (!isValid) {
//         setLoading(false);
//         return;
//       }

//       // Prepare form data to send the file
//       const formData = new FormData();
//       formData.append('firstName', firstName);
//       formData.append('lastName', lastName || '');
//       formData.append('id', id);
//       formData.append('email', email);
//       formData.append('phone', `${countryCode}${phone}`);
//       formData.append('role', role);
//       formData.append('password', password);
//       formData.append('semester', "Fall 2025");
//       formData.append('department', "Information and Communication Engineering");

//       // Append the image file
//       if (imageFile) {
//         formData.append('profileImage', imageFile);
//       }

//       // Call register function from AuthContext with formData
//       const result = await register(formData);

//       if (result.success) {
//         toast.success("Registration successful! You can now login.");
//         navigate("/login");
//       } else {
//         if (result.error.includes("Email already registered")) {
//           setEmailError(result.error);
//         }
//         toast.error(result.error || "Registration failed");
//       }
//     } catch (error) {
//       console.error("Registration error:", error);
//       toast.error("Registration failed. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     const checkFormValidity = () => {
//       const basicFieldsValid = firstName && id && role && phone && password && confirmPassword && /^[A-Za-z0-9._%+-]+@diu\.edu\.bd$/.test(email);

//       const passwordValid =
//         password.length >= 12 &&
//         /[A-Z]/.test(password) &&
//         /[a-z]/.test(password) &&
//         (password.match(/[0-9]/g) || []).length >= 2 &&
//         /[!@#$%^&*(),.?":{}|<>]/.test(password);

//       const passwordMatch = password === confirmPassword;

//       const phoneValid = phone && /^\d+$/.test(phone) && phone.length >= 10 && phone.length <= 15;

//       setIsFormValid(basicFieldsValid && passwordValid && passwordMatch && phoneValid);
//     };

//     checkFormValidity();
//   }, [firstName, id, email, role, phone, password, confirmPassword]);

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden p-4">
//       <Helmet>
//         <title>Register | Smart Mentoring System</title>
//       </Helmet>

//       {/* Decorative blurred circles */}
//       <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//       <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//       <div className="w-full max-w-7xl grid lg:grid-cols-2 gap-5 items-center lg:px-0">
//         {/* Left Side */}
//         <div className="hidden lg:block">
//           <img src={diuLogo} alt="Daffodil International University" className="h-12 md:h-14 drop-shadow mb-4" />
//           <h3 className="text-2xl md:text-3xl font-bold mb-4">Welcome to SMS</h3>
//           <p className="max-w-xs lg:max-w-sm">Join our <span className="font-medium">Smart Mentoring System (SMS)</span> of students and teachers</p>
//         </div>

//         {/* Right Side */}
//         <div className="bg-white/90 backdrop-blur-md p-5 md:p-8 rounded-lg frosted-card w-full">
//           <div className="lg:hidden flex justify-center">
//             <img src={diuLogo} alt="Daffodil International University" className="h-10 drop-shadow mb-4" />
//           </div>
//           <div className="text-center mb-6">
//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-1.5">Create a New Account</h2>
//             <div className="h-[2px] max-w-xs mx-auto bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />
//           </div>

//           <form onSubmit={handleSubmit} className="space-y-4">
//             {/* Name Section */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* First Name */}
//               <div className="form-control">
//                 <label htmlFor="firstName" className="block text-sm font-medium mb-1">
//                   First Name <span className="text-red-600">*</span>
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <input
//                     id="firstName"
//                     name="firstName"
//                     type="text"
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('firstName') ? 'Enter your first name' : ''}
//                     value={firstName}
//                     onChange={(e) => {
//                       setFirstNameError("");
//                       setFirstName(e.target.value);
//                     }}
//                     onFocus={() => handleFocus('firstName')}
//                     onBlur={() => handleBlur('firstName')}
//                   />
//                   <FaUser className="ml-3 text-slate-500" />
//                 </div>
//                 {firstNameError && (
//                   <p className="text-red-500 text-xs mt-1">{firstNameError}</p>
//                 )}
//               </div>

//               {/* Last Name - Now Optional */}
//               <div className="form-control">
//                 <label htmlFor="lastName" className="block text-sm font-medium mb-1">
//                   Last Name (Optional)
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <input
//                     id="lastName"
//                     name="lastName"
//                     type="text"
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('lastName') ? 'Enter your last name (optional)' : ''}
//                     value={lastName}
//                     onChange={(e) => {
//                       setLastNameError("");
//                       setLastName(e.target.value);
//                     }}
//                     onFocus={() => handleFocus('lastName')}
//                     onBlur={() => handleBlur('lastName')}
//                   />
//                   <FaUser className="ml-3 text-gray-500" />
//                 </div>
//                 {lastNameError && (
//                   <p className="text-red-500 text-xs mt-1">{lastNameError}</p>
//                 )}
//               </div>
//             </div>

//             {/* ID and Email */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* Employee/Student ID */}
//               <div className="form-control">
//                 <label htmlFor="id" className="block text-sm font-medium mb-1">
//                   Employee/Student ID <span className="text-red-600">*</span>
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <input
//                     id="id"
//                     name="id"
//                     type="text"
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('id') ? 'Employee/Student ID' : ''}
//                     value={id}
//                     onChange={(e) => {
//                       setIdError("");
//                       setId(e.target.value);
//                     }}
//                     onFocus={() => handleFocus('id')}
//                     onBlur={() => handleBlur('id')}
//                   />
//                   <FaIdCard className="ml-3 text-gray-500" />
//                 </div>
//                 {idError && (
//                   <p className="text-red-500 text-xs mt-1">{idError}</p>
//                 )}
//               </div>

//               {/* Email */}
//               <div className="form-control">
//                 <label htmlFor="email" className="block text-sm font-medium mb-1">
//                   Employee/Student Email <span className="text-red-600">*</span>
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <input
//                     id="email"
//                     name="email"
//                     type="email"
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('email') ? 'name@diu.edu.bd' : ''}
//                     value={email}
//                     onChange={(e) => {
//                       setEmailError("");
//                       setEmail(e.target.value);
//                     }}
//                     onFocus={() => handleFocus('email')}
//                     onBlur={() => handleBlur('email')}
//                   />
//                   <FaEnvelope className="ml-3 text-gray-500" />
//                 </div>
//                 {emailError && (
//                   <p className="text-red-500 text-xs mt-1">{emailError}</p>
//                 )}
//               </div>
//             </div>

//             {/* Contact Information */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* Phone Number */}
//               <div className="form-control">
//                 <label htmlFor="phone" className="block text-sm font-medium mb-1">
//                   Phone Number <span className="text-red-600">*</span>
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <div className="relative">
//                     <div
//                       tabIndex={0}
//                       className="flex items-center cursor-pointer pr-2"
//                       onClick={() => setIsCountryCodeOpen(!isCountryCodeOpen)}
//                     >
//                       <span className="text-gray-700">{countryCode}</span>
//                       <IoIosArrowDown className="ml-1 h-5 w-5 text-gray-500" />
//                     </div>
//                     {/* {isCountryCodeOpen && (
//                       <div className="absolute z-10 bottom-full -left-3.5 mb-3 w-60 bg-white border border-teal-600 rounded-md shadow-lg max-h-48 overflow-auto">
//                         {countryCodes.map((country) => (
//                           <div
//                             key={country.code}
//                             className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center ${countryCode === country.code ? 'bg-teal-100' : ''}`}
//                             onClick={() => {
//                               setCountryCode(country.code);
//                               setIsCountryCodeOpen(false);
//                             }}
//                           >
//                             <div className="flex items-center">
//                               <span className="mr-2">{country.flag}</span>
//                               <span>{country.code}</span>
//                             </div>
//                             {countryCode === country.code && (
//                               <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                 <GiCheckMark className="h-4 w-4 text-teal-600" />
//                               </span>
//                             )}
//                           </div>
//                         ))}
//                       </div>
//                     )} */}

//                     {isCountryCodeOpen && (
//                       <div className="absolute z-10 bottom-full -left-3.5 mb-3 bg-white border border-teal-600 rounded-lg customized-shadow max-h-48 overflow-auto">
//                         {/* Show selected country first */}
//                         {countryCodes
//                           .filter(country => country.code === countryCode)
//                           .map((country) => (
//                             <div
//                               key={country.code}
//                               className="p-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center gap-3 bg-teal-100"
//                               onClick={() => {
//                                 setCountryCode(country.code);
//                                 setIsCountryCodeOpen(false);
//                               }}
//                             >
//                               <div className="flex items-center text-sm">
//                                 <span className="mr-1">{country.flag}</span>
//                                 <span>{country.code}</span>
//                               </div>
//                               <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                                 <GiCheckMark className="h-3 w-3 text-teal-600" />
//                               </span>
//                             </div>
//                           ))}
//                         {/* Show other countries */}
//                         {countryCodes
//                           .filter(country => country.code !== countryCode)
//                           .map((country) => (
//                             <div
//                               key={country.code}
//                               className="p-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center"
//                               onClick={() => {
//                                 setCountryCode(country.code);
//                                 setIsCountryCodeOpen(false);
//                               }}
//                             >
//                               <div className="flex items-center text-sm">
//                                 <span className="mr-1">{country.flag}</span>
//                                 <span>{country.code}</span>
//                               </div>
//                             </div>
//                           ))}
//                       </div>
//                     )}
//                   </div>
//                   <input
//                     id="phone"
//                     name="phone"
//                     type="tel"
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('phone') ? '01XXXXXXXXX' : ''}
//                     value={phone}
//                     onChange={(e) => {
//                       setPhoneError("");
//                       setPhone(e.target.value);
//                     }}
//                     onFocus={() => handleFocus('phone')}
//                     onBlur={() => handleBlur('phone')}
//                   />
//                   <FaPhone className="ml-3 h-5 w-5 text-gray-500" />
//                 </div>
//                 {phoneError && (
//                   <p className="text-red-500 text-xs mt-1">{phoneError}</p>
//                 )}
//               </div>

//               {/* Select Role */}
//               <div className="form-control">
//                 <label htmlFor="role" className="block text-sm font-medium mb-1">
//                   Role <span className="text-red-600">*</span>
//                 </label>
//                 <div className="relative">
//                   <div
//                     id="role"
//                     tabIndex={0}
//                     onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
//                     className="flex items-center justify-between border-2 border-gray-400 rounded-lg px-3 py-2 cursor-pointer focus:border-teal-600 transition-colors"
//                   >
//                     <span className="capitalize">{role || "Select Role"}</span>
//                     <IoIosArrowDown className={`transition-transform duration-200 h-5 w-5 text-gray-500 ${isRoleDropdownOpen ? 'transform rotate-180' : ''}`} />
//                   </div>
//                   {/* {isRoleDropdownOpen && (
//                     <ul className="absolute z-10 bottom-full w-full mb-1 bg-white border border-teal-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
//                       {roleOptions.map((option) => (
//                         <li
//                           key={option.value}
//                           onClick={() => {
//                             setRole(option.value);
//                             setIsRoleDropdownOpen(false);
//                             setRoleError("");
//                           }}
//                           className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center ${role === option.value ? 'bg-teal-100' : ''
//                             }`}
//                         >
//                           <span className="capitalize">{option.label}</span>
//                           {role === option.value && (
//                             <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                               <GiCheckMark className="h-4 w-4 text-teal-600" />
//                             </span>
//                           )}
//                         </li>
//                       ))}
//                     </ul>
//                   )} */}

//                   {isRoleDropdownOpen && (
//                     <ul className="absolute z-10 bottom-full w-full mb-1 bg-white border border-teal-600  rounded-lg customized-shadow max-h-60 overflow-y-auto">
//                       {/* Show selected role first */}
//                       {roleOptions
//                         .filter(option => option.value === role)
//                         .map((option) => (
//                           <li
//                             key={option.value}
//                             onClick={() => {
//                               setRole(option.value);
//                               setIsRoleDropdownOpen(false);
//                               setRoleError("");
//                             }}
//                             className="px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center bg-teal-100"
//                           >
//                             <span className="capitalize">{option.label}</span>
//                             <span className="bg-gradient-to-r from-teal-100/80 to-teal-300/80 p-1 rounded-full shadow-[0_2px_4px_1px_rgba(0,0,0,0.2)]">
//                               <GiCheckMark className="h-4 w-4 text-teal-600" />
//                             </span>
//                           </li>
//                         ))}
//                       {/* Show other roles */}
//                       {roleOptions
//                         .filter(option => option.value !== role)
//                         .map((option) => (
//                           <li
//                             key={option.value}
//                             onClick={() => {
//                               setRole(option.value);
//                               setIsRoleDropdownOpen(false);
//                               setRoleError("");
//                             }}
//                             className="px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center"
//                           >
//                             <span className="capitalize">{option.label}</span>
//                           </li>
//                         ))}
//                     </ul>
//                   )}
//                 </div>
//                 {roleError && (
//                   <p className="text-red-500 text-xs mt-1">{roleError}</p>
//                 )}
//               </div>
//             </div>

//             {/* Profile Picture */}
//             <div className="form-control">
//               <label htmlFor="profileImage" className="block text-sm font-medium mb-1">
//                 Profile Picture <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center">
//                 <label htmlFor="profileImage" className="flex flex-col items-center w-full px-4 py-1 border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:border-teal-500 hover:bg-teal-50 transition-colors focus-within:border-teal-600">
//                   {/* <div className="flex flex-col items-center justify-center">
//                     <p className="text-sm text-center">
//                       <span className="font-medium text-teal-800">Click to upload</span>
//                     </p>
//                     <p className="text-sm mt-1">
//                       {imageFile ? imageFile.name : 'PNG, JPG up to 5MB'}
//                     </p>
//                   </div> */}

//                   {!imageFile && (
//                     <>
//                       <p className="text-xs text-teal-800 text-center font-semibold">
//                         Click to upload
//                       </p>
//                       <p className="text-xs pt-0.5">
//                         PNG, JPG up to 5MB
//                       </p>
//                     </>
//                   )}

//                   {imageFile && (
//                     <p className="text-sm max-w-[13rem] md:max-w-md truncate text-center">
//                       {imageFile.name}
//                     </p>
//                   )}

//                   <input
//                     id="profileImage"
//                     type="file"
//                     accept="image/*"
//                     onChange={handleImageUpload}
//                     className="hidden"
//                   />
//                 </label>
//               </div>
//               {imageError && (
//                 <p className="text-xs text-red-500 mt-1">{imageError}</p>
//               )}
//             </div>

//             {/* Password Section */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* Password */}
//               <div className="form-control">
//                 <label htmlFor="password" className="block text-sm font-medium mb-1">
//                   Password <span className="text-red-600">*</span>
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <input
//                     id="password"
//                     name="password"
//                     type={showPassword ? "text" : "password"}
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('password') ? 'Enter a strong password' : ''}
//                     value={password}
//                     onChange={handlePasswordChange}
//                     onFocus={() => {
//                       handleFocus('password');
//                       handlePasswordFocus();
//                     }}
//                     onBlur={() => {
//                       handleBlur('password');
//                       handlePasswordBlur();
//                     }}
//                   />
//                   <button
//                     type="button"
//                     className="ml-3 focus:outline-none text-gray-500 hover:text-gray-600"
//                     onClick={() => setShowPassword(!showPassword)}
//                     aria-label={showPassword ? "Hide password" : "Show password"}
//                   >
//                     {showPassword ? <FaEyeSlash /> : <FaEye />}
//                   </button>
//                 </div>
//                 <span className="italic">
//                   {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}
//                 </span>
//                 {passwordError && (
//                   <p className="text-xs text-red-500 mt-1">{passwordError}</p>
//                 )}
//               </div>

//               {/* Confirm Password */}
//               <div className="form-control">
//                 <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1">
//                   Confirm Password <span className="text-red-600">*</span>
//                 </label>
//                 <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
//                   <input
//                     id="confirmPassword"
//                     name="confirmPassword"
//                     type={showConfirmPassword ? "text" : "password"}
//                     className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
//                     placeholder={shouldShowPlaceholder('confirmPassword') ? 'Re-enter your password' : ''}
//                     value={confirmPassword}
//                     onChange={(e) => {
//                       setConfirmPasswordError("");
//                       setConfirmPassword(e.target.value);
//                     }}
//                     onFocus={() => handleFocus('confirmPassword')}
//                     onBlur={() => handleBlur('confirmPassword')}
//                   />
//                   <button
//                     type="button"
//                     className="ml-3 focus:outline-none text-gray-500 hover:text-gray-600"
//                     onClick={() => setShowConfirmPassword(!showConfirmPassword)}
//                     aria-label={showConfirmPassword ? "Hide password" : "Show password"}
//                   >
//                     {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
//                   </button>
//                 </div>
//                 {confirmPasswordError && (
//                   <p className="text-red-500 text-xs mt-1">{confirmPasswordError}</p>
//                 )}
//               </div>
//             </div>

//             {/* Submit Button */}
//             <div className="pt-2">
//               <button
//                 type="submit"
//                 disabled={!isFormValid || loading}
//                 className={`w-full font-semibold py-2 rounded transition-colors flex justify-center items-center gap-2
//                   ${isFormValid ?
//                     "text-white bg-gradient-to-b from-teal-900 to-gray-950 cursor-pointer" :
//                     "text-gray-400 bg-gray-200 cursor-none"
//                   }`}
//               >
//                 {loading ? (
//                   <>
//                     <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                       <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                       <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                     </svg>
//                     Processing...
//                   </>
//                 ) : (
//                   "Register Now"
//                 )}
//               </button>
//             </div>
//           </form>

//           {/* Login Link */}
//           <p className="text-center text-sm md:text-base font-medium mt-4">
//             Already have an account?{" "}
//             <Link to="/login" className="text-red-600 hover:underline">
//               Login
//             </Link>
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Register;