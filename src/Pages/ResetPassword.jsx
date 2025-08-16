import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { FaLock, FaCheck } from "react-icons/fa";
import toast from "react-hot-toast";
import useAxiosPublic from "../Hooks/useAxiosPublic";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

const ResetPassword = () => {
    const axiosPublic = useAxiosPublic();
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    // Update the handleSubmit function:
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!password || !confirmPassword) {
            toast.error("Please fill in all fields");
            return;
        }

        if (password !== confirmPassword) {
            toast.error("Passwords don't match");
            return;
        }

        if (password.length < 6) {
            toast.error("Password must be at least 6 characters");
            return;
        }

        setLoading(true);

        try {
            const response = await axiosPublic.post("/reset-password", {
                token,
                newPassword: password
            });

            if (response.data.success) {
                toast.success("Password reset successfully!");
                setSuccess(true);
                setTimeout(() => navigate("/login"), 2000);
            }
        } catch (err) {
            console.error("Reset password error:", err);
            const errorMsg = err.response?.data?.error || "Failed to reset password";
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div className="flex justify-center items-center min-h-screen px-3">
                <div className="bg-white p-5 md:p-7 rounded-lg customized-shadow w-full max-w-md">
                    <h2 className="text-2xl font-bold text-red-600 mb-2">Invalid Token</h2>
                    <p>The password reset link is invalid or has expired.</p>
                    <button
                        onClick={() => navigate("/forgot-password")}
                        className="mt-4 bg-teal-800 text-white py-2 px-3 rounded hover:bg-teal-700"
                    >
                        Request New Link
                    </button>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="flex justify-center items-center min-h-screen px-3">
                <div className="bg-white p-5 md:p-7 rounded-lg customized-shadow w-full max-w-md text-center">
                    <div className="flex justify-center mb-4">
                        <div className="bg-green-100 p-3 rounded-full shadow-md">
                            <FaCheck className="text-green-600 text-3xl" />
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-green-600 mb-2">Success!</h2>
                    <div className="text-sm md:text-base space-y-1">
                        <p>Your password has been reset successfully.</p>
                        <p>You will be redirected to the login page shortly...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex justify-center items-center md:min-h-screen px-3 pt-32 md:pt-0 pb-4">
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

