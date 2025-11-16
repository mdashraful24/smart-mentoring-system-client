import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAuth from '../../../Hooks/useAuth';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import Marquee from 'react-fast-marquee';

const NewsMarquee = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();

    // Fetch announcements
    const { data: announcementsData, isLoading, isError, error } = useQuery({
        queryKey: ['announcements'],
        queryFn: async () => {
            try {
                const response = await axiosSecure.get('/announcements');
                return response.data || [];
            } catch (err) {
                throw new Error('Failed to fetch announcements');
            }
        },
        staleTime: 3 * 60 * 1000,
        retry: 2,
    });

    const filteredAnnouncements = Array.isArray(announcementsData)
        ? announcementsData.filter(ann => ann.announcer_department === user?.department)
        : [];

    const announcementIds = filteredAnnouncements.map(ann => ann.id).filter(id => id);

    // Fetch read announcements
    const { data: readStatusData } = useQuery({
        queryKey: ['announcements-read-status', user?.user_id, announcementIds.join(',')],
        queryFn: async () => {
            if (!user?.user_id || announcementIds.length === 0) {
                return {};
            }
            try {
                const response = await axiosSecure.get(
                    `/announcements/read-status/${user.user_id}?announcement_ids=${announcementIds.join(',')}`
                );
                return response.data || {};
            } catch (err) {
                console.error('Failed to fetch read status:', err);
                return {};
            }
        },
        enabled: !!user?.user_id && announcementIds.length > 0,
        staleTime: 2 * 60 * 1000,
        retry: 1,
    });

    const handleAnnouncementClick = (announcementId) => {
        navigate(`/dashboard/announcements-details/${announcementId}`);
    };

    if (isLoading) {
        return (
            <div className="w-full py-2 text-lg text-center text-blue-600 font-medium">
                Loading announcements...
            </div>
        );
    }

    if (isError) {
        return (
            <div className="w-full py-2 text-lg text-center text-red-600 font-medium">
                {error.message || 'Failed to load announcements'}
            </div>
        );
    }

    if (!filteredAnnouncements || filteredAnnouncements.length === 0) {
        return (
            <div className="w-full py-2 text-lg text-center font-medium">
                No announcements available for your department
            </div>
        );
    }

    return (
        <Marquee speed={75} gradient={true} gradientWidth={20} pauseOnHover>
            <div className='py-2'>
                <span>•</span>
                {filteredAnnouncements.map((announcement, index) => {
                    // Check if announcement is new (user hasn't read it yet)
                    const isNewAnnouncement = user &&
                        announcement.announcer_id !== user.user_id &&
                        (!readStatusData || !readStatusData[announcement.id]);

                    return (
                        <span key={announcement.id || index} className="relative inline-block">
                            <span
                                onClick={() => handleAnnouncementClick(announcement.id)}
                                className={`mx-5 cursor-pointer relative inline-flex items-center gap-2
                                    ${announcement.priority === 'urgent' ? 'text-red-600' :
                                        announcement.priority === 'high' ? 'text-blue-600' :
                                            'text-green-700'
                                    }`}
                            >
                                <span className='text-lg font-semibold hover:underline'>{announcement.announcement_title}</span>
                                {isNewAnnouncement && (
                                    <span className="px-1 py-0.5 -mt-5 text-[0.6rem] font-bold text-white bg-teal-800 rounded-full">NEW</span>
                                )}
                                {/* {announcement.created_at && (
                                    <span className="text-xs text-black font-medium ml-2">
                                        ({new Date(announcement.created_at).toLocaleDateString()})
                                    </span>
                                )} */}
                            </span>
                            {index < filteredAnnouncements.length - 1 && (
                                <span>•</span>
                            )}
                        </span>
                    );
                })}
            </div>
        </Marquee>
    );
};

export default NewsMarquee;








// // 🔴 Reserve Code
// import { useNavigate } from 'react-router-dom';
// import { useQuery } from '@tanstack/react-query';
// import useAuth from '../../../Hooks/useAuth';
// import useAxiosSecure from '../../../Hooks/useAxiosSecure';
// import Marquee from 'react-fast-marquee';

// const NewsMarquee = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();
//     const navigate = useNavigate();

//     const { data, isLoading, isError, error } = useQuery({
//         queryKey: ['announcements'],
//         queryFn: async () => {
//             try {
//                 const response = await axiosSecure.get('/announcements');
//                 return response.data || [];
//             } catch (err) {
//                 throw new Error('Failed to fetch announcements');
//             }
//         },
//         staleTime: 5 * 60 * 1000,
//         retry: 2,
//         refetchInterval: 1000,
//     });

//     // Filter announcements based on user's department matching announcer_department
//     const announcements = Array.isArray(data)
//         ? data.filter(ann => ann.announcer_department === user?.department)
//         : [];

//     const handleAnnouncementClick = (announcementId) => {
//         navigate(`/dashboard/announcements/${announcementId}`);
//     };

//     if (isLoading) {
//         return (
//             <div className="w-full py-2 text-lg text-center text-blue-600 font-medium">
//                 Loading announcements...
//             </div>
//         );
//     }

//     if (isError) {
//         return (
//             <div className="w-full py-2 text-lg text-center text-red-600 font-medium">
//                 {error.message || 'Failed to load announcements'}
//             </div>
//         );
//     }

//     if (!announcements || announcements.length === 0) {
//         return (
//             <div className="w-full py-2 text-lg text-center font-medium">
//                 No announcements available for your department
//             </div>
//         );
//     }

//     return (
//         <Marquee speed={80} gradient={true} gradientWidth={20} pauseOnHover>
//             <div className='py-2'>
//                 <span>•</span>
//                 {announcements.map((announcement, index) => {
//                     // Check if announcement is new (user hasn't read it yet)
//                     const isNewAnnouncement = user && announcement.announcer_id !== user.user_id &&
//                         (!announcement.read_by ||
//                             !announcement.read_by.includes(user.user_id?.toString()));

//                     return (
//                         <span key={announcement.id || index} className="relative inline-block">
//                             <span
//                                 onClick={() => handleAnnouncementClick(announcement.id)}
//                                 className={`mx-5 cursor-pointer relative inline-flex items-center gap-2
//                                     ${announcement.priority === 'urgent' ? 'text-red-600' :
//                                         announcement.priority === 'high' ? 'text-blue-600' :
//                                             'text-green-700'
//                                     }`}
//                             >
//                                 <span className='text-lg font-semibold hover:underline'>{announcement.announcement_title}</span>
//                                 {isNewAnnouncement && (
//                                     <span className="px-1 py-0.5 -mt-5 text-[0.6rem] font-bold text-white bg-teal-800 rounded-full">NEW</span>
//                                 )}
//                                 {/* {announcement.created_at && (
//                                     <span className="text-xs text-black font-medium ml-2">
//                                         ({new Date(announcement.created_at).toLocaleDateString()})
//                                     </span>
//                                 )} */}
//                             </span>
//                             {index < announcements.length - 1 && (
//                                 <span>•</span>
//                             )}
//                         </span>
//                     );
//                 })}
//             </div>
//         </Marquee>
//     );
// };

// export default NewsMarquee;
