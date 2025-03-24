import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaUser,
  FaEye,
  FaEyeSlash,
  FaLocationArrow,
  FaEnvelope,
} from "react-icons/fa";
import { AuthContext } from "../Providers/AuthProviders";
import diuLogo from "../../src/assets/diuLogo/diuLogo.png";

const Login = () => {
  const { logIn, setInputEmail } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // Add loading state

  // State to track focus for each input
  const [inputFocus, setInputFocus] = useState({
    employeeId: false,
    email: false,
    password: false
  });

  const handleFocus = (field) => {
    setInputFocus(prev => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field) => {
    setInputFocus(prev => ({ ...prev, [field]: false }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!employeeId || !email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setError(""); // Clear previous errors
    setInputEmail(email); // Set the input email
    setLoading(true); // Start loading

    try {
      const result = await logIn(email, password);
      setEmployeeId("");
      setEmail("");
      setPassword("");
      toast.success("Successfully Logged In");
      navigate("/private/dashboard");
    } catch (error) {
      console.error("Login Error:", error);

      if (error.message.includes("user-not-found")) {
        setError("Incorrect Employee ID or Email.");
      } else if (error.message.includes("wrong-password")) {
        setError("Incorrect Password.");
      } else {
        setError("Failed to Login. Please try again.");
      }
    } finally {
      setLoading(false); // Stop loading
    }
  };

  // Loading spinner
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <span className="loading loading-spinner text-info text-5xl"></span>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white p-5 md:p-8 rounded-lg shadow-md w-96">
        <div className="flex justify-center">
          <img src={diuLogo} alt="Daffodil International University" className="h-10 mb-8" />
        </div>
        <h2 className="text-center text-xl font-bold text-teal-800 mb-3">
          Login Panel
        </h2>
        <div className="border border-teal-800 mb-10"></div>
        {error && <div className="text-red-500 mb-4">{error}</div>}
        <form onSubmit={handleSubmit}>
          {/* Employee ID */}
          <div className="mb-5 relative">
            <div className="flex items-center border-b border-teal-800">
              <input
                type="text"
                className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.employeeId ? 'placeholder-transparent' : 'placeholder-black'}`}
                placeholder={inputFocus.employeeId ? '' : 'Employee Id'}
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                onFocus={() => handleFocus('employeeId')}
                onBlur={() => handleBlur('employeeId')}
              />
              <FaUser />
            </div>
          </div>

          {/* Email */}
          <div className="mb-5 relative">
            <div className="flex items-center border-b border-teal-800">
              <input
                type="email"
                className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.email ? 'placeholder-transparent' : 'placeholder-black'}`}
                placeholder={inputFocus.email ? '' : 'Email'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => handleFocus('email')}
                onBlur={() => handleBlur('email')}
              />
              <FaEnvelope />
            </div>
          </div>

          {/* Password */}
          <div className="mb-6 relative">
            <div className="flex items-center border-b border-teal-800">
              <input
                type={showPassword ? "text" : "password"}
                className={`w-full py-2 focus:outline-none bg-transparent ${inputFocus.password ? 'placeholder-transparent' : 'placeholder-black'}`}
                placeholder={inputFocus.password ? '' : 'Password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => handleFocus('password')}
                onBlur={() => handleBlur('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="focus:outline-none"
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          <button
            className="w-full bg-teal-800 font-bold text-white py-2 rounded-md flex justify-center items-center gap-2 transition hover:shadow-lg"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}{" "}
            <span className="text-lg text-white">
              <FaLocationArrow />
            </span>
          </button>
        </form>

        <div className="mt-4 text-center">
          <span>Don't have an account? </span>
          <Link
            to="/register"
            className="text-red-600 font-serif hover:underline"
          >
            Register Here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;