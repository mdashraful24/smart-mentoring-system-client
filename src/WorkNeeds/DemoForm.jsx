import { useState } from "react";
import useAxiosSecure from "../Hooks/useAxiosSecure";

const DemoForm = () => {
    const axiosSecure = useAxiosSecure();
    const [formData, setFormData] = useState({
        id: "",
        name: "",
        cgpa: "",
        credits: "",
        due: "",
        proctor: "",
        courseToken: "",
        expire: "",
        email: "",
        mobile: ""
    });

    const handleChange = e => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async e => {
        e.preventDefault();
        try {
            const res = await axiosSecure.post("/demo-result", formData);
            console.log("Submitted:", res.data);
            alert("Form submitted successfully!");
        } catch (error) {
            console.error("Error submitting form:", error);
            alert("Submission failed");
        }
    };

    return (
        <div className='pt-20 bg-gray-50 min-h-screen'>
            <div className="max-w-md mx-auto p-4 shadow rounded">
                <h2 className="text-xl font-bold mb-4">Demo Form</h2>
                <form onSubmit={handleSubmit} className="space-y-2">
                    {Object.keys(formData).map(key => (
                        <div key={key}>
                            <label className="block text-sm capitalize">{key}</label>
                            <input
                                type="text"
                                name={key}
                                value={formData[key]}
                                onChange={handleChange}
                                className="w-full border px-2 py-1 rounded"
                                required
                            />
                        </div>
                    ))}
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded">
                        Submit
                    </button>
                </form>
            </div>
        </div>
    );
};

export default DemoForm;
