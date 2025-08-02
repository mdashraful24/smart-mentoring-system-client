import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope, FaLock } from "react-icons/fa";
import { AuthContext } from "../Providers/AuthProviders";
import toast from "react-hot-toast";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

const Login = () => {
  window.scrollTo(0, 0);
  const { login } = useContext(AuthContext);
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

    try {
      const result = await login(employeeId, email, password);

      if (result.success) {
        setEmployeeId("");
        setEmail("");
        setPassword("");
        toast.success("Successfully Login!");
        navigate("/");
      } else {
        toast.error(result.error || "Login failed");
        setError(result.error || "Login failed");
      }
    } catch (error) {
      console.error("Login error:", error);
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

    try {
      // You would need to implement this endpoint in your backend
      const response = await axios.post("/forgot-password", { email: recoveryEmail });
      if (response.data.success) {
        toast.success("Password reset email sent. Please check your inbox.");
        setShowForgotPassword(false);
        setRecoveryEmail("");
        setError("");
      } else {
        setError(response.data.error || "Failed to send reset email");
      }
    } catch (error) {
      console.error("Password recovery error:", error);
      setError(error.response?.data?.error || "Failed to send reset email. Please try again.");
    }
  };

  return (
    <div className="flex justify-center items-center bg-gray-100 px-3 pt-[4.8rem] lg:pt-20 pb-4">
      <div className="bg-white p-5 md:p-7 rounded-lg shadow-md w-full md:w-96">
        <div className="flex justify-center">
          <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-5" />
        </div>
        <h2 className="text-center text-xl font-bold text-teal-800 mb-2">
          {showForgotPassword ? "Password Recovery" : "Login Panel"}
        </h2>
        <div className="border border-teal-600"></div>

        {/* Error Message */}
        {/* {error && <div className="text-red-500 text-center mt-5">{error}</div>} */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-2 mt-5 rounded">
            <p>{error}</p>
          </div>
        )}

        {showForgotPassword ? (
          <div className="space-y-8">
            <div className="relative group mt-7">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${recoveryEmail ?
                    '-top-2 text-sm text-teal-600' :
                    'top-4 text-gray-500 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-600'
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
                  <FaEnvelope className="ml-2 group-focus-within:text-teal-600" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'recoveryEmail' ? 'w-full' : 'w-0'
                    }`}
                ></div>
              </div>
            </div>

            <div className="flex flex-col md:flex-row justify-between gap-5 md:gap-0">
              <button
                className="bg-teal-600 hover:bg-teal-700 font-bold text-white py-2 px-3 rounded-md flex justify-center items-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                onClick={handlePasswordRecovery}
              >
                <FaLock /> Send Reset Link
              </button>

              <button
                className="text-teal-600 hover:text-teal-700 font-bold py-2 px-3 rounded-md border border-teal-600 hover:border-teal-700 transition-all duration-300 hover:bg-teal-50"
                onClick={() => {
                  setShowForgotPassword(false);
                  setError("");
                }}
              >
                Back to Login
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7">
            {/* Employee ID */}
            <div className="relative group">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${employeeId ?
                    '-top-2 text-sm text-teal-600' :
                    'top-4 text-gray-500 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-600'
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
                  <FaUser className="ml-2 group-focus-within:text-teal-600" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'employeeId' ? 'w-full' : 'w-0'
                    }`}
                ></div>
              </div>
            </div>

            {/* Email */}
            <div className="relative mt-5 group">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${email ?
                    '-top-2 text-sm text-teal-600' :
                    'top-4 text-gray-500 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-600'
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
                  <FaEnvelope className="ml-2 group-focus-within:text-teal-600" />
                </div>
                <div
                  className={`absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-teal-400 to-teal-600 transition-all duration-500 ease-out ${focusedField === 'email' ? 'w-full' : 'w-0'
                    }`}
                ></div>
              </div>
            </div>

            {/* Password */}
            <div className="relative mt-5 group">
              <label
                className={`absolute left-0 transition-all duration-300 pointer-events-none
                  ${password ?
                    '-top-2 text-sm text-teal-600' :
                    'top-4 text-gray-500 group-focus-within:-top-2 group-focus-within:text-sm group-focus-within:text-teal-600'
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
                    {showPassword ? <FaEyeSlash className="group-focus-within:text-teal-600" /> : <FaEye className="group-focus-within:text-teal-600" />}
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
                Forgot Password?
              </button>
            </div>

            <button
              className={`w-full font-bold py-2 rounded-md flex justify-center items-center gap-2 transition-all duration-300 ${loading ? 'bg-teal-800' : 'bg-teal-600 hover:bg-teal-700 hover:shadow-lg'
                } text-white`}
              type="submit"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}{" "}
              <span className="text-lg">
                <FaLocationArrow />
              </span>
            </button>
          </form>
        )}

        {!showForgotPassword && (
          <div className="text-sm md:text-base text-center font-serif mt-3">
            <span className="text-gray-600">Don't have an account? </span>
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
