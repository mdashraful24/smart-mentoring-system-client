import { useState } from "react";
import { FaEnvelope } from "react-icons/fa";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import useAxiosPublic from "../Hooks/useAxiosPublic";

const ForgotPassword = ({ onBackToLogin, diuLogo }) => {
    const axiosPublic = useAxiosPublic();
    const [recoveryEmail, setRecoveryEmail] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [focusedField, setFocusedField] = useState(null);

    const handleFocus = (field) => {
        setFocusedField(field);
    };

    const handleBlur = () => {
        setFocusedField(null);
    };

    const handlePasswordRecovery = async () => {
        if (!recoveryEmail) {
            setError("Please enter your email address");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
            setError("Please enter a valid email address");
            return;
        }

        setLoading(true);
        setError("");

        const loginSwal = Swal.fire({
            title: "Sending recovery email...",
            allowOutsideClick: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        try {
            const response = await axiosPublic.post("/forgot-password", {
                email: recoveryEmail
            });

            loginSwal.close();

            if (response.data.success) {
                toast.success("Password reset link sent to your email. Please check your inbox.");
                onBackToLogin();
            } else {
                setError(response.data.error || "Failed to send reset email");
            }
        } catch (err) {
            console.error("Password recovery error:", err);
            loginSwal.close();
            const errorMsg = err.response?.data?.error || "Failed to send reset email. Please try again.";
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="relative group my-12">
                <label
                    className={`absolute left-0 transition-all duration-300 pointer-events-none
            ${recoveryEmail ?
                            '-top-4 text-teal-700 font-medium' :
                            'top-4 text-gray-500 group-focus-within:-top-4 group-focus-within:text-teal-700 group-focus-within:font-medium'
                        }`}
                >
                    Enter your registered email
                </label>
                <div className="relative">
                    <div className="flex items-center border-b-2 border-gray-500 pt-2">
                        <input
                            type="email"
                            className="w-full py-1.5 focus:outline-none bg-transparent"
                            value={recoveryEmail}
                            onChange={(e) => setRecoveryEmail(e.target.value)}
                            onFocus={() => handleFocus('recoveryEmail')}
                            onBlur={handleBlur}
                        />
                        <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
                    </div>
                    <div
                        className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'recoveryEmail' ? 'w-full' : 'w-0'
                            }`}
                    ></div>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border-l-4 border-red-500 text-sm text-red-700 p-2 rounded">
                    <p>{error}</p>
                </div>
            )}

            <div className="flex flex-row justify-between gap-5 text-sm md:text-base">
                <button
                    className="text-teal-800 hover:text-teal-700 font-bold py-1.5 px-3 rounded border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50"
                    onClick={onBackToLogin}
                >
                    Back to Login
                </button>

                <button
                    className="bg-teal-800 hover:bg-teal-700 font-bold text-white py-1.5 px-3 rounded flex justify-center items-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                    onClick={handlePasswordRecovery}
                    disabled={loading}
                >
                    {loading ? "Sending..." : "Send Request"}
                </button>
            </div>
        </div>
    );
};

export default ForgotPassword;