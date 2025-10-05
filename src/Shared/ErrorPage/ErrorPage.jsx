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
            <div className="max-w-5xl">
                <Lottie animationData={errorAnimation} loop={true} />
            </div>

            {/* Go Home as Text Link */}
            <div className="mb-5">
                Go to{" "}
                <Link
                    to="/"
                    className="ml-1 text-teal-700 hover:text-teal-800 font-semibold underline"
                >
                    Home
                </Link>
            </div>

            {/* Support */}
            <div className="font-medium">
                Need help? Contact your academic advisor or visit our{" "}
                <Link
                    to="https://daffodilvarsity.edu.bd/support-contact"
                    target="_blank"
                    rel="noopener noreferrer"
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
