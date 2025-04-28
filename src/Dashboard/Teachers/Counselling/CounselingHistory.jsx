// import { useEffect, useState } from "react";

// export default function CounselingHistory() {
//   const [histories, setHistories] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const fetchHistories = async () => {
//       try {
//         const res = await fetch("http://localhost:3000/counseling-history");
//         const data = await res.json();
//         setHistories(data);
//       } catch (error) {
//         console.error("Failed to fetch counseling histories:", error);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchHistories();
//   }, []);

//   if (loading) {
//     return <div className="text-center py-10 text-gray-500">Loading...</div>;
//   }

//   return (
//     <div className="max-w-6xl mx-auto px-4 py-8">
//       <h1 className="text-2xl font-semibold mb-6 text-center">Counseling History</h1>
//       <div className="space-y-4">
//         {histories.map((history) => (
//           <div
//             key={history.id}
//             className="border rounded-xl p-4 hover:shadow-md transition bg-white"
//           >
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
//               <div>
//                 <p className="text-sm text-gray-500">Name</p>
//                 <p className="text-base font-medium">{history.student_name}</p>
//               </div>
//               <div>
//                 <p className="text-sm text-gray-500">Student ID</p>
//                 <p className="text-base font-medium">{history.student_user_id}</p>
//               </div>
//               <div>
//                 <p className="text-sm text-gray-500">Email</p>
//                 <p className="text-base font-medium">{history.student_email}</p>
//               </div>
//               <div>
//                 <p className="text-sm text-gray-500">Title</p>
//                 <p className="text-base font-medium">{history.title}</p>
//               </div>
//               <div className="md:col-span-2">
//                 <p className="text-sm text-gray-500">Reason</p>
//                 <p className="text-base font-normal text-gray-700">{history.reason}</p>
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }


import { useState, useEffect, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { AuthContext } from "../../../Providers/AuthProviders";

const CounselingHistory = () => {
  const { user } = useContext(AuthContext);
  const axiosSecure = useAxiosSecure();
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Debounce Effect
  useEffect(() => {
    if (searchText) {
      setIsTyping(true);
    }

    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
      setIsTyping(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchText]);

  const { data: histories = [], isLoading, isError } = useQuery({
    queryKey: ['counselingHistory', debouncedSearch, user?.email],
    queryFn: async () => {
      const res = await axiosSecure.get(`/counseling-history/${user.email}?search=${debouncedSearch}`);
      return res.data;
    },
    enabled: !!user?.email
  });


  const handleSearchChange = (e) => {
    setSearchText(e.target.value);
  };

  const handleSearchSubmit = () => {
    setDebouncedSearch(searchText);
  };

  if (isError) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-red-500">Failed to load counseling history. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="pt-16 pb-8 min-h-screen">
      <Helmet>
        <title>Counseling History | Smart Mentoring System</title>
      </Helmet>

      {/* Title */}
      <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-10 text-center bg-teal-50 p-3 shadow-md">
        Counseling History
      </h2>

      {/* Search Bar */}
      {/* Premium Search Bar */}
      <div className="flex justify-end items-center mb-3 px-5">
        <div className="relative w-full max-w-sm group">
          {/* Floating label */}
          <label
            htmlFor="premium-search"
            className={`absolute left-5 transition-all duration-200 pointer-events-none ${isFocused || searchText
              ? '-top-7 text-base text-teal-600'
              : 'top-1/2 -translate-y-1/2 text-gray-500'
              }`}
          >
            Search name, id or semesters...
          </label>

          {/* Search container with proper rounded borders */}
          <div className="flex shadow-sm border border-teal-500 rounded-l-3xl rounded-r-3xl overflow-hidden">
            <input
              id="premium-search"
              type="text"
              value={searchText}
              onChange={handleSearchChange}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              className="flex-grow px-5 py-3 focus:outline-none transition-all duration-200"
            />
            <button
              onClick={handleSearchSubmit}
              className="px-6 bg-teal-600 hover:bg-teal-700 transition-colors duration-200 flex items-center justify-center"
            >
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="w-full mx-auto overflow-x-auto px-5">
        <table className="w-full text-sm text-left text-gray-700 border border-gray-200">
          <thead className="bg-teal-600 text-white">
            <tr>
              <th className="px-4 py-3 border">Student Id</th>
              <th className="px-4 py-3 border">Student Name</th>
              <th className="px-4 py-3 border">Email</th>
              <th className="px-4 py-3 border">Phone</th>
              <th className="px-4 py-3 border">Department</th>
              <th className="px-4 py-3 border">Semester</th>
              <th className="px-4 py-3 border">Reason</th>
              <th className="px-4 py-3 border">Session</th>
              <th className="px-4 py-3 border">Details</th>
              <th className="px-4 py-3 border">Date</th>
              <th className="px-4 py-3 border">Time</th>
              {/* <th className="px-4 py-3 border">Mentor</th> */}
              {/* <th className="px-4 py-3 border">Status</th> */}
            </tr>
          </thead>
          <tbody>
            {(isLoading || isTyping) ? (
              <tr>
                <td colSpan="13" className="text-center py-8">
                  <div className="flex justify-center items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-700"></div>
                    <span className="ml-3 text-gray-600">Searching...</span>
                  </div>
                </td>
              </tr>
            ) : histories.length > 0 ? (
              histories.map((history) => (
                <tr key={history.id} className="bg-white hover:bg-teal-50 hover:font-semibold">
                  <td className="px-4 py-3 border">{history.student_user_id}</td>
                  <td className="px-4 py-3 border">{history.student_name}</td>
                  <td className="px-4 py-3 border">{history.student_email}</td>
                  <td className="px-4 py-3 border">{history.student_phone}</td>
                  <td className="px-4 py-3 border">{history.student_department}</td>
                  <td className="px-4 py-3 border">{history.semester}</td>
                  <td className="px-4 py-3 border">{history.reason}</td>
                  <td className="px-4 py-3 border">{history.counselling_title}</td>
                  <td className="px-4 py-3 border">{history.counselling_details}</td>
                  <td className="px-4 py-3 border">
                    {new Date(history.request_date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 border">
                    {new Date(history.request_date).toLocaleTimeString()}
                  </td>
                  {/* <td className="px-4 py-3 border">{history.mentor_name}</td>
                  <td className="px-4 py-3 border capitalize text-center">
                    <span
                      className={`px-2 py-1 rounded-full
                        ${history.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : ''}
                        ${history.status === 'approve' ? 'bg-green-100 text-green-800' : ''}
                      `}
                    >
                      {history.status}
                    </span>
                  </td> */}

                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="13" className="text-center py-8 text-gray-500">
                  No counseling history found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CounselingHistory;
