import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Lottie from "lottie-react";
import errorAnimation from "../../assets/404/404.json";

const ErrorPage = () => {
    return (
        <div className="h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F4F6] to-[#E0F2F1] px-4">
            <Helmet>
                <title>Error Page | Smart Mentoring System</title>
            </Helmet>

            {/* Animated Illustration */}
            <div className="max-w-4xl">
                <Lottie animationData={errorAnimation} loop={true} />
            </div>

            {/* Go Home as Text Link */}
            <div className="mb-5">
                Go to{" "}
                <Link
                    to="/"
                    className="text-blue-700 hover:text-blue-800 hover:underline"
                >
                    <strong>Home</strong>
                </Link>
            </div>

            {/* Support */}
            <div className="text-sm md:text-base text-center">
                Need help? Contact your academic advisor or visit our{" "}
                <Link
                    to="https://daffodilvarsity.edu.bd/support-contact"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:text-blue-800 hover:underline"
                >
                    <strong>support page</strong>
                </Link>
                .
            </div>
        </div>
    );
};

export default ErrorPage;
