import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaUser, FaEye, FaEyeSlash, FaLocationArrow, FaEnvelope } from "react-icons/fa";
import { AuthContext } from "../Providers/AuthProviders";

const Login = () => {
  const { setUser, logIn, setInputEmail, loading } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  // setting input for reset
  setInputEmail(email);

  // loading spinner
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <span className="loading loading-spinner text-info text-5xl"></span>
      </div>
    );
  }

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!employeeId || !email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setError(""); // Clear previous errors
    logIn(email, password)
      .then((result) => {
        setUser(result.user);
        toast.success("Successfully Logged In");
        navigate("/");
      })
      .catch((error) => {
        if (error.message.includes("user not found")) {
          setError("Incorrect Employee ID or Email.");
        } else if (error.message.includes("wrong password")) {
          setError("Incorrect Password.");
        } else {
          setError(`Failed to Login: ${error.message}`);
        }
      });

    // Reset the input fields after form submission
    setEmployeeId("");
    setEmail("");
    setPassword("");
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white p-5 md:p-8 rounded-lg shadow-md w-96">
        <div className="flex justify-center">
          <img
            src="https://upload.wikimedia.org/wikipedia/en/6/6b/Daffodil_International_University_Logo.png"
            alt="Daffodil International University"
            className="h-16"
          />
        </div>
        <h2 className="text-center text-xl font-semibold text-teal-800 mb-4">Login Panel</h2>
        <div className="border-b-2 mb-10"></div>
        {error && <div className="text-red-500 mb-4">{error}</div>}
        <form onSubmit={handleSubmit}>
          {/* Employee ID */}
          <div className="mb-5 relative">
            <div className="flex items-center border-b border-black">
              <input
                type="text"
                className="w-full py-2 focus:outline-none bg-transparent placeholder-black"
                placeholder="Employee Id"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
              />
              <FaUser />
            </div>
          </div>

          {/* Email */}
          <div className="mb-5 relative">
            <div className="flex items-center border-b border-black">
              <input
                type="email"
                className="w-full py-2 focus:outline-none bg-transparent placeholder-black"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <FaEnvelope />
            </div>
          </div>

          {/* Password */}
          <div className="mb-6 relative">
            <div className="flex items-center border-b border-black">
              <input
                type={showPassword ? "text" : "password"}
                className="w-full py-2 focus:outline-none bg-transparent placeholder-black"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          {/* Login Button */}
          <button
            className="w-full bg-teal-800 font-bold text-white py-2 rounded-md flex justify-center items-center gap-2 transition hover:shadow-lg"
            type="submit"
          >
            Login <span className="text-lg text-white"><FaLocationArrow /></span>
          </button>
        </form>

        {/* Register Link */}
        <div className="mt-4 text-center">
          <span>Don't have an account? </span>
          <Link to="/register" className="text-red-600 font-serif hover:underline">
            Register Here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;