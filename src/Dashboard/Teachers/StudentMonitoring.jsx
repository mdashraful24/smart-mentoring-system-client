import { Helmet } from 'react-helmet-async';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { IoArrowRedoCircle } from 'react-icons/io5';
import { useState } from 'react';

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
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('');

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
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
                    <p className="mt-3">Loading...</p>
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

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Student Monitoring | Student Monitoring</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-2 shadow-md">
                Student Monitoring
            </h2>

            <div className='container mx-auto px-4'>
                {/* Header with breadcrumb and actions */}
                <div className="mb-8">
                    <nav className="flex items-center text-sm font-medium text-gray-500 mb-5">
                        <button
                            onClick={() => navigate(-1)}
                            className="flex items-center text-gray-600 hover:text-gray-900"
                        >
                            <FaArrowLeft className="mr-2 h-3 w-3" />
                            Students
                        </button>
                        <span className="mx-2">/</span>
                        <span className="text-gray-900">{combinedData.name || displayData(`${combinedData.first_name} ${combinedData.last_name}`)}</span>
                    </nav>

                    {/* Buttons */}
                    <div className="lg:w-8/12 mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-0 mb-10">
                        {/* First button */}
                        <button
                            onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-student/${studentId}`)}
                            className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
            md:col-span-1 lg:col-span-1
            ${activeTab === 'registered'
                                    ? 'bg-indigo-100 font-semibold'
                                    : 'bg-white font-semibold text-indigo-700 hover:bg-indigo-100 hover:shadow-xl border hover:border-indigo-100'}`}
                        >
                            Meeting with Student
                            <IoArrowRedoCircle className="ml-2" />
                        </button>

                        {/* Second button */}
                        <button
                            onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-guardian/${studentId}`)}
                            className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                            md:col-span-1 lg:col-span-1
                            ${activeTab === 'proctorOffice'
                                    ? 'bg-purple-100 font-semibold'
                                    : 'bg-white font-semibold text-purple-700 hover:bg-purple-100 hover:shadow-xl border hover:border-purple-100'}`}
                        >
                            Meeting with Guardian
                            <IoArrowRedoCircle className="ml-2" />
                        </button>

                        {/* Third button */}
                        <button
                            onClick={() => setActiveTab('courseTeacher')}
                            className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
            md:col-span-2 lg:col-span-1
            ${activeTab === 'courseTeacher'
                                    ? 'bg-teal-100 font-semibold'
                                    : 'bg-white font-semibold text-teal-700 hover:bg-teal-100 hover:shadow-xl border hover:border-teal-100'}`}
                        >
                            Meeting with Course Teacher
                            <IoArrowRedoCircle className="ml-2" />
                        </button>
                    </div>

                    {/* Profile */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className='flex items-center gap-5'>
                            <div className="flex items-center">
                                <div className="flex-shrink-0 h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                                    {combinedData.image_url ? (
                                        <img src={combinedData.image_url} alt="Student" className="h-full w-full rounded-full object-cover" />
                                    ) : (
                                        <div className="h-10 w-10 text-gray-400" />
                                    )}
                                </div>
                            </div>
                            <div>
                                <h1 className="text-2xl font-semibold text-gray-900">
                                    {combinedData.first_name && combinedData.last_name
                                        ? `${combinedData.first_name} ${combinedData.last_name}`
                                        : displayData(combinedData.name)}
                                </h1>
                                <div className="mt-1 flex flex-wrap gap-2">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                                        ID: {displayData(combinedData.id || combinedData.user_id)}
                                    </span>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-green-100 text-green-800">
                                        {displayData(combinedData.department || 'Computer Science')}
                                    </span>
                                    {combinedData.cgpa && (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
                                            CGPA: {displayData(combinedData.cgpa)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className='grid grid-cols-1 gap-6'>
                    {/* Personal Information */}
                    <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                        <div className="px-5 py-2 border-b border-gray-200 bg-teal-600">
                            <h3 className="text-base font-medium text-white">
                                Personal Information
                            </h3>
                        </div>
                        <div className="px-5 py-3 grid md:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
                            <div className='space-y-3'>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">
                                        {combinedData.first_name && combinedData.last_name
                                            ? `${combinedData.first_name} ${combinedData.last_name}`
                                            : displayData(combinedData.name)}
                                    </dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Nick Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.nick_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Email</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.email)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Phone Number</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.phone_number || combinedData.mobile)}</dd>
                                </div>
                                {combinedData.date_of_birth && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Date of Birth</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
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
                                        <dt className="text-sm font-medium text-gray-500">Gender</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.gender)}</dd>
                                    </div>
                                )}
                            </div>
                            <div className='space-y-3'>
                                {combinedData.blood_group && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Blood Group</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.blood_group)}</dd>
                                    </div>
                                )}
                                {combinedData.marital_status && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Marital Status</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.marital_status)}</dd>
                                    </div>
                                )}
                                {combinedData.religion && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Religion</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.religion)}</dd>
                                    </div>
                                )}
                                {combinedData.nationality && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Nationality</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.nationality)}</dd>
                                    </div>
                                )}
                                {combinedData.nid_image_url && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">NID/Birth Certificate</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
                                            <a href={combinedData.nid_image_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                                Documents
                                            </a>
                                        </dd>
                                    </div>
                                )}
                                {/* {combinedData.social_network_id && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Social Network ID</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
                                            <a href={combinedData.social_network_id} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Facebook</a>
                                        </dd>
                                    </div>
                                )} */}
                                {combinedData.social_network_id && (
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Social Network</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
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
                                        <dt className="text-sm font-medium text-gray-500">Role</dt>
                                        <dd className="text-sm font-semibold text-gray-900 capitalize">{displayData(combinedData.role)}</dd>
                                    </div>
                                )}
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Father's Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.fathers_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Father's Occupation</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.fathers_occupation)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Father's Number</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.fathers_number)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Mother's Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mothers_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Mother's Occupation</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mothers_occupation)}</dd>
                                </div>
                            </div>
                            <div className='space-y-3'>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Mother's Number</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mothers_number)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Local Guardian Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.local_guardian_name)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Local Guardian Number</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.local_guardian_number)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Local Guardian Occupation</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.local_guardian_occupation)}</dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Present Address</dt>
                                    <dd className="text-sm font-semibold text-gray-900">
                                        {displayData(combinedData.present_address)}
                                    </dd>
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <dt className="text-sm font-medium text-gray-500">Permanent Address</dt>
                                    <dd className="text-sm font-semibold text-gray-900">
                                        {displayData(combinedData.permanent_address)}
                                    </dd>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Academic & Financial */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Summery of Academic info */}
                        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                            <div className="px-5 py-2 border-b border-gray-200 bg-teal-600">
                                <h3 className="text-base font-medium text-white">
                                    Summery of Academic Info
                                </h3>
                            </div>
                            <div className="px-5 py-3">
                                <div className='space-y-2'>
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Cumulative Credit Taken</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.coursetoken || '0')}</dd>
                                    </div>
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Credit Completed</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.credits || '0')}</dd>
                                    </div>
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">CGPA</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.cgpa)}</dd>
                                    </div>
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Mentor Name</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mentor_name || 'Not assigned')}</dd>
                                    </div>
                                    <div className='grid grid-cols-2 gap-3'>
                                        <dt className="text-sm font-medium text-gray-500">Student Category</dt>
                                        <dd className="text-sm font-semibold text-gray-900">N/A</dd>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Summery of Financial Info */}
                        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
                            <div className="px-5 py-2 border-b border-gray-200 bg-teal-600">
                                <h3 className="text-base font-medium text-white">
                                    Financial Information
                                </h3>
                            </div>
                            <div className="px-5 py-3">
                                <div className='space-y-2'>
                                    <div className="grid grid-cols-2 gap-3">
                                        <dt className="text-sm font-medium text-gray-500">Payable</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData('')}</dd>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <dt className="text-sm font-medium text-gray-500">Paid</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData('')}</dd>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <dt className="text-sm font-medium text-gray-500">Due</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.due)}</dd>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <dt className="text-sm font-medium text-gray-500">Other</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{displayData('')}</dd>
                                    </div>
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






// // 🔴RESERVE CODE
// import { Helmet } from 'react-helmet-async';
// import { useParams, useNavigate } from 'react-router-dom';
// import { FaArrowLeft } from 'react-icons/fa';
// import { useQuery } from '@tanstack/react-query';
// import useAxiosSecure from '../../Hooks/useAxiosSecure';
// import { IoArrowRedoCircle } from 'react-icons/io5';
// import { useState } from 'react';

// // Helper function to display data or N/A if not available
// const displayData = (value) => {
//     return value || 'N/A';
// };

// const StudentMonitoring = () => {
//     const { studentId } = useParams();
//     const axiosSecure = useAxiosSecure();
//     const navigate = useNavigate();
//     const [activeTab, setActiveTab] = useState('');

//     const { data: combinedData, isLoading, isError } = useQuery({
//         queryKey: ['student', studentId],
//         queryFn: async () => {
//             const [demoRes, usersRes] = await Promise.all([
//                 axiosSecure.get('/demo-result'),
//                 axiosSecure.get('/users')
//             ]);

//             const demoStudent = demoRes.data.find(s => s.id === studentId || s.email === studentId);
//             const user = usersRes.data.find(u =>
//                 u.user_id === studentId ||
//                 u.email === studentId ||
//                 u.email === demoStudent?.email
//             );

//             return {
//                 ...demoStudent,
//                 ...user,
//                 name: user ? `${user.first_name} ${user.last_name}` : demoStudent?.name,
//                 mobile: user?.phone_number || demoStudent?.mobile,
//                 email: user?.email || demoStudent?.email,
//                 id: user?.user_id || demoStudent?.id
//             };
//         }
//     });

//     if (isLoading) {
//         return (
//             <div className="flex justify-center items-center min-h-screen">
//                 <div className="flex flex-col items-center">
//                     <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
//                     <p className="mt-3">Loading...</p>
//                 </div>
//             </div>
//         );
//     }

//     if (isError || !combinedData) {
//         return (
//             <div className="flex justify-center items-center min-h-screen">
//                 <div className="text-center p-8 bg-white rounded-lg shadow-sm border border-gray-200 max-w-md">
//                     <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
//                         <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//                         </svg>
//                     </div>
//                     <h3 className="text-lg font-medium text-gray-900 mb-2">Student Not Found</h3>
//                     <p className="text-sm text-gray-500 mb-6">
//                         The student with ID <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">{studentId}</span> could not be found in our records.
//                     </p>
//                     <button
//                         onClick={() => navigate(-1)}
//                         className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
//                     >
//                         Return to Students List
//                     </button>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
//             <Helmet>
//                 <title>Student Monitoring | Student Monitoring</title>
//             </Helmet>

//             {/* Title */}
//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
//                 Student Monitoring
//             </h2>

//             <div className='lg:w-11/12 mx-auto px-4'>
//                 {/* Header with breadcrumb and actions */}
//                 <div className="mb-8">
//                     <nav className="flex items-center text-sm font-medium text-gray-500 mb-5">
//                         <button
//                             onClick={() => navigate(-1)}
//                             className="flex items-center text-gray-600 hover:text-gray-900"
//                         >
//                             <FaArrowLeft className="mr-2 h-3 w-3" />
//                             Students
//                         </button>
//                         <span className="mx-2">/</span>
//                         <span className="text-gray-900">{combinedData.name || displayData(`${combinedData.first_name} ${combinedData.last_name}`)}</span>
//                     </nav>

//                     {/* Buttons */}
//                     <div className="lg:w-8/12 mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-0 mb-10">
//                         {/* First button */}
//                         <button
//                             onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-student/${studentId}`)}
//                             className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
//             md:col-span-1 lg:col-span-1
//             ${activeTab === 'registered'
//                                     ? 'bg-indigo-100 font-semibold'
//                                     : 'bg-white font-semibold text-indigo-700 hover:bg-indigo-100 hover:shadow-xl border hover:border-indigo-100'}`}
//                         >
//                             Meeting with Student
//                             <IoArrowRedoCircle className="ml-2" />
//                         </button>

//                         {/* Second button */}
//                         <button
//                             onClick={() => navigate(`/advisorAccess/student-monitoring/meeting-guardian/${studentId}`)}
//                             className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
//                             md:col-span-1 lg:col-span-1
//                             ${activeTab === 'proctorOffice'
//                                     ? 'bg-purple-100 font-semibold'
//                                     : 'bg-white font-semibold text-purple-700 hover:bg-purple-100 hover:shadow-xl border hover:border-purple-100'}`}
//                         >
//                             Meeting with Guardian
//                             <IoArrowRedoCircle className="ml-2" />
//                         </button>

//                         {/* Third button */}
//                         <button
//                             onClick={() => setActiveTab('courseTeacher')}
//                             className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
//             md:col-span-2 lg:col-span-1
//             ${activeTab === 'courseTeacher'
//                                     ? 'bg-teal-100 font-semibold'
//                                     : 'bg-white font-semibold text-teal-700 hover:bg-teal-100 hover:shadow-xl border hover:border-teal-100'}`}
//                         >
//                             Meeting with Course Teacher
//                             <IoArrowRedoCircle className="ml-2" />
//                         </button>
//                     </div>

//                     {/* Profile */}
//                     <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
//                         <div className='flex items-center gap-5'>
//                             <div className="flex items-center">
//                                 <div className="flex-shrink-0 h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-300">
//                                     {combinedData.image_url ? (
//                                         <img src={combinedData.image_url} alt="Student" className="h-full w-full rounded-full object-cover" />
//                                     ) : (
//                                         <div className="h-10 w-10 text-gray-400" />
//                                     )}
//                                 </div>
//                             </div>
//                             <div>
//                                 <h1 className="text-2xl font-semibold text-gray-900">
//                                     {combinedData.first_name && combinedData.last_name
//                                         ? `${combinedData.first_name} ${combinedData.last_name}`
//                                         : displayData(combinedData.name)}
//                                 </h1>
//                                 <div className="mt-1 flex flex-wrap gap-2">
//                                     <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
//                                         ID: {displayData(combinedData.id || combinedData.user_id)}
//                                     </span>
//                                     <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-green-100 text-green-800">
//                                         {displayData(combinedData.department || 'Computer Science')}
//                                     </span>
//                                     {combinedData.cgpa && (
//                                         <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
//                                             CGPA: {displayData(combinedData.cgpa)}
//                                         </span>
//                                     )}
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Main Content */}
//                 <div className='grid grid-cols-1 gap-6'>
//                     {/* Personal Information */}
//                     <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
//                         <div className="px-5 py-2 border-b border-gray-200 bg-teal-600">
//                             <h3 className="text-base font-medium text-white">
//                                 Personal Information
//                             </h3>
//                         </div>
//                         <div className="px-5 py-3 grid md:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
//                             <div className='space-y-3'>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Full Name</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">
//                                         {combinedData.first_name && combinedData.last_name
//                                             ? `${combinedData.first_name} ${combinedData.last_name}`
//                                             : displayData(combinedData.name)}
//                                     </dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Nick Name</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.nick_name)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Email</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.email)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Phone Number</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.phone_number || combinedData.mobile)}</dd>
//                                 </div>
//                                 {combinedData.date_of_birth && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Date of Birth</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">
//                                             {new Date(combinedData.date_of_birth).toLocaleDateString('en-US', {
//                                                 year: 'numeric',
//                                                 month: 'long',
//                                                 day: 'numeric'
//                                             })}
//                                         </dd>
//                                     </div>
//                                 )}
//                                 {combinedData.gender && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Gender</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.gender)}</dd>
//                                     </div>
//                                 )}
//                             </div>
//                             <div className='space-y-3'>
//                                 {combinedData.blood_group && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Blood Group</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.blood_group)}</dd>
//                                     </div>
//                                 )}
//                                 {combinedData.marital_status && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Marital Status</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.marital_status)}</dd>
//                                     </div>
//                                 )}
//                                 {combinedData.religion && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Religion</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.religion)}</dd>
//                                     </div>
//                                 )}
//                                 {combinedData.nationality && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Nationality</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.nationality)}</dd>
//                                     </div>
//                                 )}
//                                 {combinedData.nid_image_url && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">NID Image</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">
//                                             <a href={combinedData.nid_image_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
//                                                 View NID/Birth Certificate
//                                             </a>
//                                         </dd>
//                                     </div>
//                                 )}
//                                 {combinedData.social_network_id && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Social Network ID</dt>
//                                         <dd className="text-sm font-semibold text-gray-900">
//                                             <a href={combinedData.social_network_id} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Facebook</a>
//                                         </dd>
//                                     </div>
//                                 )}
//                             </div>
//                             <div className='space-y-3'>
//                                 {combinedData.role && (
//                                     <div className='grid grid-cols-2'>
//                                         <dt className="text-sm font-medium text-gray-500">Role</dt>
//                                         <dd className="text-sm font-semibold text-gray-900 capitalize">{displayData(combinedData.role)}</dd>
//                                     </div>
//                                 )}
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Father's Name</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.fathers_name)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Father's Occupation</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.fathers_occupation)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Father's Number</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.fathers_number)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Mother's Name</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mothers_name)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Mother's Occupation</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mothers_occupation)}</dd>
//                                 </div>
//                             </div>
//                             <div className='space-y-3'>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Mother's Number</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mothers_number)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Local Guardian Name</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.local_guardian_name)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Local Guardian Number</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.local_guardian_number)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Local Guardian Occupation</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.local_guardian_occupation)}</dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Present Address</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">
//                                         {displayData(combinedData.present_address)}
//                                     </dd>
//                                 </div>
//                                 <div className='grid grid-cols-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Permanent Address</dt>
//                                     <dd className="text-sm font-semibold text-gray-900">
//                                         {displayData(combinedData.permanent_address)}
//                                     </dd>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>

//                     {/* Academic & Financial */}
//                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                         {/* Summery of Academic info */}
//                         <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
//                             <div className="px-5 py-2 border-b border-gray-200 bg-teal-600">
//                                 <h3 className="text-base font-medium text-white">
//                                     Summery of Academic Info
//                                 </h3>
//                             </div>
//                             <div className="px-5 py-3 grid grid-cols-2 gap-5">
//                                 <div className='space-y-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Cumulative Credit Taken</dt>
//                                     <dt className="text-sm font-medium text-gray-500">Credit Completed</dt>
//                                     <dt className="text-sm font-medium text-gray-500">CGPA</dt>
//                                     <dt className="text-sm font-medium text-gray-500">Mentor Name</dt>
//                                     <dt className="text-sm font-medium text-gray-500">Student Category</dt>
//                                 </div>
//                                 <div className='space-y-2'>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.coursetoken || '0')}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.credits || '0')}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.cgpa)}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.mentor_name || 'Not assigned')}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">N/A</dd>
//                                 </div>
//                             </div>
//                         </div>

//                         {/* Summery of Financial Info */}
//                         <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
//                             <div className="px-5 py-2 border-b border-gray-200 bg-teal-600">
//                                 <h3 className="text-base font-medium text-white">
//                                     Financial Information
//                                 </h3>
//                             </div>
//                             <div className="px-5 py-3 grid grid-cols-2 gap-5">
//                                 <div className='space-y-2'>
//                                     <dt className="text-sm font-medium text-gray-500">Payable</dt>
//                                     <dt className="text-sm font-medium text-gray-500">Paid</dt>
//                                     <dt className="text-sm font-medium text-gray-500">Due</dt>
//                                     <dt className="text-sm font-medium text-gray-500">Other</dt>
//                                 </div>
//                                 <div className='space-y-2'>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData('')}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData('')}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData(combinedData.due)}</dd>
//                                     <dd className="text-sm font-semibold text-gray-900">{displayData('')}</dd>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default StudentMonitoring;