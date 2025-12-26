const modules = [
    { label: "Dashboard", icon: "📊" },
    { label: "Course Counselling", icon: "🧠" },
    { label: "Meetings", icon: "📆" },
    { label: "Mentor Group", icon: "👥" },
    { label: "Courses Group", icon: "📚" },
    { label: "Announcements", icon: "📰" },
    { label: "Thought Share", icon: "📝" },
    { label: "Open Discussion", icon: "💬" },
    { label: "AI Recommenda-tions System", icon: "🤖" },
];

const SmartMentoringSystem = () => {
    return (
        <div className="min-h-screen flex items-center justify-center bg-white p-6">
            <div className="relative w-[600px] h-[600px] flex items-center justify-center">

                {/* Decorative Ring */}
                <div className="absolute w-[400px] h-[400px] rounded-full border-2 border-gray-500"></div>

                {/* Center Logo / Title */}
                <div className="absolute text-center z-20 text-xl font-bold italic">
                    <h1>
                        Smart Mentoring System
                    </h1>
                    {/* <p>(SMS)</p> */}
                </div>

                {/* Circular Items */}
                {modules.map((module, index) => {
                    const angle = (index / modules.length) * 2 * Math.PI;
                    const x = 220 * Math.cos(angle);
                    const y = 220 * Math.sin(angle);

                    return (
                        <div
                            key={index}
                            className="absolute transition-transform duration-300 hover:scale-110"
                            style={{ transform: `translate(${x}px, ${y}px)` }}
                        >
                            <div className="w-[6.3rem] h-[6.3rem] bg-white drop-shadow rounded-2xl border border-gray-200 flex flex-col items-center justify-center p-2 cursor-pointer">
                                <span className="text-3xl mb-1">{module.icon}</span>
                                <span className="text-xs font-semibold text-center">
                                    {module.label}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default SmartMentoringSystem;