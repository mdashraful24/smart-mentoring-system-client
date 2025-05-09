import { Helmet } from 'react-helmet-async';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { IoArrowRedoCircle } from 'react-icons/io5';
import { useState } from 'react';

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
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
                Student Monitoring
            </h2>

            <div className='lg:w-10/12 mx-auto px-4'>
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
                        <span className="text-gray-900">{combinedData.name || `${combinedData.first_name} ${combinedData.last_name}`}</span>
                    </nav>

                    {/* Buttons */}
                    <div className="lg:w-8/12 mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-0 mb-10">
                        {/* First button - spans full width on md, 1/3 on lg */}
                        <button
                            onClick={() => setActiveTab('registered')}
                            className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
            md:col-span-1 lg:col-span-1
            ${activeTab === 'registered'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-white font-semibold text-indigo-700 hover:bg-indigo-100 hover:shadow-xl border hover:border-indigo-100'}`}
                        >
                            Meeting with Student
                            <IoArrowRedoCircle className="ml-2" />
                        </button>

                        {/* Second button - spans full width on md, 1/3 on lg */}
                        <button
                            onClick={() => setActiveTab('proctorOffice')}
                            className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
            md:col-span-1 lg:col-span-1
            ${activeTab === 'proctorOffice'
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-white font-semibold text-purple-700 hover:bg-purple-100 hover:shadow-xl border hover:border-purple-100'}`}
                        >
                            Meeting with Guardian
                            <IoArrowRedoCircle className="ml-2" />
                        </button>

                        {/* Third button - spans full width on both md and lg */}
                        <button
                            onClick={() => setActiveTab('courseTeacher')}
                            className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
            md:col-span-2 lg:col-span-1
            ${activeTab === 'courseTeacher'
                                    ? 'bg-teal-600 text-white'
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
                                        : combinedData.name}
                                </h1>
                                <div className="mt-1 flex flex-wrap gap-2">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                                        ID: {combinedData.id || combinedData.user_id}
                                    </span>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-green-100 text-green-800">
                                        {combinedData.department || 'Computer Science'}
                                    </span>
                                    {combinedData.cgpa && (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
                                            CGPA: {combinedData.cgpa}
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
                        <div className="px-5 py-3 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
                            <div className='space-y-3'>
                                <div className='grid grid-cols-2'>
                                    <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">
                                        {combinedData.first_name && combinedData.last_name
                                            ? `${combinedData.first_name} ${combinedData.last_name}`
                                            : combinedData.name || 'N/A'}
                                    </dd>
                                </div>
                                <div className='grid grid-cols-2'>
                                    <dt className="text-sm font-medium text-gray-500">Nick Name</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.nick_name || 'N/A'}</dd>
                                </div>
                                <div className='grid grid-cols-2'>
                                    <dt className="text-sm font-medium text-gray-500">Email</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.email || 'N/A'}</dd>
                                </div>
                                <div className='grid grid-cols-2'>
                                    <dt className="text-sm font-medium text-gray-500">Phone Number</dt>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.phone_number || combinedData.mobile || 'N/A'}</dd>
                                </div>
                                {combinedData.date_of_birth && (
                                    <div className='grid grid-cols-2'>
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
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Gender</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.gender}</dd>
                                    </div>
                                )}
                            </div>
                            <div className='space-y-3'>
                                {combinedData.blood_group && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Blood Group</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.blood_group}</dd>
                                    </div>
                                )}
                                {combinedData.marital_status && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Marital Status</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.marital_status}</dd>
                                    </div>
                                )}
                                {combinedData.religion && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Religion</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.religion}</dd>
                                    </div>
                                )}
                                {combinedData.nationality && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Nationality</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.nationality}</dd>
                                    </div>
                                )}
                                {combinedData.nid_image_url && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">NID Image</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
                                            <a href={combinedData.nid_image_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                                View NID/Birth Certificate
                                            </a>
                                        </dd>
                                    </div>
                                )}
                                {combinedData.social_network_id && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Social Network ID</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
                                            <a href={combinedData.social_network_id} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Facebook</a>
                                        </dd>
                                    </div>
                                )}
                            </div>
                            <div className='space-y-3'>
                                {combinedData.role && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Role</dt>
                                        <dd className="text-sm font-semibold text-gray-900 capitalize">{combinedData.role}</dd>
                                    </div>
                                )}
                                {combinedData.fathers_name && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Father's Name</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.fathers_name}</dd>
                                    </div>
                                )}
                                {combinedData.fathers_occupation && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Father's Occupation</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.fathers_occupation}</dd>
                                    </div>
                                )}
                                {combinedData.fathers_number && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Father's Number</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.fathers_number}</dd>
                                    </div>
                                )}
                                {combinedData.mothers_name && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Mother's Name</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.mothers_name}</dd>
                                    </div>
                                )}
                                {combinedData.mothers_occupation && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Mother's Occupation</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.mothers_occupation}</dd>
                                    </div>
                                )}
                            </div>
                            <div className='space-y-3'>
                                {combinedData.mothers_number && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Mother's Number</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.mothers_number}</dd>
                                    </div>
                                )}
                                {combinedData.local_guardian_name && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Local Guardian Name</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.local_guardian_name}</dd>
                                    </div>
                                )}
                                {combinedData.local_guardian_number && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Local Guardian Number</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.local_guardian_number}</dd>
                                    </div>
                                )}
                                {combinedData.local_guardian_occupation && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Local Guardian Occupation</dt>
                                        <dd className="text-sm font-semibold text-gray-900">{combinedData.local_guardian_occupation}</dd>
                                    </div>
                                )}
                                {combinedData.present_address && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Present Address</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
                                            {combinedData.present_address}
                                        </dd>
                                    </div>
                                )}
                                {combinedData.permanent_address && (
                                    <div className='grid grid-cols-2'>
                                        <dt className="text-sm font-medium text-gray-500">Permanent Address</dt>
                                        <dd className="text-sm font-semibold text-gray-900">
                                            {combinedData.permanent_address}
                                        </dd>
                                    </div>
                                )}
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
                            <div className="px-5 py-3 grid grid-cols-2 gap-5">
                                <div className='space-y-2'>
                                    <dt className="text-sm font-medium text-gray-500">Cumulative Credit Taken</dt>
                                    <dt className="text-sm font-medium text-gray-500">Credit Completed</dt>
                                    <dt className="text-sm font-medium text-gray-500">CGPA</dt>
                                    <dt className="text-sm font-medium text-gray-500">Mentor Name</dt>
                                    <dt className="text-sm font-medium text-gray-500">Student Category</dt>
                                </div>
                                <div className='space-y-2'>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.coursetoken || '0'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.credits || '0'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.cgpa || 'N/A'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.mentor_name || 'Not assigned'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">Not Found</dd>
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
                            <div className="px-5 py-3 grid grid-cols-2 gap-5">
                                <div className='space-y-2'>
                                    <dt className="text-sm font-medium text-gray-500">Payable</dt>
                                    <dt className="text-sm font-medium text-gray-500">Paid</dt>
                                    <dt className="text-sm font-medium text-gray-500">Due</dt>
                                    <dt className="text-sm font-medium text-gray-500">Other</dt>
                                </div>
                                <div className='space-y-2'>
                                    <dd className="text-sm font-semibold text-gray-900">{"" || '0'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">{"" || '0'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">{combinedData.due || 'N/A'}</dd>
                                    <dd className="text-sm font-semibold text-gray-900">{"" || '0'}</dd>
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