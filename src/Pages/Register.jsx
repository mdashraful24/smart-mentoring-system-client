import { useContext, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope, FaPhone, FaIdCard } from "react-icons/fa";
import { toast } from "react-toastify";
import { AuthContext } from "../Providers/AuthProviders";
import { IoIosArrowDown } from "react-icons/io";
import axios from "axios";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

const Register = () => {
  const { createUser, updateProfileInfo } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [id, setId] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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
    { value: "student", label: "Student" },
    { value: "teacher", label: "Teacher" },
    { value: "admin", label: "Admin" },
  ];

  // Password requirement sequences
  const possibleSequences = [
    [
      // { key: 'length', message: 'At least 5 characters' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'minLength', message: 'At least 5 characters' }
    ],
    [
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      // { key: 'length', message: 'At least 5 characters' },
      { key: 'minLength', message: 'At least 5 characters' }
    ],
    [
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      // { key: 'length', message: 'At least 5 characters' },
      { key: 'minLength', message: 'At least 5 characters' }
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

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    setPasswordError("");

    const newRequirements = {
      length: value.length >= 5,
      minLength: value.length >= 10,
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

  const renderCurrentRequirement = () => {
    if (!isPasswordFocused && !passwordRequirements.hasValue) return null;

    const allMet = passwordRequirements.minLength &&
      passwordRequirements.lowercase &&
      passwordRequirements.uppercase &&
      passwordRequirements.number &&
      passwordRequirements.specialChar;

    if (allMet) {
      return (
        <div className="mt-2 text-sm text-green-600 flex items-center">
          <FaCheck className="mr-1" />
          Password meets all requirements
        </div>
      );
    }

    if (isPasswordFocused && !passwordRequirements.hasValue) {
      return (
        <div className="mt-2 text-sm text-teal-900 flex items-center">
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
      <div className="mt-2 text-sm text-gray-600 flex items-center">
        {currentRequirement?.message || ''}
      </div>
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Reset error messages
    setFirstNameError("");
    setLastNameError("");
    setIdError("");
    setEmailError("");
    setRoleError("");
    setPhoneError("");
    setImageError("");
    setPasswordError("");
    setConfirmPasswordError("");

    // Validation
    let isValid = true;

    if (!firstName) {
      setFirstNameError("First Name is required.");
      isValid = false;
    }
    if (!lastName) {
      setLastNameError("Last Name is required.");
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
    }
    if (!imageFile) {
      setImageError("Profile picture is required.");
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

    if (!isValid) return;

    try {
      const imageUrl = await uploadImage(imageFile);
      await createUser(email, password);
      await updateProfileInfo({
        displayName: `${firstName} ${lastName}`,
        photoURL: imageUrl,
      });

      const userData = {
        firstName,
        lastName,
        id,
        email,
        role,
        phone,
        imageUrl
      };

      const response = await axios.post(
        "https://smart-mentoring-system-server.vercel.app/users",
        userData
      );

      if (response.status === 201) {
        toast.success("Registration successful! Please login.");
        navigate("/");
      }
    } catch (error) {
      console.error("Registration error:", error);
      toast.error(error.message || "Registration failed. Please try again.");
    }
  };

  return (
    <div className="flex flex-col justify-center items-center min-h-screen bg-gray-100 px-4 pt-24 pb-16">
      <div className="w-full max-w-4xl p-6 border border-gray-200 shadow-md rounded-lg bg-white">
        <div className="flex justify-center">
          <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-6" />
        </div>
        <h2 className="text-center text-xl font-bold text-teal-800 mb-3">
          Create a New Account
        </h2>
        <div className="border border-teal-800 w-40 mx-auto mb-10"></div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="firstName"
                  type="text"
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.firstName ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.firstName ? '' : 'First Name'}
                  value={firstName}
                  onChange={(e) => {
                    setFirstNameError("");
                    setFirstName(e.target.value);
                  }}
                  onFocus={() => handleFocus('firstName')}
                  onBlur={() => handleBlur('firstName')}
                />
                <FaUser className="text-teal-800" />
              </div>
              {firstNameError && (
                <p className="text-red-500 text-sm mt-1">{firstNameError}</p>
              )}
            </div>

            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="lastName"
                  type="text"
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.lastName ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.lastName ? '' : 'Last Name'}
                  value={lastName}
                  onChange={(e) => {
                    setLastNameError("");
                    setLastName(e.target.value);
                  }}
                  onFocus={() => handleFocus('lastName')}
                  onBlur={() => handleBlur('lastName')}
                />
                <FaUser className="text-teal-800" />
              </div>
              {lastNameError && (
                <p className="text-red-500 text-sm mt-1">{lastNameError}</p>
              )}
            </div>
          </div>

          {/* ID and Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="id"
                  type="text"
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.id ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.id ? '' : 'ID'}
                  value={id}
                  onChange={(e) => {
                    setIdError("");
                    setId(e.target.value);
                  }}
                  onFocus={() => handleFocus('id')}
                  onBlur={() => handleBlur('id')}
                />
                <FaIdCard className="text-teal-800" />
              </div>
              {idError && (
                <p className="text-red-500 text-sm mt-1">{idError}</p>
              )}
            </div>

            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="email"
                  type="email"
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.email ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.email ? '' : 'Email'}
                  value={email}
                  onChange={(e) => {
                    setEmailError("");
                    setEmail(e.target.value);
                  }}
                  onFocus={() => handleFocus('email')}
                  onBlur={() => handleBlur('email')}
                />
                <FaEnvelope className="text-teal-800" />
              </div>
              {emailError && (
                <p className="text-red-500 text-sm mt-1">{emailError}</p>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="phone"
                  type="tel"
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.phone ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.phone ? '' : 'Phone Number'}
                  value={phone}
                  onChange={(e) => {
                    setPhoneError("");
                    setPhone(e.target.value);
                  }}
                  onFocus={() => handleFocus('phone')}
                  onBlur={() => handleBlur('phone')}
                />
                <FaPhone className="text-teal-800" />
              </div>
              {phoneError && (
                <p className="text-red-500 text-sm mt-1">{phoneError}</p>
              )}
            </div>

            <div className="form-control">
              <div className="relative">
                <div
                  onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                  className="flex items-center border-b border-teal-800 py-2 cursor-pointer"
                >
                  <span className="flex-grow capitalize">{role || "Select Role"}</span>
                  <IoIosArrowDown className="text-teal-800 text-xl" />
                </div>
                {isRoleDropdownOpen && (
                  <ul className="absolute z-10 w-full mt-1 bg-white border border-teal-800 rounded-md shadow-lg">
                    {roleOptions.map((option) => (
                      <li
                        key={option.value}
                        onClick={() => {
                          setRole(option.value);
                          setIsRoleDropdownOpen(false);
                          setRoleError("");
                        }}
                        className="px-4 py-2 text-black hover:bg-teal-800 hover:text-white cursor-pointer"
                      >
                        {option.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {roleError && (
                <p className="text-red-500 text-sm mt-1">{roleError}</p>
              )}
            </div>

            {/* Profile Picture */}
            {/* <div className="form-control">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block text-sm file:mr-4 file:py-2 md:file:py-2.5 file:px-4 file:rounded-md file:border-0 file:bg-green-100 hover:file:bg-green-200 focus:file:bg-teal-300 mt-1 transition-colors duration-200"
              />
              {imageError && (
                <p className="text-red-500 text-sm mt-1">{imageError}</p>
              )}
            </div> */}
            <div className="form-control">
              <div className="flex-1">
                <label className="flex flex-col items-center px-4 py-2 md:py-1 lg:py-0 border-2 border-dashed border-teal-500 rounded-lg cursor-pointer hover:bg-teal-50 transition-colors">
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-sm text-center">
                      <span className="font-semibold text-teal-800">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs mt-1">
                      {imageFile ? imageFile.name : 'PNG, JPG, GIF up to 5MB'}
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {imageError && (
                <p className="text-red-500 text-sm mt-1">{imageError}</p>
              )}
            </div>
          </div>

          {/* Password Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.password ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.password ? '' : 'Password'}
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
                  className="focus:outline-none text-teal-800"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}
              {passwordError && (
                <p className="text-red-500 text-sm mt-1">{passwordError}</p>
              )}
            </div>

            <div className="form-control">
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.confirmPassword ? 'placeholder-transparent' : 'placeholder-black'}`}
                  placeholder={inputFocus.confirmPassword ? '' : 'Confirm Password'}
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
                  className="focus:outline-none text-teal-800"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {confirmPasswordError && (
                <p className="text-red-500 text-sm mt-1">{confirmPasswordError}</p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="form-control pt-5">
            <button
              type="submit"
              className="w-full bg-teal-800 font-bold text-white py-2 rounded-md hover:shadow-lg transition-colors"
            >
              Register Now
            </button>
          </div>
        </form>

        {/* Login Link */}
        <p className="text-center mt-4">
          Already have an account?{" "}
          <Link to="/" className="text-red-600 font-serif hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;






//⚠️DON'T REMOVE, Another way
// import { useContext, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { FaEye, FaEyeSlash, FaCheck, FaTimes } from "react-icons/fa";
// import { toast } from "react-toastify";
// import { AuthContext } from "../Providers/AuthProviders";
// import { IoIosArrowDown } from "react-icons/io";
// import axios from "axios";

// const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
// const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

// const Register = () => {
//   const { createUser, updateProfileInfo } = useContext(AuthContext);
//   const navigate = useNavigate();
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
//   const [imageFile, setImageFile] = useState(null);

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

//   const roleOptions = [
//     { value: "student", label: "Student" },
//     { value: "teacher", label: "Teacher" },
//     { value: "admin", label: "Admin" },
//   ];

//   // Handle password input changes
//   const handlePasswordChange = (e) => {
//     const password = e.target.value;
//     setPasswordError("");

//     const newRequirements = {
//       length: password.length >= 8,
//       uppercase: /[A-Z]/.test(password),
//       lowercase: /[a-z]/.test(password),
//       number: /[0-9]/.test(password),
//       specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
//       hasValue: password.length > 0,
//     };

//     setPasswordRequirements(newRequirements);
//   };

//   // Handle password field focus
//   const handlePasswordFocus = () => {
//     setIsPasswordFocused(true);
//   };

//   // Handle password field blur
//   const handlePasswordBlur = () => {
//     setIsPasswordFocused(false);
//   };

//   // Handle image upload
//   const handleImageUpload = (event) => {
//     const file = event.target.files[0];
//     if (file) {
//       setImageFile(file);
//       setImageError("");
//     }
//   };

//   // Upload image to hosting service
//   const uploadImage = async (file) => {
//     const formData = new FormData();
//     formData.append("image", file);

//     const response = await fetch(image_hosting_api, {
//       method: "POST",
//       body: formData,
//     });

//     const data = await response.json();

//     if (!data.success) {
//       throw new Error("Failed to upload image.");
//     }

//     return data.data.url;
//   };

//   // Render current password requirement or success message
//   const renderCurrentRequirement = () => {
//     if (!isPasswordFocused && !passwordRequirements.hasValue) return null;

//     const allMet = passwordRequirements.length &&
//       passwordRequirements.lowercase &&
//       passwordRequirements.uppercase &&
//       passwordRequirements.number &&
//       passwordRequirements.specialChar;

//     if (allMet) {
//       return (
//         <div className="mt-2 text-sm text-green-600 flex items-center">
//           <FaCheck className="mr-1" />
//           Strong password
//         </div>
//       );
//     }

//     const requirements = [
//       {
//         condition: !passwordRequirements.lowercase,
//         message: 'At least one lowercase letter'
//       },
//       {
//         condition: passwordRequirements.uppercase && !passwordRequirements.number,
//         message: 'At least one number'
//       },
//       {
//         condition: passwordRequirements.lowercase && !passwordRequirements.uppercase,
//         message: 'At least one uppercase letter'
//       },
//       {
//         condition: passwordRequirements.number && !passwordRequirements.specialChar,
//         message: 'At least one special character'
//       },
//       {
//         condition: passwordRequirements.specialChar && !passwordRequirements.length,
//         message: 'At least 4 characters'
//       }
//     ];

//     const currentRequirement = requirements.find(req => req.condition);

//     return (
//       <div className="mt-2 text-sm text-gray-600 flex items-center">
//         <FaTimes className="mr-1" />
//         {currentRequirement?.message || ''}
//       </div>
//     );
//   };

//   // Handle form submission
//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     // Reset error messages
//     setFirstNameError("");
//     setLastNameError("");
//     setIdError("");
//     setEmailError("");
//     setRoleError("");
//     setPhoneError("");
//     setImageError("");
//     setPasswordError("");
//     setConfirmPasswordError("");

//     // Get form values
//     const form = event.target;
//     const firstName = form.firstName.value;
//     const lastName = form.lastName.value;
//     const id = form.id.value;
//     const email = form.email.value;
//     const phone = form.phone.value;
//     const password = form.password.value;
//     const confirmPassword = form.confirmPassword.value;

//     // Validation
//     let isValid = true;

//     if (!firstName) {
//       setFirstNameError("First Name is required.");
//       isValid = false;
//     }
//     if (!lastName) {
//       setLastNameError("Last Name is required.");
//       isValid = false;
//     }
//     if (!id) {
//       setIdError("ID is required.");
//       isValid = false;
//     }
//     if (!email) {
//       setEmailError("Email is required.");
//       isValid = false;
//     }
//     if (!role) {
//       setRoleError("Role is required.");
//       isValid = false;
//     }
//     if (!phone) {
//       setPhoneError("Phone Number is required.");
//       isValid = false;
//     }
//     if (!imageFile) {
//       setImageError("Image is required.");
//       isValid = false;
//     }
//     if (!password) {
//       setPasswordError("Password is required.");
//       isValid = false;
//     }
//     if (!confirmPassword) {
//       setConfirmPasswordError("Confirm Password is required.");
//       isValid = false;
//     }
//     if (password !== confirmPassword) {
//       setConfirmPasswordError("Passwords do not match.");
//       isValid = false;
//     }
//     if (password.length < 8) {
//       setPasswordError("Password must be at least 8 characters long.");
//       isValid = false;
//     } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/.test(password)) {
//       setPasswordError(
//         "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character."
//       );
//       isValid = false;
//     }

//     if (!isValid) return;

//     try {
//       const imageUrl = await uploadImage(imageFile);
//       await createUser(email, password);
//       await updateProfileInfo({
//         displayName: `${firstName} ${lastName}`,
//         photoURL: imageUrl,
//         id: id,
//         role: role,
//         phone: phone,
//       });

//       const data = { firstName, lastName, id, email, role, phone, imageUrl };
//       const response = await axios.post(
//         "https://smart-mentoring-system-server.vercel.app/users",
//         data
//       );

//       if (response.statusText === "Created") {
//         toast.success("Registration successful");
//         navigate("/private/dashboard");
//         form.reset();
//         setImageFile(null);
//         setRole("");
//       }
//     } catch (error) {
//       toast.error(`Failed to register: ${error.message}`);
//     }
//   };

//   return (
//     <div className="flex flex-col justify-center items-center min-h-screen bg-gray-100 px-4 pt-20 pb-16">
//       <h1 className="text-3xl font-bold text-center text-gray-800 mb-6">
//         Register Now
//       </h1>
//       <div className="w-full max-w-4xl p-6 border border-gray-200 shadow-md rounded-lg bg-white">
//         <form onSubmit={handleSubmit} className="space-y-5">
//           {/* Name Section */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             <div className="form-control">
//               <label className="font-medium">First Name</label>
//               <input
//                 name="firstName"
//                 type="text"
//                 placeholder="Enter your first name"
//                 className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                 onChange={() => setFirstNameError("")}
//               />
//               {firstNameError && (
//                 <p className="text-red-500 text-sm mt-1">{firstNameError}</p>
//               )}
//             </div>
//             <div className="form-control">
//               <label className="font-medium">Last Name</label>
//               <input
//                 name="lastName"
//                 type="text"
//                 placeholder="Enter your last name"
//                 className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                 onChange={() => setLastNameError("")}
//               />
//               {lastNameError && (
//                 <p className="text-red-500 text-sm mt-1">{lastNameError}</p>
//               )}
//             </div>
//           </div>

//           {/* ID and Email */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             <div className="form-control">
//               <label className="font-medium">ID</label>
//               <input
//                 name="id"
//                 type="text"
//                 placeholder="Enter your ID"
//                 className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                 onChange={() => setIdError("")}
//               />
//               {idError && (
//                 <p className="text-red-500 text-sm mt-1">{idError}</p>
//               )}
//             </div>
//             <div className="form-control">
//               <label className="font-medium">Email</label>
//               <input
//                 name="email"
//                 type="email"
//                 placeholder="Enter your email"
//                 className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                 onChange={() => setEmailError("")}
//               />
//               {emailError && (
//                 <p className="text-red-500 text-sm mt-1">{emailError}</p>
//               )}
//             </div>
//           </div>

//           {/* Contact Information */}
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             <div className="form-control">
//               <label className="font-medium">Phone Number</label>
//               <input
//                 name="phone"
//                 type="tel"
//                 placeholder="Enter your phone number"
//                 className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                 onChange={() => setPhoneError("")}
//               />
//               {phoneError && (
//                 <p className="text-red-500 text-sm mt-1">{phoneError}</p>
//               )}
//             </div>

//             <div className="form-control">
//               <label className="font-medium">Role</label>
//               <div className="relative">
//                 <div
//                   onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
//                   className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 cursor-pointer flex items-center justify-between"
//                 >
//                   <span className="capitalize">{role || "Select Role"}</span>
//                   <IoIosArrowDown className="text-teal-800 text-xl" />
//                 </div>
//                 {isRoleDropdownOpen && (
//                   <ul className="absolute z-10 w-full mt-1 bg-white border border-teal-800 rounded-md shadow-lg">
//                     {roleOptions.map((option) => (
//                       <li
//                         key={option.value}
//                         onClick={() => {
//                           setRole(option.value);
//                           setIsRoleDropdownOpen(false);
//                           setRoleError("");
//                         }}
//                         className="px-4 py-2 text-black hover:bg-teal-800 hover:text-white cursor-pointer"
//                       >
//                         {option.label}
//                       </li>
//                     ))}
//                   </ul>
//                 )}
//               </div>
//               {roleError && (
//                 <p className="text-red-500 text-sm mt-1">{roleError}</p>
//               )}
//             </div>

//             <div className="form-control">
//               <label className="font-medium">Upload Image</label>
//               <input
//                 type="file"
//                 accept="image/*"
//                 onChange={handleImageUpload}
//                 className="block text-sm file:mr-4 file:py-2 md:file:py-2.5 file:px-4 file:rounded-md file:border-0 file:bg-teal-100 hover:file:bg-teal-200 focus:file:bg-teal-300 mt-1 transition-colors duration-200"
//               />
//               {imageError && (
//                 <p className="text-red-500 text-sm mt-1">{imageError}</p>
//               )}
//             </div>
//           </div>

//           {/* Password Section */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             <div className="form-control relative">
//               <label className="font-medium">Password</label>
//               <div className="relative">
//                 <input
//                   name="password"
//                   type={showPassword ? "text" : "password"}
//                   placeholder="Enter password"
//                   className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                   onChange={handlePasswordChange}
//                   onFocus={handlePasswordFocus}
//                   onBlur={handlePasswordBlur}
//                 />
//                 <button
//                   type="button"
//                   className="absolute inset-y-0 right-0 px-3 flex items-center"
//                   onClick={() => setShowPassword(!showPassword)}
//                 >
//                   <span className="text-teal-800">
//                     {showPassword ? <FaEyeSlash /> : <FaEye />}
//                   </span>
//                 </button>
//               </div>

//               {/* Show current requirement or success message */}
//               {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}

//               {passwordError && (
//                 <p className="text-red-500 text-sm mt-1">{passwordError}</p>
//               )}
//             </div>

//             <div className="form-control relative">
//               <label className="font-medium">Confirm Password</label>
//               <div className="relative">
//                 <input
//                   name="confirmPassword"
//                   type={showConfirmPassword ? "text" : "password"}
//                   placeholder="Confirm password"
//                   className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
//                   onChange={() => setConfirmPasswordError("")}
//                 />
//                 <button
//                   type="button"
//                   className="absolute inset-y-0 right-0 px-3 flex items-center"
//                   onClick={() => setShowConfirmPassword(!showConfirmPassword)}
//                 >
//                   <span className="text-teal-800">
//                     {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
//                   </span>
//                 </button>
//               </div>
//               {confirmPasswordError && (
//                 <p className="text-red-500 text-sm mt-1">
//                   {confirmPasswordError}
//                 </p>
//               )}
//             </div>
//           </div>

//           {/* Submit Button */}
//           <div className="form-control pt-5">
//             <button
//               type="submit"
//               className="w-full bg-teal-800 font-bold text-white py-2 rounded-md hover:shadow-lg"
//             >
//               Register Now
//             </button>
//           </div>
//         </form>

//         {/* Login Link */}
//         <p className="text-center mt-4">
//           Already have an account?{" "}
//           <Link to="/" className="text-red-600 font-serif hover:underline">
//             Login
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// };

// export default Register;