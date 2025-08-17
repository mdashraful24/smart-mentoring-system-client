import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
import { AuthContext } from "../Providers/AuthProviders";
import toast from "react-hot-toast";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";
import useAxiosPublic from "../Hooks/useAxiosPublic";
import Swal from "sweetalert2";

const Login = () => {
  const { login } = useContext(AuthContext);
  const axiosPublic = useAxiosPublic();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [focusedField, setFocusedField] = useState(null);

  const handleFocus = (field) => {
    setFocusedField(field);
  };

  const handleBlur = () => {
    setFocusedField(null);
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
      title: '<span id="deleting-text" class="text-xl font-bold text-[#0d9488]">Logging in<span class="dot-animate inline-block w-[1.5ch] text-[#0d9488] text-left">.</span></span>',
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
        loginSwal.interval = interval;
      },
      willClose: () => {
        if (loginSwal.interval) {
          clearInterval(loginSwal.interval);
        }
      }
    });

    try {
      const result = await login(employeeId, email, password);

      if (result.success) {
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

    const recoveryMail = Swal.fire({
      title: '<span id="deleting-text" class="text-xl font-bold text-[#0d9488]">Sending recovery email<span class="dot-animate inline-block w-[1.5ch] text-[#0d9488] text-left">.</span></span>',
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
        recoveryMail.interval = interval;
      },
      willClose: () => {
        if (recoveryMail.interval) {
          clearInterval(recoveryMail.interval);
        }
      }
    });

    try {
      const response = await axiosPublic.post("/forgot-password", {
        email: recoveryEmail
      });

      recoveryMail.close();

      if (response.data.success) {
        toast.success("Password reset link sent to your email. Please check your inbox.");
        setShowForgotPassword(false);
        setRecoveryEmail("");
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
    <div className="flex justify-center items-center md:min-h-screen px-3 pt-20 md:pt-20 pb-4">
      <div className="bg-white p-5 md:p-7 rounded-lg customized-shadow w-full max-w-md">
        <div className="flex justify-center">
          <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-5" />
        </div>
        <h2 className="text-center text-xl md:text-2xl font-bold text-teal-800 mb-2">
          {showForgotPassword ? "Password Recovery" : "Login Panel"}
        </h2>
        <div className="border border-teal-600"></div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-sm text-red-700 p-2 mt-5 rounded">
            <p>{error}</p>
          </div>
        )}

        {showForgotPassword ? (
          <div className="space-y-6">
            <div className="relative group my-10">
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

            <div className="flex flex-row justify-between gap-5 text-sm md:text-base">
              <button
                className="text-teal-800 hover:text-teal-700 font-bold py-1.5 px-3 rounded border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50"
                onClick={() => {
                  setShowForgotPassword(false);
                  setError("");
                }}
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
        ) : (
          <form onSubmit={handleSubmit} className="mt-8">
            <div className="relative group">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${employeeId ?
                    '-top-3 text-teal-700 font-medium' :
                    'top-4 text-gray-500 group-focus-within:-top-3 group-focus-within:text-teal-700 group-focus-within:font-medium'
                  }`}
              >
                Employee or Student ID
              </label>
              <div className="relative">
                <div className="flex items-center border-b-2 border-gray-500 pt-2">
                  <input
                    type="text"
                    className="w-full py-1.5 focus:outline-none bg-transparent"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    onFocus={() => handleFocus('employeeId')}
                    onBlur={handleBlur}
                  />
                  <FaUser className="ml-2 group-focus-within:text-teal-700" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'employeeId' ? 'w-full' : 'w-0'
                    }`}
                ></div>
              </div>
            </div>

            <div className="relative mt-8 group">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${email ?
                    '-top-3 text-teal-700 font-medium' :
                    'top-4 text-gray-500 group-focus-within:-top-3 group-focus-within:text-teal-700 group-focus-within:font-medium'
                  }`}
              >
                Email
              </label>
              <div className="relative">
                <div className="flex items-center border-b-2 border-gray-500 pt-2">
                  <input
                    type="email"
                    className="w-full py-1.5 focus:outline-none bg-transparent"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => handleFocus('email')}
                    onBlur={handleBlur}
                  />
                  <FaEnvelope className="ml-2 group-focus-within:text-teal-700" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'email' ? 'w-full' : 'w-0'
                    }`}
                ></div>
              </div>
            </div>

            <div className="relative mt-8 group">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${password ?
                    '-top-3 text-teal-700 font-medium' :
                    'top-4 text-gray-500 group-focus-within:-top-3 group-focus-within:text-teal-700 group-focus-within:font-medium'
                  }`}
              >
                Password
              </label>
              <div className="relative">
                <div className="flex items-center border-b-2 border-gray-500 pt-2">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="w-full py-1.5 focus:outline-none bg-transparent"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => handleFocus('password')}
                    onBlur={handleBlur}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ml-2 focus:outline-none"
                  >
                    {showPassword ? <FaEyeSlash className="group-focus-within:text-teal-700" /> : <FaEye className="group-focus-within:text-teal-700" />}
                  </button>
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'password' ? 'w-full' : 'w-0'
                    }`}
                ></div>
              </div>
            </div>

            <div className="mb-6 text-right">
              <button
                type="button"
                className="text-sm font-serif text-teal-700 hover:text-teal-800 hover:underline transition-all duration-300 mt-2"
                onClick={() => setShowForgotPassword(true)}
              >
                Forgot Password
              </button>
            </div>

            <button
              className={`w-full font-bold py-2 rounded flex justify-center items-center gap-2 transition-all duration-300 ${loading ? 'bg-teal-800' : 'bg-teal-800 hover:bg-teal-700 hover:shadow-lg'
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
        )}

        {!showForgotPassword && (
          <div className="text-sm md:text-base text-center font-serif mt-4">
            <span>Don't have an account? </span>
            <Link
              to="/register"
              className="text-red-600 hover:underline transition-colors duration-300"
            >
              Register Here
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
