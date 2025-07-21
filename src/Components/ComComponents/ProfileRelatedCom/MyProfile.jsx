import { useQuery } from '@tanstack/react-query';
import { useContext, useState } from 'react';
import { AuthContext } from '../../../Providers/AuthProviders';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import {
    FaEnvelope, FaPhone, FaIdCard, FaBook, FaVenusMars,
    FaBirthdayCake, FaGlobe, FaUser, FaUserTie, FaFileAlt, FaCalendarAlt, FaUniversity,
    FaHome,
    FaAddressBook
} from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from "framer-motion";
import { IoMdClose } from 'react-icons/io';
import { MdBloodtype, MdDriveFileRenameOutline, MdQuickreply, MdVerified } from "react-icons/md";
import { RiShieldUserFill } from "react-icons/ri";
import { PiStudentBold } from "react-icons/pi";

// Helper function to get social network name from URL
const getSocialNetworkName = (url) => {
    if (!url) return 'N/A';
    try {
        const domain = new URL(url.toLowerCase()).hostname;
        const platforms = {
            'facebook': 'Facebook',
            'twitter': 'Twitter',
            'linkedin': 'LinkedIn',
            'instagram': 'Instagram',
            'youtube': 'YouTube',
            'github': 'GitHub',
            'whatsapp': 'WhatsApp',
            'telegram': 'Telegram'
        };
        return Object.entries(platforms).find(([key]) =>
            domain.includes(key)
        )?.[1] || 'Social Profile';
    } catch {
        return 'Social Profile';
    }
};

// Gradient Card Component
const GradientCard = ({ children, className = '' }) => (
    <div className={`bg-gradient-to-br from-blue-50 to-teal-50 rounded-2xl shadow-lg border border-gray-100 overflow-hidden ${className}`}>
        {children}
    </div>
);

// Section Header Component
const SectionHeader = ({ title, icon }) => (
    <div className="px-6 py-2 bg-gradient-to-r from-teal-800 to-teal-600">
        <div className="flex items-center">
            <span className="text-white mr-3">{icon}</span>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
        </div>
    </div>
);

// Info Item Component
const InfoItem = ({ label, value, icon, last = false }) => (
    <div className={`flex items-start p-4 ${!last ? 'border-b border-blue-100' : ''}`}>
        <div className="bg-blue-100 p-2 rounded-full mr-4 flex-shrink-0">
            <span className="text-blue-600">{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-blue-800">{label}</p>
            <p className="mt-1">{value || 'Not specified'}</p>
        </div>
    </div>
);

const MyProfile = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();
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

    if (!user || isLoading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
            </div>
        );
    }

    const profileData = studentData || {};

    const formatDate = (dateString) => {
        if (!dateString) return "Not specified";
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    const isProfileOwner = user?.email === profileData?.email;
    const hasValidID = profileData.id_card_expiry_date && new Date(profileData.id_card_expiry_date) > new Date();

    if (isError && error.response?.status !== 404) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <GradientCard className="max-w-md w-full">
                    <div className="p-6 text-center">
                        <div className="text-red-500 mb-4">
                            <RiShieldUserFill size={48} className="mx-auto" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Profile Error</h3>
                        <p className="text-gray-600 mb-6">{error.message}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-5 py-2 bg-gradient-to-r from-blue-500 to-teal-500 text-white rounded-full hover:shadow-md transition-all"
                        >
                            Try Again
                        </button>
                    </div>
                </GradientCard>
            </div>
        );
    }

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>{`${profileData.first_name || 'Student'} Profile | Academic Portal`}</title>
            </Helmet>

            {/* Profile Header */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 text-center bg-gradient-to-br from-blue-50 to-teal-50 mb-5 p-2 shadow-md">
                Profile of {`${(profileData.first_name)} ${(profileData.last_name)}`}
            </h2>

            <div className="max-w-7xl mx-auto px-4">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    {/* Profile Card */}
                    <div className="lg:col-span-1">
                        <GradientCard>
                            <div className="p-4 flex flex-col items-center">
                                <motion.div
                                    whileHover={{ scale: 1.03 }}
                                    className="relative mb-6 cursor-pointer group"
                                    onClick={() => setShowImageModal(true)}
                                >
                                    <img
                                        className="w-40 h-40 rounded-full object-cover border-4 border-white shadow-xl"
                                        src={profileData.image_url || '/default-avatar.png'}
                                        alt={`${profileData.first_name} ${profileData.last_name}`}
                                    />
                                    <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 flex items-center justify-center">
                                        <span className="opacity-0 group-hover:opacity-100 text-white font-medium transition-opacity duration-300">
                                            View
                                        </span>
                                    </div>
                                </motion.div>

                                <h2 className="text-2xl font-bold text-center">
                                    {profileData.first_name} {profileData.last_name}
                                </h2>
                                <p className="text-teal-600 font-medium mt-1">
                                    {profileData.student_level || 'Student'}
                                </p>
                                <p className="text-sm mt-1">
                                    {profileData.department || 'Department'}
                                </p>

                                <div className="mt-6 w-full">
                                    <div className="flex justify-between items-center py-3 border-t border-blue-100">
                                        <span className="text-sm font-medium text-blue-800">Student ID</span>
                                        <span className="text-sm font-mono">{profileData.user_id}</span>
                                    </div>
                                    {/* <div className="flex justify-between items-center py-3 border-t border-blue-100">
                                        <span className="text-sm font-medium text-blue-800">Status</span>
                                        <span className="flex items-center">
                                            {new Date(profileData.id_card_expiry_date) > new Date() ? (
                                                <>
                                                    <span className="h-2 w-2 rounded-full bg-green-500 mr-2"></span>
                                                    <span className="text-sm font-medium text-green-600">Active</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className="h-2 w-2 rounded-full bg-red-500 mr-2"></span>
                                                    <span className="text-sm font-medium text-red-600">Not Active</span>
                                                </>
                                            )}
                                        </span>
                                    </div> */}
                                    <div className="flex justify-between items-center py-3 border-t border-blue-100">
                                        <span className="text-sm font-medium text-blue-800">Status</span>
                                        <span className="flex items-center">
                                            {hasValidID ? (
                                                <>
                                                    <span className="h-2 w-2 rounded-full bg-green-500 mr-2"></span>
                                                    <span className="text-sm font-medium text-green-600">Active</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className="h-2 w-2 rounded-full bg-red-500 mr-2"></span>
                                                    <span className="text-sm font-medium text-red-600">Not Active</span>
                                                </>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </GradientCard>

                        {/* Quick Stats */}
                        <GradientCard className="mt-6">
                            <SectionHeader title="Quick Stats" icon={<MdQuickreply />} />
                            <div className="p-4">
                                <div className="space-y-4">
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <MdDriveFileRenameOutline className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Nick Name</p>
                                            <p>{profileData.nick_name || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <MdBloodtype className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Blood Group</p>
                                            <p>{profileData.blood_group || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaBook className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Semester</p>
                                            <p>{profileData.semester || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaUserTie className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Mentor</p>
                                            <p>{profileData.mentor_name || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaPhone className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Father's Number</p>
                                            <p>{profileData.fathers_number || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaPhone className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Mother's Number</p>
                                            <p>{profileData.mothers_number || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaPhone className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Local Guardian Number</p>
                                            <p>{profileData.local_guardian_number || "Not specified"}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </GradientCard>
                    </div>

                    {/* Main Content */}
                    <div className="lg:col-span-3 space-y-6">
                        {/* Personal Information */}
                        <GradientCard>
                            <SectionHeader title="Personal Information" icon={<FaUser />} />
                            <div className="grid grid-cols-1 md:grid-cols-2">
                                <div>
                                    <InfoItem
                                        label="Full Name"
                                        value={`${profileData.first_name || ''} ${profileData.last_name || ''}`.trim() || "Not specified"}
                                        icon={<FaUser size={14} />}
                                    />
                                    <InfoItem
                                        label="Date of Birth"
                                        value={formatDate(profileData.date_of_birth)}
                                        icon={<FaBirthdayCake size={14} />}
                                    />
                                    <InfoItem
                                        label="Gender"
                                        value={profileData.gender}
                                        icon={<FaVenusMars size={14} />}
                                    />
                                    <InfoItem
                                        label="Religion"
                                        value={profileData.religion}
                                        icon={<FaGlobe size={14} />}
                                    />
                                    <InfoItem
                                        label="Blood Group"
                                        value={profileData.blood_group}
                                        icon={<MdBloodtype size={14} />}
                                        last={true}
                                    />
                                </div>
                                <div>
                                    <InfoItem
                                        label="Email"
                                        value={profileData.email}
                                        icon={<FaEnvelope size={14} />}
                                    />
                                    <InfoItem
                                        label="Phone"
                                        value={profileData.phone_number}
                                        icon={<FaPhone size={14} />}
                                    />
                                    <InfoItem
                                        label="Marital Status"
                                        value={profileData.marital_status}
                                        icon={<FaGlobe size={14} />}
                                    />
                                    <InfoItem
                                        label="Nationality"
                                        value={profileData.nationality}
                                        icon={<FaGlobe size={14} />}
                                    />
                                    {isProfileOwner && (
                                        <InfoItem
                                            icon={<FaEnvelope size={14} />}
                                            label="Social Network"
                                            value={profileData.social_network_id ? (
                                                <a
                                                    href={profileData.social_network_id}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    {getSocialNetworkName(profileData.social_network_id)}
                                                </a>
                                            ) : 'N/A'}
                                            last={true}
                                        />
                                    )}
                                </div>
                            </div>
                        </GradientCard>

                        {/* Academic Information */}
                        <GradientCard>
                            <SectionHeader title="Academic Information" icon={<FaBook />} />
                            <div className="grid grid-cols-1 md:grid-cols-2">
                                <div>
                                    <InfoItem
                                        label="Department"
                                        value={profileData.department}
                                        icon={<FaUniversity size={14} />}
                                    />
                                    <InfoItem
                                        label="Semester"
                                        value={profileData.semester}
                                        icon={<FaBook size={14} />}
                                    />
                                    <InfoItem
                                        label="Mentor ID"
                                        value={profileData.mentor_id}
                                        icon={<FaUserTie size={14} />}
                                        last={true}
                                    />
                                </div>
                                <div>
                                    <InfoItem
                                        label="Student Level"
                                        value={profileData.student_level}
                                        icon={<PiStudentBold size={14} />}
                                    />
                                    <InfoItem
                                        label="Mentor"
                                        value={profileData.mentor_name}
                                        icon={<FaUserTie size={14} />}
                                    />
                                    <InfoItem
                                        label="Mentor Email"
                                        value={profileData.mentor_email}
                                        icon={<FaUserTie size={14} />}
                                        last={true}
                                    />
                                </div>
                            </div>
                        </GradientCard>

                        {/* Family Information */}
                        {isProfileOwner && (
                            <GradientCard>
                                <SectionHeader title="Family Information" icon={<FaUserTie />} />
                                <div className="grid grid-cols-1 md:grid-cols-3">
                                    <div>
                                        <div className="px-4 py-3">
                                            <h4 className="text-md font-semibold text-blue-800 mb-2">Father's Details</h4>
                                        </div>
                                        <InfoItem
                                            label="Name"
                                            value={profileData.fathers_name}
                                            icon={<FaUser size={12} />}
                                        />
                                        <InfoItem
                                            label="Contact"
                                            value={profileData.fathers_number}
                                            icon={<FaPhone size={12} />}
                                        />
                                        <InfoItem
                                            label="Occupation"
                                            value={profileData.fathers_occupation}
                                            icon={<FaUserTie size={12} />}
                                        />
                                    </div>
                                    <div>
                                        <div className="px-4 py-3">
                                            <h4 className="text-md font-semibold text-blue-800 mb-2">Mother's Details</h4>
                                        </div>
                                        <InfoItem
                                            label="Name"
                                            value={profileData.mothers_name}
                                            icon={<FaUser size={12} />}
                                        />
                                        <InfoItem
                                            label="Contact"
                                            value={profileData.mothers_number}
                                            icon={<FaPhone size={12} />}
                                        />
                                        <InfoItem
                                            label="Occupation"
                                            value={profileData.mothers_occupation}
                                            icon={<FaUserTie size={12} />}
                                            last={true}
                                        />
                                    </div>
                                    <div>
                                        <div className="px-4 py-3">
                                            <h4 className="text-md font-semibold text-blue-800 mb-2">Local Guardian Details</h4>
                                        </div>
                                        <InfoItem
                                            label="Name"
                                            value={profileData.local_guardian_name}
                                            icon={<FaUser size={12} />}
                                        />
                                        <InfoItem
                                            label="Contact"
                                            value={profileData.local_guardian_number}
                                            icon={<FaPhone size={12} />}
                                        />
                                        <InfoItem
                                            label="Occupation"
                                            value={profileData.local_guardian_occupation}
                                            icon={<FaUserTie size={12} />}
                                            last={true}
                                        />
                                    </div>
                                </div>
                            </GradientCard>
                        )}

                        {/* Address Information */}
                        {isProfileOwner && (
                            <GradientCard>
                                <SectionHeader title="Address Information" icon={<FaAddressBook />} />
                                <div>
                                    <InfoItem
                                        label="Present Address"
                                        value={profileData.present_address}
                                        icon={<FaHome size={12} />}
                                    />
                                    <InfoItem
                                        label="Permanent Address"
                                        value={profileData.permanent_address}
                                        icon={<FaHome size={12} />}
                                    />
                                </div>
                            </GradientCard>
                        )}

                        {/* Documents */}
                        {isProfileOwner && (
                            <GradientCard>
                                <SectionHeader title="Documents" icon={<FaFileAlt />} />
                                <div className="grid grid-cols-1 md:grid-cols-2">
                                    <div>
                                        <InfoItem
                                            label="ID Issue Date"
                                            value={formatDate(profileData.id_card_issue_date)}
                                            icon={<FaCalendarAlt size={14} />}
                                        />
                                        <InfoItem
                                            label="ID Card Status"
                                            value={
                                                hasValidID ? (
                                                    <span className="text-green-600 flex items-center">
                                                        <MdVerified className="mr-1" /> Valid until {formatDate(profileData.id_card_expiry_date)}
                                                    </span>
                                                ) : (
                                                    <span className="text-red-500">
                                                        {profileData.id_card_expiry_date ? `Expired on ${formatDate(profileData.id_card_expiry_date)}` : 'No ID card'}
                                                    </span>
                                                )
                                            }
                                            icon={<FaIdCard size={14} />}
                                            last={true}
                                        />
                                    </div>
                                    <div>
                                        <InfoItem
                                            label="NID/Birth Certificate"
                                            value={
                                                profileData.nid_image_url ? (
                                                    <a
                                                        href={profileData.nid_image_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-blue-600 hover:underline flex items-center"
                                                    >
                                                        View Document
                                                    </a>
                                                ) : 'Not available'
                                            }
                                            icon={<FaFileAlt size={14} />}
                                        />
                                    </div>
                                </div>
                            </GradientCard>
                        )}
                    </div>
                </div>
            </div>

            {/* Image Modal */}
            <AnimatePresence>
                {showImageModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowImageModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="relative bg-gradient-to-br from-blue-50 to-teal-50 rounded-xl max-w-md w-full overflow-hidden shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setShowImageModal(false)}
                                className="absolute top-0 right-0 bg-gray-100 hover:bg-red-100 p-1.5 rounded-full transition-colors z-10"
                            >
                                <IoMdClose size={20} />
                            </button>
                            <div className="p-5">
                                <img
                                    className="w-full h-auto max-h-[40vh] object-contain rounded"
                                    src={profileData.image_url || '/default-avatar.png'}
                                    alt={`${profileData.first_name} ${profileData.last_name}`}
                                />
                            </div>
                            <div className="bg-gradient-to-r from-teal-900 to-teal-700 text-white px-6 py-2">
                                <h3 className="font-bold">{profileData.first_name} {profileData.last_name}</h3>
                                <p>{profileData.user_id}</p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default MyProfile;