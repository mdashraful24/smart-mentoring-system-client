import CountUp from "react-countup";

const StatCard = ({ title, value, icon, isVisible }) => {
    return (
        <div className="rounded-xl shadow-sm overflow-hidden bg-gradient-to-br from-teal-900 to-gray-950">
            <div className="p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="font-semibold text-teal-100">{title}</p>
                        <p className="text-2xl font-bold text-white mt-1">
                            {isVisible ? (
                                <CountUp
                                    end={value}
                                    duration={2}
                                    separator=","
                                />
                            ) : value}
                        </p>
                    </div>
                    <div className="h-12 w-12 rounded-lg bg-teal-800/30 flex items-center justify-center backdrop-blur-sm">
                        {icon}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StatCard;