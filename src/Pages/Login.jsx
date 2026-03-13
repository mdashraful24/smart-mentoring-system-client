import { useContext, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
import { AuthContext } from "../Providers/AuthProviders";
import toast from "react-hot-toast";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import Swal from "sweetalert2";
import { Helmet } from "react-helmet-async";

const Login = () => {
  const { login } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);

  // Set initial values from registration if available
  useEffect(() => {
    // Check if we have data from registration
    if (location.state?.registeredId && location.state?.registeredEmail) {
      setEmployeeId(location.state.registeredId);
      setEmail(location.state.registeredEmail);

      // Clear the state so it doesn't persist on refresh
      window.history.replaceState({}, document.title);
    } else {
      // Load saved credentials from localStorage (your existing logic)
      const savedEmployeeId = localStorage.getItem("rememberedEmployeeId");
      const savedEmail = localStorage.getItem("rememberedEmail");

      if (savedEmployeeId && savedEmail) {
        setEmployeeId(savedEmployeeId);
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }
  }, [location.state]);

  const handleFocus = (field) => {
    setFocusedField(field);
  };

  const handleBlur = () => {
    setFocusedField(null);
  };

  const handleRememberMeChange = (e) => {
    setRememberMe(e.target.checked);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!employeeId || !email || !password) {
      toast.error("Please fill in all fields.");
      return;
    }

    setError("");
    setLoading(true);

    const loginSwal = Swal.fire({
      title: '<span id="deleting-text" class="text-xl text-white text-center">Logging in<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
      allowOutsideClick: false,
      showConfirmButton: false,
      background: 'none',
      backdrop: `
        url("/images/confetti-teal.svg")
        rgba(0,0,0,0.6)
        no-repeat
        center top
      `,
      didOpen: () => {
        const dotSpan = document.querySelector('.dot-animate');
        if (!dotSpan) return;
        let dots = 1;
        const interval = setInterval(() => {
          dots = (dots % 3) + 1;
          dotSpan.textContent = '.'.repeat(dots);
        }, 400);
        loginSwal.interval = interval;
      },
      willClose: () => {
        if (loginSwal.interval) {
          clearInterval(loginSwal.interval);
        }
      },
    });

    try {
      const result = await login(employeeId, email, password);

      if (result.success) {
        // Handle remember me functionality
        if (rememberMe) {
          localStorage.setItem("rememberedEmployeeId", employeeId);
          localStorage.setItem("rememberedEmail", email);
        } else {
          localStorage.removeItem("rememberedEmployeeId");
          localStorage.removeItem("rememberedEmail");
        }

        loginSwal.close();
        setEmployeeId("");
        setEmail("");
        setPassword("");
        toast.success("Successfully Login!");
        navigate("/");
      } else {
        loginSwal.close();
        toast.error(result.error || "Login failed");
        setError(result.error || "Login failed");
      }
    } catch (error) {
      console.error("Login error:", error);
      loginSwal.close();
      const errorMsg = error.response?.data?.error || "Login failed. Please try again.";
      toast.error(errorMsg);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen md:flex md:items-center md:justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden pt-4 md:pt-0">
      <Helmet>
        <title>Login | Smart Mentoring System</title>
      </Helmet>

      {/* Decorative blurred circles */}
      <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
      <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-5 items-center px-4">
        {/* Left / Branding Panel */}
        <div className="hidden md:flex flex-col items-center md:items-start text-center md:text-left gap-4">
          <img
            src={diuLogo}
            alt="Daffodil International University"
            className="h-12 md:h-14 drop-shadow"
          />
          <h1 className="text-2xl md:text-3xl font-bold">
            Welcome back
          </h1>
          <p className="max-w-xs lg:max-w-sm">
            Log in to access your account, continue your progress, and stay connected.
          </p>
        </div>

        {/* Right / Form Card */}
        <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full max-w-md mx-auto">
          <div className="flex justify-center md:hidden mb-4">
            <img
              src={diuLogo}
              alt="Daffodil International University"
              className="h-10"
            />
          </div>

          <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
            Login Panel
          </h2>

          <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

          {error && (
            <div
              className="bg-red-50 border-l-4 border-red-500 text-sm text-red-700 p-2 mt-5 rounded"
              role="alert"
            >
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8">
            {/* Employee / Student ID */}
            <div className="relative group">
              <label
                htmlFor="employeeId"
                className={`absolute left-0 transition-all duration-300 pointer-events-none ${employeeId
                  ? "-top-3 text-teal-700 font-medium"
                  : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
                  }`}
              >
                Employee or Student ID
              </label>
              <div className="relative">
                <div className="flex items-center border-b-2 border-slate-400 pt-2">
                  <input
                    type="text"
                    id="employeeId"
                    name="employeeId"
                    className="w-full py-1.5 focus:outline-none bg-transparent"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    onFocus={() => handleFocus("employeeId")}
                    onBlur={handleBlur}
                    aria-label="Employee or Student ID"
                    autoComplete="username"
                  />
                  <FaUser className="ml-2 group-focus-within:text-teal-700" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "employeeId" ? "w-full" : "w-0"
                    }`}
                ></div>
              </div>
            </div>

            {/* Email */}
            <div className="relative mt-8 group">
              <label
                htmlFor="email"
                className={`absolute left-0 transition-all duration-300 pointer-events-none ${email
                  ? "-top-3 text-teal-700 font-medium"
                  : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
                  }`}
              >
                Email
              </label>
              <div className="relative">
                <div className="flex items-center border-b-2 border-slate-400 pt-2">
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="w-full py-1.5 focus:outline-none bg-transparent"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => handleFocus("email")}
                    onBlur={handleBlur}
                    aria-label="Email"
                    autoComplete="email"
                  />
                  <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "email" ? "w-full" : "w-0"
                    }`}
                ></div>
              </div>
            </div>

            {/* Password */}
            <div className="relative mt-8 group">
              <label
                htmlFor="password"
                className={`absolute left-0 transition-all duration-300 pointer-events-none ${password
                  ? "-top-3 text-teal-700 font-medium"
                  : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
                  }`}
              >
                Password
              </label>
              <div className="relative">
                <div className="flex items-center border-b-2 border-slate-400 pt-2">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    className="w-full py-1.5 focus:outline-none bg-transparent"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => handleFocus("password")}
                    onBlur={handleBlur}
                    aria-label="Password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ml-2 focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <FaEyeSlash className="group-focus-within:text-teal-700" />
                    ) : (
                      <FaEye className="group-focus-within:text-teal-700" />
                    )}
                  </button>
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "password" ? "w-full" : "w-0"
                    }`}
                ></div>
              </div>
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="mt-4 mb-6 flex items-center justify-between">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="rememberMe"
                  name="rememberMe"
                  checked={rememberMe}
                  onChange={handleRememberMeChange}
                  className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                />
                <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700">
                  Remember me
                </label>
              </div>
              <Link
                to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
                className="text-sm font-medium text-teal-800 hover:underline transition-all duration-300"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit */}
            <button
              className={`w-full font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading
                ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed"
                : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
                } text-white`}
              type="submit"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}{" "}
              <span>
                <FaLocationArrow />
              </span>
            </button>
          </form>

          <div className="text-sm md:text-base font-medium text-center mt-4">
            <span>Don't have an account? Go to </span>
            <Link
              to="/register"
              className="text-red-600 hover:underline transition-colors duration-300"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;









// Final
// import { useContext, useState, useEffect } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
// import { AuthContext } from "../Providers/AuthProviders";
// import toast from "react-hot-toast";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
// import Swal from "sweetalert2";
// import { Helmet } from "react-helmet-async";

// const Login = () => {
//   const { login } = useContext(AuthContext);
//   const navigate = useNavigate();
//   const [showPassword, setShowPassword] = useState(false);
//   const [employeeId, setEmployeeId] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [focusedField, setFocusedField] = useState(null);
//   const [rememberMe, setRememberMe] = useState(false);

//   // Load saved credentials on component mount
//   useEffect(() => {
//     const savedEmployeeId = localStorage.getItem("rememberedEmployeeId");
//     const savedEmail = localStorage.getItem("rememberedEmail");

//     if (savedEmployeeId && savedEmail) {
//       setEmployeeId(savedEmployeeId);
//       setEmail(savedEmail);
//       setRememberMe(true);
//     }
//   }, []);

//   const handleFocus = (field) => {
//     setFocusedField(field);
//   };

//   const handleBlur = () => {
//     setFocusedField(null);
//   };

//   const handleRememberMeChange = (e) => {
//     setRememberMe(e.target.checked);
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     if (!employeeId || !email || !password) {
//       toast.error("Please fill in all fields.");
//       return;
//     }

//     setError("");
//     setLoading(true);

//     const loginSwal = Swal.fire({
//       title: '<span id="deleting-text" class="text-xl text-white text-center">Logging in<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
//       allowOutsideClick: false,
//       showConfirmButton: false,
//       background: 'none',
//       backdrop: `
//         url("/images/confetti-teal.svg")
//         rgba(0,0,0,0.6)
//         no-repeat
//         center top
//       `,
//       didOpen: () => {
//         const dotSpan = document.querySelector('.dot-animate');
//         if (!dotSpan) return;
//         let dots = 1;
//         const interval = setInterval(() => {
//           dots = (dots % 3) + 1;
//           dotSpan.textContent = '.'.repeat(dots);
//         }, 400);
//         loginSwal.interval = interval;
//       },
//       willClose: () => {
//         if (loginSwal.interval) {
//           clearInterval(loginSwal.interval);
//         }
//       },
//     });

//     try {
//       const result = await login(employeeId, email, password);

//       if (result.success) {
//         // Handle remember me functionality
//         if (rememberMe) {
//           localStorage.setItem("rememberedEmployeeId", employeeId);
//           localStorage.setItem("rememberedEmail", email);
//         } else {
//           localStorage.removeItem("rememberedEmployeeId");
//           localStorage.removeItem("rememberedEmail");
//         }

//         loginSwal.close();
//         setEmployeeId("");
//         setEmail("");
//         setPassword("");
//         toast.success("Successfully Login!");
//         navigate("/");
//       } else {
//         loginSwal.close();
//         toast.error(result.error || "Login failed");
//         setError(result.error || "Login failed");
//       }
//     } catch (error) {
//       console.error("Login error:", error);
//       loginSwal.close();
//       const errorMsg = error.response?.data?.error || "Login failed. Please try again.";
//       toast.error(errorMsg);
//       setError(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen md:flex md:items-center md:justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden pt-4 md:pt-0">
//       <Helmet>
//         <title>Login | Smart Mentoring System</title>
//       </Helmet>

//       {/* Decorative blurred circles */}
//       <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//       <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//       <div className="w-full max-w-6xl grid md:grid-cols-2 gap-5 items-center px-4">
//         {/* Left / Branding Panel */}
//         <div className="hidden md:flex flex-col items-center md:items-start text-center md:text-left gap-4">
//           <img
//             src={diuLogo}
//             alt="Daffodil International University"
//             className="h-12 md:h-14 drop-shadow"
//           />
//           <h1 className="text-2xl md:text-3xl font-bold">
//             Welcome back
//           </h1>
//           <p className="max-w-xs lg:max-w-sm">
//             Log in to access your account, continue your progress, and stay connected.
//           </p>
//         </div>

//         {/* Right / Form Card */}
//         <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full max-w-md mx-auto">
//           <div className="flex justify-center md:hidden mb-4">
//             <img
//               src={diuLogo}
//               alt="Daffodil International University"
//               className="h-10"
//             />
//           </div>

//           <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
//             Login Panel
//           </h2>

//           <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

//           {error && (
//             <div
//               className="bg-red-50 border-l-4 border-red-500 text-sm text-red-700 p-2 mt-5 rounded"
//               role="alert"
//             >
//               <p>{error}</p>
//             </div>
//           )}

//           <form onSubmit={handleSubmit} className="mt-8">
//             {/* Employee / Student ID */}
//             <div className="relative group">
//               <label
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${employeeId
//                   ? "-top-3 text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                   }`}
//               >
//                 Employee or Student ID
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type="text"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={employeeId}
//                     onChange={(e) => setEmployeeId(e.target.value)}
//                     onFocus={() => handleFocus("employeeId")}
//                     onBlur={handleBlur}
//                     aria-label="Employee or Student ID"
//                   />
//                   <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "employeeId" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Email */}
//             <div className="relative mt-8 group">
//               <label
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${email
//                   ? "-top-3 text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                   }`}
//               >
//                 Email
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type="email"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={email}
//                     onChange={(e) => setEmail(e.target.value)}
//                     onFocus={() => handleFocus("email")}
//                     onBlur={handleBlur}
//                     aria-label="Email"
//                   />
//                   <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "email" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Password */}
//             <div className="relative mt-8 group">
//               <label
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${password
//                   ? "-top-3 text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                   }`}
//               >
//                 Password
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type={showPassword ? "text" : "password"}
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={password}
//                     onChange={(e) => setPassword(e.target.value)}
//                     onFocus={() => handleFocus("password")}
//                     onBlur={handleBlur}
//                     aria-label="Password"
//                   />
//                   <button
//                     type="button"
//                     onClick={() => setShowPassword(!showPassword)}
//                     className="ml-2 focus:outline-none"
//                     aria-label={showPassword ? "Hide password" : "Show password"}
//                   >
//                     {showPassword ? (
//                       <FaEyeSlash className="group-focus-within:text-teal-700" />
//                     ) : (
//                       <FaEye className="group-focus-within:text-teal-700" />
//                     )}
//                   </button>
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "password" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Remember Me and Forgot Password */}
//             <div className="mt-4 mb-6 flex items-center justify-between">
//               <div className="flex items-center">
//                 <input
//                   type="checkbox"
//                   id="rememberMe"
//                   checked={rememberMe}
//                   onChange={handleRememberMeChange}
//                   className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
//                 />
//                 <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700">
//                   Remember me
//                 </label>
//               </div>
//               <Link
//                 to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
//                 className="text-sm font-medium text-teal-800 hover:underline transition-all duration-300"
//               >
//                 Forgot Password?
//               </Link>
//             </div>

//             {/* Submit */}
//             <button
//               className={`w-full font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading
//                 ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed"
//                 : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
//                 } text-white`}
//               type="submit"
//               disabled={loading}
//             >
//               {loading ? "Logging in..." : "Login"}{" "}
//               <span>
//                 <FaLocationArrow />
//               </span>
//             </button>
//           </form>

//           <div className="text-sm md:text-base font-medium text-center mt-4">
//             <span>Don't have an account? Go to </span>
//             <Link
//               to="/register"
//               className="text-red-600 hover:underline transition-colors duration-300"
//             >
//               Register
//             </Link>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Login;








// // Without Remember Me
// import { useContext, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
// import { AuthContext } from "../Providers/AuthProviders";
// import toast from "react-hot-toast";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
// import Swal from "sweetalert2";
// import { Helmet } from "react-helmet-async";

// const Login = () => {
//   const { login } = useContext(AuthContext);
//   const navigate = useNavigate();
//   const [showPassword, setShowPassword] = useState(false);
//   const [employeeId, setEmployeeId] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [focusedField, setFocusedField] = useState(null);

//   const handleFocus = (field) => {
//     setFocusedField(field);
//   };

//   const handleBlur = () => {
//     setFocusedField(null);
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     if (!employeeId || !email || !password) {
//       toast.error("Please fill in all fields.");
//       return;
//     }

//     setError("");
//     setLoading(true);

//     const loginSwal = Swal.fire({
//       title: '<span id="deleting-text" class="text-xl text-white text-center">Logging in<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
//       allowOutsideClick: false,
//       showConfirmButton: false,
//       background: 'none',
//       backdrop: `
//         url("/images/confetti-teal.svg")
//         rgba(0,0,0,0.6)
//         no-repeat
//         center top
//       `,
//       didOpen: () => {
//         const dotSpan = document.querySelector('.dot-animate');
//         if (!dotSpan) return;
//         let dots = 1;
//         const interval = setInterval(() => {
//           dots = (dots % 3) + 1;
//           dotSpan.textContent = '.'.repeat(dots);
//         }, 400);
//         loginSwal.interval = interval;
//       },
//       willClose: () => {
//         if (loginSwal.interval) {
//           clearInterval(loginSwal.interval);
//         }
//       },
//     });

//     try {
//       const result = await login(employeeId, email, password);

//       if (result.success) {
//         loginSwal.close();
//         setEmployeeId("");
//         setEmail("");
//         setPassword("");
//         toast.success("Successfully Login!");
//         navigate("/");
//       } else {
//         loginSwal.close();
//         toast.error(result.error || "Login failed");
//         setError(result.error || "Login failed");
//       }
//     } catch (error) {
//       console.error("Login error:", error);
//       loginSwal.close();
//       const errorMsg = error.response?.data?.error || "Login failed. Please try again.";
//       toast.error(errorMsg);
//       setError(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen md:flex md:items-center md:justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden pt-4 md:pt-0">
//       <Helmet>
//         <title>Login | Smart Mentoring System</title>
//       </Helmet>

//       {/* Decorative blurred circles */}
//       <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//       <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//       <div className="w-full max-w-6xl grid md:grid-cols-2 gap-5 items-center px-4">
//         {/* Left / Branding Panel */}
//         <div className="hidden md:flex flex-col items-center md:items-start text-center md:text-left gap-4">
//           <img
//             src={diuLogo}
//             alt="Daffodil International University"
//             className="h-12 md:h-14 drop-shadow"
//           />
//           <h1 className="text-2xl md:text-3xl font-bold">
//             Welcome back
//           </h1>
//           <p className="max-w-xs lg:max-w-sm">
//             Log in to access your account, continue your progress, and stay connected.
//           </p>
//         </div>

//         {/* Right / Form Card */}
//         <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full max-w-md mx-auto">
//           <div className="flex justify-center md:hidden mb-4">
//             <img
//               src={diuLogo}
//               alt="Daffodil International University"
//               className="h-10"
//             />
//           </div>

//           <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
//             Login Panel
//           </h2>

//           <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

//           {error && (
//             <div
//               className="bg-red-50 border-l-4 border-red-500 text-sm text-red-700 p-2 mt-5 rounded"
//               role="alert"
//             >
//               <p>{error}</p>
//             </div>
//           )}

//           <form onSubmit={handleSubmit} className="mt-8">
//             {/* Employee / Student ID */}
//             <div className="relative group">
//               <label
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${employeeId
//                   ? "-top-3 text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                   }`}
//               >
//                 Employee or Student ID
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type="text"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={employeeId}
//                     onChange={(e) => setEmployeeId(e.target.value)}
//                     onFocus={() => handleFocus("employeeId")}
//                     onBlur={handleBlur}
//                     aria-label="Employee or Student ID"
//                   />
//                   <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "employeeId" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Email */}
//             <div className="relative mt-8 group">
//               <label
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${email
//                   ? "-top-3 text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                   }`}
//               >
//                 Email
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type="email"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={email}
//                     onChange={(e) => setEmail(e.target.value)}
//                     onFocus={() => handleFocus("email")}
//                     onBlur={handleBlur}
//                     aria-label="Email"
//                   />
//                   <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "email" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Password */}
//             <div className="relative mt-8 group">
//               <label
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${password
//                   ? "-top-3 text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                   }`}
//               >
//                 Password
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type={showPassword ? "text" : "password"}
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={password}
//                     onChange={(e) => setPassword(e.target.value)}
//                     onFocus={() => handleFocus("password")}
//                     onBlur={handleBlur}
//                     aria-label="Password"
//                   />
//                   <button
//                     type="button"
//                     onClick={() => setShowPassword(!showPassword)}
//                     className="ml-2 focus:outline-none"
//                     aria-label={showPassword ? "Hide password" : "Show password"}
//                   >
//                     {showPassword ? (
//                       <FaEyeSlash className="group-focus-within:text-teal-700" />
//                     ) : (
//                       <FaEye className="group-focus-within:text-teal-700" />
//                     )}
//                   </button>
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "password" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Forgot Password */}
//             <div className="mt-1 mb-6 text-right">
//               <Link
//                 to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
//                 className="text-sm font-medium text-teal-800 hover:underline transition-all duration-300 mt-2"
//               >
//                 Forgot Password?
//               </Link>
//             </div>

//             {/* Submit */}
//             <button
//               className={`w-full font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading
//                 ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed"
//                 : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
//                 } text-white`}
//               type="submit"
//               disabled={loading}
//             >
//               {loading ? "Logging in..." : "Login"}{" "}
//               <span>
//                 <FaLocationArrow />
//               </span>
//             </button>
//           </form>

//           <div className="text-sm md:text-base font-medium text-center mt-4">
//             <span>Don't have an account? Go to </span>
//             <Link
//               to="/register"
//               className="text-red-600 hover:underline transition-colors duration-300"
//             >
//               Register
//             </Link>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Login;







// // // Final Code
// import { useContext, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
// import { AuthContext } from "../Providers/AuthProviders";
// import toast from "react-hot-toast";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
// import useAxiosPublic from "../Hooks/useAxiosPublic";
// import Swal from "sweetalert2";
// import { Helmet } from "react-helmet-async";

// const Login = () => {
//   const { login } = useContext(AuthContext);
//   const axiosPublic = useAxiosPublic();
//   const navigate = useNavigate();
//   const [showPassword, setShowPassword] = useState(false);
//   const [employeeId, setEmployeeId] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [showForgotPassword, setShowForgotPassword] = useState(false);
//   const [recoveryEmail, setRecoveryEmail] = useState("");
//   const [focusedField, setFocusedField] = useState(null);

//   const handleFocus = (field) => {
//     setFocusedField(field);
//   };

//   const handleBlur = () => {
//     setFocusedField(null);
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     if (!employeeId || !email || !password) {
//       toast.error("Please fill in all fields.");
//       return;
//     }

//     setError("");
//     setLoading(true);

//     const loginSwal = Swal.fire({
//       title: '<span id="deleting-text" class="text-xl text-white text-center">Logging in<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
//       allowOutsideClick: false,
//       showConfirmButton: false,
//       background: 'none',
//       backdrop: `
//               url("/images/confetti-teal.svg")
//               rgba(0,0,0,0.6)
//               no-repeat
//               center top
//             `,
//       didOpen: () => {
//         const dotSpan = document.querySelector('.dot-animate');
//         if (!dotSpan) return;
//         let dots = 1;
//         const interval = setInterval(() => {
//           dots = (dots % 3) + 1;
//           dotSpan.textContent = '.'.repeat(dots);
//         }, 400);
//         loginSwal.interval = interval;
//       },
//       willClose: () => {
//         if (loginSwal.interval) {
//           clearInterval(loginSwal.interval);
//         }
//       },
//     });

//     try {
//       const result = await login(employeeId, email, password);

//       if (result.success) {
//         loginSwal.close();
//         setEmployeeId("");
//         setEmail("");
//         setPassword("");
//         toast.success("Successfully Login!");
//         navigate("/");
//       } else {
//         loginSwal.close();
//         toast.error(result.error || "Login failed");
//         setError(result.error || "Login failed");
//       }
//     } catch (error) {
//       console.error("Login error:", error);
//       loginSwal.close();
//       const errorMsg = error.response?.data?.error || "Login failed. Please try again.";
//       toast.error(errorMsg);
//       setError(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handlePasswordRecovery = async () => {
//     if (!recoveryEmail) {
//       setError("Please enter your email address");
//       return;
//     }

//     if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
//       setError("Please enter a valid email address");
//       return;
//     }

//     setLoading(true);
//     setError("");

//     const recoveryMail = Swal.fire({
//       title: '<span id="deleting-text" class="text-xl text-white text-center">Sending recovery email<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
//       allowOutsideClick: false,
//       showConfirmButton: false,
//       background: 'none',
//       backdrop: `
//               url("/images/confetti-teal.svg")
//               rgba(0,0,0,0.6)
//               no-repeat
//               center top
//             `,
//       didOpen: () => {
//         const dotSpan = document.querySelector('.dot-animate');
//         if (!dotSpan) return;
//         let dots = 1;
//         const interval = setInterval(() => {
//           dots = (dots % 3) + 1;
//           dotSpan.textContent = '.'.repeat(dots);
//         }, 400);
//         recoveryMail.interval = interval;
//       },
//       willClose: () => {
//         if (recoveryMail.interval) {
//           clearInterval(recoveryMail.interval);
//         }
//       },
//     });

//     try {
//       const response = await axiosPublic.post("/forgot-password", {
//         email: recoveryEmail,
//       });

//       recoveryMail.close();

//       if (response.data.success) {
//         toast.success(
//           "Password reset link sent to your email. Please check it."
//         );
//         setShowForgotPassword(false);
//         setRecoveryEmail("");
//       } else {
//         setError(response.data.error || "Failed to send reset email");
//       }
//     } catch (err) {
//       console.error("Password recovery error:", err);
//       recoveryMail.close();
//       const errorMsg = err.response?.data?.error || "Failed to send reset email. Please try again.";
//       setError(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen md:flex md:items-center md:justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden pt-20 md:pt-0">
//       <Helmet>
//         <title>
//           {showForgotPassword
//             ? "Password Recovery | Smart Mentoring System"
//             : "Login | Smart Mentoring System"}
//         </title>
//       </Helmet>

//       {/* Decorative blurred circles */}
//       <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//       <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//       <div className="w-full max-w-6xl grid md:grid-cols-2 gap-5 items-center px-3 md:pt-20 pb-4 lg:px-0">
//         {/* Left / Branding Panel */}
//         <div className="hidden md:flex flex-col items-center md:items-start text-center md:text-left gap-4">
//           <img
//             src={diuLogo}
//             alt="Daffodil International University"
//             className="h-12 md:h-14 drop-shadow"
//           />
//           <h1 className="text-2xl md:text-3xl font-bold">
//             Welcome back
//           </h1>
//           <p className="max-w-xs lg:max-w-sm">
//             Log in to access your account, continue your progress, and stay connected.
//           </p>
//         </div>

//         {/* Right / Form Card */}
//         <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full max-w-md mx-auto">
//           <div className="flex justify-center md:hidden mb-4">
//             <img
//               src={diuLogo}
//               alt="Daffodil International University"
//               className="h-10"
//             />
//           </div>

//           <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
//             {showForgotPassword ? "Password Recovery" : "Login Panel"}
//           </h2>

//           <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

//           {error && (
//             <div
//               className="bg-red-50 border-l-4 border-red-500 text-sm text-red-700 p-2 mt-5 rounded"
//               role="alert"
//             >
//               <p>{error}</p>
//             </div>
//           )}

//           {showForgotPassword ? (
//             <div className="space-y-6">
//               {/* Recovery Email */}
//               <div className="relative group my-10">
//                 <label
//                   className={`absolute left-0 transition-all duration-300 pointer-events-none ${recoveryEmail
//                     ? "-top-4 text-teal-800 font-medium"
//                     : "top-4 text-gray-700 group-focus-within:-top-4 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                     }`}
//                 >
//                   Enter your registered email
//                 </label>
//                 <div className="relative">
//                   <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                     <input
//                       type="email"
//                       className="w-full py-1.5 focus:outline-none bg-transparent"
//                       value={recoveryEmail}
//                       onChange={(e) => setRecoveryEmail(e.target.value)}
//                       onFocus={() => handleFocus("recoveryEmail")}
//                       onBlur={handleBlur}
//                       aria-label="Recovery Email"
//                     />
//                     <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
//                   </div>
//                   <div
//                     className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "recoveryEmail" ? "w-full" : "w-0"
//                       }`}
//                   ></div>
//                 </div>
//               </div>

//               <div className="flex flex-row justify-between gap-5 text-sm md:text-base">
//                 <button
//                   type="button"
//                   className="text-teal-900 hover:text-teal-700 font-semibold py-1.5 px-3 rounded border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50"
//                   onClick={() => {
//                     setShowForgotPassword(false);
//                     setError("");
//                   }}
//                 >
//                   Back to Login
//                 </button>

//                 <button
//                   type="button"
//                   className="bg-gradient-to-b from-teal-700 to-gray-800 hover:to-gray-950 font-semibold text-white py-1.5 px-3 rounded flex justify-center items-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
//                   onClick={handlePasswordRecovery}
//                   disabled={loading}
//                 >
//                   {loading ? "Sending Request..." : "Send Request"}
//                 </button>
//               </div>
//             </div>
//           ) : (
//             <form onSubmit={handleSubmit} className="mt-8">
//               {/* Employee / Student ID */}
//               <div className="relative group">
//                 <label
//                   className={`absolute left-0 transition-all duration-300 pointer-events-none ${employeeId
//                     ? "-top-3 text-teal-700 font-medium"
//                     : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                     }`}
//                 >
//                   Employee or Student ID
//                 </label>
//                 <div className="relative">
//                   <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                     <input
//                       type="text"
//                       className="w-full py-1.5 focus:outline-none bg-transparent"
//                       value={employeeId}
//                       onChange={(e) => setEmployeeId(e.target.value)}
//                       onFocus={() => handleFocus("employeeId")}
//                       onBlur={handleBlur}
//                       aria-label="Employee or Student ID"
//                     />
//                     <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                   </div>
//                   <div
//                     className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "employeeId" ? "w-full" : "w-0"
//                       }`}
//                   ></div>
//                 </div>
//               </div>

//               {/* Email */}
//               <div className="relative mt-8 group">
//                 <label
//                   className={`absolute left-0 transition-all duration-300 pointer-events-none ${email
//                     ? "-top-3 text-teal-700 font-medium"
//                     : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                     }`}
//                 >
//                   Email
//                 </label>
//                 <div className="relative">
//                   <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                     <input
//                       type="email"
//                       className="w-full py-1.5 focus:outline-none bg-transparent"
//                       value={email}
//                       onChange={(e) => setEmail(e.target.value)}
//                       onFocus={() => handleFocus("email")}
//                       onBlur={handleBlur}
//                       aria-label="Email"
//                     />
//                     <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
//                   </div>
//                   <div
//                     className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "email" ? "w-full" : "w-0"
//                       }`}
//                   ></div>
//                 </div>
//               </div>

//               {/* Password */}
//               <div className="relative mt-8 group">
//                 <label
//                   className={`absolute left-0 transition-all duration-300 pointer-events-none ${password
//                     ? "-top-3 text-teal-700 font-medium"
//                     : "top-4 text-gray-700 group-focus-within:-top-3 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                     }`}
//                 >
//                   Password
//                 </label>
//                 <div className="relative">
//                   <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                     <input
//                       type={showPassword ? "text" : "password"}
//                       className="w-full py-1.5 focus:outline-none bg-transparent"
//                       value={password}
//                       onChange={(e) => setPassword(e.target.value)}
//                       onFocus={() => handleFocus("password")}
//                       onBlur={handleBlur}
//                       aria-label="Password"
//                     />
//                     <button
//                       type="button"
//                       onClick={() => setShowPassword(!showPassword)}
//                       className="ml-2 focus:outline-none"
//                       aria-label={showPassword ? "Hide password" : "Show password"}
//                     >
//                       {showPassword ? (
//                         <FaEyeSlash className="group-focus-within:text-teal-700" />
//                       ) : (
//                         <FaEye className="group-focus-within:text-teal-700" />
//                       )}
//                     </button>
//                   </div>
//                   <div
//                     className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "password" ? "w-full" : "w-0"
//                       }`}
//                   ></div>
//                 </div>
//               </div>

//               {/* Forgot Password */}
//               <div className="mb-6 text-right">
//                 <button
//                   type="button"
//                   className="text-sm font-medium text-teal-800 hover:underline transition-all duration-300 mt-2"
//                   onClick={() => setShowForgotPassword(true)}
//                 >
//                   Forgot Password
//                 </button>
//               </div>

//               {/* Submit */}
//               <button
//                 className={`w-full font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading
//                   ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed"
//                   : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
//                   } text-white`}
//                 type="submit"
//                 disabled={loading}
//               >
//                 {loading ? "Logging in..." : "Login"}{" "}
//                 <span>
//                   <FaLocationArrow />
//                 </span>
//               </button>
//             </form>
//           )}

//           {!showForgotPassword && (
//             <div className="text-sm md:text-base font-medium text-center mt-4">
//               <span>Don't have an account? Go to </span>
//               <Link
//                 to="/register"
//                 className="text-red-600 hover:underline transition-colors duration-300"
//               >
//                 Register
//               </Link>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Login;
