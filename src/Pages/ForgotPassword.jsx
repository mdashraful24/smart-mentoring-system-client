import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaEnvelope, FaArrowLeft, FaCheckCircle, FaGoogle, FaMicrosoft, FaYahoo } from "react-icons/fa";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { Helmet } from "react-helmet-async";
import useAxiosPublic from "../Hooks/useAxiosPublic";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

const ForgotPassword = () => {
    const axiosPublic = useAxiosPublic();
    const location = useLocation();
    const navigate = useNavigate();
    const [recoveryEmail, setRecoveryEmail] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [focusedField, setFocusedField] = useState(null);
    const [isFormValid, setIsFormValid] = useState(false);
    const [linkSent, setLinkSent] = useState(false);
    const [countdown, setCountdown] = useState(30);

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const emailFromQuery = queryParams.get('email');

        if (emailFromQuery) {
            const decodedEmail = decodeURIComponent(emailFromQuery);
            setRecoveryEmail(decodedEmail);
        }
    }, [location.search]);

    useEffect(() => {
        const isValid = recoveryEmail.trim() !== "" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail);
        setIsFormValid(isValid);
    }, [recoveryEmail]);

    useEffect(() => {
        let timer;
        if (linkSent && countdown > 0) {
            timer = setInterval(() => {
                setCountdown((prev) => prev - 1);
            }, 1000);
        } else if (linkSent && countdown === 0) {
            navigate("/login");
        }

        return () => {
            if (timer) clearInterval(timer);
        };
    }, [linkSent, countdown, navigate]);

    const handleFocus = (field) => {
        setFocusedField(field);
    };

    const handleBlur = () => {
        setFocusedField(null);
    };

    const getEmailProviderUrl = (provider) => {
        switch (provider) {
            case 'gmail':
                return `https://mail.google.com/mail/u/0/inbox`;
            // return `https://mail.google.com/mail/u/0/#search/from%3A${encodeURIComponent('Smart Mentoring System')}`;
            case 'outlook':
                return `https://outlook.live.com/mail/0/inbox`;
            case 'yahoo':
                return `https://mail.yahoo.com`;
            default:
                return `mailto:${recoveryEmail}`;
        }
    };

    const handlePasswordRecovery = async (e) => {
        e.preventDefault();

        if (!isFormValid) {
            if (!recoveryEmail.trim()) {
                setError("Please enter your email address");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
                setError("Please enter a valid email address");
                return;
            }
            return;
        }

        setLoading(true);
        setError("");

        const recoveryMail = Swal.fire({
            title: '<span id="deleting-text" class="text-xl text-white text-center">Sending recovery email<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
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
                recoveryMail.interval = interval;
            },
            willClose: () => {
                if (recoveryMail.interval) {
                    clearInterval(recoveryMail.interval);
                }
            },
        });

        try {
            const response = await axiosPublic.post("/forgot-password", {
                email: recoveryEmail,
            });

            recoveryMail.close();

            if (response.data.success) {
                toast.success("Password reset link sent to your email. Please check it.");
                setLinkSent(true);
                setRecoveryEmail("");
                setIsFormValid(false);
                setCountdown(30);
            } else {
                setError(response.data.error || "Failed to send reset email");
            }
        } catch (err) {
            console.error("Password recovery error:", err);
            recoveryMail.close();
            const errorMsg = err.response?.data?.error || "Failed to send reset email. Please try again.";
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden p-4 pb-36 md:pb-4">
            <Helmet>
                <title>Password Recovery | Smart Mentoring System</title>
            </Helmet>

            <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
            <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

            <div className="bg-white/90 backdrop-blur-md p-6 lg:p-8 rounded-lg frosted-card w-full max-w-md">
                <div className="flex justify-center mb-5">
                    <img
                        src={diuLogo}
                        alt="Daffodil International University"
                        className="h-12"
                    />
                </div>

                {!linkSent ? (
                    <>
                        <h2 className="text-center text-2xl font-bold text-teal-800 mb-2">
                            Password Recovery
                        </h2>
                        <p className="text-center text-gray-00 mb-2">
                            Enter your registered email to receive a password reset link
                        </p>

                        <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

                        {error && (
                            <div
                                className="bg-red-50 border-l-4 border-red-500 text-sm font-medium text-red-700 p-2 mt-6 rounded"
                                role="alert"
                            >
                                <p>{error}</p>
                            </div>
                        )}

                        <form onSubmit={handlePasswordRecovery} className="space-y-7 mt-8">
                            <div className="relative group">
                                <label
                                    htmlFor="recoveryEmail"
                                    className={`absolute left-0 transition-all duration-300 pointer-events-none ${recoveryEmail
                                        ? "-top-2 text-sm text-teal-700 font-medium"
                                        : "top-4 text-gray-700 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-800 group-focus-within:font-medium"
                                        }`}
                                >
                                    Enter your registered email
                                </label>
                                <div className="relative">
                                    <div className="flex items-center border-b-2 border-slate-400 pt-2">
                                        <input
                                            type="email"
                                            id="recoveryEmail"
                                            name="recoveryEmail"
                                            className="w-full py-2 focus:outline-none bg-transparent"
                                            value={recoveryEmail}
                                            onChange={(e) => setRecoveryEmail(e.target.value)}
                                            onFocus={() => handleFocus("recoveryEmail")}
                                            onBlur={handleBlur}
                                            aria-label="Recovery Email"
                                            autoComplete="email"
                                            required
                                        />
                                        <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
                                    </div>
                                    <div
                                        className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "recoveryEmail" ? "w-full" : "w-0"
                                            }`}
                                    ></div>
                                </div>
                            </div>

                            <div className="space-y-8">
                                <button
                                    type="submit"
                                    className={`w-full font-semibold text-white py-2 rounded-md flex justify-center items-center gap-2 transition-all duration-300 shadow-md ${!isFormValid || loading
                                        ? "bg-gradient-to-b from-gray-400 to-gray-500 cursor-none opacity-70"
                                        : "bg-gradient-to-b from-teal-700 to-gray-800 hover:to-gray-950 hover:shadow-lg"
                                        }`}
                                    disabled={!isFormValid || loading}
                                >
                                    {loading ? "Sending Request..." : "Send Reset Link"}
                                </button>

                                <Link
                                    to="/login"
                                    className="flex items-center justify-center gap-2 text-teal-800 hover:text-teal-700 font-medium py-2 rounded-md border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50 group"
                                >
                                    <FaArrowLeft className="group-hover:-translate-x-2 transition-transform duration-300" />
                                    Back to Login
                                </Link>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="text-center">
                        <div className="flex justify-center">
                            <div className="w-12 h-12 bg-green-200 rounded-full flex items-center justify-center animate-pulse">
                                <FaCheckCircle className="text-green-700 text-3xl" />
                            </div>
                        </div>

                        <h2 className="text-xl font-bold text-green-700 my-3">
                            Check Your Email!
                        </h2>

                        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                            <p className="text-green-800 font-medium mb-2">
                                Password reset link has been sent!
                            </p>
                            <p className="text-sm text-green-700">
                                Please check your email inbox and follow the instructions to reset your password.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="text-sm bg-blue-50 p-3 rounded-lg">
                                <p className="font-medium mb-3">Quick access to your:</p>
                                <div className="grid grid-cols-2 gap-2">
                                    <a
                                        href={getEmailProviderUrl('gmail')}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-2 bg-white hover:bg-red-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
                                    >
                                        <FaGoogle className="text-red-500" />
                                        Gmail
                                    </a>
                                    <a
                                        href={getEmailProviderUrl('outlook')}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-2 bg-white hover:bg-blue-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
                                    >
                                        <FaMicrosoft className="text-blue-600" />
                                        Outlook
                                    </a>
                                    <a
                                        href={getEmailProviderUrl('yahoo')}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-2 bg-white hover:bg-purple-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
                                    >
                                        <FaYahoo className="text-purple-600" />
                                        Yahoo
                                    </a>
                                    <button
                                        onClick={() => window.location.href = `mailto:${recoveryEmail}`}
                                        className="flex items-center justify-center gap-2 bg-white hover:bg-gray-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
                                    >
                                        <FaEnvelope className="text-gray-600" />
                                        Default Email
                                    </button>
                                </div>
                            </div>

                            <div className="text-sm">
                                <p>
                                    Auto-redirecting to login in{' '}
                                    <strong className="text-teal-700 text-lg">
                                        {countdown}
                                    </strong>{' '}
                                    seconds...
                                </p>
                            </div>

                            <div>
                                <Link
                                    to="/login"
                                    className="flex items-center justify-center gap-2 text-sm text-red-600 font-medium transition-all duration-300 group w-full"
                                >
                                    <FaArrowLeft className="group-hover:-translate-x-1 transition-transform duration-300" />
                                    Go to Login Page
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;











// Final
// import { useState, useEffect } from "react";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import { FaEnvelope, FaArrowLeft, FaCheckCircle, FaGoogle, FaMicrosoft, FaYahoo } from "react-icons/fa";
// import toast from "react-hot-toast";
// import Swal from "sweetalert2";
// import { Helmet } from "react-helmet-async";
// import useAxiosPublic from "../Hooks/useAxiosPublic";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

// const ForgotPassword = () => {
//     const axiosPublic = useAxiosPublic();
//     const location = useLocation();
//     const navigate = useNavigate();
//     const [recoveryEmail, setRecoveryEmail] = useState("");
//     const [error, setError] = useState("");
//     const [loading, setLoading] = useState(false);
//     const [focusedField, setFocusedField] = useState(null);
//     const [isFormValid, setIsFormValid] = useState(false);
//     const [linkSent, setLinkSent] = useState(false);
//     const [countdown, setCountdown] = useState(30);

//     useEffect(() => {
//         const queryParams = new URLSearchParams(location.search);
//         const emailFromQuery = queryParams.get('email');

//         if (emailFromQuery) {
//             const decodedEmail = decodeURIComponent(emailFromQuery);
//             setRecoveryEmail(decodedEmail);
//         }
//     }, [location.search]);

//     useEffect(() => {
//         const isValid = recoveryEmail.trim() !== "" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail);
//         setIsFormValid(isValid);
//     }, [recoveryEmail]);

//     useEffect(() => {
//         let timer;
//         if (linkSent && countdown > 0) {
//             timer = setInterval(() => {
//                 setCountdown((prev) => prev - 1);
//             }, 1000);
//         } else if (linkSent && countdown === 0) {
//             navigate("/login");
//         }

//         return () => {
//             if (timer) clearInterval(timer);
//         };
//     }, [linkSent, countdown, navigate]);

//     const handleFocus = (field) => {
//         setFocusedField(field);
//     };

//     const handleBlur = () => {
//         setFocusedField(null);
//     };

//     const getEmailProviderUrl = (provider) => {
//         switch (provider) {
//             case 'gmail':
//                 return `https://mail.google.com/mail/u/0/inbox`;
//             // return `https://mail.google.com/mail/u/0/#search/from%3A${encodeURIComponent('Smart Mentoring System')}`;
//             case 'outlook':
//                 return `https://outlook.live.com/mail/0/inbox`;
//             case 'yahoo':
//                 return `https://mail.yahoo.com`;
//             default:
//                 return `mailto:${recoveryEmail}`;
//         }
//     };

//     const handlePasswordRecovery = async (e) => {
//         e.preventDefault();

//         if (!isFormValid) {
//             if (!recoveryEmail.trim()) {
//                 setError("Please enter your email address");
//                 return;
//             }
//             if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
//                 setError("Please enter a valid email address");
//                 return;
//             }
//             return;
//         }

//         setLoading(true);
//         setError("");

//         const recoveryMail = Swal.fire({
//             title: '<span id="deleting-text" class="text-xl text-white text-center">Sending recovery email<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             background: 'none',
//             backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(0,0,0,0.6)
//                 no-repeat
//                 center top
//             `,
//             didOpen: () => {
//                 const dotSpan = document.querySelector('.dot-animate');
//                 if (!dotSpan) return;
//                 let dots = 1;
//                 const interval = setInterval(() => {
//                     dots = (dots % 3) + 1;
//                     dotSpan.textContent = '.'.repeat(dots);
//                 }, 400);
//                 recoveryMail.interval = interval;
//             },
//             willClose: () => {
//                 if (recoveryMail.interval) {
//                     clearInterval(recoveryMail.interval);
//                 }
//             },
//         });

//         try {
//             const response = await axiosPublic.post("/forgot-password", {
//                 email: recoveryEmail,
//             });

//             recoveryMail.close();

//             if (response.data.success) {
//                 toast.success("Password reset link sent to your email. Please check it.");
//                 setLinkSent(true);
//                 setRecoveryEmail("");
//                 setIsFormValid(false);
//                 setCountdown(30);
//             } else {
//                 setError(response.data.error || "Failed to send reset email");
//             }
//         } catch (err) {
//             console.error("Password recovery error:", err);
//             recoveryMail.close();
//             const errorMsg = err.response?.data?.error || "Failed to send reset email. Please try again.";
//             setError(errorMsg);
//         } finally {
//             setLoading(false);
//         }
//     };

//     return (
//         <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden p-4 pb-36 md:pb-4">
//             <Helmet>
//                 <title>Password Recovery | Smart Mentoring System</title>
//             </Helmet>

//             <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//             <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//             <div className="bg-white/90 backdrop-blur-md p-6 lg:p-8 rounded-lg frosted-card w-full max-w-md">
//                 <div className="flex justify-center mb-5">
//                     <img
//                         src={diuLogo}
//                         alt="Daffodil International University"
//                         className="h-12"
//                     />
//                 </div>

//                 {!linkSent ? (
//                     <>
//                         <h2 className="text-center text-2xl font-bold text-teal-800 mb-2">
//                             Password Recovery
//                         </h2>
//                         <p className="text-center text-gray-00 mb-2">
//                             Enter your registered email to receive a password reset link
//                         </p>

//                         <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

//                         {error && (
//                             <div
//                                 className="bg-red-50 border-l-4 border-red-500 text-sm font-medium text-red-700 p-2 mt-6 rounded"
//                                 role="alert"
//                             >
//                                 <p>{error}</p>
//                             </div>
//                         )}

//                         <form onSubmit={handlePasswordRecovery} className="space-y-7 mt-8">
//                             <div className="relative group">
//                                 <label
//                                     className={`absolute left-0 transition-all duration-300 pointer-events-none ${recoveryEmail
//                                         ? "-top-4 text-teal-800 font-medium"
//                                         : "top-4 text-gray-700 group-focus-within:-top-4 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                                         }`}
//                                 >
//                                     Enter your registered email
//                                 </label>
//                                 <div className="relative">
//                                     <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                                         <input
//                                             type="email"
//                                             className="w-full py-2 focus:outline-none bg-transparent"
//                                             value={recoveryEmail}
//                                             onChange={(e) => setRecoveryEmail(e.target.value)}
//                                             onFocus={() => handleFocus("recoveryEmail")}
//                                             onBlur={handleBlur}
//                                             aria-label="Recovery Email"
//                                             required
//                                         />
//                                         <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
//                                     </div>
//                                     <div
//                                         className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "recoveryEmail" ? "w-full" : "w-0"
//                                             }`}
//                                     ></div>
//                                 </div>
//                             </div>

//                             <div className="space-y-8">
//                                 <button
//                                     type="submit"
//                                     className={`w-full font-semibold text-white py-2 rounded-md flex justify-center items-center gap-2 transition-all duration-300 shadow-md ${!isFormValid || loading
//                                         ? "bg-gradient-to-b from-gray-400 to-gray-500 cursor-none opacity-70"
//                                         : "bg-gradient-to-b from-teal-700 to-gray-800 hover:to-gray-950 hover:shadow-lg"
//                                         }`}
//                                     disabled={!isFormValid || loading}
//                                 >
//                                     {loading ? "Sending Request..." : "Send Reset Link"}
//                                 </button>

//                                 <Link
//                                     to="/login"
//                                     className="flex items-center justify-center gap-2 text-teal-800 hover:text-teal-700 font-medium py-2 rounded-md border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50 group"
//                                 >
//                                     <FaArrowLeft className="group-hover:-translate-x-2 transition-transform duration-300" />
//                                     Back to Login
//                                 </Link>
//                             </div>
//                         </form>
//                     </>
//                 ) : (
//                     <div className="text-center">
//                         <div className="flex justify-center">
//                             <div className="w-12 h-12 bg-green-200 rounded-full flex items-center justify-center animate-pulse">
//                                 <FaCheckCircle className="text-green-700 text-3xl" />
//                             </div>
//                         </div>

//                         <h2 className="text-xl font-bold text-green-700 my-3">
//                             Check Your Email!
//                         </h2>

//                         <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
//                             <p className="text-green-800 font-medium mb-2">
//                                 Password reset link has been sent!
//                             </p>
//                             <p className="text-sm text-green-700">
//                                 Please check your email inbox and follow the instructions to reset your password.
//                             </p>
//                         </div>

//                         <div className="space-y-4">
//                             <div className="text-sm bg-blue-50 p-3 rounded-lg">
//                                 <p className="font-medium mb-3">Quick access to your:</p>
//                                 <div className="grid grid-cols-2 gap-2">
//                                     <a
//                                         href={getEmailProviderUrl('gmail')}
//                                         target="_blank"
//                                         rel="noopener noreferrer"
//                                         className="flex items-center justify-center gap-2 bg-white hover:bg-red-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
//                                     >
//                                         <FaGoogle className="text-red-500" />
//                                         Gmail
//                                     </a>
//                                     <a
//                                         href={getEmailProviderUrl('outlook')}
//                                         target="_blank"
//                                         rel="noopener noreferrer"
//                                         className="flex items-center justify-center gap-2 bg-white hover:bg-blue-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
//                                     >
//                                         <FaMicrosoft className="text-blue-600" />
//                                         Outlook
//                                     </a>
//                                     <a
//                                         href={getEmailProviderUrl('yahoo')}
//                                         target="_blank"
//                                         rel="noopener noreferrer"
//                                         className="flex items-center justify-center gap-2 bg-white hover:bg-purple-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
//                                     >
//                                         <FaYahoo className="text-purple-600" />
//                                         Yahoo
//                                     </a>
//                                     <button
//                                         onClick={() => window.location.href = `mailto:${recoveryEmail}`}
//                                         className="flex items-center justify-center gap-2 bg-white hover:bg-gray-50 border border-gray-300 font-medium py-2 px-3 rounded text-sm transition-all duration-300"
//                                     >
//                                         <FaEnvelope className="text-gray-600" />
//                                         Default Email
//                                     </button>
//                                 </div>
//                             </div>

//                             <div className="text-sm">
//                                 <p>
//                                     Auto-redirecting to login in{' '}
//                                     <strong className="text-teal-700 text-lg">
//                                         {countdown}
//                                     </strong>{' '}
//                                     seconds...
//                                 </p>
//                             </div>

//                             <div>
//                                 <Link
//                                     to="/login"
//                                     className="flex items-center justify-center gap-2 text-sm text-red-600 font-medium transition-all duration-300 group w-full"
//                                 >
//                                     <FaArrowLeft className="group-hover:-translate-x-1 transition-transform duration-300" />
//                                     Go to Login Page
//                                 </Link>
//                             </div>
//                         </div>
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default ForgotPassword;












// // Another Style
// import { useState, useEffect } from "react";
// import { Link, useLocation } from "react-router-dom";
// import { FaEnvelope, FaArrowLeft } from "react-icons/fa";
// import toast from "react-hot-toast";
// import Swal from "sweetalert2";
// import { Helmet } from "react-helmet-async";
// import useAxiosPublic from "../Hooks/useAxiosPublic";
// import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

// const ForgotPassword = () => {
//     const axiosPublic = useAxiosPublic();
//     const location = useLocation();
//     const [recoveryEmail, setRecoveryEmail] = useState("");
//     const [error, setError] = useState("");
//     const [loading, setLoading] = useState(false);
//     const [focusedField, setFocusedField] = useState(null);
//     const [successMessage, setSuccessMessage] = useState("");
//     const [isFormValid, setIsFormValid] = useState(false);

//     // Get email from URL query parameter on component mount
//     useEffect(() => {
//         const queryParams = new URLSearchParams(location.search);
//         const emailFromQuery = queryParams.get('email');

//         if (emailFromQuery) {
//             const decodedEmail = decodeURIComponent(emailFromQuery);
//             setRecoveryEmail(decodedEmail);
//         }
//     }, [location.search]);

//     // Check form validity whenever recoveryEmail changes
//     useEffect(() => {
//         const isValid = recoveryEmail.trim() !== "" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail);
//         setIsFormValid(isValid);
//     }, [recoveryEmail]);

//     const handleFocus = (field) => {
//         setFocusedField(field);
//     };

//     const handleBlur = () => {
//         setFocusedField(null);
//     };

//     const handlePasswordRecovery = async (e) => {
//         e.preventDefault();

//         // Prevent submission if form is invalid
//         if (!isFormValid) {
//             if (!recoveryEmail.trim()) {
//                 setError("Please enter your email address");
//                 return;
//             }
//             if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
//                 setError("Please enter a valid email address");
//                 return;
//             }
//             return;
//         }

//         setLoading(true);
//         setError("");
//         setSuccessMessage("");

//         const recoveryMail = Swal.fire({
//             title: '<span id="deleting-text" class="text-xl text-white text-center">Sending recovery email<span class="dot-animate inline-block w-[1.5ch] text-white text-left">.</span></span>',
//             allowOutsideClick: false,
//             showConfirmButton: false,
//             background: 'none',
//             backdrop: `
//                 url("/images/confetti-teal.svg")
//                 rgba(0,0,0,0.6)
//                 no-repeat
//                 center top
//             `,
//             didOpen: () => {
//                 const dotSpan = document.querySelector('.dot-animate');
//                 if (!dotSpan) return;
//                 let dots = 1;
//                 const interval = setInterval(() => {
//                     dots = (dots % 3) + 1;
//                     dotSpan.textContent = '.'.repeat(dots);
//                 }, 400);
//                 recoveryMail.interval = interval;
//             },
//             willClose: () => {
//                 if (recoveryMail.interval) {
//                     clearInterval(recoveryMail.interval);
//                 }
//             },
//         });

//         try {
//             const response = await axiosPublic.post("/forgot-password", {
//                 email: recoveryEmail,
//             });

//             recoveryMail.close();

//             if (response.data.success) {
//                 toast.success("Password reset link sent to your email. Please check it.");
//                 setSuccessMessage("Password reset link has been sent to your email. Please check your inbox and follow the instructions.");
//                 setRecoveryEmail("");
//                 setIsFormValid(false);
//             } else {
//                 setError(response.data.error || "Failed to send reset email");
//             }
//         } catch (err) {
//             console.error("Password recovery error:", err);
//             recoveryMail.close();
//             const errorMsg = err.response?.data?.error || "Failed to send reset email. Please try again.";
//             setError(errorMsg);
//         } finally {
//             setLoading(false);
//         }
//     };

//     return (
//         <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-50 to-white relative overflow-hidden p-4 pb-36 md:pb-4">
//             <Helmet>
//                 <title>Password Recovery | Smart Mentoring System</title>
//             </Helmet>

//             {/* Decorative blurred circles */}
//             <div className="absolute w-72 h-72 bg-teal-100/30 rounded-full blur-3xl top-10 left-10"></div>
//             <div className="absolute w-96 h-96 bg-teal-200/20 rounded-full blur-3xl bottom-10 right-10"></div>

//             <div className="bg-white/90 backdrop-blur-md p-6 md:p-8 rounded-lg frosted-card w-full max-w-md">
//                 <div className="flex justify-center mb-5">
//                     <img
//                         src={diuLogo}
//                         alt="Daffodil International University"
//                         className="h-12"
//                     />
//                 </div>

//                 <h2 className="text-center text-2xl font-bold text-teal-800 mb-2">
//                     Password Recovery
//                 </h2>
//                 <p className="text-center text-gray-00 mb-2">
//                     Enter your registered email to receive a password reset link
//                 </p>

//                 <div className="h-[2px] w-full bg-gradient-to-r from-teal-600 via-teal-500 to-teal-700 rounded-full" />

//                 {error && (
//                     <div
//                         className="bg-red-50 border-l-4 border-red-500 text-sm font-medium text-red-700 p-2 mt-6 rounded"
//                         role="alert"
//                     >
//                         <p>{error}</p>
//                     </div>
//                 )}

//                 {successMessage && (
//                     <div
//                         className="bg-green-50 border-l-4 border-green-500 text-sm text-green-700 p-2 mt-6 rounded"
//                         role="alert"
//                     >
//                         <p>{successMessage}</p>
//                     </div>
//                 )}

//                 <form onSubmit={handlePasswordRecovery} className="space-y-7 mt-8">
//                     {/* Recovery Email */}
//                     <div className="relative group">
//                         <label
//                             className={`absolute left-0 transition-all duration-300 pointer-events-none ${recoveryEmail
//                                 ? "-top-4 text-teal-800 font-medium"
//                                 : "top-4 text-gray-700 group-focus-within:-top-4 group-focus-within:text-teal-800 group-focus-within:font-semibold"
//                                 }`}
//                         >
//                             Enter your registered email
//                         </label>
//                         <div className="relative">
//                             <div className="flex items-center border-b-2 border-slate-400 pt-2">
//                                 <input
//                                     type="email"
//                                     className="w-full py-2 focus:outline-none bg-transparent"
//                                     value={recoveryEmail}
//                                     onChange={(e) => setRecoveryEmail(e.target.value)}
//                                     onFocus={() => handleFocus("recoveryEmail")}
//                                     onBlur={handleBlur}
//                                     aria-label="Recovery Email"
//                                     required
//                                 />
//                                 <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
//                             </div>
//                             <div
//                                 className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500 ease-out ${focusedField === "recoveryEmail" ? "w-full" : "w-0"
//                                     }`}
//                             ></div>
//                         </div>
//                     </div>

//                     <div className="space-y-8">
//                         <button
//                             type="submit"
//                             className={`w-full font-semibold text-white py-2 rounded-md flex justify-center items-center gap-2 transition-all duration-300 shadow-md ${!isFormValid || loading
//                                 ? "bg-gradient-to-b from-gray-400 to-gray-500 cursor-none opacity-70"
//                                 : "bg-gradient-to-b from-teal-700 to-gray-800 hover:to-gray-950 hover:shadow-lg"
//                                 }`}
//                             disabled={!isFormValid || loading}
//                         >
//                             {loading ? "Sending Request..." : "Send Reset Link"}
//                         </button>

//                         <Link
//                             to="/login"
//                             className="flex items-center justify-center gap-2 text-teal-800 hover:text-teal-700 font-medium py-2 rounded-md border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50 group"
//                         >
//                             <FaArrowLeft className="group-hover:-translate-x-2 transition-transform duration-300" />
//                             Back to Login
//                         </Link>
//                     </div>
//                 </form>
//             </div>
//         </div>
//     );
// };

// export default ForgotPassword;