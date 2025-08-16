import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { FaLock, FaCheck, FaTimes, FaArrowLeft } from "react-icons/fa";
import toast from "react-hot-toast";
import useAxiosPublic from "../Hooks/useAxiosPublic";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import Swal from "sweetalert2";

const ResetPassword = () => {
    const axiosPublic = useAxiosPublic();
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [tokenValid, setTokenValid] = useState(null); // null = checking, true = valid, false = invalid
    const [passwordError, setPasswordError] = useState("");

    // Check token validity on component mount
    useEffect(() => {
        if (!token) {
            setTokenValid(false);
            return;
        }

        const checkToken = async () => {
            try {
                setLoading(true);
                const response = await axiosPublic.post("/validate-reset-token", { token });
                setTokenValid(response.data.success);
            } catch (err) {
                console.error("Token validation error:", err);
                setTokenValid(false);
                toast.error("Failed to verify reset link. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        checkToken();
    }, [token, axiosPublic]);

    const showLoadingSwal = () => {
        return Swal.fire({
            title: '<span id="deleting-text" class="text-xl font-bold text-[#0d9488]">Resetting Password<span class="dot-animate inline-block w-[1.5ch] text-[#0d9488] text-left">.</span></span>',
            allowOutsideClick: false,
            showConfirmButton: false,
            backdrop: `
                    url("/images/confetti-teal.svg")
                    rgba(16,185,129,0.1)
                    no-repeat
                    center top
                `,
            customClass: {
                popup: 'rounded-lg shadow-xl border border-white/30 md:max-w-xs',
            },
            didOpen: () => {
                const dotSpan = document.querySelector('.dot-animate');
                if (!dotSpan) return;
                let dots = 1;
                const interval = setInterval(() => {
                    dots = (dots % 3) + 1;
                    dotSpan.textContent = '.'.repeat(dots);
                }, 400);
                Swal.interval = interval;
            },
            willClose: () => {
                if (Swal.interval) {
                    clearInterval(Swal.interval);
                }
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Reset previous errors
        setPasswordError("");

        // Validate inputs
        if (!password || !confirmPassword) {
            setPasswordError("Please fill in all fields");
            return;
        }

        if (password.length < 6) {
            setPasswordError("Password must be at least 6 characters");
            return;
        }

        if (password !== confirmPassword) {
            setPasswordError("Passwords don't match");
            return;
        }

        setLoading(true);
        const loadingSwal = showLoadingSwal();

        try {
            const response = await axiosPublic.post("/reset-password", {
                token,
                newPassword: password
            });

            if (response.data.success) {
                await loadingSwal.close();
                toast.success("Password reset successfully!");
                setSuccess(true);
                setTimeout(() => navigate("/login"), 2000);
            } else {
                await loadingSwal.close();
                setPasswordError(response.data.error || "Failed to reset password");
            }
        } catch (err) {
            await loadingSwal.close();
            console.error("Reset password error:", err);
            const errorMsg = err.response?.data?.error || "Failed to reset password. Please try again.";
            setPasswordError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (tokenValid === null) {
        // Still checking token validity
        return (
            <div className="flex justify-center items-center min-h-screen px-3">
                <div className="bg-white/90 backdrop-blur-sm p-5 md:p-7 rounded-lg shadow-lg w-full max-w-md text-center">
                    <div className="flex justify-center mb-6">
                        <img src={diuLogo} alt="Daffodil International University" className="h-10 md:h-12" />
                    </div>
                    <div className="animate-pulse flex flex-col items-center">
                        <div className="h-4 w-48 bg-gray-200 rounded mb-4"></div>
                        <div className="h-3 w-64 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </div>
        );
    }

    if (!token || tokenValid === false) {
        return (
            <div className="flex justify-center items-center min-h-screen px-3">
                <div className="bg-white/90 backdrop-blur-sm p-5 md:p-7 rounded-lg shadow-lg w-full max-w-md text-center">
                    <div className="flex justify-center mb-6">
                        <img src={diuLogo} alt="Daffodil International University" className="h-10 md:h-12" />
                    </div>
                    <div className="flex justify-center mb-4">
                        <div className="bg-red-100 p-3 rounded-full shadow-md">
                            <FaTimes className="text-red-600 text-2xl md:text-3xl" />
                        </div>
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-red-600 mb-2">Invalid or Expired Link</h2>
                    <p className="mb-6 text-sm md:text-base">This password reset link is invalid or has expired.</p>
                    <button
                        onClick={() => navigate("/login")}
                        className="w-full bg-gradient-to-t from-teal-700 to-teal-950 text-white font-medium py-2 px-4 rounded-md transition duration-300 flex items-center justify-center gap-2"
                    >
                        <FaArrowLeft /> Please request again
                    </button>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="flex justify-center items-center min-h-screen px-3">
                <div className="bg-white/90 backdrop-blur-sm p-5 md:p-7 rounded-lg shadow-lg w-full max-w-md text-center">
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
                    <div className="animate-pulse text-sm">
                        Redirecting to login page...
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex justify-center items-center min-h-screen px-3 bg-gray-50">
            <div className="bg-white p-5 md:p-7 rounded-lg customized-shadow w-full max-w-md">
                <div className="flex justify-center">
                    <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-5" />
                </div>
                <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
                    Reset Your Password
                </h2>
                <div className="border border-teal-600"></div>

                <form onSubmit={handleSubmit} className="mt-7">
                    <div className="space-y-2 mb-8">
                        <label className="block text-sm md:text-base font-medium">
                            New Password
                        </label>
                        <div className="relative">
                            <input
                                type="password"
                                className="block w-full px-3 py-3 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter new password"
                                required
                            />
                            <FaLock className="absolute right-3 top-3 text-gray-600" />
                        </div>
                    </div>

                    <div className="space-y-2 mb-10">
                        <label className="block text-sm md:text-base font-medium">
                            Confirm New Password
                        </label>
                        <div className="relative">
                            <input
                                type="password"
                                className="block w-full px-3 py-3 text-sm md:text-base rounded-lg placeholder:text-gray-600 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2)] transition-shadow duration-300 focus:outline-none focus:ring-0 focus:border-b focus:border-teal-500 focus:shadow-[0_10px_25px_-5px_rgba(16,185,129,0.1)]"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                required
                            />
                            <FaLock className="absolute right-3 top-3 text-gray-600" />
                        </div>
                    </div>

                    {passwordError && (
                        <div className="mb-4 text-red-600 text-sm text-center">
                            {passwordError}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 px-4 rounded-md text-white font-medium ${loading ? "bg-teal-900" : "bg-teal-800 hover:bg-teal-700"
                            }`}
                    >
                        {loading ? "Resetting..." : "Reset Password"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ResetPassword;