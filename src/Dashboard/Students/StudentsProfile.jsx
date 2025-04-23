import { useQuery } from '@tanstack/react-query';
import { Tooltip } from 'react-tooltip';
import { useContext } from 'react';
import { AuthContext } from '../../Providers/AuthProviders';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import {
    FaEnvelope, FaPhone, FaIdCard, FaBook, FaTint, FaVenusMars,
    FaBirthdayCake, FaHeart, FaPray, FaGlobe, FaUser, FaUserTie,
    FaHome, FaFileAlt, FaInfoCircle
} from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';

// All icons, label, value control
const InfoRow = ({ icon, label, value }) => (
    <div className="flex items-center">
        <span className="text-teal-600 mr-2">{icon}</span>
        <span className="font-medium w-40">{label}:</span>
        <span className="text-gray-700">{value}</span>
    </div>
);

const StudentsProfile = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    const {
        data: student,
        isLoading,
        isError,
        error
    } = useQuery({
        queryKey: ['student', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/students/email/${user.email}`);
            return res.data;
        },
        enabled: !!user?.email,
        retry: 1
    });

    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                <p className="mt-3 text-gray-600">Loading profile...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="pt-20 pb-10 text-center min-h-screen">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md mx-auto">
                    <p>Error: {error.message}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-2 text-teal-600 hover:underline"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!student) {
        return (
            <div className="pt-20 pb-10 text-center min-h-screen">
                <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded max-w-md mx-auto">
                    <p>No student data found for {user.email}</p>
                </div>
            </div>
        );
    }

    const formattedDateOfBirth = student.date_of_birth
        ? new Date(student.date_of_birth).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        })
        : 'Not specified';

    const isProfileOwner = user?.email === student?.reg_email;

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Profile of {`${student.first_reg_name} ${student.last_reg_name}`} | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-6 text-center bg-teal-50 p-3 shadow-md">
                Profile of {`${student.first_reg_name} ${student.last_reg_name}`}
            </h2>

            <div className="px-5 max-w-7xl mx-auto mt-10">
                {/* Profile Header */}
                <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
                    <div className="md:flex">
                        {/* Profile Image */}
                        <div className="md:w-1/3 p-6 flex justify-center items-center bg-gradient-to-br from-teal-50 to-indigo-50">
                            <div className="relative">
                                <img
                                    className="h-48 w-48 rounded-full object-cover border-4 border-white shadow-lg"
                                    src={student.reg_image_url || "https://randomuser.me/api/portraits/men/32.jpg"}
                                    alt={`${student.first_reg_name} ${student.last_reg_name}`}
                                />
                                {student.nick_name && (
                                    <div className="absolute -bottom-2 left-0 right-0 text-center">
                                        <span
                                            className="inline-block px-3 py-1 text-sm font-semibold bg-teal-600 text-white rounded-full shadow-md"
                                            data-tooltip-id="nickname-tooltip"
                                            data-tooltip-content="This is your preferred nickname"
                                        >
                                            {student.nick_name}
                                            {/* <FaInfoCircle className="ml-1 inline text-white text-xs" /> */}
                                        </span>
                                        <Tooltip
                                            id="nickname-tooltip"
                                            place="bottom"
                                            effect="solid"
                                            className="z-50"
                                            positionStrategy="fixed"
                                            style={{
                                                backgroundColor: '#0d9488',
                                                color: 'white',
                                                borderRadius: '0.5rem',
                                                padding: '0.5rem 1rem',
                                                fontSize: '0.875rem',
                                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Profile Info */}
                        <div className="md:w-2/3 p-6 md:p-8">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-800">
                                        {student.first_reg_name} {student.last_reg_name}
                                    </h1>
                                    <p className="text-teal-600 font-medium mt-1">
                                        {student.student_level} • {student.department}
                                    </p>
                                </div>
                                <div className="hidden md:block bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-semibold">
                                    ID: {student.user_reg_id}
                                </div>
                            </div>

                            <div className="mt-6 space-y-2">
                                <InfoRow icon={<FaEnvelope />} label="Email" value={student.reg_email} />
                                <InfoRow icon={<FaPhone />} label="Phone" value={student.reg_phone_number} />
                                <InfoRow icon={<FaBook />} label="Semester" value={student.semester} />
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                                {/* Student ID */}
                                <span className="md:hidden px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium flex items-center"
                                    data-tooltip-id="user-reg-id-tooltip"
                                    data-tooltip-content="Your student id"
                                >
                                    ID: {student.user_reg_id}
                                </span>
                                <Tooltip
                                    id="user-reg-id-tooltip"
                                    place="bottom"
                                    effect="solid"
                                    className="z-50"
                                    style={{
                                        backgroundColor: '#718CF8',
                                        color: 'white',
                                        borderRadius: '0.5rem',
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.875rem',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                    }}
                                />

                                {/* Blood Group */}
                                <span
                                    className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center"
                                    data-tooltip-id="blood-group-tooltip"
                                    data-tooltip-content="Your blood type for emergency situations"
                                >
                                    <FaTint className="mr-1" /> {student.blood_group}
                                    {/* <FaInfoCircle className="ml-1 inline text-red-800 text-xs" /> */}
                                </span>
                                <Tooltip
                                    id="blood-group-tooltip"
                                    place="bottom"
                                    effect="solid"
                                    className="z-50"
                                    style={{
                                        backgroundColor: '#dc2626',
                                        color: 'white',
                                        borderRadius: '0.5rem',
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.875rem',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                    }}
                                />

                                {/* Gender */}
                                <span
                                    className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium flex items-center"
                                    data-tooltip-id="gender-tooltip"
                                    data-tooltip-content="Your gender identity"
                                >
                                    <FaVenusMars className="mr-1" /> {student.gender}
                                    {/* <FaInfoCircle className="ml-1 inline text-purple-800 text-xs" /> */}
                                </span>
                                <Tooltip
                                    id="gender-tooltip"
                                    place="bottom"
                                    effect="solid"
                                    className="z-50"
                                    style={{
                                        backgroundColor: '#7e22ce',
                                        color: 'white',
                                        borderRadius: '0.5rem',
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.875rem',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                    }}
                                />

                                {/* Mentor Name */}
                                {student.mentor_name && (
                                    <>
                                        <span
                                            className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center"
                                            data-tooltip-id="mentor-tooltip"
                                            data-tooltip-content="Your assigned academic mentor"
                                        >
                                            {student.mentor_name}
                                            {/* <FaInfoCircle className="ml-1 inline text-green-800 text-xs" /> */}
                                        </span>
                                        <Tooltip
                                            id="mentor-tooltip"
                                            place="bottom"
                                            effect="solid"
                                            className="z-50"
                                            style={{
                                                backgroundColor: '#16a34a',
                                                color: 'white',
                                                borderRadius: '0.5rem',
                                                padding: '0.5rem 1rem',
                                                fontSize: '0.875rem',
                                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                            }}
                                        />
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Profile Sections */}
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Personal Info */}
                    <div className="bg-white rounded-xl shadow-md">
                        <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
                            <FaUser className="mr-2" /> Personal Information
                        </div>
                        <div className="p-6 space-y-4">
                            <InfoRow icon={<FaBirthdayCake />} label="Date of Birth" value={formattedDateOfBirth} />
                            <InfoRow icon={<FaVenusMars />} label="Gender" value={student.gender} />
                            <InfoRow icon={<FaHeart />} label="Marital Status" value={student.marital_status} />
                            <InfoRow icon={<FaPray />} label="Religion" value={student.religion} />
                            <InfoRow icon={<FaGlobe />} label="Nationality" value={student.nationality} />
                            {isProfileOwner && (
                                <InfoRow
                                    icon={<FaEnvelope />}
                                    label="Social Network"
                                    value={student.social_network_id ? (
                                        <a
                                            href={student.social_network_id}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-teal-700 hover:underline"
                                        >
                                            View Profile
                                        </a>
                                    ) : 'Not provided'}
                                />
                            )}
                        </div>
                    </div>

                    {isProfileOwner && (
                        <>
                            {/* Family Info */}
                            <div className="bg-white rounded-xl shadow-md">
                                <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
                                    <FaUserTie className="mr-2" /> Family Information
                                </div>
                                <div className="p-6 space-y-4">
                                    <InfoRow
                                        icon={<FaUser />}
                                        label="Father"
                                        value={<>
                                            <p>{student.fathers_name}</p>
                                            <p className="text-sm text-gray-600">{student.fathers_number}</p>
                                        </>}
                                    />
                                    <InfoRow
                                        icon={<FaUser />}
                                        label="Mother"
                                        value={<>
                                            <p>{student.mothers_name}</p>
                                            <p className="text-sm text-gray-600">{student.mothers_number}</p>
                                        </>}
                                    />
                                    <InfoRow
                                        icon={<FaUser />}
                                        label="Local Guardian"
                                        value={<>
                                            <p>{student.local_guardian_name}</p>
                                            <p className="text-sm text-gray-600">{student.local_guardian_number}</p>
                                        </>}
                                    />
                                </div>
                            </div>

                            {/* Address Info */}
                            <div className="bg-white rounded-xl shadow-md">
                                <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
                                    <FaHome className="mr-2" /> Address Information
                                </div>
                                <div className="p-6 space-y-4">
                                    <InfoRow icon={<FaHome />} label="Present Address" value={student.present_address} />
                                    <InfoRow icon={<FaHome />} label="Permanent Address" value={student.permanent_address} />
                                </div>
                            </div>

                            {/* Documents Info */}
                            <div className="bg-white rounded-xl shadow-md">
                                <div className="bg-teal-700 px-6 py-3 text-white font-semibold flex items-center">
                                    <FaFileAlt className="mr-2" /> Documents
                                </div>
                                <div className="p-6">
                                    <InfoRow
                                        icon={<FaIdCard />}
                                        label="NID/Birth Certificate"
                                        value={
                                            student.nid_image_url ? (
                                                <a
                                                    href={student.nid_image_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-teal-600 hover:underline"
                                                >
                                                    View Document
                                                </a>
                                            ) : (
                                                <span className="text-gray-500 italic">Not uploaded</span>
                                            )
                                        }
                                    />
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default StudentsProfile;