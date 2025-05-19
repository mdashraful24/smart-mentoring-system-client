// import { useContext, useState, useEffect } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope, FaPhone, FaIdCard } from "react-icons/fa";
// import { toast } from "react-toastify";
// import { AuthContext } from "../Providers/AuthProviders";
// import { IoIosArrowDown } from "react-icons/io";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

// const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
// const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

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
//     { value: "teacher", label: "Teacher" },
//     { value: "admin", label: "Admin" },
//   ];

//   // Password requirement sequences
//   const possibleSequences = [
//     [
//       { key: 'lowercase', message: 'At least one lowercase' },
//       { key: 'uppercase', message: 'At least one uppercase' },
//       { key: 'number', message: 'At least two numbers' },
//       { key: 'specialChar', message: 'At least one special character' },
//       { key: 'minLength', message: 'At least more 5 characters' }
//     ],
//     [
//       { key: 'lowercase', message: 'At least one lowercase' },
//       { key: 'uppercase', message: 'At least one uppercase' },
//       { key: 'number', message: 'At least two numbers' },
//       { key: 'specialChar', message: 'At least one special character' },
//       { key: 'minLength', message: 'At least more 5 characters' }
//     ],
//     [
//       { key: 'number', message: 'At least two numbers' },
//       { key: 'specialChar', message: 'At least one special character' },
//       { key: 'lowercase', message: 'At least one lowercase' },
//       { key: 'uppercase', message: 'At least one uppercase' },
//       { key: 'minLength', message: 'At least more 5 characters' }
//     ]
//   ];

//   const [requirementSequence, setRequirementSequence] = useState(possibleSequences[0]);

//   useEffect(() => {
//     setRequirementSequence(possibleSequences[Math.floor(Math.random() * 3)]);
//   }, []);

//   const handleFocus = (field) => {
//     setInputFocus(prev => ({ ...prev, [field]: true }));
//   };

//   const handleBlur = (field) => {
//     setInputFocus(prev => ({ ...prev, [field]: false }));
//   };

//   // Helper function to determine if placeholder should be shown
//   // const shouldShowPlaceholder = (field) => {
//   //   const fieldValue = {
//   //     firstName,
//   //     lastName,
//   //     id,
//   //     email,
//   //     phone,
//   //     password,
//   //     confirmPassword
//   //   }[field];

//   //   // Show placeholder when field is empty
//   //   return !fieldValue;
//   // };

//   // Replace the existing shouldShowPlaceholder function with this:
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

//     // Show placeholder when field is empty AND not focused
//     return !fieldValue && !inputFocus[field];
//   };

//   const handlePasswordChange = (e) => {
//     const value = e.target.value;
//     setPassword(value);
//     setPasswordError("");

//     const newRequirements = {
//       length: value.length >= 5,
//       minLength: value.length >= 10,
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
//       setImageFile(file);
//       setImageError("");
//     }
//   };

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

//   const renderCurrentRequirement = () => {
//     if (!isPasswordFocused && !passwordRequirements.hasValue) return null;

//     const allMet = passwordRequirements.minLength &&
//       passwordRequirements.lowercase &&
//       passwordRequirements.uppercase &&
//       passwordRequirements.number &&
//       passwordRequirements.specialChar;

//     if (allMet) {
//       return (
//         <div className="mt-2 text-sm text-green-600 flex items-center">
//           <FaCheck className="mr-1" />
//           Password meets all requirements
//         </div>
//       );
//     }

//     if (isPasswordFocused && !passwordRequirements.hasValue) {
//       return (
//         <div className="mt-2 text-sm text-teal-900 flex items-center">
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
//       <div className="mt-2 text-sm text-gray-600 flex items-center">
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
//       if (!lastName) {
//         setLastNameError("Last Name is required.");
//         isValid = false;
//       }
//       if (!id) {
//         setIdError("ID is required.");
//         isValid = false;
//       }
//       if (!email) {
//         setEmailError("Email is required.");
//         isValid = false;
//       }
//       if (!role) {
//         setRoleError("Role is required.");
//         isValid = false;
//       }
//       if (!phone) {
//         setPhoneError("Phone Number is required.");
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
//       if (password.length < 10) {
//         setPasswordError("Password must be at least 10 characters long.");
//         isValid = false;
//       } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=(.*\d){2})(?=.*[!@#$%^&*(),.?":{}|<>]).{10,}$/.test(password)) {
//         setPasswordError(
//           "Password must contain: 1 uppercase, 1 lowercase, 2 numbers, 1 special character"
//         );
//         isValid = false;
//       }

//       if (!isValid) {
//         setLoading(false);
//         return;
//       }

//       // Upload image if exists
//       let imageUrl = "";
//       if (imageFile) {
//         imageUrl = await uploadImage(imageFile);
//         if (!imageUrl) {
//           setImageError("Failed to upload profile image");
//           setLoading(false);
//           return;
//         }
//       }

//       // Prepare user data
//       const userData = {
//         firstName,
//         lastName,
//         id,
//         email,
//         phone,
//         role,
//         password,
//         imageUrl
//       };

//       // Call register function from AuthContext
//       const result = await register(userData);

//       if (result.success) {
//         toast.success("Registration successful! You can now login.");
//         navigate("/");
//       } else {
//         // Handle specific errors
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

//   // Check form validity
//   useEffect(() => {
//     const checkFormValidity = () => {
//       const basicFieldsValid = firstName && lastName && id && email && role && phone && password && confirmPassword;

//       const passwordValid =
//         password.length >= 10 &&
//         /[A-Z]/.test(password) &&
//         /[a-z]/.test(password) &&
//         (password.match(/[0-9]/g) || []).length >= 2 &&
//         /[!@#$%^&*(),.?":{}|<>]/.test(password);

//       const passwordMatch = password === confirmPassword;

//       setIsFormValid(basicFieldsValid && passwordValid && passwordMatch);
//     };

//     checkFormValidity();
//   }, [firstName, lastName, id, email, role, phone, password, confirmPassword]);


//   return (
//     <div className="flex flex-col justify-center items-center bg-gray-100 px-4 pt-24 md:pt-24 pb-16">
//       <div className="w-full max-w-4xl p-5 md:p-8 border border-gray-200 shadow-md rounded-lg bg-white">
//         <div className="flex justify-center">
//           <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-6" />
//         </div>
//         <h2 className="text-center text-xl font-bold text-teal-800 mb-3">
//           Create a New Account
//         </h2>
//         <div className="border border-teal-800 w-40 mx-auto mb-10"></div>

//         <form onSubmit={handleSubmit} className="space-y-6">
//           {/* Name Section */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
//             {/* First Name */}
//             <div className="form-control">
//               <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
//                 First Name <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="firstName"
//                   name="firstName"
//                   type="text"
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('firstName') ? 'First Name' : ''}
//                   value={firstName}
//                   onChange={(e) => {
//                     setFirstNameError("");
//                     setFirstName(e.target.value);
//                   }}
//                   onFocus={() => handleFocus('firstName')}
//                   onBlur={() => handleBlur('firstName')}
//                 />
//                 <FaUser />
//               </div>
//               {firstNameError && (
//                 <p className="text-red-500 text-sm mt-1">{firstNameError}</p>
//               )}
//             </div>

//             {/* Last Name */}
//             <div className="form-control">
//               <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
//                 Last Name <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="lastName"
//                   name="lastName"
//                   type="text"
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('lastName') ? 'Last Name' : ''}
//                   value={lastName}
//                   onChange={(e) => {
//                     setLastNameError("");
//                     setLastName(e.target.value);
//                   }}
//                   onFocus={() => handleFocus('lastName')}
//                   onBlur={() => handleBlur('lastName')}
//                 />
//                 <FaUser />
//               </div>
//               {lastNameError && (
//                 <p className="text-red-500 text-sm mt-1">{lastNameError}</p>
//               )}
//             </div>
//           </div>

//           {/* ID and Email */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
//             {/* Employee/Student ID */}
//             <div className="form-control">
//               <label htmlFor="id" className="block text-sm font-medium text-gray-700">
//                 Employee/Student ID <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="id"
//                   name="id"
//                   type="text"
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('id') ? 'Employee/Student ID' : ''}
//                   value={id}
//                   onChange={(e) => {
//                     setIdError("");
//                     setId(e.target.value);
//                   }}
//                   onFocus={() => handleFocus('id')}
//                   onBlur={() => handleBlur('id')}
//                 />
//                 <FaIdCard />
//               </div>
//               {idError && (
//                 <p className="text-red-500 text-sm mt-1">{idError}</p>
//               )}
//             </div>

//             {/* Email */}
//             <div className="form-control">
//               <label htmlFor="email" className="block text-sm font-medium text-gray-700">
//                 Email <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="email"
//                   name="email"
//                   type="email"
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('email') ? 'Email' : ''}
//                   value={email}
//                   onChange={(e) => {
//                     setEmailError("");
//                     setEmail(e.target.value);
//                   }}
//                   onFocus={() => handleFocus('email')}
//                   onBlur={() => handleBlur('email')}
//                 />
//                 <FaEnvelope />
//               </div>
//               {emailError && (
//                 <p className="text-red-500 text-sm mt-1">{emailError}</p>
//               )}
//             </div>
//           </div>

//           {/* Contact Information */}
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             {/* Phone Number */}
//             <div className="form-control">
//               <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
//                 Phone Number <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="phone"
//                   name="phone"
//                   type="tel"
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('phone') ? 'Phone Number' : ''}
//                   value={phone}
//                   onChange={(e) => {
//                     setPhoneError("");
//                     setPhone(e.target.value);
//                   }}
//                   onFocus={() => handleFocus('phone')}
//                   onBlur={() => handleBlur('phone')}
//                 />
//                 <FaPhone />
//               </div>
//               {phoneError && (
//                 <p className="text-red-500 text-sm mt-1">{phoneError}</p>
//               )}
//             </div>

//             {/* Select Role */}
//             <div className="form-control">
//               <label htmlFor="role" className="block text-sm font-medium text-gray-700">
//                 Role <span className="text-red-600">*</span>
//               </label>
//               <div className="relative">
//                 <div
//                   id="role"
//                   onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
//                   className="flex items-center border-b border-teal-800 py-2 cursor-pointer"
//                 >
//                   <span className="flex-grow capitalize">{role || "Select Role"}</span>
//                   <IoIosArrowDown className="text-xl" />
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

//             {/* Profile Picture */}
//             {/* Medium and large devices */}
//             <div className="form-control hidden md:block">
//               <label htmlFor="profileImage" className="block text-sm font-medium text-gray-700">
//                 Profile Picture <span className="text-red-600">*</span>
//               </label>
//               <input
//                 id="profileImage"
//                 type="file"
//                 accept="image/*"
//                 onChange={handleImageUpload}
//                 className="block text-sm file:mr-3 file:py-2 md:file:py-2.5 file:px-4 file:rounded-md file:border-0 file:bg-teal-100 focus:file:bg-teal-300 mt-1 transition-colors duration-200"
//               />
//               {imageError && (
//                 <p className="text-red-500 text-sm mt-1">{imageError}</p>
//               )}
//             </div>

//             {/* Small device */}
//             <div className="form-control block md:hidden">
//               <label htmlFor="profileImageMobile" className="block text-sm font-medium text-gray-700">
//                 Profile Picture <span className="text-red-600">*</span>
//               </label>
//               <div className="flex-1">
//                 <label htmlFor="profileImageMobile" className="flex flex-col items-center px-4 py-2 md:py-1 lg:py-0 border-2 border-dashed border-teal-500 rounded-lg cursor-pointer hover:bg-teal-50 transition-colors">
//                   <div className="flex flex-col items-center justify-center">
//                     <p className="text-sm text-center">
//                       <span className="font-semibold text-teal-800">Click to upload</span>
//                     </p>
//                     <p className="text-xs mt-1">
//                       {imageFile ? imageFile.name : 'PNG, JPG, GIF up to 5MB'}
//                     </p>
//                   </div>
//                   <input
//                     id="profileImageMobile"
//                     type="file"
//                     accept="image/*"
//                     onChange={handleImageUpload}
//                     className="hidden"
//                   />
//                 </label>
//               </div>
//               {imageError && (
//                 <p className="text-red-500 text-sm mt-1">{imageError}</p>
//               )}
//             </div>
//           </div>

//           {/* Password Section */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
//             {/* Password */}
//             <div className="form-control">
//               <label htmlFor="password" className="block text-sm font-medium text-gray-700">
//                 Password <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="password"
//                   name="password"
//                   type={showPassword ? "text" : "password"}
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('password') ? 'Password' : ''}
//                   value={password}
//                   onChange={handlePasswordChange}
//                   onFocus={() => {
//                     handleFocus('password');
//                     handlePasswordFocus();
//                   }}
//                   onBlur={() => {
//                     handleBlur('password');
//                     handlePasswordBlur();
//                   }}
//                 />
//                 <button
//                   type="button"
//                   className="focus:outline-none"
//                   onClick={() => setShowPassword(!showPassword)}
//                   aria-label={showPassword ? "Hide password" : "Show password"}
//                 >
//                   {showPassword ? <FaEyeSlash /> : <FaEye />}
//                 </button>
//               </div>
//               {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}
//               {passwordError && (
//                 <p className="text-red-500 text-sm mt-1">{passwordError}</p>
//               )}
//             </div>

//             {/* Confirm Password */}
//             <div className="form-control">
//               <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
//                 Confirm Password <span className="text-red-600">*</span>
//               </label>
//               <div className="flex items-center border-b border-teal-800 mb-1">
//                 <input
//                   id="confirmPassword"
//                   name="confirmPassword"
//                   type={showConfirmPassword ? "text" : "password"}
//                   className="w-full py-2 focus:outline-none bg-transparent"
//                   placeholder={shouldShowPlaceholder('confirmPassword') ? 'Confirm Password' : ''}
//                   value={confirmPassword}
//                   onChange={(e) => {
//                     setConfirmPasswordError("");
//                     setConfirmPassword(e.target.value);
//                   }}
//                   onFocus={() => handleFocus('confirmPassword')}
//                   onBlur={() => handleBlur('confirmPassword')}
//                 />
//                 <button
//                   type="button"
//                   className="focus:outline-none"
//                   onClick={() => setShowConfirmPassword(!showConfirmPassword)}
//                   aria-label={showConfirmPassword ? "Hide password" : "Show password"}
//                 >
//                   {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
//                 </button>
//               </div>
//               {confirmPasswordError && (
//                 <p className="text-red-500 text-sm mt-1">{confirmPasswordError}</p>
//               )}
//             </div>
//           </div>

//           {/* Submit Button */}
//           <div className="form-control pt-5">
//             <button
//               type="submit"
//               disabled={!isFormValid || loading}
//               className={`w-full font-bold py-2 rounded-md transition-colors flex justify-center items-center gap-2
//       ${isFormValid ?
//                   "text-white bg-teal-700 hover:bg-teal-800 hover:shadow-lg cursor-pointer" :
//                   "text-gray-100 bg-gray-300 cursor-not-allowed"
//                 }`}
//             >
//               {loading ? (
//                 <>
//                   <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                   </svg>
//                   Processing...
//                 </>
//               ) : (
//                 "Register Now"
//               )}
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


// // ⚠️

import { useContext, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope, FaPhone, FaIdCard } from "react-icons/fa";
import { toast } from "react-toastify";
import { AuthContext } from "../Providers/AuthProviders";
import { IoIosArrowDown } from "react-icons/io";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

// Country code data
const countryCodes = [
  { code: '+880', flag: '🇧🇩' },
  { code: '+1', flag: '🇺🇸' },
  { code: '+44', flag: '🇬🇧' },
  { code: '+91', flag: '🇮🇳' },
  { code: '+966', flag: '🇸🇦' },
  { code: '+971', flag: '🇦🇪' },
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
  const [countryCode, setCountryCode] = useState('+880');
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
    { value: "student", label: "Student" },
    { value: "teacher", label: "Teacher" },
    { value: "admin", label: "Admin" },
  ];

  // Password requirement sequences
  const possibleSequences = [
    [
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'minLength', message: 'At least more 5 characters' }
    ],
    [
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'minLength', message: 'At least more 5 characters' }
    ],
    [
      { key: 'number', message: 'At least two numbers' },
      { key: 'specialChar', message: 'At least one special character' },
      { key: 'lowercase', message: 'At least one lowercase' },
      { key: 'uppercase', message: 'At least one uppercase' },
      { key: 'minLength', message: 'At least more 5 characters' }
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
      } else if (!/^\d+$/.test(phone)) {
        setPhoneError("Phone Number must contain only digits.");
        isValid = false;
      } else if (phone.length < 7 || phone.length > 15) {
        setPhoneError("Phone Number must be between 7-15 digits.");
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
        lastName,
        id,
        email,
        phone: fullPhoneNumber,
        role,
        password,
        imageUrl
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
      const basicFieldsValid = firstName && lastName && id && email && role && phone && password && confirmPassword;

      const passwordValid =
        password.length >= 10 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        (password.match(/[0-9]/g) || []).length >= 2 &&
        /[!@#$%^&*(),.?":{}|<>]/.test(password);

      const passwordMatch = password === confirmPassword;

      const phoneValid = phone && /^\d+$/.test(phone) && phone.length >= 7 && phone.length <= 15;

      setIsFormValid(basicFieldsValid && passwordValid && passwordMatch && phoneValid);
    };

    checkFormValidity();
  }, [firstName, lastName, id, email, role, phone, password, confirmPassword]);

  return (
    <div className="flex flex-col justify-center items-center bg-gray-100 px-4 pt-24 md:pt-24 pb-16">
      <div className="w-full max-w-4xl p-5 md:p-8 border border-gray-200 shadow-md rounded-lg bg-white">
        <div className="flex justify-center">
          <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-6" />
        </div>
        <h2 className="text-center text-xl font-bold text-teal-800 mb-3">
          Create a New Account
        </h2>
        <div className="border border-teal-800 w-40 mx-auto mb-10"></div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Name Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
            {/* First Name */}
            <div className="form-control">
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                First Name <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  className="w-full py-2 focus:outline-none bg-transparent"
                  placeholder={shouldShowPlaceholder('firstName') ? 'First Name' : ''}
                  value={firstName}
                  onChange={(e) => {
                    setFirstNameError("");
                    setFirstName(e.target.value);
                  }}
                  onFocus={() => handleFocus('firstName')}
                  onBlur={() => handleBlur('firstName')}
                />
                <FaUser />
              </div>
              {firstNameError && (
                <p className="text-red-500 text-sm mt-1">{firstNameError}</p>
              )}
            </div>

            {/* Last Name */}
            <div className="form-control">
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                Last Name <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  className="w-full py-2 focus:outline-none bg-transparent"
                  placeholder={shouldShowPlaceholder('lastName') ? 'Last Name' : ''}
                  value={lastName}
                  onChange={(e) => {
                    setLastNameError("");
                    setLastName(e.target.value);
                  }}
                  onFocus={() => handleFocus('lastName')}
                  onBlur={() => handleBlur('lastName')}
                />
                <FaUser />
              </div>
              {lastNameError && (
                <p className="text-red-500 text-sm mt-1">{lastNameError}</p>
              )}
            </div>
          </div>

          {/* ID and Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
            {/* Employee/Student ID */}
            <div className="form-control">
              <label htmlFor="id" className="block text-sm font-medium text-gray-700">
                Employee/Student ID <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  id="id"
                  name="id"
                  type="text"
                  className="w-full py-2 focus:outline-none bg-transparent"
                  placeholder={shouldShowPlaceholder('id') ? 'Employee/Student ID' : ''}
                  value={id}
                  onChange={(e) => {
                    setIdError("");
                    setId(e.target.value);
                  }}
                  onFocus={() => handleFocus('id')}
                  onBlur={() => handleBlur('id')}
                />
                <FaIdCard />
              </div>
              {idError && (
                <p className="text-red-500 text-sm mt-1">{idError}</p>
              )}
            </div>

            {/* Email */}
            <div className="form-control">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="w-full py-2 focus:outline-none bg-transparent"
                  placeholder={shouldShowPlaceholder('email') ? 'Email' : ''}
                  value={email}
                  onChange={(e) => {
                    setEmailError("");
                    setEmail(e.target.value);
                  }}
                  onFocus={() => handleFocus('email')}
                  onBlur={() => handleBlur('email')}
                />
                <FaEnvelope />
              </div>
              {emailError && (
                <p className="text-red-500 text-sm mt-1">{emailError}</p>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Phone Number */}
            <div className="form-control">
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Phone Number <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <div className="relative flex-grow">
                  <div
                    className="flex items-center cursor-pointer pr-2"
                    onClick={() => setIsCountryCodeOpen(!isCountryCodeOpen)}
                  >
                    <span>{countryCode}</span>
                    <IoIosArrowDown className="ml-1" />
                  </div>
                  {isCountryCodeOpen && (
                    <div className="absolute z-10 mt-1 w-48 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                      {countryCodes.map((country) => (
                        <div
                          key={country.code}
                          className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center"
                          onClick={() => {
                            setCountryCode(country.code);
                            setIsCountryCodeOpen(false);
                          }}
                        >
                          <span className="mr-2">{country.flag}</span>
                          <span>{country.name} ({country.code})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className="w-full py-2 focus:outline-none bg-transparent"
                  placeholder={shouldShowPlaceholder('phone') ? 'Phone Number' : ''}
                  value={phone}
                  onChange={(e) => {
                    setPhoneError("");
                    setPhone(e.target.value);
                  }}
                  onFocus={() => handleFocus('phone')}
                  onBlur={() => handleBlur('phone')}
                />
                <FaPhone />
              </div>
              {phoneError && (
                <p className="text-red-500 text-sm mt-1">{phoneError}</p>
              )}
            </div>

            {/* Select Role */}
            <div className="form-control">
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                Role <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <div
                  id="role"
                  onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                  className="flex items-center border-b border-teal-800 py-2 cursor-pointer"
                >
                  <span className="flex-grow capitalize">{role || "Select Role"}</span>
                  <IoIosArrowDown className="text-xl" />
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
            {/* Medium and large devices */}
            <div className="form-control hidden md:block">
              <label htmlFor="profileImage" className="block text-sm font-medium text-gray-700">
                Profile Picture <span className="text-red-600">*</span>
              </label>
              <input
                id="profileImage"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block text-sm file:mr-3 file:py-2 md:file:py-2.5 file:px-4 file:rounded-md file:border-0 file:bg-teal-100 focus:file:bg-teal-300 mt-1 transition-colors duration-200"
              />
              {imageError && (
                <p className="text-red-500 text-sm mt-1">{imageError}</p>
              )}
            </div>

            {/* Small device */}
            <div className="form-control block md:hidden">
              <label htmlFor="profileImageMobile" className="block text-sm font-medium text-gray-700">
                Profile Picture <span className="text-red-600">*</span>
              </label>
              <div className="flex-1">
                <label htmlFor="profileImageMobile" className="flex flex-col items-center px-4 py-2 md:py-1 lg:py-0 border-2 border-dashed border-teal-500 rounded-lg cursor-pointer hover:bg-teal-50 transition-colors">
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-sm text-center">
                      <span className="font-semibold text-teal-800">Click to upload</span>
                    </p>
                    <p className="text-xs mt-1">
                      {imageFile ? imageFile.name : 'PNG, JPG, GIF up to 5MB'}
                    </p>
                  </div>
                  <input
                    id="profileImageMobile"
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
            {/* Password */}
            <div className="form-control">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="w-full py-2 focus:outline-none bg-transparent"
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
                  className="focus:outline-none"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {(isPasswordFocused || passwordRequirements.hasValue) && renderCurrentRequirement()}
              {passwordError && (
                <p className="text-red-500 text-sm mt-1">{passwordError}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="form-control">
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                Confirm Password <span className="text-red-600">*</span>
              </label>
              <div className="flex items-center border-b border-teal-800 mb-1">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  className="w-full py-2 focus:outline-none bg-transparent"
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
                  className="focus:outline-none"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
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
              disabled={!isFormValid || loading}
              className={`w-full font-bold py-2 rounded-md transition-colors flex justify-center items-center gap-2
      ${isFormValid ?
                  "text-white bg-teal-700 hover:bg-teal-800 hover:shadow-lg cursor-pointer" :
                  "text-gray-100 bg-gray-300 cursor-not-allowed"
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