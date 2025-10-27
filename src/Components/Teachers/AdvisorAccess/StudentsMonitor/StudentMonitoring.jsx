import { Helmet } from 'react-helmet-async';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../../../Hooks/useAxiosSecure';
import { IoArrowRedoCircle } from 'react-icons/io5';
import { useState } from 'react';
import useHiddenFeatures from '../../../../Hooks/useHiddenFeatures';

// Helper function to display data or N/A if not available
const displayData = (value) => {
    return value || 'N/A';
};

// Separate Social Network Link
const getSocialNetworkName = (url) => {
    if (!url) return 'N/A';

    try {
        const domain = new URL(url).hostname;

        if (domain.includes('facebook.com')) return 'Facebook';
        if (domain.includes('twitter.com')) return 'Twitter';
        if (domain.includes('linkedin.com')) return 'LinkedIn';
        if (domain.includes('instagram.com')) return 'Instagram';
        if (domain.includes('youtube.com')) return 'YouTube';
        if (domain.includes('reddit.com')) return 'Reddit';
        if (domain.includes('pinterest.com')) return 'Pinterest';
        if (domain.includes('tiktok.com')) return 'TikTok';

        return 'Social Link'; // Default name if none matched
    } catch {
        return 'Social Link'; // Fallback if URL parsing fails
    }
};

const StudentMonitoring = () => {
    const { studentId } = useParams();
    const axiosSecure = useAxiosSecure();
    const { isHead } = useHiddenFeatures();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const { data: combinedData, isLoading, isError } = useQuery({
        queryKey: ['student', studentId],
        queryFn: async () => {
            const [demoRes, usersRes] = await Promise.all([
                axiosSecure.get('/demo-result'),
                axiosSecure.get('/users')
            ]);

            const demoStudent = demoRes.data.find(s => s.id === studentId || s.email === studentId);
            const user = usersRes.data.find(u =>
                u.user_id === studentId ||
                u.email === studentId ||
                u.email === demoStudent?.email
            );

            return {
                ...demoStudent,
                ...user,
                name: user ? `${user.first_name} ${user.last_name}` : demoStudent?.name,
                mobile: user?.phone_number || demoStudent?.mobile,
                email: user?.email || demoStudent?.email,
                id: user?.user_id || demoStudent?.id
            };
        }
    });

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="flex flex-col items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    {/* <p className="mt-3">Loading...</p> */}
                </div>
            </div>
        );
    }

    if (isError || !combinedData) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="text-center p-8 bg-white rounded-lg shadow-sm border border-gray-200 max-w-md">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                        <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Student Not Found</h3>
                    <p className="text-sm text-gray-500 mb-6">
                        The student with ID <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">{studentId}</span> could not be found in our records.
                    </p>
                    <button
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                    >
                        Return to Students List
                    </button>
                </div>
            </div>
        );
    }

    // Generate data URLs for images if available
    const profileImageDataUrl =
        combinedData.image_data && combinedData.image_mimetype
            ? `data:${combinedData.image_mimetype};base64,${combinedData.image_data}`
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                `${combinedData.first_name || ""} ${combinedData.last_name || ""}`.trim() || "Student"
            )}&background=0D8ABC&color=fff`;

    const nidImageDataUrl =
        combinedData.nid_image_data && combinedData.nid_image_mimetype
            ? `data:${combinedData.nid_image_mimetype};base64,${combinedData.nid_image_data}`
            : `https://ui-avatars.com/api/?name=${encodeURIComponent("NID Document")}&background=0D8ABC&color=fff`;

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Student Monitoring | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Student Monitoring
            </h2>

            <div className='px-3 lg:px-4'>
                <div className="mb-8">
                    {/* Header with breadcrumb and actions */}
                    <nav className='hidden md:block mb-5'>
                        <div className="flex items-center text-sm font-semibold">
                            <button
                                onClick={() => navigate(-1)}
                                className="flex items-center text-blue-600 hover:text-blue-800"
                            >
                                <FaArrowLeft className="mr-2 h-3 w-3" />
                                Students
                            </button>
                            <span className="mx-1">/</span>
                            <span>{combinedData.name || displayData(`${combinedData.first_name} ${combinedData.last_name}`)}</span>
                        </div>
                    </nav>

                    {/* Profile */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-7">
                        <div className='flex flex-col sm:flex-row md:items-center gap-0.5 md:gap-5'>
                            <div className="flex justify-center items-center gap-5">
                                <div className="flex-shrink-0 h-16 w-16 md:h-20 md:w-20 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                                    <img
                                        src={profileImageDataUrl}
                                        alt={`${combinedData.first_name} ${combinedData.last_name}`}
                                        className="h-full w-full rounded-full object-cover"
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                                `${combinedData.first_name || ""} ${combinedData.last_name || ""}`.trim() || "Student"
                                            )}&background=0D8ABC&color=fff`;
                                        }}
                                    />
                                </div>
                                <div className="sm:hidden">
                                    <h1 className="text-xl md:text-2xl font-semibold mb-1">
                                        {combinedData.first_name && combinedData.last_name
                                            ? `${combinedData.first_name} ${combinedData.last_name}`
                                            : displayData(combinedData.name)}
                                    </h1>
                                    <span className="inline-flex items-center text-sm text-blue-800 font-semibold px-2.5 py-0.5 rounded-full bg-blue-100">
                                        ID: {displayData(combinedData.id || combinedData.user_id)}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <h1 className="hidden sm:block text-xl md:text-2xl font-semibold">
                                    {combinedData.first_name && combinedData.last_name
                                        ? `${combinedData.first_name} ${combinedData.last_name}`
                                        : displayData(combinedData.name)}
                                </h1>
                                <div className="flex flex-wrap justify-center gap-2 mt-1 md:mt-3 text-sm font-semibold">
                                    <span className="hidden md:block items-center px-2.5 py-0.5 rounded-full text-blue-800 bg-blue-100">
                                        ID: {displayData(combinedData.id || combinedData.user_id)}
                                    </span>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-green-800 text-center bg-green-100">
                                        {displayData(combinedData.department || 'N/A')}
                                    </span>
                                    {combinedData.cgpa && (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-purple-800 bg-purple-100">
                                            CGPA: {displayData(combinedData.cgpa) || "0"}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Buttons */}
                    {!isHead &&
                        <div className="lg:w-8/12 mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {/* First button */}
                            <button
                                onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-student/${studentId}`)}
                                className={`flex items-center justify-center p-2.5 font-semibold shadow rounded-md transition-all duration-300 md:col-span-1 lg:col-span-1
                                ${activeTab === 'registered'
                                        ? 'bg-teal-100 border border-teal-300 customized-shadow'
                                        : 'bg-white hover:bg-teal-100 shadow-hover border border-gray-300 hover:border-none'}`}
                            >
                                Meeting with Student
                                <IoArrowRedoCircle className="ml-2" />
                            </button>

                            {/* Second button */}
                            <button
                                onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-guardian/${studentId}`)}
                                className={`flex items-center justify-center p-2.5 font-semibold shadow rounded-md transition-all duration-300 md:col-span-1 lg:col-span-1
                                ${activeTab === 'proctorOffice'
                                        ? 'bg-teal-100 border border-teal-300 customized-shadow'
                                        : 'bg-white hover:bg-teal-100 shadow-hover border border-gray-300 hover:border-none'}`}
                            >
                                Meeting with Guardian
                                <IoArrowRedoCircle className="ml-2" />
                            </button>

                            {/* Third button */}
                            <button
                                onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-course-teacher/${studentId}`)}
                                className={`flex items-center justify-center p-2.5 font-semibold shadow rounded-md transition-all duration-300 md:col-span-2 lg:col-span-1
                                ${activeTab === 'courseTeacher'
                                        ? 'bg-teal-100 border border-teal-300 customized-shadow'
                                        : 'bg-white hover:bg-teal-100 shadow-hover border border-gray-300 hover:border-none'}`}
                            >
                                Meeting with Course Teacher
                                <IoArrowRedoCircle className="ml-2" />
                            </button>
                        </div>
                    }
                </div>

                {/* Main Content */}
                <div className='grid grid-cols-1 gap-6'>
                    {/* Personal Information */}
                    <div className="bg-white overflow-hidden customized-shadow rounded-lg break-all">
                        <div className="bg-gradient-to-b from-teal-900 to-gray-950 px-5 py-2 border-b border-gray-200">
                            <h3 className="font-semibold text-white">
                                Personal Information
                            </h3>
                        </div>
                        <div className="px-5 py-3 grid md:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
                            <div className='space-y-3'>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Full Name</dt>
                                    <dd className="text-sm font-semibold">
                                        {combinedData.first_name && combinedData.last_name
                                            ? `${combinedData.first_name} ${combinedData.last_name}`
                                            : displayData(combinedData.name)}
                                    </dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Nick Name</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.nick_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Email</dt>
                                    <dd className="text-sm font-semibold">
                                        <a href={`mailto:${displayData(combinedData.email)}`} className="text-blue-600 hover:underline">
                                            {displayData(combinedData.email)}
                                        </a>
                                    </dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Phone Number</dt>
                                    <dd className="text-sm font-semibold">
                                        {combinedData.phone_number || combinedData.mobile ? (
                                            <a
                                                href={`tel:${combinedData.phone_number || combinedData.mobile}`}
                                                className="text-blue-600 cursor-pointer"
                                            >
                                                {displayData(combinedData.phone_number || combinedData.mobile)}
                                            </a>
                                        ) : (
                                            displayData(null)
                                        )}
                                    </dd>
                                </div>
                                {combinedData.date_of_birth && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Date of Birth</dt>
                                        <dd className="text-sm font-semibold">
                                            {new Date(combinedData.date_of_birth).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </dd>
                                    </div>
                                )}
                                {combinedData.gender && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Gender</dt>
                                        <dd className="text-sm font-semibold">{displayData(combinedData.gender)}</dd>
                                    </div>
                                )}
                            </div>
                            <div className='space-y-3'>
                                {combinedData.blood_group && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Blood Group</dt>
                                        <dd className="text-sm font-semibold">{displayData(combinedData.blood_group)}</dd>
                                    </div>
                                )}
                                {combinedData.marital_status && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Marital Status</dt>
                                        <dd className="text-sm font-semibold">{displayData(combinedData.marital_status)}</dd>
                                    </div>
                                )}
                                {combinedData.religion && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Religion</dt>
                                        <dd className="text-sm font-semibold">{displayData(combinedData.religion)}</dd>
                                    </div>
                                )}
                                {combinedData.nationality && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Nationality</dt>
                                        <dd className="text-sm font-semibold">{displayData(combinedData.nationality)}</dd>
                                    </div>
                                )}
                                {nidImageDataUrl && (
                                    <div className="grid grid-cols-2 gap-3">
                                        <dt className="text-sm">NID / Birth Certificate</dt>
                                        <dd className="text-sm font-semibold">
                                            <a
                                                href={nidImageDataUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:underline"
                                            >
                                                View Document
                                            </a>
                                        </dd>
                                    </div>
                                )}
                                {combinedData.social_network_id && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Social Network</dt>
                                        <dd className="text-sm font-semibold">
                                            <a
                                                href={combinedData.social_network_id}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:underline"
                                            >
                                                {getSocialNetworkName(combinedData.social_network_id)}
                                            </a>
                                        </dd>
                                    </div>
                                )}
                            </div>
                            <div className='space-y-3'>
                                {combinedData.role && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm">Role</dt>
                                        <dd className="text-sm font-semibold capitalize">{displayData(combinedData.role)}</dd>
                                    </div>
                                )}
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Father's Name</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.fathers_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Father's Occupation</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.fathers_occupation)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Father's Number</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.fathers_number)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Mother's Name</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.mothers_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Mother's Occupation</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.mothers_occupation)}</dd>
                                </div>
                            </div>
                            <div className='space-y-3'>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Mother's Number</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.mothers_number)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Local Guardian Name</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.local_guardian_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Local Guardian Number</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.local_guardian_number)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Local Guardian Occupation</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.local_guardian_occupation)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Present Address</dt>
                                    <dd className="text-sm font-semibold">
                                        {displayData(combinedData.present_address)}
                                    </dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm">Permanent Address</dt>
                                    <dd className="text-sm font-semibold">
                                        {displayData(combinedData.permanent_address)}
                                    </dd>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Academic, Financial & Proctorial */}
                    <h1 className="text-xl text-center font-semibold">
                        Academic, Financial & Proctorial Summary
                    </h1>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Academic Information */}
                        <div className="bg-white overflow-hidden customized-shadow rounded-lg">
                            <div className="bg-gradient-to-b from-teal-900 to-gray-950 px-5 py-2 border-b border-gray-200">
                                <h3 className="font-semibold text-white">
                                    Academic Information
                                </h3>
                            </div>
                            <div className="px-5 py-3 space-y-2">
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Cumulative Credits Taken</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.coursetoken || '0')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Credits Completed</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.credits || '0')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Cumulative GPA (CGPA)</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.cgpa)}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Assigned Mentor</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.mentor_name || 'Not Assigned')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Mentor Email</dt>
                                    <dd className="text-sm font-semibold">
                                        <a href={`mailto:${displayData(combinedData.mentor_email)}`} className="text-blue-600 hover:underline">
                                            {displayData(combinedData.mentor_email)}
                                        </a>
                                    </dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Student Category</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.student_category || 'Regular' || 'N/A')}</dd>
                                </div>
                            </div>
                        </div>

                        {/* Financial Information */}
                        <div className="bg-white overflow-hidden customized-shadow rounded-lg">
                            <div className="bg-gradient-to-b from-teal-900 to-gray-950 px-5 py-2 border-b border-gray-200">
                                <h3 className="font-semibold text-white">
                                    Financial Information
                                </h3>
                            </div>
                            <div className="px-5 py-3 space-y-2">
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Total Payable Amount</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.payable || '0')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Total Amount Paid</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.paid || '0')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Outstanding Dues</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.due || '0')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Other Charges / Adjustments</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.other || 'N/A')}</dd>
                                </div>
                            </div>
                        </div>

                        {/* Proctorial Information */}
                        <div className="bg-white overflow-hidden customized-shadow rounded-lg">
                            <div className="bg-gradient-to-b from-teal-900 to-gray-950 px-5 py-2 border-b border-gray-200">
                                <h3 className="font-semibold text-white">
                                    Proctorial Information
                                </h3>
                            </div>
                            <div className="px-5 py-3 space-y-2">
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Disciplinary Records</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.disciplinary_issues || 'None')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Counselling Sessions Attended</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.sessions_attended || '0')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Mentor Feedback</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.mentor_feedback || 'N/A')}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <dt className="text-sm">Remarks / Notes</dt>
                                    <dd className="text-sm font-semibold">{displayData(combinedData.proctorial_remarks || 'N/A')}</dd>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentMonitoring;
