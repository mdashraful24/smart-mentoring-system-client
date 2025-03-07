import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "react-toastify";
import { AuthContext } from "../Providers/AuthProviders";
import axios from "axios";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

const Register = () => {
  const { createUser, updateProfileInfo } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [imageFile, setImageFile] = useState(null);

  // Individual error states for each field
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [idError, setIdError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [imageError, setImageError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  // Handle image upload
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setImageFile(file);
      setImageError(""); 
    }
  };

  // Upload image to ImgBB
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

    return data.data.url; // Return the uploaded image URL
  };

  // Handle form submission
  const handleSubmit = async (event) => {
    event.preventDefault();
    const imageUrl = await uploadImage(imageFile);
    const form = event.target;
    const firstName = form.firstName.value;
    const lastName = form.lastName.value;
    const id = form.id.value;
    const email = form.email.value;
    const role = form.role.value;
    const phone = form.phone.value;
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    // Reset all error messages
    setFirstNameError("");
    setLastNameError("");
    setIdError("");
    setEmailError("");
    setRoleError("");
    setPhoneError("");
    setImageError("");
    setPasswordError("");
    setConfirmPasswordError("");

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

    if (!isValid) {
      return; // Stop form submission if validation fails
    }

    try {
      // Upload image to ImgBB
      // const imageUrl = await uploadImage(imageFile);

      // Create user and update profile info
      await createUser(email, password);
      await updateProfileInfo({
        displayName: `${firstName} ${lastName}`,
        photoURL: imageUrl,
        id: id,
        role: role,
        phone: phone,
      });
      try {
        const data = { firstName, lastName, id, email, role, phone, imageUrl };
        const response = await axios.post("http://localhost:3000/users", data);
        toast.success("Registration successful:", response.data);
      } catch (error) {
        toast.error("There was an error registering:", error);
      }
      navigate("/dashboard");
      toast.success("Successfully Registered!");
    } catch (error) {
      toast.error(`Failed to register: ${error.message}`);
    }

    // Reset form fields
    form.reset();
    setImageFile(null);
  };

  return (
    <div className="flex flex-col justify-center items-center min-h-screen bg-gray-100 px-4 pt-32 md:pt-0 pb-16">
      <h1 className="text-3xl font-bold text-center text-gray-800 mb-6">
        Register Now
      </h1>
      <div className="w-full max-w-4xl p-5 md:p-8 border border-gray-200 shadow-md rounded-lg bg-white">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* First Name and Last Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control">
              <label className="font-medium">First Name</label>
              <input
                name="firstName"
                type="text"
                placeholder="Enter your first name"
                className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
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
                className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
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
                className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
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
                className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
                onChange={() => setEmailError("")}
              />
              {emailError && (
                <p className="text-red-500 text-sm mt-1">{emailError}</p>
              )}
            </div>
          </div>

          {/* Role, Phone Number, and Image Upload */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="form-control">
              <label className="font-medium">Phone Number</label>
              <input
                name="phone"
                type="tel"
                placeholder="Enter your phone number"
                className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
                onChange={() => setPhoneError("")}
              />
              {phoneError && (
                <p className="text-red-500 text-sm mt-1">{phoneError}</p>
              )}
            </div>

            <div className="form-control">
              <label className="font-medium">Role</label>
              <select
                name="role"
                className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
                onChange={() => setRoleError("")}
              >
                <option value="">Select Role</option>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
              {roleError && (
                <p className="text-red-500 text-sm mt-1">{roleError}</p>
              )}
            </div>

            {/* Image Upload */}
            <div className="form-control">
              <label className="font-medium">Upload Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="w-full py-2 placeholder-black bg-transparent"
              />
              {imageError && (
                <p className="text-red-500 text-sm -mt-1">{imageError}</p>
              )}
            </div>
          </div>

          {/* Password and Confirm Password */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control relative">
              <label className="font-medium">Password</label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
                  onChange={() => setPasswordError("")}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 px-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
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
                  className="input input-bordered w-full px-4 py-2 rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-black bg-transparent"
                  onChange={() => setConfirmPasswordError("")}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 px-3 flex items-center"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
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
              Register
            </button>
          </div>
        </form>

        {/* Already have an account? */}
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
