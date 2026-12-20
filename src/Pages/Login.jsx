import { useContext, useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope, FaClock } from "react-icons/fa";
import { AuthContext } from "../Providers/AuthProviders";
import toast from "react-hot-toast";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import Swal from "sweetalert2";
import { Helmet } from "react-helmet-async";
import * as yup from "yup";

// Validation schema
const loginSchema = yup.object().shape({
  userId: yup.string().required("Employee or Student ID is required"),
  email: yup.string().email("Invalid email format").required("Email is required"),
  password: yup.string().required("Password is required")
});

const Login = () => {
  const { login } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);

  // Rate limit state
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [rateLimitTimer, setRateLimitTimer] = useState(0);

  // Refs for input fields
  const userIdRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  // Field errors state (keeping for validation logic but not displaying messages)
  const [fieldErrors, setFieldErrors] = useState({
    userId: { error: false, message: "" },
    email: { error: false, message: "" },
    password: { error: false, message: "" }
  });

  // Track which fields have been touched
  const [touchedFields, setTouchedFields] = useState({
    userId: false,
    email: false,
    password: false
  });

  // Check for existing rate limit on component mount
  useEffect(() => {
    const checkRateLimit = () => {
      const rateLimitData = localStorage.getItem("rateLimitData");
      if (rateLimitData) {
        const { expiryTime, message } = JSON.parse(rateLimitData);
        const now = Date.now();

        if (now < expiryTime) {
          const remainingSeconds = Math.ceil((expiryTime - now) / 1000);
          setIsRateLimited(true);
          setRateLimitTimer(remainingSeconds);
          setError(message || "Too many login attempts");
          startCountdown(expiryTime);
        } else {
          localStorage.removeItem("rateLimitData");
        }
      }
    };

    checkRateLimit();
  }, []);

  // Start countdown timer
  const startCountdown = (expiryTime) => {
    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = expiryTime - now;

      if (remaining <= 0) {
        clearInterval(interval);
        setIsRateLimited(false);
        setRateLimitTimer(0);
        setError("");
        localStorage.removeItem("rateLimitData");
      } else {
        setRateLimitTimer(Math.ceil(remaining / 1000));
      }
    }, 1000);

    return () => clearInterval(interval);
  };

  // Format time for display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Set rate limit
  const setRateLimit = (message, minutes = 15) => {
    const expiryTime = Date.now() + (minutes * 60 * 1000);
    localStorage.setItem("rateLimitData", JSON.stringify({
      expiryTime,
      message
    }));

    setIsRateLimited(true);
    setRateLimitTimer(minutes * 60);
    setError(message);
    startCountdown(expiryTime);
  };

  // Set initial values from registration if available
  useEffect(() => {
    // Check if we have data from registration
    if (location.state?.registeredId && location.state?.registeredEmail) {
      setUserId(location.state.registeredId);
      setEmail(location.state.registeredEmail);

      // Clear the state so it doesn't persist on refresh
      window.history.replaceState({}, document.title);
    } else {
      // Load saved credentials from localStorage
      const savedUserId = localStorage.getItem("rememberedUserId");
      const savedEmail = localStorage.getItem("rememberedEmail");

      if (savedUserId && savedEmail) {
        setUserId(savedUserId);
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }
  }, [location.state]);

  // Validate single field
  const validateField = async (field, value) => {
    // If field is empty and not touched yet, don't show error
    if (!value && !touchedFields[field]) {
      setFieldErrors(prev => ({
        ...prev,
        [field]: { error: false, message: "" }
      }));
      return true;
    }

    try {
      await yup.reach(loginSchema, field).validate(value);
      setFieldErrors(prev => ({
        ...prev,
        [field]: { error: false, message: "" }
      }));
      return true;
    } catch (err) {
      setFieldErrors(prev => ({
        ...prev,
        [field]: { error: true, message: err.message }
      }));
      return false;
    }
  };

  // Helper function to determine if field error should be shown
  const shouldShowError = (fieldName) => {
    return fieldErrors[fieldName].error && touchedFields[fieldName];
  };

  // Handle field blur validation
  const handleFieldBlur = (field, value) => {
    // Mark field as touched when user leaves it
    setTouchedFields(prev => ({
      ...prev,
      [field]: true
    }));

    // Only validate if the field has a value or has been touched
    if (value || touchedFields[field]) {
      validateField(field, value);
    }
    setFocusedField(null);
  };

  const handleFocus = (field) => {
    setFocusedField(field);
  };

  const handleBlur = () => {
    setFocusedField(null);
  };

  const handleRememberMeChange = (e) => {
    setRememberMe(e.target.checked);
  };

  const validateForm = async () => {
    // Mark all fields as touched
    setTouchedFields({
      userId: true,
      email: true,
      password: true
    });

    try {
      await loginSchema.validate(
        { userId, email, password },
        { abortEarly: false }
      );

      // Clear all field errors on success
      setFieldErrors({
        userId: { error: false, message: "" },
        email: { error: false, message: "" },
        password: { error: false, message: "" }
      });
      return true;
    } catch (err) {
      // Set field errors
      const errors = {
        userId: { error: false, message: "" },
        email: { error: false, message: "" },
        password: { error: false, message: "" }
      };

      err.inner.forEach((validationError) => {
        if (validationError.path === 'userId') {
          errors.userId = { error: true, message: validationError.message };
        } else if (validationError.path === 'email') {
          errors.email = { error: true, message: validationError.message };
        } else if (validationError.path === 'password') {
          errors.password = { error: true, message: validationError.message };
        }
      });

      setFieldErrors(errors);

      // Focus the first field with error
      if (errors.userId.error) {
        userIdRef.current?.focus();
      } else if (errors.email.error) {
        emailRef.current?.focus();
      } else if (errors.password.error) {
        passwordRef.current?.focus();
      }

      return false;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Check if rate limited
    if (isRateLimited) {
      toast.error(`Please wait ${formatTime(rateLimitTimer)} before trying again`);
      return;
    }

    // Mark all fields as touched before validation
    setTouchedFields({
      userId: true,
      email: true,
      password: true
    });

    // Validate form first
    const isValid = await validateForm();
    if (!isValid) {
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
      const result = await login(userId, email, password);

      if (result.success) {
        // Handle remember me functionality
        if (rememberMe) {
          localStorage.setItem("rememberedUserId", userId);
          localStorage.setItem("rememberedEmail", email);
        } else {
          localStorage.removeItem("rememberedUserId");
          localStorage.removeItem("rememberedEmail");
        }

        loginSwal.close();
        setUserId("");
        setEmail("");
        setPassword("");
        toast.success("Successfully Login!", {
          position: "top-center",
          autoClose: 3000
        });
        navigate("/");
      } else {
        loginSwal.close();

        // Check if it's a rate limit error
        if (result.error?.includes('Too many login attempts')) {
          setRateLimit(result.error, 15);
        } else {
          setError(result.error || "Login failed");
        }
      }
    } catch (error) {
      console.error("Invalid credentials");
      loginSwal.close();

      // Check for rate limit error in response
      const errorMsg = error.response?.data?.error || "Login failed. Please try again.";

      if (errorMsg.includes('Too many login attempts') || error.response?.status === 429) {
        setRateLimit(errorMsg, 15);
      } else {
        toast.error(errorMsg);
        setError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Get border color class based on field state
  const getBorderColorClass = (fieldName) => {
    if (isRateLimited) {
      return "border-gray-300 bg-gray-100";
    }
    if (shouldShowError(fieldName)) {
      return "border-red-500";
    }
    if (focusedField === fieldName) {
      return "border-teal-500";
    }
    return "border-slate-400";
  };

  // Get icon color class
  const getIconColorClass = (fieldName) => {
    if (isRateLimited) {
      return "text-gray-400";
    }
    if (shouldShowError(fieldName)) {
      return "text-red-500";
    }
    if (focusedField === fieldName) {
      return "text-teal-700";
    }
    return "text-gray-700";
  };

  return (
    <div className="min-h-screen md:flex md:items-center md:justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden pt-4 md:pt-0">
      <Helmet>
        <title>Login | Smart Mentoring System</title>
      </Helmet>

      {/* Decorative blurred circles */}
      <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
      <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

      <div className="w-full max-w-md lg:max-w-6xl grid lg:grid-cols-2 gap-5 place-items-center px-4">
        {/* Left / Branding Panel */}
        <div className="hidden lg:flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
          <img
            src={diuLogo}
            alt="Daffodil International University"
            className="h-12 md:h-14 drop-shadow"
          />
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl md:text-3xl font-bold">
              Welcome back
            </h1>
            <p className="lg:max-w-sm text-lg">
              Log in to access your account, continue your progress, and stay connected.
            </p>
          </div>
        </div>

        {/* Right / Form Card */}
        <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full lg:max-w-md mx-auto">
          <div className="flex justify-center lg:hidden mb-4">
            <img
              src={diuLogo}
              alt="Daffodil International University"
              className="h-10"
            />
          </div>

          <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
            Login Panel
          </h2>

          <div className="h-[3px] w-full max-w-[16rem] mx-auto bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

          {/* Regular Error Message */}
          {error && (
            <div
              className="bg-red-50 border-l-4 border-red-500 text-sm font-medium text-red-700 p-2 mt-5 rounded-md rounded-l-lg"
              role="alert"
            >
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8" noValidate>
            {/* Employee / Student ID */}
            <div className="relative group">
              <label
                htmlFor="userId"
                className={`absolute left-0 transition-all duration-300 pointer-events-none ${userId || focusedField === "userId"
                  ? "-top-2 text-sm font-medium"
                  : "top-4 text-gray-700"
                  } ${isRateLimited
                    ? "text-gray-400"
                    : shouldShowError("userId")
                      ? "text-red-500"
                      : focusedField === "userId"
                        ? "text-teal-700"
                        : "text-gray-700"
                  }`}
              >
                Employee or Student ID
              </label>
              <div className="relative">
                <div className={`flex items-center border-b-2 pt-2 transition-colors duration-300 ${getBorderColorClass("userId")}`}>
                  <input
                    ref={userIdRef}
                    type="text"
                    id="userId"
                    name="userId"
                    className={`w-full py-1.5 focus:outline-none bg-transparent ${isRateLimited ? "cursor-not-allowed opacity-50" : ""
                      }`}
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    onFocus={() => !isRateLimited && handleFocus("userId")}
                    onBlur={() => !isRateLimited && handleFieldBlur("userId", userId)}
                    aria-label="Employee or Student ID"
                    autoComplete="username"
                    disabled={isRateLimited}
                  />
                  <FaUser className={`ml-2 transition-colors duration-300 ${getIconColorClass("userId")}`} />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "userId" && !shouldShowError("userId") && !isRateLimited ? "w-full" : "w-0"
                    }`}
                ></div>
              </div>
            </div>

            {/* Email */}
            <div className="relative mt-6 group">
              <label
                htmlFor="email"
                className={`absolute left-0 transition-all duration-300 pointer-events-none ${email || focusedField === "email"
                  ? "-top-2 text-sm font-medium"
                  : "top-4 text-gray-700"
                  } ${isRateLimited
                    ? "text-gray-400"
                    : shouldShowError("email")
                      ? "text-red-500"
                      : focusedField === "email"
                        ? "text-teal-700"
                        : "text-gray-700"
                  }`}
              >
                Email
              </label>
              <div className="relative">
                <div className={`flex items-center border-b-2 pt-2 transition-colors duration-300 ${getBorderColorClass("email")}`}>
                  <input
                    ref={emailRef}
                    type="email"
                    id="email"
                    name="email"
                    className={`w-full py-1.5 focus:outline-none bg-transparent ${isRateLimited ? "cursor-not-allowed opacity-50" : ""
                      }`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => !isRateLimited && handleFocus("email")}
                    onBlur={() => !isRateLimited && handleFieldBlur("email", email)}
                    aria-label="Email"
                    autoComplete="email"
                    disabled={isRateLimited}
                  />
                  <FaEnvelope className={`ml-2 transition-colors duration-300 ${getIconColorClass("email")}`} />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "email" && !shouldShowError("email") && !isRateLimited ? "w-full" : "w-0"
                    }`}
                ></div>
              </div>
            </div>

            {/* Password */}
            <div className="relative mt-6 group">
              <label
                htmlFor="password"
                className={`absolute left-0 transition-all duration-300 pointer-events-none ${password || focusedField === "password"
                  ? "-top-2 text-sm font-medium"
                  : "top-4 text-gray-700"
                  } ${isRateLimited
                    ? "text-gray-400"
                    : shouldShowError("password")
                      ? "text-red-500"
                      : focusedField === "password"
                        ? "text-teal-700"
                        : "text-gray-700"
                  }`}
              >
                Password
              </label>
              <div className="relative">
                <div className={`flex items-center border-b-2 pt-2 transition-colors duration-300 ${getBorderColorClass("password")}`}>
                  <input
                    ref={passwordRef}
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    className={`w-full py-1.5 focus:outline-none bg-transparent ${isRateLimited ? "cursor-not-allowed opacity-50" : ""
                      }`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => !isRateLimited && handleFocus("password")}
                    onBlur={() => !isRateLimited && handleFieldBlur("password", password)}
                    aria-label="Password"
                    autoComplete="current-password"
                    disabled={isRateLimited}
                  />
                  <button
                    type="button"
                    onClick={() => !isRateLimited && setShowPassword(!showPassword)}
                    className={`ml-2 focus:outline-none ${isRateLimited ? "cursor-not-allowed opacity-50" : ""
                      }`}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={isRateLimited}
                  >
                    {showPassword ? (
                      <FaEyeSlash className={`transition-colors duration-300 ${getIconColorClass("password")}`} />
                    ) : (
                      <FaEye className={`transition-colors duration-300 ${getIconColorClass("password")}`} />
                    )}
                  </button>
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "password" && !shouldShowError("password") && !isRateLimited ? "w-full" : "w-0"
                    }`}
                ></div>
              </div>
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="mt-3 mb-8 flex items-center justify-between">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="rememberMe"
                  name="rememberMe"
                  checked={rememberMe}
                  onChange={handleRememberMeChange}
                  className={`h-4 w-4 accent-teal-800 border-gray-300 rounded cursor-pointer ${isRateLimited ? "cursor-not-allowed opacity-50" : ""
                    }`}
                  disabled={isRateLimited}
                />
                <label htmlFor="rememberMe" className={`ml-2 block text-[0.8rem] md:text-sm ${isRateLimited ? "text-gray-400" : ""
                  }`}>
                  Remember me
                </label>
              </div>
              <Link
                to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
                className={`text-[0.8rem] md:text-sm font-medium text-teal-800 hover:underline transition-all duration-300 ${isRateLimited ? "pointer-events-none opacity-50" : ""
                  }`}
                onClick={(e) => isRateLimited && e.preventDefault()}
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              className={`w-full font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading || isRateLimited
                ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed opacity-50"
                : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
                } text-white`}
              type="submit"
              disabled={loading || isRateLimited}
            >
              {loading ? (
                "Logging in..."
              ) : isRateLimited ? (
                <span className="flex items-center gap-2">
                  <FaClock className="animate-pulse" /> Wait {formatTime(rateLimitTimer)}
                </span>
              ) : (
                <>
                  Login <FaLocationArrow />
                </>
              )}
            </button>
          </form>

          <div className="text-sm md:text-base font-medium text-center mt-4">
            <span>Don't have an account? Go to </span>
            <Link
              to="/register"
              className={`text-red-600 hover:underline transition-colors duration-300 ${isRateLimited ? "pointer-events-none opacity-50" : ""
                }`}
              onClick={(e) => isRateLimited && e.preventDefault()}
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






// // 🔴🔴 Final Code (without time countdown)
// import { useContext, useState, useEffect } from "react";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
// import { AuthContext } from "../Providers/AuthProviders";
// import toast from "react-hot-toast";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
// import Swal from "sweetalert2";
// import { Helmet } from "react-helmet-async";

// const Login = () => {
//   const { login } = useContext(AuthContext);
//   const location = useLocation();
//   const navigate = useNavigate();
//   const [showPassword, setShowPassword] = useState(false);
//   const [userId, setUserId] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [focusedField, setFocusedField] = useState(null);
//   const [rememberMe, setRememberMe] = useState(false);

//   // Set initial values from registration if available
//   useEffect(() => {
//     // Check if we have data from registration
//     if (location.state?.registeredId && location.state?.registeredEmail) {
//       setUserId(location.state.registeredId);
//       setEmail(location.state.registeredEmail);

//       // Clear the state so it doesn't persist on refresh
//       window.history.replaceState({}, document.title);
//     } else {
//       // Load saved credentials from localStorage
//       const savedUserId = localStorage.getItem("rememberedUserId");
//       const savedEmail = localStorage.getItem("rememberedEmail");

//       if (savedUserId && savedEmail) {
//         setUserId(savedUserId);
//         setEmail(savedEmail);
//         setRememberMe(true);
//       }
//     }
//   }, [location.state]);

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

//     if (!userId || !email || !password) {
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
//       const result = await login(userId, email, password);

//       if (result.success) {
//         // Handle remember me functionality
//         if (rememberMe) {
//           localStorage.setItem("rememberedUserId", userId);
//           localStorage.setItem("rememberedEmail", email);
//         } else {
//           localStorage.removeItem("rememberedUserId");
//           localStorage.removeItem("rememberedEmail");
//         }

//         loginSwal.close();
//         setUserId("");
//         setEmail("");
//         setPassword("");
//         toast.success("Successfully Login!", {
//           position: "top-center",
//           autoClose: 3000
//         });
//         navigate("/");
//       } else {
//         loginSwal.close();
//         // toast.error(result.error || "Login failed");
//         setError(result.error || "Login failed");
//       }
//     } catch (error) {
//       // console.error("Login error:", error);
//       console.error("Invalid credentials");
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

//       <div className="w-full max-w-6xl grid md:grid-cols-2 gap-5 place-items-center px-4">
//         {/* Left / Branding Panel */}
//         <div className="hidden md:flex flex-col items-center lg:items-start text-center lg:text-left gap-4">
//           <img
//             src={diuLogo}
//             alt="Daffodil International University"
//             className="h-12 md:h-14 drop-shadow"
//           />
//           <h1 className="text-2xl md:text-3xl font-bold">
//             Welcome back
//           </h1>
//           <p className="lg:max-w-sm">
//             Log in to access your account, continue your progress, and stay connected.
//           </p>
//         </div>

//         {/* Right / Form Card */}
//         <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full lg:max-w-md mx-auto">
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
//                 htmlFor="userId"
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${userId
//                   ? "-top-2 text-sm text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-800 group-focus-within:font-medium"
//                   }`}
//               >
//                 Employee or Student ID
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type="text"
//                     id="userId"
//                     name="userId"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={userId}
//                     onChange={(e) => setUserId(e.target.value)}
//                     onFocus={() => handleFocus("userId")}
//                     onBlur={handleBlur}
//                     aria-label="Employee or Student ID"
//                     autoComplete="username"
//                   />
//                   <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "userId" ? "w-full" : "w-0"
//                     }`}
//                 ></div>
//               </div>
//             </div>

//             {/* Email */}
//             <div className="relative mt-6 group">
//               <label
//                 htmlFor="email"
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${email
//                   ? "-top-2 text-sm text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-800 group-focus-within:font-medium"
//                   }`}
//               >
//                 Email
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type="email"
//                     id="email"
//                     name="email"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={email}
//                     onChange={(e) => setEmail(e.target.value)}
//                     onFocus={() => handleFocus("email")}
//                     onBlur={handleBlur}
//                     aria-label="Email"
//                     autoComplete="email"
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
//             <div className="relative mt-6 group">
//               <label
//                 htmlFor="password"
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${password
//                   ? "-top-2 text-sm text-teal-700 font-medium"
//                   : "top-4 text-gray-700 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-800 group-focus-within:font-medium"
//                   }`}
//               >
//                 Password
//               </label>
//               <div className="relative">
//                 <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                   <input
//                     type={showPassword ? "text" : "password"}
//                     id="password"
//                     name="password"
//                     className="w-full py-1.5 focus:outline-none bg-transparent"
//                     value={password}
//                     onChange={(e) => setPassword(e.target.value)}
//                     onFocus={() => handleFocus("password")}
//                     onBlur={handleBlur}
//                     aria-label="Password"
//                     autoComplete="current-password"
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
//             <div className="mt-3 mb-8 flex items-center justify-between">
//               <div className="flex items-center">
//                 <input
//                   type="checkbox"
//                   id="rememberMe"
//                   name="rememberMe"
//                   checked={rememberMe}
//                   onChange={handleRememberMeChange}
//                   className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
//                 />
//                 <label htmlFor="rememberMe" className="ml-2 block text-[0.8rem] md:text-sm">
//                   Remember me
//                 </label>
//               </div>
//               <Link
//                 to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
//                 className="text-[0.8rem] md:text-sm font-medium text-teal-800 hover:underline transition-all duration-300"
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
//   const [userId, setUserId] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [focusedField, setFocusedField] = useState(null);
//   const [rememberMe, setRememberMe] = useState(false);

//   // Load saved credentials on component mount
//   useEffect(() => {
//     const savedUserId = localStorage.getItem("rememberedUserId");
//     const savedEmail = localStorage.getItem("rememberedEmail");

//     if (savedUserId && savedEmail) {
//       setUserId(savedUserId);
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

//     if (!userId || !email || !password) {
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
//       const result = await login(userId, email, password);

//       if (result.success) {
//         // Handle remember me functionality
//         if (rememberMe) {
//           localStorage.setItem("rememberedUserId", userId);
//           localStorage.setItem("rememberedEmail", email);
//         } else {
//           localStorage.removeItem("rememberedUserId");
//           localStorage.removeItem("rememberedEmail");
//         }

//         loginSwal.close();
//         setUserId("");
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
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${userId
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
//                     value={userId}
//                     onChange={(e) => setUserId(e.target.value)}
//                     onFocus={() => handleFocus("userId")}
//                     onBlur={handleBlur}
//                     aria-label="Employee or Student ID"
//                   />
//                   <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "userId" ? "w-full" : "w-0"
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
//   const [userId, setUserId] = useState("");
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

//     if (!userId || !email || !password) {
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
//       const result = await login(userId, email, password);

//       if (result.success) {
//         loginSwal.close();
//         setUserId("");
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
//                 className={`absolute left-0 transition-all duration-300 pointer-events-none ${userId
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
//                     value={userId}
//                     onChange={(e) => setUserId(e.target.value)}
//                     onFocus={() => handleFocus("userId")}
//                     onBlur={handleBlur}
//                     aria-label="Employee or Student ID"
//                   />
//                   <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                 </div>
//                 <div
//                   className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "userId" ? "w-full" : "w-0"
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
//   const [userId, setUserId] = useState("");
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

//     if (!userId || !email || !password) {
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
//       const result = await login(userId, email, password);

//       if (result.success) {
//         loginSwal.close();
//         setUserId("");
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
//                   className={`absolute left-0 transition-all duration-300 pointer-events-none ${userId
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
//                       value={userId}
//                       onChange={(e) => setUserId(e.target.value)}
//                       onFocus={() => handleFocus("userId")}
//                       onBlur={handleBlur}
//                       aria-label="Employee or Student ID"
//                     />
//                     <FaUser className="ml-2 group-focus-within:text-teal-700" />
//                   </div>
//                   <div
//                     className={`absolute bottom-0 left-0 h-[2.6px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "userId" ? "w-full" : "w-0"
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
