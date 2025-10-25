import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import useAuth from '../../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../../Hooks/useAxiosSecure';
import { motion, AnimatePresence } from "framer-motion";
import { FaEnvelope, FaPhone, FaUniversity } from 'react-icons/fa';
import { RiShieldUserFill } from "react-icons/ri";
import { PiStudentBold } from "react-icons/pi";
import { BookText } from 'lucide-react';

const GradientCard = ({ children, className = '' }) => (
    <div className={`bg-gradient-to-br from-blue-50 to-teal-50 rounded-lg customized-shadow overflow-hidden ${className}`}>
        {children}
    </div>
);

const SectionHeader = ({ title, icon }) => (
    <div className="px-4 py-2 bg-gradient-to-b from-teal-900 to-gray-950">
        <div className="flex items-center">
            <span className="text-white mr-3">{icon}</span>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
        </div>
    </div>
);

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

const TeachersProfile = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [showImageModal, setShowImageModal] = useState(false);

    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }, []);

    const {
        data: teacherData,
        isLoading,
        isError,
        error
    } = useQuery({
        queryKey: ['teacher', user?.email],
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

    const profileData = teacherData || {};
    const hasValidID = new Date(profileData.id_card_issue_date);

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
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 text-center bg-gradient-to-br from-blue-50 to-teal-50 mb-5 p-1 shadow-md">
                Teacher Profile
            </h2>

            <div className="max-w-4xl mx-auto px-3">
                <div className="grid grid-cols-1 gap-8">
                    <div>
                        <GradientCard>
                            <div className="p-4 flex flex-col items-center">
                                <motion.div
                                    whileHover={{ scale: 1.03 }}
                                    className="relative mb-6 cursor-pointer group"
                                    onClick={() => setShowImageModal(true)}
                                >
                                    <img
                                        className="w-52 h-52 rounded-full object-cover border-4 border-white customized-shadow"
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
                                <p className="text-blue-800 font-medium text-center my-1 capitalize">
                                    {profileData.designation || 'Teacher'}
                                </p>
                                <p className="font-medium text-center capitalize">
                                    {profileData.department || 'N/A'}
                                </p>

                                <div className="mt-6 w-full">
                                    <div className="flex justify-between items-center py-3 border-t border-blue-100">
                                        <span className="text-sm font-medium text-blue-800">Teacher ID</span>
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
                    </div>

                    <div className="space-y-6">
                        <GradientCard>
                            <SectionHeader title="Others Information" icon={<BookText />} />
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                                <InfoItem
                                    label="Full Name"
                                    value={`${profileData.first_name || ''} ${profileData.last_name || ''}`.trim() || "Not specified"}
                                    icon={<FaEnvelope size={14} />}
                                />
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
                                <div className='capitalize'>
                                    <InfoItem
                                        label="Professional Role"
                                        value={profileData.role}
                                        icon={<PiStudentBold size={14} />}
                                        last={true}
                                    />
                                </div>
                                <InfoItem
                                    label="Designation"
                                    value={profileData.designation}
                                    icon={<PiStudentBold size={14} />}
                                    last={true}
                                />
                                <InfoItem
                                    label="Department"
                                    value={profileData.department}
                                    icon={<FaUniversity size={14} />}
                                    last={true}
                                />
                            </div>
                        </GradientCard>
                    </div>
                </div>
            </div>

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
                                loading="lazy"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${profileData.first_name}+${profileData.last_name}&background=0D8ABC&color=fff`;
                                }}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TeachersProfile;