import { useState } from "react";
import { useForm } from "react-hook-form";
import { FaCloudUploadAlt, FaPhone, FaUser } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import blood from "../../assets/Others/blood.png";
import { toast } from "react-toastify";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

const StudentForm = () => {
    const axiosSecure = useAxiosSecure();
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setValue,
        watch,
        reset
    } = useForm({
        defaultValues: {
            fathersName: "",
            fathersNumber: "",
            mothersName: "",
            mothersNumber: "",
            localGuardianName: "",
            localGuardianNumber: "",
            bloodGroup: "",
            nidImage: null
        }
    });

    const [focusedFields, setFocusedFields] = useState({
        fathersName: false,
        fathersNumber: false,
        mothersName: false,
        mothersNumber: false,
        localGuardianName: false,
        localGuardianNumber: false
    });

    const handleFocus = (fieldName) => {
        setFocusedFields(prev => ({ ...prev, [fieldName]: true }));
    };

    const handleBlur = (fieldName) => {
        setFocusedFields(prev => ({ ...prev, [fieldName]: false }));
    };

    const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

    const onSubmit = async (data) => {
        try {
            // First upload the image to imgBB
            let imageUrl = "";
            if (data.nidImage) {
                const imageFormData = new FormData();
                imageFormData.append("image", data.nidImage);

                const imgResponse = await fetch(image_hosting_api, {
                    method: "POST",
                    body: imageFormData
                });

                const imgData = await imgResponse.json();

                if (!imgData.success) {
                    throw new Error("Image upload failed");
                }

                imageUrl = imgData.data.url;
            }

            // Then send all data to your server including the image URL
            const studentData = {
                fathersName: data.fathersName,
                fathersNumber: data.fathersNumber,
                mothersName: data.mothersName,
                mothersNumber: data.mothersNumber,
                localGuardianName: data.localGuardianName,
                localGuardianNumber: data.localGuardianNumber,
                bloodGroup: data.bloodGroup,
                nidImage: imageUrl
            };

            const response = await axiosSecure.post("/students", studentData);

            console.log("Form submitted successfully:", response.data);
            toast.success("Student information saved successfully!");
            reset();
        } catch (error) {
            console.error("Error submitting form:", error);
            toast.error("Failed to save student information. Please try again.");
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setValue("nidImage", file);
        }
    };

    const nidImage = watch("nidImage");

    return (
        <div className="pt-20 px-4 pb-8 bg-gray-100 ">
            <div className="bg-white max-w-4xl mx-auto rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-bold text-teal-800 mb-6 text-center">
                    Student Information Form
                </h2>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {/* Father's Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                        <div>
                            <label className="block">Father's Name <span className="text-red-500">*</span></label>
                            <div className="flex items-center border-b border-teal-800">
                                <input
                                    type="text"
                                    {...register("fathersName", { required: "Father's name is required" })}
                                    className="w-full py-2 focus:outline-none bg-transparent 
               [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
               [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    placeholder={focusedFields.fathersName ? "" : "Enter father's name"}
                                    onFocus={() => handleFocus("fathersName")}
                                    onBlur={() => handleBlur("fathersName")}
                                />
                                <FaUser className="text-teal-800" />
                            </div>
                            {errors.fathersName && (
                                <p className="text-red-500 text-sm mt-1">{errors.fathersName.message}</p>
                            )}
                        </div>

                        <div>
                            <label className="block">Mobile Number <span className="text-red-500">*</span></label>
                            <div className="flex items-center border-b border-teal-800">
                                <input
                                    type="text"
                                    {...register("fathersNumber", {
                                        required: "Father's number is required",
                                        pattern: {
                                            value: /^01[3-9]\d{8}$/,
                                            message: "Invalid Bangladeshi mobile number"
                                        }
                                    })}
                                    className="w-full py-2 focus:outline-none bg-transparent 
               [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
               [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    placeholder={focusedFields.fathersNumber ? "" : "01XXXXXXXXX"}
                                    onFocus={() => handleFocus("fathersNumber")}
                                    onBlur={() => handleBlur("fathersNumber")}
                                />
                                <FaPhone className="text-teal-800" />
                            </div>
                            {errors.fathersNumber && (
                                <p className="text-red-500 text-sm mt-1">{errors.fathersNumber.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Mother's Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                        <div>
                            <label className="block">Mother's Name <span className="text-red-500">*</span></label>
                            <div className="flex items-center border-b border-teal-800">
                                <input
                                    type="text"
                                    {...register("mothersName", { required: "Mother's name is required" })}
                                    className="w-full py-2 focus:outline-none bg-transparent 
               [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
               [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    placeholder={focusedFields.mothersName ? "" : "Enter mother's name"}
                                    onFocus={() => handleFocus("mothersName")}
                                    onBlur={() => handleBlur("mothersName")}
                                />
                                <FaUser className="text-teal-800" />
                            </div>
                            {errors.mothersName && (
                                <p className="text-red-500 text-sm mt-1">{errors.mothersName.message}</p>
                            )}
                        </div>

                        <div>
                            <label className="block">Mobile Number <span className="text-red-500">*</span></label>
                            <div className="flex items-center border-b border-teal-800">
                                <input
                                    type="text"
                                    {...register("mothersNumber", {
                                        required: "Mother's number is required",
                                        pattern: {
                                            value: /^01[3-9]\d{8}$/,
                                            message: "Invalid Bangladeshi mobile number"
                                        }
                                    })}
                                    className="w-full py-2 focus:outline-none bg-transparent 
               [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
               [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    placeholder={focusedFields.mothersNumber ? "" : "01XXXXXXXXX"}
                                    onFocus={() => handleFocus("mothersNumber")}
                                    onBlur={() => handleBlur("mothersNumber")}
                                />
                                <FaPhone className="text-teal-800" />
                            </div>
                            {errors.mothersNumber && (
                                <p className="text-red-500 text-sm mt-1">{errors.mothersNumber.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Local Guardian Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                        <div>
                            <label className="block">Local Guardian's Name <span className="text-red-500">*</span></label>
                            <div className="flex items-center border-b border-teal-800">
                                <input
                                    type="text"
                                    {...register("localGuardianName", {
                                        required: "Local guardian name is required"
                                    })}
                                    className="w-full py-2 focus:outline-none bg-transparent 
               [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
               [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    placeholder={focusedFields.localGuardianName ? "" : "Enter guardian's name"}
                                    onFocus={() => handleFocus("localGuardianName")}
                                    onBlur={() => handleBlur("localGuardianName")}
                                />
                                <FaUser className="text-teal-800" />
                            </div>
                            {errors.localGuardianName && (
                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianName.message}</p>
                            )}
                        </div>

                        <div>
                            <label className="block">Mobile Number <span className="text-red-500">*</span></label>
                            <div className="flex items-center border-b border-teal-800">
                                <input
                                    type="text"
                                    {...register("localGuardianNumber", {
                                        required: "Local guardian number is required",
                                        pattern: {
                                            value: /^01[3-9]\d{8}$/,
                                            message: "Invalid Bangladeshi mobile number"
                                        }
                                    })}
                                    className="w-full py-2 focus:outline-none bg-transparent 
               [&:-webkit-autofill]:[box-shadow:white_0_0_0_30px_inset] 
               [&:-webkit-autofill]:[-webkit-text-fill-color:#000]"
                                    placeholder={focusedFields.localGuardianNumber ? "" : "01XXXXXXXXX"}
                                    onFocus={() => handleFocus("localGuardianNumber")}
                                    onBlur={() => handleBlur("localGuardianNumber")}
                                />
                                <FaPhone className="text-teal-800" />
                            </div>
                            {errors.localGuardianNumber && (
                                <p className="text-red-500 text-sm mt-1">{errors.localGuardianNumber.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Blood Group */}
                    <div className="mt-6">
                        <div className="flex items-center mb-3">
                            <label className="block">Blood Group</label>
                            <img src={blood} alt="blood" className="w-5 h-5" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {bloodGroups.map((group) => (
                                <div key={group} className="flex items-center">
                                    <input
                                        type="radio"
                                        id={`blood-${group}`}
                                        {...register("bloodGroup", { required: "Blood group is required" })}
                                        value={group}
                                        className="hidden peer"
                                    />
                                    <label
                                        htmlFor={`blood-${group}`}
                                        className="w-full py-2 px-3 text-center border border-teal-800 rounded-lg cursor-pointer 
                                        peer-checked:bg-teal-800 peer-checked:text-white transition-colors"
                                    >
                                        {group}
                                    </label>
                                </div>
                            ))}
                        </div>
                        {errors.bloodGroup && (
                            <p className="text-red-500 text-sm mt-1">{errors.bloodGroup.message}</p>
                        )}
                    </div>

                    {/* NID Image Upload */}
                    <div>
                        <label className="block mb-2">NID/ Birth Certificate Upload <span className="text-red-500">*</span></label>
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-teal-800 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <FaCloudUploadAlt className="w-8 h-8 mb-3 text-teal-800" />
                                <p className="mb-2 text-sm text-gray-500">
                                    {nidImage ? (
                                        <span className="font-semibold">{nidImage.name}</span>
                                    ) : (
                                        <>
                                            <span className="font-semibold">Click to upload</span> or drag and drop
                                        </>
                                    )}
                                </p>
                                <p className="text-xs text-gray-500">JPG, PNG (MAX. 5MB)</p>
                            </div>
                            <input
                                type="file"
                                onChange={handleFileChange}
                                className="hidden"
                                accept="image/*,.pdf"
                                required
                            />
                        </label>
                        {errors.nidImage && (
                            <p className="text-red-500 text-sm mt-1">{errors.nidImage.message}</p>
                        )}
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-center mt-8">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-teal-800 hover:bg-teal-700 text-white font-bold py-3 px-8 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:opacity-70"
                        >
                            {isSubmitting ? "Submitting..." : "Submit Form"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StudentForm;