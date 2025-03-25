import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCheck, FaTimes } from "react-icons/fa";
import { toast } from "react-toastify";
import { AuthContext } from "../Providers/AuthProviders";
import { IoIosArrowDown } from "react-icons/io";
import axios from "axios";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

const Register = () => {
  const { createUser, updateProfileInfo } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [imageFile, setImageFile] = useState(null);

  // Form validation errors
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [idError, setIdError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [imageError, setImageError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  // Password requirements state
  const [passwordRequirements, setPasswordRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    hasValue: false,
  });

  // Track password field focus
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Role selection state
  const [role, setRole] = useState("");
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

  const roleOptions = [
    { value: "student", label: "Student" },
    { value: "teacher", label: "Teacher" },
    { value: "admin", label: "Admin" },
  ];

  // Handle password input changes
  const handlePasswordChange = (e) => {
    const password = e.target.value;
    setPasswordError("");

    setPasswordRequirements({
      length: password.length >= 6,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      hasValue: password.length > 0,
    });
  };

  // Handle password field focus
  const handlePasswordFocus = () => {
    setIsPasswordFocused(true);
  };

  // Handle password field blur
  const handlePasswordBlur = () => {
    setIsPasswordFocused(false);
  };

  // Handle image upload
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setImageFile(file);
      setImageError("");
    }
  };

  // Upload image to hosting service
  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(image_hosting_api, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error("Failed to upload image.");
    }

    return data.data.url;
  };

  // Handle form submission
  const handleSubmit = async (event) => {
    event.preventDefault();

    // Reset error messages
    setFirstNameError("");
    setLastNameError("");
    setIdError("");
    setEmailError("");
    setRoleError("");
    setPhoneError("");
    setImageError("");
    setPasswordError("");
    setConfirmPasswordError("");

    // Get form values
    const form = event.target;
    const firstName = form.firstName.value;
    const lastName = form.lastName.value;
    const id = form.id.value;
    const email = form.email.value;
    const phone = form.phone.value;
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    // Validation
    let isValid = true;

    if (!firstName) {
      setFirstNameError("First Name is required.");
      isValid = false;
    }
    if (!lastName) {
      setLastNameError("Last Name is required.");
      isValid = false;
    }
    if (!id) {
      setIdError("ID is required.");
      isValid = false;
    }
    if (!email) {
      setEmailError("Email is required.");
      isValid = false;
    }
    if (!role) {
      setRoleError("Role is required.");
      isValid = false;
    }
    if (!phone) {
      setPhoneError("Phone Number is required.");
      isValid = false;
    }
    if (!imageFile) {
      setImageError("Image is required.");
      isValid = false;
    }
    if (!password) {
      setPasswordError("Password is required.");
      isValid = false;
    }
    if (!confirmPassword) {
      setConfirmPasswordError("Confirm Password is required.");
      isValid = false;
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match.");
      isValid = false;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z]).+$/.test(password)) {
      setPasswordError(
        "Password must contain at least one uppercase and one lowercase letter."
      );
      isValid = false;
    }
    if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters long.");
      isValid = false;
    }

    if (!isValid) return;

    try {
      const imageUrl = await uploadImage(imageFile);
      await createUser(email, password);
      await updateProfileInfo({
        displayName: `${firstName} ${lastName}`,
        photoURL: imageUrl,
        id: id,
        role: role,
        phone: phone,
      });

      const data = { firstName, lastName, id, email, role, phone, imageUrl };
      const response = await axios.post(
        "https://smart-mentoring-system-server.vercel.app/users",
        data
      );

      if (response.statusText === "Created") {
        toast.success("Registration successful");
        navigate("/private/dashboard");
        form.reset();
        setImageFile(null);
        setRole("");
      }
    } catch (error) {
      toast.error(`Failed to register: ${error.message}`);
    }
  };

  return (
    <div className="flex flex-col justify-center items-center min-h-screen bg-gray-100 px-4 pt-20 pb-16">
      <h1 className="text-3xl font-bold text-center text-gray-800 mb-6">
        Register Now
      </h1>
      <div className="w-full max-w-4xl p-6 border border-gray-200 shadow-md rounded-lg bg-white">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control">
              <label className="font-medium">First Name</label>
              <input
                name="firstName"
                type="text"
                placeholder="Enter your first name"
                className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                onChange={() => setFirstNameError("")}
              />
              {firstNameError && (
                <p className="text-red-500 text-sm mt-1">{firstNameError}</p>
              )}
            </div>
            <div className="form-control">
              <label className="font-medium">Last Name</label>
              <input
                name="lastName"
                type="text"
                placeholder="Enter your last name"
                className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                onChange={() => setLastNameError("")}
              />
              {lastNameError && (
                <p className="text-red-500 text-sm mt-1">{lastNameError}</p>
              )}
            </div>
          </div>

          {/* ID and Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control">
              <label className="font-medium">ID</label>
              <input
                name="id"
                type="text"
                placeholder="Enter your ID"
                className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                onChange={() => setIdError("")}
              />
              {idError && (
                <p className="text-red-500 text-sm mt-1">{idError}</p>
              )}
            </div>
            <div className="form-control">
              <label className="font-medium">Email</label>
              <input
                name="email"
                type="email"
                placeholder="Enter your email"
                className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                onChange={() => setEmailError("")}
              />
              {emailError && (
                <p className="text-red-500 text-sm mt-1">{emailError}</p>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="form-control">
              <label className="font-medium">Phone Number</label>
              <input
                name="phone"
                type="tel"
                placeholder="Enter your phone number"
                className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                onChange={() => setPhoneError("")}
              />
              {phoneError && (
                <p className="text-red-500 text-sm mt-1">{phoneError}</p>
              )}
            </div>

            <div className="form-control">
              <label className="font-medium">Role</label>
              <div className="relative">
                <div
                  onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                  className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 cursor-pointer flex items-center justify-between"
                >
                  <span className="capitalize">{role || "Select Role"}</span>
                  <IoIosArrowDown className="text-teal-800 text-xl" />
                </div>
                {isRoleDropdownOpen && (
                  <ul className="absolute z-10 w-full mt-1 bg-white border border-teal-800 rounded-md shadow-lg">
                    {roleOptions.map((option) => (
                      <li
                        key={option.value}
                        onClick={() => {
                          setRole(option.value);
                          setIsRoleDropdownOpen(false);
                          setRoleError("");
                        }}
                        className="px-4 py-2 text-black hover:bg-teal-800 hover:text-white cursor-pointer"
                      >
                        {option.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {roleError && (
                <p className="text-red-500 text-sm mt-1">{roleError}</p>
              )}
            </div>

            <div className="form-control">
              <label className="font-medium">Upload Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block text-sm file:mr-4 file:py-2 md:file:py-2.5 file:px-4 file:rounded-md file:border-0 file:bg-teal-100 hover:file:bg-teal-200 focus:file:bg-teal-300 mt-1 transition-colors duration-200"
              />
              {imageError && (
                <p className="text-red-500 text-sm mt-1">{imageError}</p>
              )}
            </div>
          </div>

          {/* Password Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control relative">
              <label className="font-medium">Password</label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                  onChange={handlePasswordChange}
                  onFocus={handlePasswordFocus}
                  onBlur={handlePasswordBlur}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 px-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="text-teal-800">
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </button>
              </div>

              {/* Password requirements - shows when focused or has value */}
              {(isPasswordFocused || passwordRequirements.hasValue) && (
                <div className="mt-2 text-sm text-gray-600">
                  <p className="font-medium mb-1">Password must contain:</p>
                  <ul className="space-y-1">
                    {!passwordRequirements.length ? (
                      <li className="flex items-center text-gray-500">
                        <FaTimes className="mr-1" />
                        At least 6 characters
                      </li>
                    ) : !passwordRequirements.uppercase ? (
                      <li className="flex items-center text-gray-500">
                        <FaTimes className="mr-1" />
                        At least one uppercase letter
                      </li>
                    ) : !passwordRequirements.lowercase ? (
                      <li className="flex items-center text-gray-500">
                        <FaTimes className="mr-1" />
                        At least one lowercase letter
                      </li>
                    ) : (
                      <li className="flex items-center text-green-600">
                        <FaCheck className="mr-1" />
                        Password meets all requirements
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {passwordError && (
                <p className="text-red-500 text-sm mt-1">{passwordError}</p>
              )}
            </div>

            <div className="form-control relative">
              <label className="font-medium">Confirm Password</label>
              <div className="relative">
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm password"
                  className="input input-bordered w-full px-4 py-2 border border-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-800 placeholder-black bg-transparent mt-1 focus:placeholder-transparent"
                  onChange={() => setConfirmPasswordError("")}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 px-3 flex items-center"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <span className="text-teal-800">
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </button>
              </div>
              {confirmPasswordError && (
                <p className="text-red-500 text-sm mt-1">
                  {confirmPasswordError}
                </p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="form-control pt-5">
            <button
              type="submit"
              className="w-full bg-teal-800 font-bold text-white py-2 rounded-md hover:shadow-lg"
            >
              Register Now
            </button>
          </div>
        </form>

        {/* Login Link */}
        <p className="text-center mt-4">
          Already have an account?{" "}
          <Link to="/" className="text-red-600 font-serif hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;