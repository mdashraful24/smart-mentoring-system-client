import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";

const ErrorPage = () => {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F4F6] to-[#E0F2F1]">
            <Helmet>
                <title>Error Page | Smart Monitoring System</title>
            </Helmet>
            <div className="bg-white p-10 rounded-xl shadow-lg text-center animate-fadeIn">
                <h1 className="text-6xl font-bold text-teal-700 mb-4">404</h1>
                <h2 className="text-2xl font-semibold mb-4 text-gray-700">Page Not Found</h2>
                <p className="text-gray-600 mb-6">
                    Sorry, we couldn’t find this page. Let’s get you back on track!
                </p>
                <Link
                    to="/"
                    className="inline-block px-6 py-3 bg-teal-700 text-white font-medium rounded-full hover:bg-teal-900 transition duration-300"
                >
                    Go to My Profile
                </Link>
            </div>
            <div className="mt-10 text-gray-500 text-sm">
                Need help? Contact your academic advisor or visit our{" "}
                <Link
                    to="https://daffodilvarsity.edu.bd/support-contact"
                    target="bl"
                    className="text-teal-700 underline hover:text-teal-800 font-medium"
                >
                    support page
                </Link>
                .
            </div>
        </div>
    );
};

export default ErrorPage;
