import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import useAuth from '../../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../../Hooks/useAxiosSecure';
import { motion, AnimatePresence } from "framer-motion";
import { FaEnvelope, FaPhone, FaIdCard, FaBook, FaVenusMars, FaBirthdayCake, FaGlobe, FaUser, FaUserTie, FaFileAlt, FaCalendarAlt, FaUniversity, FaHome, FaAddressBook } from 'react-icons/fa';
import { MdBloodtype, MdDriveFileRenameOutline, MdQuickreply, MdVerified } from "react-icons/md";
import { RiShieldUserFill } from "react-icons/ri";
import { PiStudentBold } from "react-icons/pi";
import avatar from "../../../../../assets/Users/default-avatar.jpg"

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
    <div className={`bg-gradient-to-br from-blue-50 to-teal-50 rounded-lg shadow-lg border overflow-hidden ${className}`}>
        {children}
    </div>
);

// Section Header Component
const SectionHeader = ({ title, icon }) => (
    <div className="px-5 py-2 bg-gradient-to-b from-teal-900 to-gray-950">
        <div className="flex items-center">
            <span className="text-white mr-3">{icon}</span>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
        </div>
    </div>
);

// Info Item Component
const InfoItem = ({ label, value, icon, last = false }) => (
    <div className={`flex items-start px-4 py-3.5 ${!last ? 'lg:border-b lg:border-blue-100' : ''}`}>
        <div className="bg-blue-100 p-2 rounded-full mr-4 flex-shrink-0">
            <span className="text-blue-600">{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-blue-800">{label}</p>
            <p className="text-[15px] mt-1">{value || 'Not specified'}</p>
        </div>
    </div>
);

const StudentProfile = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [showImageModal, setShowImageModal] = useState(false);
    const [showDocumentModal, setShowDocumentModal] = useState(false);
    const [currentDocument, setCurrentDocument] = useState(null);

    // Move scroll to top to useEffect
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }, []);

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

    const handleDocumentClick = (documentData) => {
        setCurrentDocument(documentData);
        setShowDocumentModal(true);
    };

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

    // Get image source based on image_data and image_mimetype
    const getImageSrc = () => {
        if (profileData.image_data && profileData.image_mimetype) {
            return `data:${profileData.image_mimetype};base64,${profileData.image_data}`;
        }
        return `https://ui-avatars.com/api/?name=${profileData.first_name}+${profileData.last_name}&background=0D8ABC&color=fff`;
    };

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
        <div className='pt-16 pb-8 min-h-screen'>
            {/* Profile Header */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 text-center bg-gradient-to-br from-blue-50 to-teal-50 mb-5 p-1 shadow-md">
                Student Profile
            </h2>

            <div className="max-w-7xl mx-auto px-3 lg:px-0">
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
                                        className="w-40 h-40 rounded-full object-cover border-4 border-white customized-shadow"
                                        src={getImageSrc()}
                                        alt={`${profileData.first_name} ${profileData.last_name}`}
                                        loading="lazy"
                                        onError={(e) => {
                                            e.target.src = `https://ui-avatars.com/api/?name=${profileData.first_name}+${profileData.last_name}&background=0D8ABC&color=fff`;
                                        }}
                                    />
                                    <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                                        <span className="opacity-0 group-hover:opacity-100 text-white font-medium transition-opacity duration-300">
                                            View
                                        </span>
                                    </div>
                                </motion.div>

                                <h2 className="text-xl md:text-2xl font-bold text-center">
                                    {profileData.first_name} {profileData.last_name}
                                </h2>
                                <p className="text-teal-700 font-medium mt-1">
                                    {profileData.student_level || 'Student'}
                                </p>
                                <p className="text-sm text-center mt-1">
                                    {profileData.department || 'Department'}
                                </p>

                                <div className="mt-6 w-full">
                                    <div className="flex justify-between items-center py-3 border-t border-blue-100">
                                        <span className="text-sm font-medium text-blue-800">Student ID</span>
                                        <span className="text-sm font-mono">{profileData.user_id}</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-3 border-t border-blue-100">
                                        <span className="text-sm font-medium text-blue-800">Status</span>
                                        <span className="flex items-center">
                                            {hasValidID ? (
                                                <>
                                                    <span className="h-2 w-2 rounded-full bg-green-600 mr-2"></span>
                                                    <span className="text-sm font-semibold text-green-600">Active</span>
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
                                <div className="grid md:grid-cols-3 lg:grid-cols-1 gap-4">
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <MdDriveFileRenameOutline className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Nick Name</p>
                                            <p className='text-[15px]'>{profileData.nick_name || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <MdBloodtype className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Blood Group</p>
                                            <p className='text-[15px]'>{profileData.blood_group || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaBook className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Semester</p>
                                            <p>{profileData.semester || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaPhone className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Father's Number</p>
                                            <p className='text-[15px]'>{profileData.fathers_number || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaPhone className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Mother's Number</p>
                                            <p className='text-[15px]'>{profileData.mothers_number || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaPhone className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Local Guardian Number</p>
                                            <p className='text-[15px]'>{profileData.local_guardian_number || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="hidden lg:hidden md:flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaUserTie className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Mentor Name</p>
                                            <p>{profileData.mentor_name || "Not specified"}</p>
                                        </div>
                                    </div>
                                    <div className="hidden lg:hidden md:flex items-center">
                                        <div className="bg-blue-100 p-2 rounded-full mr-3">
                                            <FaUserTie className="text-blue-600" size={14} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800 mb-1">Mentor Phone</p>
                                            <p>{profileData.mentor_phone || "Not specified"}</p>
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
                            <div className="grid grid-cols-1 md:grid-cols-3">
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
                                        label="Blood Group"
                                        value={profileData.blood_group}
                                        icon={<MdBloodtype size={14} />}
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
                                                    className="text-blue-600 font-medium hover:underline"
                                                >
                                                    {getSocialNetworkName(profileData.social_network_id)}
                                                </a>
                                            ) : 'N/A'}
                                            last={true}
                                        />
                                    )}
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
                                </div>
                                <div>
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
                                        label="Nationality"
                                        value={profileData.nationality}
                                        icon={<FaGlobe size={14} />}
                                    />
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
                                        label="Mentor Phone"
                                        value={profileData.mentor_phone}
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
                                        <div className="px-4 pt-3">
                                            <h4 className="text-md font-bold text-blue-800 mb-2">Father's Details</h4>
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
                                            last={true}
                                        />
                                    </div>
                                    <div>
                                        <div className="px-4 pt-3">
                                            <h4 className="text-md font-bold text-blue-800 mb-2">Mother's Details</h4>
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
                                        <div className="px-4 pt-3">
                                            <h4 className="text-md font-bold text-blue-800 mb-2">Local Guardian Details</h4>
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
                                        last={true}
                                    />
                                </div>
                            </GradientCard>
                        )}

                        {/* Documents */}
                        {isProfileOwner && (
                            <GradientCard>
                                <SectionHeader title="Documents" icon={<FaFileAlt />} />
                                <div className="grid grid-cols-1 md:grid-cols-3">
                                    <InfoItem
                                        label="NID/Birth Certificate"
                                        value={
                                            profileData?.nid_image_data ? (
                                                <button
                                                    onClick={() => handleDocumentClick({
                                                        data: profileData?.nid_image_data,
                                                        mimetype: profileData?.nid_image_mimetype,
                                                        title: "NID/Birth Certificate"
                                                    })}
                                                    className="text-blue-600 font-medium hover:underline flex items-center"
                                                >
                                                    View Document
                                                </button>
                                            ) : (
                                                "Not available"
                                            )
                                        }
                                        icon={<FaFileAlt size={14} />}
                                    />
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
                        className="fixed inset-0 bg-black bg-opacity-90 flex flex-col items-center justify-center z-50 p-4"
                        onClick={() => setShowImageModal(false)}
                    >
                        <div className="mb-2 max-w-lg mx-auto">
                            <img
                                className="w-full object-contain rounded"
                                src={getImageSrc()}
                                alt={`${profileData.first_name} ${profileData.last_name}`}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Document Modal */}
            <AnimatePresence>
                {showDocumentModal && currentDocument && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black bg-opacity-90 flex flex-col items-center justify-center z-50 p-4"
                        onClick={() => setShowDocumentModal(false)}
                    >
                        <div className="flex justify-center max-w-xl mx-auto">
                            {currentDocument.data ? (
                                <img
                                    className="w-full max-h-[40vh] object-contain"
                                    src={`data:${currentDocument.mimetype};base64,${currentDocument.data}`}
                                    alt={currentDocument.title}
                                />
                            ) : (
                                <p className="py-10 text-center">Document not available</p>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default StudentProfile;