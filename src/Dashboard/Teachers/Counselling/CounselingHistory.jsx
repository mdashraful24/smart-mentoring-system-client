import { useEffect, useState } from "react";

export default function CounselingHistory() {
  const [histories, setHistories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistories = async () => {
      try {
        const res = await fetch("/counseling-history");
        const data = await res.json();
        setHistories(data);
      } catch (error) {
        console.error("Failed to fetch counseling histories:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistories();
  }, []);

  if (loading) {
    return <div className="text-center py-10 text-gray-500">Loading...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6 text-center">Counseling History</h1>
      <div className="space-y-4">
        {histories.map((history) => (
          <div
            key={history.id}
            className="border rounded-xl p-4 hover:shadow-md transition bg-white"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <p className="text-sm text-gray-500">Name</p>
                <p className="text-base font-medium">{history.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Student ID</p>
                <p className="text-base font-medium">{history.student_id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="text-base font-medium">{history.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Title</p>
                <p className="text-base font-medium">{history.title}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-gray-500">Reason</p>
                <p className="text-base font-normal text-gray-700">{history.reason}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
