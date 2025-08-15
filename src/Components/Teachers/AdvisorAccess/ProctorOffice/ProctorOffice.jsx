import { useState } from "react";
import { FaCalendarAlt, FaUserShield } from "react-icons/fa";
import Mentor from "./SendRequest/Mentor";
import { Helmet } from "react-helmet-async";
import DeptHead from "./SendRequest/DeptHead";
import { useLocation } from "react-router-dom";

const ProctorOffice = () => {
    const [activeTab, setActiveTab] = useState('monitoringStudents');
    // const location = useLocation();

    // Scroll to top on component mount and route change
    // useEffect(() => {
    //     window.scrollTo({ top: 500, behavior: 'smooth' });
    // }, [location.pathname]);

    return (
        <div>
            <Helmet>
                <title>Request From Proctor Office | Smart Mentoring System</title>
            </Helmet>

            <div className="flex justify-start lg:max-w-md gap-4 mb-6">
                {/* Monitoring Students */}
                <button
                    onClick={() => { setActiveTab('monitoringStudents') }}
                    className={`flex w-full items-center justify-center py-2 font-medium rounded-md shadow transition-all duration-300 
                    ${activeTab === 'monitoringStudents'
                        ? 'bg-teal-100 border border-teal-300 customized-shadow'
                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                >
                    <FaCalendarAlt className="mr-2 md:text-xl" />
                    <span>Mentor</span>
                </button>

                {/* Requests From Course Teacher */}
                <button
                    onClick={() => setActiveTab('requestsFromTeacher')}
                    className={`flex w-full items-center justify-center py-2 font-medium rounded-md shadow transition-all duration-300 
                    ${activeTab === 'requestsFromTeacher'
                        ? 'bg-teal-100 border border-teal-300 customized-shadow'
                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                >
                    <FaUserShield className="mr-2 md:text-xl" />
                    <span>Department Head</span>
                </button>
            </div>

            {/* Request from mentor */}
            {activeTab === 'monitoringStudents' && (
                <Mentor />
            )}

            {/* Request from Dept Head */}
            {activeTab === 'requestsFromTeacher' && (
                <DeptHead />
            )}
        </div>
    );
};

export default ProctorOffice;
