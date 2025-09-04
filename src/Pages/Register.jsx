import { useContext, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope, FaPhone, FaIdCard } from "react-icons/fa";
import { GiCheckMark } from "react-icons/gi";
import { AuthContext } from "../Providers/AuthProviders";
import { IoIosArrowDown } from "react-icons/io";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import toast from "react-hot-toast";
import { Helmet } from "react-helmet-async";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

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
  const [countryCode, setCountryCode] = useState('+88');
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
    // { value: "teacher", label: "Teacher" },
    { value: "student", label: "Student" },
    // { value: "admin", label: "Admin" },
  ];

  // Password requirement sequences
  const possibleSequences = [
    [
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'minLength', message: 'At least more 7 characters' }
    ],
    [
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'minLength', message: 'At least more 7 characters' }
    ],
    [
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'minLength', message: 'At least more 7 characters' }
    ],

    // New unique sequences
    [
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' }
    ],
    [
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'lowercase', message: 'At least one lowercase' }
    ],
    [
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'number', message: 'At least two numbers' }
    ],
    [
      { key: 'number', message: 'At least two numbers' },
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' }
    ],
    [
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'minLength', message: 'At least more 7 characters' }
    ],
    [
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'lowercase', message: 'At least one lowercase' }
    ],
    [
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'number', message: 'At least two numbers' }
    ],
    [
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'specialChar', message: 'At least one special character' }
    ],
    [
      { key: 'number', message: 'At least two numbers' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'minLength', message: 'At least more 7 characters' },
      { key: 'uppercase', message: 'At least one uppercase' }
    ]
  ];

  const [requirementSequence, setRequirementSequence] = useState(possibleSequences[0]);

  useEffect(() => {
    setRequirementSequence(possibleSequences[Math.floor(Math.random() * 3)]);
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
      minLength: value.length >= 12,
      uppercase: /[A-Z]/.test(value),
      lowercase: /[a-z]/.test(value),
      number: (value.match(/[0-9]/g) || []).length >= 2,
      specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(value),
      hasValue: value.length > 0,
    };

    setPasswordRequirements(newRequirements);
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
      setImageFile(file);
      setImageError("");
    }
  };

  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(image_hosting_api, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error("Failed to upload image.");
    }

    return data.data.url;
  };

  // Password relate functions
  const renderCurrentRequirement = () => {
    if (!isPasswordFocused && !passwordRequirements.hasValue) return null;

    const allMet = passwordRequirements.minLength &&
      passwordRequirements.lowercase &&
      passwordRequirements.uppercase &&
      passwordRequirements.number &&
      passwordRequirements.specialChar;

    if (allMet) {
      return (
        <div className="mt-2 text-sm text-green-700 font-medium flex items-center">
          <FaCheck className="mr-1" />
          Password meets all requirements
        </div>
      );
    }

    if (isPasswordFocused && !passwordRequirements.hasValue) {
      return (
        <div className="mt-2 text-sm text-blue-700 font-medium flex items-center">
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
      <div className="mt-2 text-sm text-blue-700 font-medium flex items-center">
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
      if (password.length < 12) {
        setPasswordError("Password must be at least 10 characters long.");
        isValid = false;
      } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=(.*\d){2})(?=.*[!@#$%^&*(),.?":{}|<>]).{12,}$/.test(password)) {
        setPasswordError(
          "Password must contain: 1 uppercase, 1 lowercase, 2 numbers, 1 special character"
        );
        isValid = false;
      }

      if (!isValid) {
        setLoading(false);
        return;
      }

      // Upload image if exists
      let imageUrl = "";
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
        if (!imageUrl) {
          setImageError("Failed to upload profile image");
          setLoading(false);
          return;
        }
      }

      // Prepare user data with full phone number including country code
      const fullPhoneNumber = `${countryCode}${phone}`;
      const userData = {
        firstName,
        lastName: lastName || null,
        id,
        email,
        phone: fullPhoneNumber,
        role,
        password,
        imageUrl,
        semester: "Fall 2025",
        department: "Information and Communication Engineering"
      };

      // Call register function from AuthContext
      const result = await register(userData);

      if (result.success) {
        toast.success("Registration successful! You can now login.");
        navigate("/login");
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
      const basicFieldsValid = firstName && id && email && role && phone && password && confirmPassword;

      const passwordValid =
        password.length >= 12 &&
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden">
      <Helmet>
        <title>Register | Smart Mentoring System</title>
      </Helmet>

      {/* Decorative blurred circles */}
      <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
      <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-5 items-center px-3 pt-20 pb-4 lg:px-0">
        {/* Left Side */}
        <div className="hidden lg:block">
          <img src={diuLogo} alt="Daffodil International University" className="h-12 md:h-14 drop-shadow mb-4" />
          <h3 className="text-2xl md:text-3xl font-bold mb-4">Welcome to SMS</h3>
          <p className="max-w-xs lg:max-w-sm">Join our <span className="font-medium">Smart Mentoring System (SMS)</span> of students and teachers</p>
        </div>

        {/* Right Side */}
        <div className="bg-white/50 backdrop-blur-md p-5 md:p-8 rounded-lg frosted-card w-full">
          <div className="lg:hidden flex justify-center">
            <img src={diuLogo} alt="Daffodil International University" className="h-10 drop-shadow mb-4" />
          </div>
          <div className="text-center mb-8">
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-1">Create a New Account</h2>
            <div className="h-[2px] max-w-xs mx-auto bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* First Name */}
              <div className="form-control">
                <label htmlFor="firstName" className="block text-sm font-medium mb-1">
                  First Name <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('firstName') ? 'First Name' : ''}
                    value={firstName}
                    onChange={(e) => {
                      setFirstNameError("");
                      setFirstName(e.target.value);
                    }}
                    onFocus={() => handleFocus('firstName')}
                    onBlur={() => handleBlur('firstName')}
                  />
                  <FaUser className="ml-3 text-slate-400" />
                </div>
                {firstNameError && (
                  <p className="text-red-500 text-xs mt-1">{firstNameError}</p>
                )}
              </div>

              {/* Last Name - Now Optional */}
              <div className="form-control">
                <label htmlFor="lastName" className="block text-sm font-medium mb-1">
                  Last Name (Optional)
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('lastName') ? 'Last Name' : ''}
                    value={lastName}
                    onChange={(e) => {
                      setLastNameError("");
                      setLastName(e.target.value);
                    }}
                    onFocus={() => handleFocus('lastName')}
                    onBlur={() => handleBlur('lastName')}
                  />
                  <FaUser className="ml-3 text-gray-400" />
                </div>
                {lastNameError && (
                  <p className="text-red-500 text-xs mt-1">{lastNameError}</p>
                )}
              </div>
            </div>

            {/* ID and Email */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Employee/Student ID */}
              <div className="form-control">
                <label htmlFor="id" className="block text-sm font-medium mb-1">
                  Employee/Student ID <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="id"
                    name="id"
                    type="text"
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('id') ? 'Employee/Student ID' : ''}
                    value={id}
                    onChange={(e) => {
                      setIdError("");
                      setId(e.target.value);
                    }}
                    onFocus={() => handleFocus('id')}
                    onBlur={() => handleBlur('id')}
                  />
                  <FaIdCard className="ml-3 text-gray-400" />
                </div>
                {idError && (
                  <p className="text-red-500 text-xs mt-1">{idError}</p>
                )}
              </div>

              {/* Email */}
              <div className="form-control">
                <label htmlFor="email" className="block text-sm font-medium mb-1">
                  Email <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('email') ? 'Email' : ''}
                    value={email}
                    onChange={(e) => {
                      setEmailError("");
                      setEmail(e.target.value);
                    }}
                    onFocus={() => handleFocus('email')}
                    onBlur={() => handleBlur('email')}
                  />
                  <FaEnvelope className="ml-3 text-gray-400" />
                </div>
                {emailError && (
                  <p className="text-red-500 text-xs mt-1">{emailError}</p>
                )}
              </div>
            </div>

            {/* Contact Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Phone Number */}
              <div className="form-control">
                <label htmlFor="phone" className="block text-sm font-medium mb-1">
                  Phone Number <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <div className="relative">
                    <div
                      tabIndex={0}
                      className="flex items-center cursor-pointer pr-2"
                      onClick={() => setIsCountryCodeOpen(!isCountryCodeOpen)}
                    >
                      <span>{countryCode}</span>
                      <IoIosArrowDown className="ml-1 text-gray-500" />
                    </div>
                    {isCountryCodeOpen && (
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
                    )}
                  </div>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('phone') ? 'Phone Number' : ''}
                    value={phone}
                    onChange={(e) => {
                      setPhoneError("");
                      setPhone(e.target.value);
                    }}
                    onFocus={() => handleFocus('phone')}
                    onBlur={() => handleBlur('phone')}
                  />
                  <FaPhone className="ml-3 h-5 w-5 text-gray-400" />
                </div>
                {phoneError && (
                  <p className="text-red-500 text-xs mt-1">{phoneError}</p>
                )}
              </div>

              {/* Select Role */}
              <div className="form-control">
                <label htmlFor="role" className="block text-sm font-medium mb-1">
                  Role <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <div
                    id="role"
                    tabIndex={0}
                    onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                    className="flex items-center justify-between border-2 border-gray-400 rounded-lg px-3 py-2 cursor-pointer focus:border-teal-600 transition-colors"
                  >
                    <span className="capitalize">{role || "Select Role"}</span>
                    <IoIosArrowDown className={`text-gray-500 transition-transform duration-200 h-5 w-5 ${isRoleDropdownOpen ? 'transform rotate-180' : ''}`} />
                  </div>
                  {isRoleDropdownOpen && (
                    <ul className="absolute z-10 bottom-full w-full mb-1 bg-white border border-teal-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {roleOptions.map((option) => (
                        <li
                          key={option.value}
                          onClick={() => {
                            setRole(option.value);
                            setIsRoleDropdownOpen(false);
                            setRoleError("");
                          }}
                          className={`px-4 py-2 hover:bg-gradient-to-r from-teal-100/80 to-teal-50/80 cursor-pointer flex justify-between items-center ${role === option.value ? 'bg-teal-100' : ''
                            }`}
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
                <label htmlFor="profileImage" className="flex flex-col items-center w-full px-4 py-3 border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:border-teal-500 hover:bg-teal-50 transition-colors focus-within:border-teal-600">
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-sm text-center">
                      <span className="font-medium text-teal-800">Click to upload</span>
                    </p>
                    <p className="text-xs mt-1">
                      {imageFile ? imageFile.name : 'PNG, JPG, GIF up to 5MB'}
                    </p>
                  </div>
                  <input
                    id="profileImage"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {imageError && (
                <p className="text-xs text-red-500 mt-1">{imageError}</p>
              )}
            </div>

            {/* Password Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Password */}
              <div className="form-control">
                <label htmlFor="password" className="block text-sm font-medium mb-1">
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('password') ? 'Password' : ''}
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
                  />
                  <button
                    type="button"
                    className="ml-3 focus:outline-none text-gray-500 hover:text-gray-700"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                <span className="italic">
                  {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}
                </span>
                {passwordError && (
                  <p className="text-xs text-red-500 mt-1">{passwordError}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="form-control">
                <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1">
                  Confirm Password <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    className="w-full focus:outline-none bg-transparent"
                    placeholder={shouldShowPlaceholder('confirmPassword') ? 'Confirm Password' : ''}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPasswordError("");
                      setConfirmPassword(e.target.value);
                    }}
                    onFocus={() => handleFocus('confirmPassword')}
                    onBlur={() => handleBlur('confirmPassword')}
                  />
                  <button
                    type="button"
                    className="ml-3 focus:outline-none text-gray-500 hover:text-gray-700"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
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
