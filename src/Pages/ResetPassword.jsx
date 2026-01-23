import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { FaLock, FaCheck, FaEyeSlash, FaEye, FaLocationArrow, FaTimes, FaArrowLeft } from "react-icons/fa";
import { Helmet } from "react-helmet-async";
import toast from "react-hot-toast";
import useAxiosPublic from "../Hooks/useAxiosPublic";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import Swal from "sweetalert2";

const ResetPassword = () => {
    const axiosPublic = useAxiosPublic();
    const { resetId } = useParams();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [tokenValid, setTokenValid] = useState(null);
    const [passwordError, setPasswordError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Check resetId validity on component mount
    useEffect(() => {
        if (!resetId) {
            setTokenValid(false);
            return;
        }

        const checkResetId = async () => {
            try {
                setLoading(true);
                const response = await axiosPublic.post("/verify-reset-id", { resetId });

                if (response.data.success) {
                    setTokenValid(true);
                    setEmail(response.data.email || "");
                } else {
                    setTokenValid(false);
                    toast.error("Invalid or expired reset link");
                }
            } catch (err) {
                console.error("Reset ID validation error:", err);
                setTokenValid(false);
                toast.error("Failed to verify reset link. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        checkResetId();
    }, [resetId, axiosPublic]);

    // SweetAlert loading modal
    const showLoadingSwal = () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl font-bold text-white">Resetting Password<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
            allowOutsideClick: false,
            showConfirmButton: false,
            background: 'none',
            backdrop: `
                url("/images/confetti-teal.svg")
                rgba(0,0,0,0.6)
                no-repeat
                center top
            `,
            // customClass: {
            //     popup: "rounded-lg shadow-xl border border-white/30 md:max-w-xs",
            // },
            didOpen: () => {
                const dotSpan = document.querySelector(".dot-animate");
                if (!dotSpan) return;
                let dots = 1;
                const interval = setInterval(() => {
                    dots = (dots % 3) + 1;
                    dotSpan.textContent = ".".repeat(dots);
                }, 400);
                Swal.interval = interval;
            },
            willClose: () => {
                if (Swal.interval) {
                    clearInterval(Swal.interval);
                }
            },
        });
    };

    // 🔹 Form submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setPasswordError(""); // reset errors

        // Validate inputs
        if (!password || !confirmPassword) {
            return setPasswordError("Please fill in all fields");
        }
        if (password.length < 12) {
            return setPasswordError("Password must be at least 12 characters");
        }
        if (password !== confirmPassword) {
            return setPasswordError("Passwords don't match");
        }

        setLoading(true);
        const loadingSwal = showLoadingSwal();

        try {
            const response = await axiosPublic.post("/reset-password", {
                resetId,
                newPassword: password,
            });

            if (response.data.success) {
                await loadingSwal.close();
                toast.success("Password reset successfully!");
                setSuccess(true);
                setTimeout(() => navigate("/login"), 2000);
            } else {
                await loadingSwal.close();
                setPasswordError(response.data.error || "Failed to reset password.");
                setTokenValid(false); // Mark as invalid if reset fails
            }
        } catch (err) {
            await loadingSwal.close();
            console.error("Reset password error:", err);

            const errorMsg =
                err.response?.data?.error ||
                err.message ||
                "An unexpected error occurred. Please try again.";

            setPasswordError(errorMsg);
            setTokenValid(false); // Mark as invalid on error
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (tokenValid === null) {
        // Still checking resetId validity
        return (
            <>
                <Helmet>
                    <title>Verifying Link | Reset Password | Smart Mentoring System</title>
                </Helmet>
                <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4">
                    <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
                    <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

                    <div className="bg-white/90 backdrop-blur-sm p-6 md:p-8 rounded-lg customized-shadow w-full max-w-md text-center">
                        <div className="flex justify-center mb-6">
                            <img
                                src={diuLogo}
                                alt="Daffodil International University"
                                className="h-10 md:h-12"
                            />
                        </div>

                        {/* Spinner */}
                        <div className="flex justify-center mb-4">
                            <div className="h-10 w-10 border-4 border-gray-300 border-t-teal-700 rounded-full animate-spin"></div>
                        </div>

                        <h2 className="text-lg font-semibold">Verifying Link</h2>
                        <p className="mt-2">
                            Please wait while we verify your reset link…
                        </p>
                    </div>
                </div>
            </>
        );
    }

    if (!resetId || tokenValid === false) {
        return (
            <>
                <Helmet>
                    <title>Invalid Link | Reset Password | Smart Mentoring System</title>
                </Helmet>
                <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4">
                    <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
                    <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

                    <div className="bg-white/90 backdrop-blur-sm p-6 md:p-8 rounded-lg customized-shadow w-full max-w-md text-center">
                        <div className="flex justify-center mb-6">
                            <img src={diuLogo} alt="Daffodil International University" className="h-10 md:h-12" />
                        </div>
                        <div className="flex justify-center mb-4">
                            <div className="bg-red-100 p-3 rounded-full shadow-md">
                                <FaTimes className="text-red-600 text-3xl" />
                            </div>
                        </div>
                        <h2 className="text-2xl font-bold text-red-600 mb-2">Invalid or Expired Link</h2>
                        <p className="mb-6 text-base">This password reset link is invalid or has expired.</p>

                        <Link
                            to="/forgot-password"
                            className="flex items-center justify-center gap-2 bg-gradient-to-t from-teal-700 to-teal-950 text-white font-medium py-2 rounded-md transition-all duration-300 group"
                        >
                            <FaArrowLeft className="group-hover:-translate-x-2 transition-transform duration-300" />
                            Request a new reset link
                        </Link>
                    </div>
                </div>
            </>
        );
    }

    if (success) {
        return (
            <>
                <Helmet>
                    <title>Password Reset Successful | Reset Password | Smart Mentoring System</title>
                </Helmet>
                <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4">
                    <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
                    <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

                    <div className="bg-white/90 backdrop-blur-sm p-6 md:p-8 rounded-lg customized-shadow w-full max-w-md text-center">
                        <div className="flex justify-center mb-6">
                            <img src={diuLogo} alt="Daffodil International University" className="h-10 md:h-12" />
                        </div>
                        <div className="flex justify-center mb-4">
                            <div className="bg-green-100 p-3 rounded-full shadow-md">
                                <FaCheck className="text-green-600 text-2xl md:text-3xl" />
                            </div>
                        </div>
                        <h2 className="text-xl md:text-2xl font-bold text-green-600 mb-2">Password Reset Successful!</h2>
                        <p className="mb-3 text-sm md:text-base">You can now login with your new password.</p>
                        <div className="animate-pulse text-sm">Redirecting to login page...</div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Helmet>
                <title>Reset Password | Smart Mentoring System</title>
            </Helmet>
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4 md:px-0">
                {/* Blurred circles */}
                <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
                <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

                <div className="bg-white/70 backdrop-blur-md p-6 md:p-8 rounded-lg customized-shadow w-full max-w-md">
                    <div className="flex justify-center">
                        <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-5 drop-shadow-md" />
                    </div>

                    {/* Display email if available */}
                    {/* {email && (
                        <div className="mb-4 p-3 bg-teal-50 border border-teal-200 rounded-lg">
                            <p className="text-sm text-teal-800">
                                Resetting password for: <strong className="text-teal-900">{email}</strong>
                            </p>
                        </div>
                    )} */}

                    <h2 className="text-center font-semibold text-teal-900 mb-2">
                        Please enter your new password below. Make sure it is at least
                        <strong className="text-red-600"> 12 characters long </strong>
                        and <strong className="text-red-600"> secure</strong>.
                    </h2>
                    <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

                    {/* Error */}
                    {passwordError && (
                        <div
                            className="bg-red-50 border-l-4 border-red-500 text-base text-red-700 p-2 mt-5 -mb-4 rounded"
                            role="alert"
                        >
                            <p>{passwordError}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-7">
                        {/* Password */}
                        <div className="space-y-2 mb-8">
                            <label className="block text-sm md:text-base font-medium">New Password</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FaLock className="h-8 w-8 text-teal-800 bg-gradient-to-b from-teal-200/50 to-gray-300/50 p-2 rounded-lg backdrop-blur-sm" />
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setPasswordError("");
                                    }}
                                    className={`block w-full pl-14 py-3 pr-10 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b ${passwordError ? "border-red-500" : "focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        }`}
                                    placeholder="Enter new password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-4 focus:outline-none"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div className="space-y-2 mb-10">
                            <label className="block text-sm md:text-base font-medium">Confirm New Password</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <FaLock className="h-8 w-8 text-teal-800 bg-gradient-to-b from-teal-200/50 to-gray-300/50 p-2 rounded-lg backdrop-blur-sm" />
                                </div>
                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        setPasswordError("");
                                    }}
                                    className={`block w-full pl-14 py-3 pr-10 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b ${passwordError ? "border-red-500" : "focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                        }`}
                                    placeholder="Confirm new password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-4 focus:outline-none"
                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                >
                                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full text-white font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading
                                ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed"
                                : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
                                }`}
                        >
                            {loading ? "Resetting..." : "Reset Password"}
                            <span>
                                <FaLocationArrow />
                            </span>
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
};

export default ResetPassword;









// // Another Style
// import { useState, useEffect } from "react";
// import { useSearchParams, useNavigate, Link } from "react-router-dom";
// import { FaLock, FaCheck, FaEyeSlash, FaEye, FaLocationArrow, FaTimes, FaArrowLeft, } from "react-icons/fa";
// import toast from "react-hot-toast";
// import useAxiosPublic from "../Hooks/useAxiosPublic";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
// import Swal from "sweetalert2";

// const ResetPassword = () => {
//     const axiosPublic = useAxiosPublic();
//     const [searchParams] = useSearchParams();
//     const token = searchParams.get("token");
//     const navigate = useNavigate();
//     const [password, setPassword] = useState("");
//     const [confirmPassword, setConfirmPassword] = useState("");
//     const [loading, setLoading] = useState(false);
//     const [success, setSuccess] = useState(false);
//     const [tokenValid, setTokenValid] = useState(null);
//     const [passwordError, setPasswordError] = useState("");
//     const [showPassword, setShowPassword] = useState(false);
//     const [showConfirmPassword, setShowConfirmPassword] = useState(false);

//     // Check token validity on component mount
//     useEffect(() => {
//         if (!token) {
//             setTokenValid(false);
//             return;
//         }

//         const checkToken = async () => {
//             try {
//                 setLoading(true);
//                 const response = await axiosPublic.post("/validate-reset-token", { token });
//                 setTokenValid(response.data.success);
//             } catch (err) {
//                 console.error("Token validation error:", err);
//                 setTokenValid(false);
//                 toast.error("Failed to verify reset link. Please try again.");
//             } finally {
//                 setLoading(false);
//             }
//         };

//         checkToken();
//     }, [token, axiosPublic]);

//     // SweetAlert loading modal
//     const showLoadingSwal = () => {
//         return Swal.fire({
//             title:
//                 '<span id="deleting-text" class="text-xl font-bold text-[#0d9488]">Resetting Password<span class="dot-animate inline-block w-[1.5ch] text-[#0d9488] text-left">.</span></span>',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(16,185,129,0.1)
//                 no-repeat
//                 center top
//             `,
//             customClass: {
//                 popup: "rounded-lg shadow-xl border border-white/30 md:max-w-xs",
//             },
//             didOpen: () => {
//                 const dotSpan = document.querySelector(".dot-animate");
//                 if (!dotSpan) return;
//                 let dots = 1;
//                 const interval = setInterval(() => {
//                     dots = (dots % 3) + 1;
//                     dotSpan.textContent = ".".repeat(dots);
//                 }, 400);
//                 Swal.interval = interval;
//             },
//             willClose: () => {
//                 if (Swal.interval) {
//                     clearInterval(Swal.interval);
//                 }
//             },
//         });
//     };

//     // 🔹 Form submit
//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         setPasswordError(""); // reset errors

//         // Validate inputs
//         if (!password || !confirmPassword) {
//             return setPasswordError("Please fill in all fields");
//         }
//         if (password.length < 12) {
//             return setPasswordError("Password must be at least 12 characters");
//         }
//         if (password !== confirmPassword) {
//             return setPasswordError("Passwords don't match");
//         }

//         setLoading(true);
//         const loadingSwal = showLoadingSwal();

//         try {
//             const response = await axiosPublic.post("/reset-password", {
//                 token,
//                 newPassword: password,
//             });

//             if (response.data.success) {
//                 await loadingSwal.close();
//                 toast.success("Password reset successfully!");
//                 setSuccess(true);
//                 setTimeout(() => navigate("/login"), 2000);
//             } else {
//                 await loadingSwal.close();
//                 setPasswordError(response.data.error || "Failed to reset password.");
//             }
//         } catch (err) {
//             await loadingSwal.close();
//             console.error("Reset password error:", err);

//             const errorMsg =
//                 err.response?.data?.error ||
//                 err.message ||
//                 "An unexpected error occurred. Please try again.";

//             setPasswordError(errorMsg);
//             toast.error(errorMsg);
//         } finally {
//             setLoading(false);
//         }
//     };

//     if (tokenValid === null) {
//         // Still checking token validity
//         return (
//             <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4">
//                 <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//                 <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//                 <div className="bg-white/90 backdrop-blur-sm p-6 md:p-8 rounded-lg shadow-lg w-full max-w-md text-center">
//                     <div className="flex justify-center mb-6">
//                         <img
//                             src={diuLogo}
//                             alt="Daffodil International University"
//                             className="h-10 md:h-12"
//                         />
//                     </div>

//                     {/* Spinner */}
//                     <div className="flex justify-center mb-4">
//                         <div className="h-10 w-10 border-4 border-gray-300 border-t-teal-700 rounded-full animate-spin"></div>
//                     </div>

//                     <h2 className="text-lg font-semibold">Verifying Link</h2>
//                     <p className="mt-2">
//                         Please wait while we verify your reset link…
//                     </p>
//                 </div>
//             </div>
//         );
//     }

//     if (!token || tokenValid === false) {
//         return (
//             <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4">
//                 <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//                 <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//                 <div className="bg-white/90 backdrop-blur-sm p-6 md:p-8 rounded-lg shadow-lg w-full max-w-md text-center">
//                     <div className="flex justify-center mb-6">
//                         <img src={diuLogo} alt="Daffodil International University" className="h-10 md:h-12" />
//                     </div>
//                     <div className="flex justify-center mb-4">
//                         <div className="bg-red-100 p-3 rounded-full shadow-md">
//                             <FaTimes className="text-red-600 text-3xl" />
//                         </div>
//                     </div>
//                     <h2 className="text-2xl font-bold text-red-600 mb-2">Invalid or Expired Link</h2>
//                     <p className="mb-6 text-base">This password reset link is invalid or has expired.</p>

//                     {/* <button
//                         onClick={() => navigate("/login")}
//                         className="w-full bg-gradient-to-t from-teal-700 to-teal-950 text-white font-medium py-2 px-4 rounded-md transition duration-300 flex items-center justify-center gap-2"
//                     >
//                         <FaArrowLeft /> Request a new reset link
//                     </button> */}

//                     <Link
//                         to="/forgot-password"
//                         className="flex items-center justify-center gap-2 bg-gradient-to-t from-teal-700 to-teal-950 text-white font-medium py-2 rounded-md transition-all duration-300 group"
//                     >
//                         <FaArrowLeft className="group-hover:-translate-x-2 transition-transform duration-300" />
//                         Request a new reset link
//                     </Link>
//                 </div>
//             </div>
//         );
//     }

//     if (success) {
//         return (
//             <div className="flex justify-center items-center min-h-screen px-4">
//                 <div className="bg-white/90 backdrop-blur-sm p-6 md:p-8 rounded-lg shadow-lg w-full max-w-md text-center">
//                     <div className="flex justify-center mb-6">
//                         <img src={diuLogo} alt="Daffodil International University" className="h-10 md:h-12" />
//                     </div>
//                     <div className="flex justify-center mb-4">
//                         <div className="bg-green-100 p-3 rounded-full shadow-md">
//                             <FaCheck className="text-green-600 text-2xl md:text-3xl" />
//                         </div>
//                     </div>
//                     <h2 className="text-xl md:text-2xl font-bold text-green-600 mb-2">Password Reset Successful!</h2>
//                     <p className="mb-3 text-sm md:text-base">You can now login with your new password.</p>
//                     <div className="animate-pulse text-sm">Redirecting to login page...</div>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden px-4 md:px-0">
//             {/* Blurred circles */}
//             <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//             <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//             <div className="bg-white/70 backdrop-blur-md p-6 md:p-8 rounded-lg customized-shadow w-full max-w-md">
//                 <div className="flex justify-center">
//                     <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-5 drop-shadow-md" />
//                 </div>
//                 <h2 className="text-center font-semibold text-teal-900 mb-2">
//                     Please enter your new password below. Make sure it is at least
//                     <strong className="text-red-600"> 12 characters long </strong>
//                     and <strong className="text-red-600"> secure</strong>.
//                 </h2>
//                 <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

//                 {/* Error */}
//                 {passwordError && (
//                     <div
//                         className="bg-red-50 border-l-4 border-red-500 text-base text-red-700 p-2 mt-5 -mb-4 rounded"
//                         role="alert"
//                     >
//                         <p>{passwordError}</p>
//                     </div>
//                 )}

//                 <form onSubmit={handleSubmit} className="mt-7">
//                     {/* Password */}
//                     <div className="space-y-2 mb-8">
//                         <label className="block text-sm md:text-base font-medium">New Password</label>
//                         <div className="relative">
//                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                 <FaLock className="h-8 w-8 text-teal-800 bg-gradient-to-b from-teal-200/50 to-gray-300/50 p-2 rounded-lg backdrop-blur-sm" />
//                             </div>
//                             <input
//                                 type={showPassword ? "text" : "password"}
//                                 value={password}
//                                 onChange={(e) => {
//                                     setPassword(e.target.value);
//                                     setPasswordError("");
//                                 }}
//                                 className={`block w-full pl-14 py-3 pr-10 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b ${passwordError ? "border-red-500" : "focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                     }`}
//                                 placeholder="Enter new password"
//                             />
//                             <button
//                                 type="button"
//                                 onClick={() => setShowPassword(!showPassword)}
//                                 className="absolute right-3 top-4 focus:outline-none"
//                                 aria-label={showPassword ? "Hide password" : "Show password"}
//                             >
//                                 {showPassword ? <FaEyeSlash /> : <FaEye />}
//                             </button>
//                         </div>
//                     </div>

//                     {/* Confirm Password */}
//                     <div className="space-y-2 mb-10">
//                         <label className="block text-sm md:text-base font-medium">Confirm New Password</label>
//                         <div className="relative">
//                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                 <FaLock className="h-8 w-8 text-teal-800 bg-gradient-to-b from-teal-200/50 to-gray-300/50 p-2 rounded-lg backdrop-blur-sm" />
//                             </div>
//                             <input
//                                 type={showConfirmPassword ? "text" : "password"}
//                                 value={confirmPassword}
//                                 onChange={(e) => {
//                                     setConfirmPassword(e.target.value);
//                                     setPasswordError("");
//                                 }}
//                                 className={`block w-full pl-14 py-3 pr-10 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b ${passwordError ? "border-red-500" : "focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
//                                     }`}
//                                 placeholder="Confirm new password"
//                             />
//                             <button
//                                 type="button"
//                                 onClick={() => setShowConfirmPassword(!showConfirmPassword)}
//                                 className="absolute right-3 top-4 focus:outline-none"
//                                 aria-label={showConfirmPassword ? "Hide password" : "Show password"}
//                             >
//                                 {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
//                             </button>
//                         </div>
//                     </div>

//                     {/* Submit */}
//                     <button
//                         type="submit"
//                         disabled={loading}
//                         className={`w-full text-white font-semibold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading
//                             ? "bg-gradient-to-b from-teal-900 to-gray-950 cursor-not-allowed"
//                             : "bg-gradient-to-b from-teal-800 to-gray-900 hover:shadow-lg"
//                             }`}
//                     >
//                         {loading ? "Resetting..." : "Reset Password"}
//                         <span>
//                             <FaLocationArrow />
//                         </span>
//                     </button>
//                 </form>
//             </div>
//         </div>
//     );
// };

// export default ResetPassword;