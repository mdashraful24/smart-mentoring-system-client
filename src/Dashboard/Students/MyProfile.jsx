import { useQuery } from '@tanstack/react-query';
import { Tooltip } from 'react-tooltip';
import { useContext, useState } from 'react';
import { AuthContext } from '../../Providers/AuthProviders';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import {
    FaEnvelope, FaPhone, FaIdCard, FaBook, FaTint, FaVenusMars,
    FaBirthdayCake, FaHeart, FaPray, FaGlobe, FaUser, FaUserTie,
    FaHome, FaFileAlt, FaCalendarAlt
} from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from "framer-motion";
import { IoMdClose } from 'react-icons/io';
import { MdBloodtype } from "react-icons/md";

// Helper function to display data or N/A
const displayData = (value) => value || 'N/A';

// All icons, label, value control
const InfoRow = ({ icon, label, value }) => (
    <div className="flex items-center">
        <span className="text-teal-600 mr-2">{icon}</span>
        <span className="font-medium w-40 lg:w-60">{label}:</span>
        <span className="text-gray-700">{displayData(value)}</span>
    </div>
);

const MyProfile = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [showImageModal, setShowImageModal] = useState(false);

    const {
        data: studentData,
        isLoading,
        isError,
        error
    } = useQuery({
        queryKey: ['student', user?.email],
        queryFn: async () => {
            try {
                const res = await axiosSecure.get(`/users/${user.email}`);
                return res.data;
            } catch (err) {
                if (err.response?.status === 404) {
                    return null;
                }
                throw err;
            }
        },
        enabled: !!user?.email,
        retry: 1
    });

    // Loading spinner
    if (!user || isLoading) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                <p className="mt-3 text-gray-600">Loading profile...</p>
            </div>
        );
    }

    // Determine which data to use
    const profileData = studentData === null ? {
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone_number: user.phone_number,
        user_id: user.user_id,
        image_url: user.image_url,
        student_level: 'N/A',
        department: 'N/A',
        semester: 'N/A',
        blood_group: 'N/A',
        gender: 'N/A',
        date_of_birth: null,
        marital_status: 'N/A',
        religion: 'N/A',
        nationality: 'N/A',
        social_network_id: null,
        fathers_name: 'N/A',
        fathers_number: 'N/A',
        mothers_name: 'N/A',
        mothers_number: 'N/A',
        local_guardian_name: 'N/A',
        local_guardian_number: 'N/A',
        present_address: 'N/A',
        permanent_address: 'N/A',
        nid_image_url: null,
        mentor_name: null,
        nick_name: null,
        fathers_occupation: 'N/A',
        mothers_occupation: 'N/A',
        local_guardian_occupation: 'N/A',
        id_card_issue_date: null,
        id_card_expiry_date: null
    } : studentData || {
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone_number: user.phone_number,
        user_id: user.user_id,
        image_url: user.image_url,
        student_level: 'N/A',
        department: 'N/A',
        semester: 'N/A',
        blood_group: 'N/A',
        gender: 'N/A',
        date_of_birth: null,
        marital_status: 'N/A',
        religion: 'N/A',
        nationality: 'N/A',
        social_network_id: null,
        fathers_name: 'N/A',
        fathers_number: 'N/A',
        mothers_name: 'N/A',
        mothers_number: 'N/A',
        local_guardian_name: 'N/A',
        local_guardian_number: 'N/A',
        present_address: 'N/A',
        permanent_address: 'N/A',
        nid_image_url: null,
        mentor_name: null,
        nick_name: null,
        fathers_occupation: 'N/A',
        mothers_occupation: 'N/A',
        local_guardian_occupation: 'N/A',
        id_card_issue_date: null,
        id_card_expiry_date: null
    };

    // Date format related codes
    const formattedDateOfBirth = profileData.date_of_birth
        ? new Date(profileData.date_of_birth).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        })
        : 'N/A';

    const formattedIdCardIssueDate = profileData.id_card_issue_date
        ? new Date(profileData.id_card_issue_date).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        })
        : 'N/A';

    const formattedIdCardExpiryDate = profileData.id_card_expiry_date
        ? new Date(profileData.id_card_expiry_date).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        })
        : 'N/A';

    // Confirm owner profile
    const isProfileOwner = user?.email === profileData?.email;

    // If there's an error other than 404, show error message
    if (isError && error.response?.status !== 404) {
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

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Profile of {`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`} | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 text-center bg-teal-50 mb-5 p-2 shadow-md">
                Profile of {`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`}
            </h2>

            {/* Show warning if using fallback data */}
            {studentData === null && (
                <div className="bg-yellow-50 border-l-4 border-r-4 border-red-500 text-lg text-center p-4 max-w-7xl mx-auto">
                    <p>
                        Please{' '}
                        <NavLink
                            to="/studentForm"
                            className="text-blue-500 font-medium hover:underline"
                        >
                            update your profile
                        </NavLink>
                        . Otherwise, your account will be deleted.
                    </p>
                </div>
            )}

            <div className="px-5 max-w-7xl mx-auto">
                {/* Profile Header */}
                <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
                    <div className="lg:flex">
                        {/* Profile Image */}
                        <div className="lg:w-1/3 p-6 flex justify-center items-center bg-gradient-to-br from-teal-50 to-indigo-50">
                            <motion.div
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                className="relative cursor-pointer group"
                                onClick={() => setShowImageModal(true)}
                            >
                                <img
                                    className="w-52 h-52 md:w-72 md:h-72 lg:h-60 lg:w-60 rounded-full object-cover border-4 border-white shadow-lg group-hover:shadow-xl transition-shadow"
                                    src={profileData.image_url || '/default-avatar.png'}
                                    alt={`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`}
                                />
                                <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 flex items-center justify-center">
                                    <span className="opacity-0 group-hover:opacity-100 text-white text-sm font-medium transition-opacity duration-300">
                                        View
                                    </span>
                                </div>
                            </motion.div>
                        </div>

                        {/* Profile Info */}
                        <div className="lg:w-2/3 p-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-800">
                                        {displayData(profileData.first_name)} {displayData(profileData.last_name)}
                                    </h1>
                                    <p className="text-teal-600 font-medium mt-1">
                                        {displayData(profileData.student_level)} • {displayData(profileData.department)}
                                    </p>
                                </div>
                                <div className="hidden md:block bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-semibold">
                                    ID: {displayData(profileData.user_id)}
                                </div>
                            </div>

                            <div className="mt-6 space-y-2">
                                <InfoRow icon={<FaEnvelope />} label="Email" value={profileData.email} />
                                <InfoRow icon={<FaPhone />} label="Phone" value={profileData.phone_number} />
                                <InfoRow icon={<FaBook />} label="Semester" value={profileData.semester} />
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                                {/* Student ID */}
                                <span className="md:hidden px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium flex items-center"
                                    data-tooltip-id="user-id-tooltip"
                                    data-tooltip-content="Your student id"
                                >
                                    ID: {displayData(profileData.user_id)}
                                </span>
                                <Tooltip
                                    id="user-id-tooltip"
                                    place="bottom"
                                    effect="solid"
                                    className="z-50"
                                    style={{
                                        // backgroundColor: '#718CF8',
                                        color: 'white',
                                        borderRadius: '0.5rem',
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.875rem',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                    }}
                                />

                                {/* Valid ID */}
                                {profileData.id_card_expiry_date && new Date(profileData.id_card_expiry_date) > new Date() ? (
                                    <>
                                        <span
                                            className="px-3 py-1 bg-green-100 text-green-900 rounded-full text-sm font-medium flex items-center"
                                            data-tooltip-id="id-card-tooltip"
                                            data-tooltip-content={`Valid until ${formattedIdCardExpiryDate}`}
                                        >
                                            <FaIdCard className="mr-1" /> Valid ID
                                        </span>
                                        <Tooltip
                                            id="id-card-tooltip"
                                            place="bottom"
                                            effect="solid"
                                            className="z-50"
                                            style={{
                                                // backgroundColor: '#13b11a',
                                                color: 'white',
                                                borderRadius: '0.5rem',
                                                padding: '0.5rem 1rem',
                                                fontSize: '0.875rem',
                                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                            }}
                                        />
                                    </>
                                ) : (
                                    <>
                                        <span
                                            className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center"
                                            data-tooltip-id="id-card-tooltip"
                                            data-tooltip-content={profileData.id_card_expiry_date ? `Expired on ${formattedIdCardExpiryDate}` : 'No ID card data'}
                                        >
                                            <FaIdCard className="mr-1" /> {profileData.id_card_expiry_date ? 'Expired ID' : 'No ID'}
                                        </span>
                                        <Tooltip
                                            id="id-card-tooltip"
                                            place="bottom"
                                            effect="solid"
                                            className="z-50"
                                            style={{
                                                // backgroundColor: '#dc2626',
                                                color: 'white',
                                                borderRadius: '0.5rem',
                                                padding: '0.5rem 1rem',
                                                fontSize: '0.875rem',
                                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                            }}
                                        />
                                    </>
                                )}

                                {/* Blood Group */}
                                {/* <span
                                    className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center"
                                    data-tooltip-id="blood-group-tooltip"
                                    data-tooltip-content="Your blood type for emergency situations"
                                >
                                    <FaTint className="mr-1" /> {displayData(profileData.blood_group)}
                                </span>
                                <Tooltip
                                    id="blood-group-tooltip"
                                    place="bottom"
                                    effect="solid"
                                    className="z-50"
                                    style={{
                                        // backgroundColor: '#dc2626',
                                        color: 'white',
                                        borderRadius: '0.5rem',
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.875rem',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                    }}
                                /> */}

                                {/* Gender */}
                                {/* <span
                                    className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium flex items-center"
                                    data-tooltip-id="gender-tooltip"
                                    data-tooltip-content="Your gender identity"
                                >
                                    <FaVenusMars className="mr-1" /> {displayData(profileData.gender)}
                                </span>
                                <Tooltip
                                    id="gender-tooltip"
                                    place="bottom"
                                    effect="solid"
                                    className="z-50"
                                    style={{
                                        // backgroundColor: '#7e22ce',
                                        color: 'white',
                                        borderRadius: '0.5rem',
                                        padding: '0.5rem 1rem',
                                        fontSize: '0.875rem',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                                    }}
                                /> */}

                                {/* Mentor Name */}
                                {profileData.mentor_name && (
                                    <>
                                        <span
                                            className="px-3 py-1 bg-blue-100 text-blue-900 rounded-full text-sm font-medium flex items-center"
                                            data-tooltip-id="mentor-tooltip"
                                            data-tooltip-content="Your assigned academic mentor"
                                        >
                                            <FaUserTie className="mr-1" /> {displayData(profileData.mentor_name)}
                                        </span>
                                        <Tooltip
                                            id="mentor-tooltip"
                                            place="bottom"
                                            effect="solid"
                                            className="z-50"
                                            style={{
                                                // backgroundColor: '#16a34a',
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
                            <InfoRow icon={<FaVenusMars />} label="Gender" value={profileData.gender} />
                            <InfoRow icon={<MdBloodtype />} label="Blood Group" value={profileData.blood_group} />
                            <InfoRow icon={<FaHeart />} label="Marital Status" value={profileData.marital_status} />
                            <InfoRow icon={<FaPray />} label="Religion" value={profileData.religion} />
                            <InfoRow icon={<FaGlobe />} label="Nationality" value={profileData.nationality} />
                            {isProfileOwner && (
                                <InfoRow
                                    icon={<FaEnvelope />}
                                    label="Social Network"
                                    value={profileData.social_network_id ? (
                                        <a
                                            href={profileData.social_network_id}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-teal-700 hover:underline"
                                        >
                                            View Profile
                                        </a>
                                    ) : 'N/A'}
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
                                            <p>{displayData(profileData.fathers_name)}</p>
                                            <p className="text-sm py-1 text-gray-600">{displayData(profileData.fathers_number)}</p>
                                            <p className="text-sm text-gray-500">{displayData(profileData.fathers_occupation)}</p>
                                        </>}
                                    />
                                    <InfoRow
                                        icon={<FaUser />}
                                        label="Mother"
                                        value={<>
                                            <p>{displayData(profileData.mothers_name)}</p>
                                            <p className="text-sm py-1 text-gray-600">{displayData(profileData.mothers_number)}</p>
                                            <p className="text-sm text-gray-500">{displayData(profileData.mothers_occupation)}</p>
                                        </>}
                                    />
                                    <InfoRow
                                        icon={<FaUser />}
                                        label="Local Guardian"
                                        value={<>
                                            <p>{displayData(profileData.local_guardian_name)}</p>
                                            <p className="text-sm py-1 text-gray-600">{displayData(profileData.local_guardian_number)}</p>
                                            <p className="text-sm text-gray-500">{displayData(profileData.local_guardian_occupation)}</p>
                                        </>}
                                    />
                                </div>
                            </div>

                            {/* Address Info */}
                            <div className="bg-white rounded-xl shadow-md">
                                <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
                                    <FaHome className="mr-2" /> Address Information
                                </div>
                                <div className="p-6 space-y-2">
                                    <InfoRow icon={<FaHome />} label="Present Address" value={displayData(profileData.present_address)} />
                                    <InfoRow icon={<FaHome />} label="Permanent Address" value={displayData(profileData.permanent_address)} />
                                </div>
                            </div>

                            {/* Documents Info */}
                            <div className="bg-white rounded-xl shadow-md">
                                <div className="bg-teal-700 px-6 py-3 text-white font-semibold flex items-center">
                                    <FaFileAlt className="mr-2" /> Documents
                                </div>
                                <div className="p-6 space-y-2">
                                    <InfoRow
                                        icon={<FaIdCard />}
                                        label="NID/Birth Certificate"
                                        value={
                                            profileData.nid_image_url ? (
                                                <a
                                                    href={profileData.nid_image_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-teal-600 hover:underline"
                                                >
                                                    View Document
                                                </a>
                                            ) : (
                                                <span className="text-gray-500">N/A</span>
                                            )
                                        }
                                    />
                                    <InfoRow
                                        icon={<FaCalendarAlt />}
                                        label="ID Card Issue Date"
                                        value={formattedIdCardIssueDate}
                                    />
                                    <InfoRow
                                        icon={<FaCalendarAlt />}
                                        label="ID Card Expiry Date"
                                        value={formattedIdCardExpiryDate}
                                    />
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Image Modal with Smooth Animations */}
            <AnimatePresence>
                {showImageModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowImageModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                            className="relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setShowImageModal(false)}
                                className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
                            >
                                <IoMdClose className="text-3xl" />
                            </motion.button> */}
                            <motion.div
                                className="p-2 rounded-lg shadow-2xl"
                                layoutId="profile-image"
                            >
                                <img
                                    className="w-full h-auto max-h-[40vh] object-contain rounded"
                                    src={profileData.image_url || '/default-avatar.png'}
                                    alt={`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`}
                                />
                            </motion.div>
                            <motion.div
                                className="text-center mt-2 text-white"
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.1 }}
                            >
                                <p className="text-lg font-medium">{displayData(profileData.first_name)} {displayData(profileData.last_name)}</p>
                                <p className="text-sm opacity-80">{displayData(profileData.user_id)}</p>
                            </motion.div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default MyProfile;








// import { useQuery } from '@tanstack/react-query';
// import { Tooltip } from 'react-tooltip';
// import { useContext } from 'react';
// import { AuthContext } from '../../Providers/AuthProviders';
// import useAxiosSecure from '../../Hooks/useAxiosSecure';
// import { FaEnvelope, FaPhone, FaIdCard, FaBook, FaTint, FaVenusMars, FaBirthdayCake, FaHeart, FaPray, FaGlobe, FaUser, FaUserTie, FaHome, FaFileAlt, FaCalendarAlt } from 'react-icons/fa';
// import { Helmet } from 'react-helmet-async';
// import { NavLink, useNavigate } from 'react-router-dom';

// // Helper function to display data or N/A
// const displayData = (value) => value || 'N/A';

// // All icons, label, value control
// const InfoRow = ({ icon, label, value }) => (
//     <div className="flex items-center">
//         <span className="text-teal-600 mr-2">{icon}</span>
//         <span className="font-medium w-40">{label}:</span>
//         <span className="text-gray-700">{displayData(value)}</span>
//     </div>
// );

// // Start component
// const MyProfile = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosSecure();
//     const navigate = useNavigate();

//     const {
//         data: studentData,
//         isLoading,
//         isError,
//         error
//     } = useQuery({
//         queryKey: ['student', user?.email],
//         queryFn: async () => {
//             try {
//                 const res = await axiosSecure.get(`/users/${user.email}`);
//                 return res.data;
//             } catch (err) {
//                 if (err.response?.status === 404) {
//                     // Return null if student not found (404)
//                     return null;
//                 }
//                 // Re-throw other errors
//                 throw err;
//             }
//         },
//         enabled: !!user?.email,
//         retry: 1
//     });

//     // Loading spinner
//     if (!user || isLoading) {
//         return (
//             <div className="flex flex-col justify-center items-center min-h-screen">
//                 <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                 <p className="mt-3 text-gray-600">Loading profile...</p>
//             </div>
//         );
//     }

//     // Determine which data to use
//     const profileData = studentData === null ? {
//         // Fallback to user data when student not found (404)
//         first_name: user.first_name,
//         last_name: user.last_name,
//         email: user.email,
//         phone_number: user.phone_number,
//         user_id: user.user_id,
//         image_url: user.image_url,
//         student_level: 'N/A',
//         department: 'N/A',
//         semester: 'N/A',
//         blood_group: 'N/A',
//         gender: 'N/A',
//         date_of_birth: null,
//         marital_status: 'N/A',
//         religion: 'N/A',
//         nationality: 'N/A',
//         social_network_id: null,
//         fathers_name: 'N/A',
//         fathers_number: 'N/A',
//         mothers_name: 'N/A',
//         mothers_number: 'N/A',
//         local_guardian_name: 'N/A',
//         local_guardian_number: 'N/A',
//         present_address: 'N/A',
//         permanent_address: 'N/A',
//         nid_image_url: null,
//         mentor_name: null,
//         nick_name: null,
//         fathers_occupation: 'N/A',
//         mothers_occupation: 'N/A',
//         local_guardian_occupation: 'N/A',
//         id_card_issue_date: null,
//         id_card_expiry_date: null
//     } : studentData || {
//         // Fallback in case studentData is undefined
//         first_name: user.first_name,
//         last_name: user.last_name,
//         email: user.email,
//         phone_number: user.phone_number,
//         user_id: user.user_id,
//         image_url: user.image_url,
//         student_level: 'N/A',
//         department: 'N/A',
//         semester: 'N/A',
//         blood_group: 'N/A',
//         gender: 'N/A',
//         date_of_birth: null,
//         marital_status: 'N/A',
//         religion: 'N/A',
//         nationality: 'N/A',
//         social_network_id: null,
//         fathers_name: 'N/A',
//         fathers_number: 'N/A',
//         mothers_name: 'N/A',
//         mothers_number: 'N/A',
//         local_guardian_name: 'N/A',
//         local_guardian_number: 'N/A',
//         present_address: 'N/A',
//         permanent_address: 'N/A',
//         nid_image_url: null,
//         mentor_name: null,
//         nick_name: null,
//         fathers_occupation: 'N/A',
//         mothers_occupation: 'N/A',
//         local_guardian_occupation: 'N/A',
//         id_card_issue_date: null,
//         id_card_expiry_date: null
//     };

//     // Date format related codes
//     const formattedDateOfBirth = profileData.date_of_birth
//         ? new Date(profileData.date_of_birth).toLocaleDateString('en-US', {
//             year: 'numeric', month: 'long', day: 'numeric'
//         })
//         : 'N/A';

//     const formattedIdCardIssueDate = profileData.id_card_issue_date
//         ? new Date(profileData.id_card_issue_date).toLocaleDateString('en-US', {
//             year: 'numeric', month: 'long', day: 'numeric'
//         })
//         : 'N/A';

//     const formattedIdCardExpiryDate = profileData.id_card_expiry_date
//         ? new Date(profileData.id_card_expiry_date).toLocaleDateString('en-US', {
//             year: 'numeric', month: 'long', day: 'numeric'
//         })
//         : 'N/A';

//     // Confirm owner profile
//     const isProfileOwner = user?.email === profileData?.email;

//     // If there's an error other than 404, show error message
//     if (isError && error.response?.status !== 404) {
//         return (
//             <div className="pt-20 pb-10 text-center min-h-screen">
//                 <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md mx-auto">
//                     <p>Error: {error.message}</p>
//                     <button
//                         onClick={() => window.location.reload()}
//                         className="mt-2 text-teal-600 hover:underline"
//                     >
//                         Try Again
//                     </button>
//                 </div>
//             </div>
//         );
//     }

//     return (
//         <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
//             <Helmet>
//                 <title>Profile of {`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`} | Smart Mentoring System</title>
//             </Helmet>

//             {/* Title */}
//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 text-center bg-teal-50 mb-5 p-2 shadow-md">
//                 Profile of {`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`}
//             </h2>

//             {/* Show warning if using fallback data */}
//             {studentData === null && (
//                 <div className="bg-yellow-50 border-l-4 border-r-4 border-red-500 text-lg text-center p-4 max-w-7xl mx-auto">
//                     <p>
//                         Please{' '}
//                         <NavLink
//                             to="/studentForm"
//                             className="text-blue-500 font-medium hover:underline"
//                         >
//                             update your profile
//                         </NavLink>
//                         . Otherwise, your account will be deleted.
//                     </p>
//                 </div>
//             )}

//             <div className="px-5 max-w-7xl mx-auto">
//                 {/* Profile Header */}
//                 <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
//                     <div className="md:flex">
//                         {/* Profile Image */}
//                         <div className="md:w-1/3 p-6 flex justify-center items-center bg-gradient-to-br from-teal-50 to-indigo-50">
//                             <div className="relative">
//                                 <img
//                                     className="h-48 w-48 rounded-full object-cover border-4 border-white shadow-lg"
//                                     src={profileData.image_url || user.image_url}
//                                     alt={`${displayData(profileData.first_name)} ${displayData(profileData.last_name)}`}
//                                 />
//                                 {profileData.nick_name && (
//                                     <div className="absolute -bottom-2 left-0 right-0 text-center">
//                                         <span
//                                             className="inline-block px-3 py-1 text-sm font-semibold bg-teal-600 text-white rounded-full shadow-md"
//                                             data-tooltip-id="nickname-tooltip"
//                                             data-tooltip-content="This is your preferred nickname"
//                                         >
//                                             {displayData(profileData.nick_name)}
//                                         </span>
//                                         <Tooltip
//                                             id="nickname-tooltip"
//                                             place="bottom"
//                                             effect="solid"
//                                             className="z-50"
//                                             positionStrategy="fixed"
//                                             style={{
//                                                 backgroundColor: '#0d9488',
//                                                 color: 'white',
//                                                 borderRadius: '0.5rem',
//                                                 padding: '0.5rem 1rem',
//                                                 fontSize: '0.875rem',
//                                                 boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                             }}
//                                         />
//                                     </div>
//                                 )}
//                             </div>
//                         </div>

//                         {/* Profile Info */}
//                         <div className="md:w-2/3 p-6 md:p-8">
//                             <div className="flex justify-between items-start">
//                                 <div>
//                                     <h1 className="text-3xl font-bold text-gray-800">
//                                         {displayData(profileData.first_name)} {displayData(profileData.last_name)}
//                                     </h1>
//                                     <p className="text-teal-600 font-medium mt-1">
//                                         {displayData(profileData.student_level)} • {displayData(profileData.department)}
//                                     </p>
//                                 </div>
//                                 <div className="hidden lg:block bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-semibold">
//                                     ID: {displayData(profileData.user_id)}
//                                 </div>
//                             </div>

//                             <div className="mt-6 space-y-2">
//                                 <InfoRow icon={<FaEnvelope />} label="Email" value={profileData.email} />
//                                 <InfoRow icon={<FaPhone />} label="Phone" value={profileData.phone_number} />
//                                 <InfoRow icon={<FaBook />} label="Semester" value={profileData.semester} />
//                             </div>

//                             <div className="mt-4 flex flex-wrap gap-2">
//                                 {/* Student ID */}
//                                 <span className="lg:hidden px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium flex items-center"
//                                     data-tooltip-id="user-id-tooltip"
//                                     data-tooltip-content="Your student id"
//                                 >
//                                     ID: {displayData(profileData.user_id)}
//                                 </span>
//                                 <Tooltip
//                                     id="user-id-tooltip"
//                                     place="bottom"
//                                     effect="solid"
//                                     className="z-50"
//                                     style={{
//                                         backgroundColor: '#718CF8',
//                                         color: 'white',
//                                         borderRadius: '0.5rem',
//                                         padding: '0.5rem 1rem',
//                                         fontSize: '0.875rem',
//                                         boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                     }}
//                                 />

//                                 {/* Valid ID */}
//                                 {profileData.id_card_expiry_date && new Date(profileData.id_card_expiry_date) > new Date() ? (
//                                     <>
//                                         <span
//                                             className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center"
//                                             data-tooltip-id="id-card-tooltip"
//                                             data-tooltip-content={`Valid until ${formattedIdCardExpiryDate}`}
//                                         >
//                                             <FaIdCard className="mr-1" /> Valid ID
//                                         </span>
//                                         <Tooltip
//                                             id="id-card-tooltip"
//                                             place="bottom"
//                                             effect="solid"
//                                             className="z-50"
//                                             style={{
//                                                 backgroundColor: '#13b11a',
//                                                 color: 'white',
//                                                 borderRadius: '0.5rem',
//                                                 padding: '0.5rem 1rem',
//                                                 fontSize: '0.875rem',
//                                                 boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                             }}
//                                         />
//                                     </>
//                                 ) : (
//                                     <>
//                                         <span
//                                             className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center"
//                                             data-tooltip-id="id-card-tooltip"
//                                             data-tooltip-content={profileData.id_card_expiry_date ? `Expired on ${formattedIdCardExpiryDate}` : 'No ID card data'}
//                                         >
//                                             <FaIdCard className="mr-1" /> {profileData.id_card_expiry_date ? 'Expired ID' : 'No ID'}
//                                         </span>
//                                         <Tooltip
//                                             id="id-card-tooltip"
//                                             place="bottom"
//                                             effect="solid"
//                                             className="z-50"
//                                             style={{
//                                                 backgroundColor: '#dc2626',
//                                                 color: 'white',
//                                                 borderRadius: '0.5rem',
//                                                 padding: '0.5rem 1rem',
//                                                 fontSize: '0.875rem',
//                                                 boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                             }}
//                                         />
//                                     </>
//                                 )}

//                                 {/* Blood Group */}
//                                 <span
//                                     className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center"
//                                     data-tooltip-id="blood-group-tooltip"
//                                     data-tooltip-content="Your blood type for emergency situations"
//                                 >
//                                     <FaTint className="mr-1" /> {displayData(profileData.blood_group)}
//                                 </span>
//                                 <Tooltip
//                                     id="blood-group-tooltip"
//                                     place="bottom"
//                                     effect="solid"
//                                     className="z-50"
//                                     style={{
//                                         backgroundColor: '#dc2626',
//                                         color: 'white',
//                                         borderRadius: '0.5rem',
//                                         padding: '0.5rem 1rem',
//                                         fontSize: '0.875rem',
//                                         boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                     }}
//                                 />

//                                 {/* Gender */}
//                                 <span
//                                     className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium flex items-center"
//                                     data-tooltip-id="gender-tooltip"
//                                     data-tooltip-content="Your gender identity"
//                                 >
//                                     <FaVenusMars className="mr-1" /> {displayData(profileData.gender)}
//                                 </span>
//                                 <Tooltip
//                                     id="gender-tooltip"
//                                     place="bottom"
//                                     effect="solid"
//                                     className="z-50"
//                                     style={{
//                                         backgroundColor: '#7e22ce',
//                                         color: 'white',
//                                         borderRadius: '0.5rem',
//                                         padding: '0.5rem 1rem',
//                                         fontSize: '0.875rem',
//                                         boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                     }}
//                                 />

//                                 {/* Mentor Name */}
//                                 {profileData.mentor_name && (
//                                     <>
//                                         <span
//                                             className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center"
//                                             data-tooltip-id="mentor-tooltip"
//                                             data-tooltip-content="Your assigned academic mentor"
//                                         >
//                                             <FaUserTie className="mr-1" /> {displayData(profileData.mentor_name)}
//                                         </span>
//                                         <Tooltip
//                                             id="mentor-tooltip"
//                                             place="bottom"
//                                             effect="solid"
//                                             className="z-50"
//                                             style={{
//                                                 backgroundColor: '#16a34a',
//                                                 color: 'white',
//                                                 borderRadius: '0.5rem',
//                                                 padding: '0.5rem 1rem',
//                                                 fontSize: '0.875rem',
//                                                 boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
//                                             }}
//                                         />
//                                     </>
//                                 )}
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {/* Profile Sections */}
//                 <div className="grid md:grid-cols-2 gap-6">
//                     {/* Personal Info */}
//                     <div className="bg-white rounded-xl shadow-md">
//                         <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
//                             <FaUser className="mr-2" /> Personal Information
//                         </div>
//                         {/* View profile */}
//                         <div className="p-6 space-y-4">
//                             <InfoRow icon={<FaBirthdayCake />} label="Date of Birth" value={formattedDateOfBirth} />
//                             <InfoRow icon={<FaVenusMars />} label="Gender" value={profileData.gender} />
//                             <InfoRow icon={<FaHeart />} label="Marital Status" value={profileData.marital_status} />
//                             <InfoRow icon={<FaPray />} label="Religion" value={profileData.religion} />
//                             <InfoRow icon={<FaGlobe />} label="Nationality" value={profileData.nationality} />
//                             {isProfileOwner && (
//                                 <InfoRow
//                                     icon={<FaEnvelope />}
//                                     label="Social Network"
//                                     value={profileData.social_network_id ? (
//                                         <a
//                                             href={profileData.social_network_id}
//                                             target="_blank"
//                                             rel="noopener noreferrer"
//                                             className="text-teal-700 hover:underline"
//                                         >
//                                             View Profile
//                                         </a>
//                                     ) : 'N/A'}
//                                 />
//                             )}
//                         </div>
//                     </div>

//                     {isProfileOwner && (
//                         <>
//                             {/* Family Info */}
//                             <div className="bg-white rounded-xl shadow-md">
//                                 <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
//                                     <FaUserTie className="mr-2" /> Family Information
//                                 </div>
//                                 <div className="p-6 space-y-4">
//                                     <InfoRow
//                                         icon={<FaUser />}
//                                         label="Father"
//                                         value={<>
//                                             <p>{displayData(profileData.fathers_name)}</p>
//                                             <p className="text-sm text-gray-600">{displayData(profileData.fathers_number)}</p>
//                                             <p className="text-sm text-gray-500">{displayData(profileData.fathers_occupation)}</p>
//                                         </>}
//                                     />
//                                     <InfoRow
//                                         icon={<FaUser />}
//                                         label="Mother"
//                                         value={<>
//                                             <p>{displayData(profileData.mothers_name)}</p>
//                                             <p className="text-sm text-gray-600">{displayData(profileData.mothers_number)}</p>
//                                             <p className="text-sm text-gray-500">{displayData(profileData.mothers_occupation)}</p>
//                                         </>}
//                                     />
//                                     <InfoRow
//                                         icon={<FaUser />}
//                                         label="Local Guardian"
//                                         value={<>
//                                             <p>{displayData(profileData.local_guardian_name)}</p>
//                                             <p className="text-sm text-gray-600">{displayData(profileData.local_guardian_number)}</p>
//                                             <p className="text-sm text-gray-500">{displayData(profileData.local_guardian_occupation)}</p>
//                                         </>}
//                                     />
//                                 </div>
//                             </div>

//                             {/* Address Info */}
//                             <div className="bg-white rounded-xl shadow-md">
//                                 <div className="bg-teal-600 px-6 py-3 text-white font-semibold flex items-center">
//                                     <FaHome className="mr-2" /> Address Information
//                                 </div>
//                                 <div className="p-6 space-y-2">
//                                     <InfoRow icon={<FaHome />} label="Present Address" value={displayData(profileData.present_address)} />
//                                     <InfoRow icon={<FaHome />} label="Permanent Address" value={displayData(profileData.permanent_address)} />
//                                 </div>
//                             </div>

//                             {/* Documents Info */}
//                             <div className="bg-white rounded-xl shadow-md">
//                                 <div className="bg-teal-700 px-6 py-3 text-white font-semibold flex items-center">
//                                     <FaFileAlt className="mr-2" /> Documents
//                                 </div>
//                                 <div className="p-6 space-y-2">
//                                     <InfoRow
//                                         icon={<FaIdCard />}
//                                         label="NID/Birth Certificate"
//                                         value={
//                                             profileData.nid_image_url ? (
//                                                 <a
//                                                     href={profileData.nid_image_url}
//                                                     target="_blank"
//                                                     rel="noopener noreferrer"
//                                                     className="text-teal-600 hover:underline"
//                                                 >
//                                                     View Document
//                                                 </a>
//                                             ) : (
//                                                 <span className="text-gray-500">N/A</span>
//                                             )
//                                         }
//                                     />
//                                     <InfoRow
//                                         icon={<FaCalendarAlt />}
//                                         label="ID Card Issue Date"
//                                         value={formattedIdCardIssueDate}
//                                     />
//                                     <InfoRow
//                                         icon={<FaCalendarAlt />}
//                                         label="ID Card Expiry Date"
//                                         value={formattedIdCardExpiryDate}
//                                     />
//                                 </div>
//                             </div>
//                         </>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default MyProfile;