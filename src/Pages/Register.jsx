// import { useContext, useState, useEffect } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import {
//   FaEye, FaEyeSlash, FaCheck, FaUser, FaEnvelope,
//   FaPhone, FaIdCard, FaGraduationCap, FaArrowRight,
//   FaCheckCircle, FaCloudUploadAlt, FaChevronDown,
//   FaSpinner, FaShieldAlt, FaStar, FaRocket, FaGem,
//   FaTwitter, FaLinkedin, FaGithub, FaRegSmile, FaUniversity
// } from "react-icons/fa";
// import { MdOutlineAnalytics } from "react-icons/md";
// import { HiOutlineAcademicCap } from "react-icons/hi";
// import { AuthContext } from "../Providers/AuthProviders";
// import toast from "react-hot-toast";
// import { Helmet } from "react-helmet-async";
// import diuOldImage from "../../src/assets/diuLogo/diuLogo.png";

// const countryCodes = [
//   { code: '+88', flag: '🇧🇩', name: 'Bangladesh' },
// ];

// const Register = () => {
//   const { register } = useContext(AuthContext);
//   const navigate = useNavigate();

//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [imageFile, setImageFile] = useState(null);
//   const [imagePreview, setImagePreview] = useState(null);
//   const [activeTab, setActiveTab] = useState("details");
//   const [passwordFocused, setPasswordFocused] = useState(false);

//   const [formData, setFormData] = useState({
//     firstName: "",
//     lastName: "",
//     id: "",
//     email: "",
//     phone: "",
//     password: "",
//     confirmPassword: "",
//     countryCode: "+88",
//     role: ""
//   });

//   const [errors, setErrors] = useState({});
//   const [touched, setTouched] = useState({});
//   const [isCountryOpen, setIsCountryOpen] = useState(false);
//   const [isRoleOpen, setIsRoleOpen] = useState(false);

//   const [passwordChecks, setPasswordChecks] = useState({
//     length: false,
//     upper: false,
//     lower: false,
//     number: false,
//     special: false
//   });

//   const roles = [
//     { value: "student", label: "Student", icon: <HiOutlineAcademicCap className="text-lg" />, color: "from-teal-500 to-cyan-500" },
//     { value: "mentor", label: "Mentor", icon: <HiOutlineAcademicCap className="text-lg" />, color: "from-teal-600 to-cyan-600" },
//     { value: "faculty", label: "Faculty", icon: <FaGraduationCap className="text-lg" />, color: "from-teal-700 to-cyan-700" },
//   ];

//   // Check if account details section is valid
//   const isAccountDetailsValid = () => {
//     return formData.firstName &&
//       formData.id &&
//       formData.email &&
//       formData.role &&
//       formData.phone &&
//       imageFile &&
//       /@diu\.edu\.bd$/.test(formData.email) &&
//       !errors.firstName &&
//       !errors.id &&
//       !errors.email &&
//       !errors.phone &&
//       !errors.role;
//   };

//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({ ...prev, [name]: value }));
//     if (errors[name]) setErrors(prev => ({ ...prev, [name]: "" }));
//   };

//   const handleBlur = (field) => {
//     setTouched(prev => ({ ...prev, [field]: true }));
//     validateField(field, formData[field]);
//   };

//   const validateField = (field, value) => {
//     let error = "";
//     switch (field) {
//       case "firstName":
//         if (!value.trim()) error = "First name is required";
//         break;
//       case "id":
//         if (!value.trim()) error = "ID is required";
//         break;
//       case "email":
//         if (!value.trim()) error = "Email is required";
//         else if (!/^[^\s@]+@diu\.edu\.bd$/.test(value)) error = "Only @diu.edu.bd emails allowed";
//         break;
//       case "phone":
//         if (!value.trim()) error = "Phone is required";
//         else if (!/^\d{10,15}$/.test(value)) error = "10-15 digits only";
//         break;
//       case "role":
//         if (!value) error = "Please select a role";
//         break;
//     }
//     setErrors(prev => ({ ...prev, [field]: error }));
//     return !error;
//   };

//   const handlePasswordChange = (e) => {
//     const val = e.target.value;
//     setFormData(prev => ({ ...prev, password: val }));

//     const checks = {
//       length: val.length >= 10,
//       upper: /[A-Z]/.test(val),
//       lower: /[a-z]/.test(val),
//       number: (val.match(/\d/g) || []).length >= 2,
//       special: /[!@#$%^&*(),.?":{}|<>]/.test(val)
//     };
//     setPasswordChecks(checks);

//     if (errors.password) setErrors(prev => ({ ...prev, password: "" }));
//   };

//   const handleImageUpload = (e) => {
//     const file = e.target.files[0];
//     if (!file) return;

//     if (!file.type.startsWith("image/")) {
//       setErrors(prev => ({ ...prev, image: "Please select an image file" }));
//       return;
//     }
//     if (file.size > 5 * 1024 * 1024) {
//       setErrors(prev => ({ ...prev, image: "File must be less than 5MB" }));
//       return;
//     }

//     setImageFile(file);
//     setErrors(prev => ({ ...prev, image: "" }));

//     const reader = new FileReader();
//     reader.onloadend = () => setImagePreview(reader.result);
//     reader.readAsDataURL(file);
//   };

//   const isPasswordValid = () => {
//     return Object.values(passwordChecks).every(Boolean);
//   };

//   const isFormValid = () => {
//     return formData.firstName && formData.id && formData.email &&
//       formData.role && formData.phone && isPasswordValid() &&
//       formData.password === formData.confirmPassword && imageFile &&
//       /@diu\.edu\.bd$/.test(formData.email);
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!isFormValid()) return;

//     setLoading(true);
//     try {
//       const formDataToSend = new FormData();
//       Object.keys(formData).forEach(key => {
//         if (key !== "confirmPassword" && formData[key]) {
//           formDataToSend.append(key, formData[key]);
//         }
//       });
//       formDataToSend.append("phone", `${formData.countryCode}${formData.phone}`);
//       if (imageFile) formDataToSend.append("profileImage", imageFile);

//       const result = await register(formDataToSend);
//       if (result.success) {
//         toast.success("Welcome aboard! Registration successful 🎉");
//         navigate("/login", { state: { email: formData.email } });
//       } else {
//         toast.error(result.error || "Registration failed");
//       }
//     } catch (error) {
//       toast.error("Something went wrong. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Mobile Header Component
//   const MobileHeader = () => (
//     <div className="lg:hidden flex items-center justify-between mb-6 pb-4 border-b border-teal-100">
//       <div className="flex items-center gap-3">
//         <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-xl flex items-center justify-center shadow-md">
//           <FaUniversity className="text-white text-lg" />
//         </div>
//         <div>
//           <h1 className="text-gray-800 font-bold text-lg tracking-tight">DIU</h1>
//           <p className="text-teal-600 text-xs font-medium">Smart Mentoring System</p>
//         </div>
//       </div>
//       <div className="inline-flex items-center gap-1 px-2 py-1 bg-teal-50 rounded-full border border-teal-200">
//         <FaStar className="text-teal-500 text-[10px]" />
//         <span className="text-teal-700 text-[10px] font-medium">Est. 2002</span>
//       </div>
//     </div>
//   );

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white to-teal-50 relative overflow-hidden p-4">
//       <Helmet><title>Join SMS | Smart Mentoring System</title></Helmet>

//       {/* Animated background elements with teal colors */}
//       {/* <div className="absolute inset-0 overflow-hidden">
//         <div className="absolute w-[500px] h-[500px] bg-gradient-to-r from-teal-500/10 to-cyan-500/10 rounded-full blur-3xl -top-48 -right-48 animate-pulse"></div>
//         <div className="absolute w-[500px] h-[500px] bg-gradient-to-r from-teal-500/10 to-cyan-500/10 rounded-full blur-3xl -bottom-48 -left-48 animate-pulse delay-1000"></div>
//         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] bg-gradient-to-r from-teal-500/5 to-cyan-500/5 rounded-full blur-3xl"></div>
//       </div> */}

//       <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//       <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//       <div className="w-full max-w-7xl grid lg:grid-cols-2 gap-6 relative z-10">

//         {/* Left Side - White/Teal Brand Section with DIU Old Image (Hidden on mobile) */}
//         <div className="hidden lg:flex flex-col justify-between bg-white/90 backdrop-blur-md rounded-3xl border border-teal-100 shadow-xl p-8 relative overflow-hidden group">
//           {/* DIU Old Image Background */}
//           <div className="absolute inset-0 opacity-20">
//             <img
//               src={diuOldImage}
//               alt="DIU Heritage"
//               className="w-full h-full object-cover"
//             />
//           </div>

//           {/* Overlay gradient for readability */}
//           <div className="absolute inset-0 bg-gradient-to-br from-white via-white/95 to-teal-50/90"></div>

//           <div className="relative z-10">
//             <div className="flex items-center gap-3 mb-5">
//               <div className="w-32 p-2 rounded-2xl border border-gray-200 flex items-center justify-center shadow-md">
//                 <img
//                   src={diuOldImage}
//                   alt="DIU Heritage"
//                   className="w-full object-cover"
//                 />
//               </div>
//               <div>
//                 <h1 className="text-gray-800 font-bold text-2xl tracking-tight">SMS</h1>
//                 <p className="text-teal-600 text-xs font-medium">Smart Mentoring System</p>
//               </div>
//             </div>

//             <div className="space-y-6 mb-10">
//               {/* <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 rounded-full border border-teal-200">
//                 <FaStar className="text-teal-500 text-xs" />
//                 <span className="text-teal-700 text-xs font-medium">Per aspera ad astra</span>
//               </div> */}

//               <h2 className="text-4xl font-bold text-gray-800 leading-tight">
//                 Preserving Excellence,
//                 <span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent"> Embracing Innovation</span>
//               </h2>

//               <p className="text-gray-600 leading-relaxed">
//                 Join the legacy of Daffodil International University. Experience quality education,
//                 personalized mentorship, and a community that cares about your success.
//               </p>
//             </div>

//             <div className="space-y-1">
//               {[
//                 { icon: <FaRocket className="text-teal-600" />, text: "Legacy of academic excellence since 2002" },
//                 { icon: <MdOutlineAnalytics className="text-teal-600" />, text: "Modern mentorship with traditional values" },
//                 { icon: <FaShieldAlt className="text-teal-600" />, text: "Your trusted partner in education" },
//               ].map((item, i) => (
//                 <div key={i} className="flex items-center gap-3 text-gray-700 group/item">
//                   <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center group-hover/item:bg-teal-100 transition">
//                     {item.icon}
//                   </div>
//                   <span className="text-sm font-medium">{item.text}</span>
//                 </div>
//               ))}
//             </div>

//             {/* Heritage note */}
//             {/* <div className="mt-8 pt-6 border-t border-teal-100">
//               <p className="text-xs text-gray-500 italic">
//                 "Committed to creating leaders for tomorrow's world"
//               </p>
//             </div> */}
//           </div>
//         </div>

//         {/* Right Side - White/Themed Form Card */}
//         <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-teal-100 shadow-xl overflow-hidden">
//           <div className="p-6 sm:p-8">
//             {/* Mobile Header - Shows on small and medium screens */}
//             <MobileHeader />

//             {/* Tab Navigation with teal colors */}
//             {/* <div className="flex gap-2 mb-8 bg-teal-50 rounded-xl p-1">
//               {[
//                 { id: "details", label: "Account", icon: <FaUser className="text-sm" /> },
//                 { id: "security", label: "Security", icon: <FaShieldAlt className="text-sm" /> },
//               ].map(tab => (
//                 <button
//                   key={tab.id}
//                   onClick={() => setActiveTab(tab.id)}
//                   className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 ${activeTab === tab.id
//                       ? "bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md"
//                       : "text-gray-600 hover:text-teal-600 hover:bg-teal-100/50"
//                     }`}
//                 >
//                   {tab.icon}
//                   <span className="text-sm font-medium">{tab.label}</span>
//                 </button>
//               ))}
//             </div> */}

//             <form onSubmit={handleSubmit} className="space-y-5">
//               {activeTab === "details" ? (
//                 <>
//                   {/* Name Row */}
//                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                     <div>
//                       <label className="block text-sm font-semibold text-gray-700 mb-2">First name *</label>
//                       <input
//                         type="text"
//                         name="firstName"
//                         value={formData.firstName}
//                         onChange={handleInputChange}
//                         onBlur={() => handleBlur("firstName")}
//                         className={`w-full px-4 py-3 bg-gray-50 border ${errors.firstName && touched.firstName ? 'border-red-500' : 'border-gray-200'
//                           } rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition`}
//                         placeholder="Alex"
//                       />
//                       {errors.firstName && touched.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
//                     </div>
//                     <div>
//                       <label className="block text-sm font-semibold text-gray-700 mb-2">Last name</label>
//                       <input
//                         type="text"
//                         name="lastName"
//                         value={formData.lastName}
//                         onChange={handleInputChange}
//                         className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition"
//                         placeholder="Morgan"
//                       />
//                     </div>
//                   </div>

//                   {/* ID & Email */}
//                   <div className="grid  grid-cols-1 md:grid-cols-2 gap-4">
//                     <div>
//                       <label className="block text-sm font-semibold text-gray-700 mb-2">Student ID *</label>
//                       <div className="relative">
//                         {/* <FaIdCard className="absolute left-3 top-[1.19rem] text-gray-400 text-sm" /> */}
//                         <input
//                           type="text"
//                           name="id"
//                           value={formData.id}
//                           onChange={handleInputChange}
//                           onBlur={() => handleBlur("id")}
//                           className={`w-full px-4 py-3 bg-gray-50 border ${errors.id && touched.id ? 'border-red-500' : 'border-gray-200'
//                             } rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition`}
//                           placeholder="2024-1-60-001"
//                         />
//                       </div>
//                       {errors.id && touched.id && <p className="text-red-500 text-xs mt-1">{errors.id}</p>}
//                     </div>
//                     <div>
//                       <label className="block text-sm font-semibold text-gray-700 mb-2">Email *</label>
//                       <div className="relative">
//                         {/* <FaEnvelope className="absolute left-3 top-3.5 text-gray-400 text-sm" /> */}
//                         <input
//                           type="email"
//                           name="email"
//                           value={formData.email}
//                           onChange={handleInputChange}
//                           onBlur={() => handleBlur("email")}
//                           className={`w-full px-4 py-3 bg-gray-50 border ${errors.email && touched.email ? 'border-red-500' : 'border-gray-200'
//                             } rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition`}
//                           placeholder="name@diu.edu.bd"
//                         />
//                       </div>
//                       {errors.email && touched.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
//                     </div>
//                   </div>

//                   {/* Phone & Role */}
//                   <div className="grid  grid-cols-1 md:grid-cols-2 gap-4">
//                     <div>
//                       <label className="block text-sm font-semibold text-gray-700 mb-2">Phone *</label>
//                       <div className="flex gap-2">
//                         <div className="relative">
//                           <button
//                             type="button"
//                             onClick={() => setIsCountryOpen(!isCountryOpen)}
//                             className="h-[46px] px-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 flex items-center gap-1 hover:bg-gray-100 transition"
//                           >
//                             <span>{formData.countryCode}</span>
//                             <FaChevronDown className="text-xs" />
//                           </button>
//                           {isCountryOpen && (
//                             <div className="absolute z-20 mt-1 w-[4.5rem] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
//                               {countryCodes.map(c => (
//                                 <button
//                                   key={c.code}
//                                   type="button"
//                                   onClick={() => {
//                                     setFormData(prev => ({ ...prev, countryCode: c.code }));
//                                     setIsCountryOpen(false);
//                                   }}
//                                   className="w-full px-3 py-2 text-left hover:bg-teal-50 text-gray-700 text-sm flex items-center gap-2"
//                                 >
//                                   <span>{c.flag}</span>
//                                   <span>{c.code}</span>
//                                 </button>
//                               ))}
//                             </div>
//                           )}
//                         </div>
//                         <div className="relative flex-1">
//                           {/* <FaPhone className="absolute left-3 top-3.5 text-gray-400 text-sm" /> */}
//                           <input
//                             type="tel"
//                             name="phone"
//                             value={formData.phone}
//                             onChange={handleInputChange}
//                             onBlur={() => handleBlur("phone")}
//                             className={`w-full px-4 py-3 bg-gray-50 border ${errors.phone && touched.phone ? 'border-red-500' : 'border-gray-200'
//                               } rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition`}
//                             placeholder="1712345678"
//                           />
//                         </div>
//                       </div>
//                       {errors.phone && touched.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
//                     </div>
//                     <div>
//                       <label className="block text-sm font-semibold text-gray-700 mb-2">Role *</label>
//                       <div className="relative">
//                         <button
//                           type="button"
//                           onClick={() => setIsRoleOpen(!isRoleOpen)}
//                           className={`w-full px-4 py-3 bg-gray-50 border ${errors.role ? 'border-red-500' : 'border-gray-200'
//                             } rounded-xl text-left flex items-center justify-between transition hover:bg-gray-100`}
//                         >
//                           <span className={formData.role ? "text-gray-800" : "text-gray-400"}>
//                             {formData.role ? roles.find(r => r.value === formData.role)?.label : "Select your role"}
//                           </span>
//                           <FaChevronDown className={`text-gray-400 text-xs transition ${isRoleOpen ? "rotate-180" : ""}`} />
//                         </button>
//                         {isRoleOpen && (
//                           <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
//                             {roles.map(role => (
//                               <button
//                                 key={role.value}
//                                 type="button"
//                                 onClick={() => {
//                                   setFormData(prev => ({ ...prev, role: role.value }));
//                                   setIsRoleOpen(false);
//                                   setErrors(prev => ({ ...prev, role: "" }));
//                                 }}
//                                 className="w-full px-4 py-3 text-left hover:bg-teal-50 flex items-center justify-between transition group"
//                               >
//                                 <div className="flex items-center gap-2">
//                                   <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${role.color} flex items-center justify-center`}>
//                                     {role.icon}
//                                   </div>
//                                   <span className="text-gray-700">{role.label}</span>
//                                 </div>
//                                 {formData.role === role.value && <FaCheck className="text-teal-600 text-xs" />}
//                               </button>
//                             ))}
//                           </div>
//                         )}
//                       </div>
//                       {errors.role && <p className="text-red-500 text-xs mt-1">{errors.role}</p>}
//                     </div>
//                   </div>

//                   {/* Profile Picture */}
//                   <div>
//                     <label className="block text-sm font-semibold text-gray-700 mb-2">Profile Picture *</label>
//                     <label className="flex items-center justify-between w-full p-3 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-teal-400 transition group">
//                       <div className="flex items-center gap-3">
//                         {imagePreview ? (
//                           <img src={imagePreview} alt="Preview" className="w-10 h-10 rounded-full object-cover" />
//                         ) : (
//                           <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-100 to-cyan-100 flex items-center justify-center">
//                             <FaRegSmile className="text-teal-600" />
//                           </div>
//                         )}
//                         <div>
//                           <p className="text-gray-800 text-sm font-medium">Upload photo</p>
//                           <p className="text-gray-500 text-xs">PNG, JPG up to 5MB</p>
//                         </div>
//                       </div>
//                       <FaCloudUploadAlt className="text-gray-400 group-hover:text-teal-600 transition" />
//                       <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
//                     </label>
//                     {errors.image && <p className="text-red-500 text-xs mt-1">{errors.image}</p>}
//                   </div>

//                   {/* Continue to Security Button - Only shows when account details are valid */}
//                   {isAccountDetailsValid() && (
//                     <div className="pt-2">
//                       <button
//                         type="button"
//                         onClick={() => setActiveTab("security")}
//                         className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2"
//                       >
//                         Continue to Security <FaArrowRight className="text-sm" />
//                       </button>
//                     </div>
//                   )}
//                 </>
//               ) : (
//                 // Security Tab - Password Section
//                 <div className="space-y-5">
//                   <div>
//                     <label className="block text-sm font-semibold text-gray-700 mb-2">Create Password *</label>
//                     <div className="relative">
//                       <input
//                         type={showPassword ? "text" : "password"}
//                         value={formData.password}
//                         onChange={handlePasswordChange}
//                         onFocus={() => setPasswordFocused(true)}
//                         onBlur={() => setPasswordFocused(false)}
//                         className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition pr-10"
//                         placeholder="••••••••"
//                       />
//                       <button
//                         type="button"
//                         onClick={() => setShowPassword(!showPassword)}
//                         className="absolute right-3 top-[1.1rem] text-gray-400 hover:text-teal-600"
//                       >
//                         {showPassword ? <FaEyeSlash /> : <FaEye />}
//                       </button>
//                     </div>
//                   </div>

//                   {/* Password Requirements */}
//                   <div className="space-y-2 p-4 bg-gray-50 rounded-xl border border-gray-200">
//                     <p className="text-xs font-semibold text-gray-600 mb-2">Password requirements:</p>
//                     <div className="grid grid-cols-2 gap-2">
//                       {[
//                         { key: "length", label: "At least 10 characters" },
//                         { key: "upper", label: "One uppercase letter" },
//                         { key: "lower", label: "One lowercase letter" },
//                         { key: "number", label: "At least 2 numbers" },
//                         { key: "special", label: "One special character" }
//                       ].map(req => (
//                         <div key={req.key} className="flex items-center gap-2">
//                           <div className={`w-4 h-4 rounded-full flex items-center justify-center ${passwordChecks[req.key] ? 'bg-green-100 border-green-500' : 'bg-gray-200 border-gray-300'
//                             } border`}>
//                             {passwordChecks[req.key] && <FaCheck className="text-green-600 text-[8px]" />}
//                           </div>
//                           <span className={`text-xs ${passwordChecks[req.key] ? 'text-green-700' : 'text-gray-500'
//                             }`}>{req.label}</span>
//                         </div>
//                       ))}
//                     </div>
//                   </div>

//                   <div>
//                     <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password *</label>
//                     <div className="relative">
//                       <input
//                         type={showConfirmPassword ? "text" : "password"}
//                         name="confirmPassword"
//                         value={formData.confirmPassword}
//                         onChange={handleInputChange}
//                         className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition pr-10"
//                         placeholder="••••••••"
//                       />
//                       <button
//                         type="button"
//                         onClick={() => setShowConfirmPassword(!showConfirmPassword)}
//                         className="absolute right-3 top-[1.1rem] text-gray-400 hover:text-teal-600"
//                       >
//                         {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
//                       </button>
//                     </div>
//                     {formData.confirmPassword && formData.password === formData.confirmPassword && (
//                       <p className="text-green-600 text-xs mt-2 flex items-center gap-1">
//                         <FaCheck className="text-xs" /> Passwords match
//                       </p>
//                     )}
//                     {formData.confirmPassword && formData.password !== formData.confirmPassword && (
//                       <p className="text-red-500 text-xs mt-2">Passwords do not match</p>
//                     )}
//                   </div>
//                 </div>
//               )}

//               {/* Action Buttons - Only show on security tab */}
//               {activeTab === "security" && (
//                 <div className="flex gap-3 pt-4">
//                   <button
//                     type="button"
//                     onClick={() => setActiveTab("details")}
//                     className="flex-1 py-3 rounded-xl bg-gray-100 border border-gray-200 text-gray-700 font-semibold hover:bg-gray-200 transition"
//                   >
//                     Back
//                   </button>
//                   <button
//                     type="submit"
//                     disabled={!isFormValid() || loading}
//                     className={`flex-1 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${isFormValid() && !loading
//                       ? "bg-gradient-to-r from-teal-600 to-cyan-600 text-white hover:shadow-lg"
//                       : "bg-gray-100 text-gray-400 cursor-not-allowed"
//                       }`}
//                   >
//                     {loading ? <FaSpinner className="animate-spin" /> : <><FaRocket /> Register</>}
//                   </button>
//                 </div>
//               )}
//             </form>

//             {/* Login Link */}
//             <div className="text-center mt-6">
//               <p className="text-sm">
//                 Already have an account?{" "}
//                 <Link to="/login" className="text-red-600 hover:text-red-700 font-semibold transition">
//                   Log in
//                 </Link>
//               </p>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Register;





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

      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-5 items-center lg:px-0">
        {/* Left Side */}
        <div className="hidden lg:block">
          <img src={diuLogo} alt="Daffodil International University" className="h-12 md:h-14 drop-shadow mb-4" />
          <h3 className="text-2xl md:text-3xl font-bold mb-4">Welcome to SMS</h3>
          <p className="max-w-xs lg:max-w-sm">Join our <span className="font-medium">Smart Mentoring System (SMS)</span> of students and teachers</p>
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
          <div className="text-center mb-6">
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-1.5">Create a New Account</h2>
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
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('firstName') ? 'First Name' : ''}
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
                <label htmlFor="lastName" className="block text-sm font-medium mb-1">
                  Last Name (Optional)
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('lastName') ? 'Last Name' : ''}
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
                <label htmlFor="email" className="block text-sm font-medium mb-1">
                  Employee/Student Email <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('email') ? 'Email' : ''}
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
                    placeholder={shouldShowPlaceholder('phone') ? 'Phone Number' : ''}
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
                <label htmlFor="role" className="block text-sm font-medium mb-1">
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
                    className="flex items-center justify-between border-2 border-gray-400 rounded-lg px-3 py-2 cursor-pointer focus:border-teal-600 transition-colors"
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
                <label htmlFor="profileImage" className="flex flex-col items-center w-full px-4 py-1 border-2 border-dashed border-gray-400 rounded-lg cursor-pointer hover:border-teal-500 hover:bg-teal-50 transition-colors focus-within:border-teal-600">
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
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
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
                <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1">
                  Confirm Password <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center border-2 border-gray-400 rounded-lg px-3 py-2 focus-within:border-teal-600 transition-colors">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    className="w-full focus:outline-none bg-transparent placeholder:text-gray-500"
                    placeholder={shouldShowPlaceholder('confirmPassword') ? 'Confirm Password' : ''}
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
//                     placeholder={shouldShowPlaceholder('firstName') ? 'First Name' : ''}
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
//                     placeholder={shouldShowPlaceholder('lastName') ? 'Last Name' : ''}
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
//                     placeholder={shouldShowPlaceholder('email') ? 'Email' : ''}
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
//                     placeholder={shouldShowPlaceholder('phone') ? 'Phone Number' : ''}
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
//                     placeholder={shouldShowPlaceholder('password') ? 'Password' : ''}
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
//                     placeholder={shouldShowPlaceholder('confirmPassword') ? 'Confirm Password' : ''}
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