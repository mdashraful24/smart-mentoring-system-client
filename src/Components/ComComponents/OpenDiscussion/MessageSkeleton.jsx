const MessageSkeleton = () => {
    return (
        <div className="space-y-4 lg:max-w-5xl mx-auto pt-3">
            {/* Date skeleton */}
            <div className="flex justify-center">
                <div className="bg-gray-300 h-5 w-24 rounded-full animate-pulse"></div>
            </div>

            {/* Incoming message skeleton */}
            <div className="flex justify-start">
                <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-200 rounded-tl-none">
                    <div className="flex items-center mb-1">
                        <div className="w-6 h-6 rounded-full bg-gray-300 mr-2 animate-pulse"></div>
                        <div className="h-4 w-24 bg-gray-300 rounded animate-pulse"></div>
                    </div>
                    <div className="h-4 w-64 bg-gray-300 rounded mb-2"></div>
                    <div className="flex justify-between">
                        <div className="h-3 w-16 bg-gray-300 rounded animate-pulse"></div>
                        <div className="h-3 w-8 bg-gray-300 rounded ml-2 animate-pulse"></div>
                    </div>
                </div>
            </div>

            {/* Outgoing message skeleton */}
            <div className="flex justify-end">
                <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-200 rounded-tr-none">
                    <div className="flex items-center mb-1">
                        <div className="w-6 h-6 rounded-full bg-gray-300 mr-2 animate-pulse"></div>
                        <div className="h-4 w-24 bg-gray-300 rounded animate-pulse"></div>
                    </div>
                    <div className="h-4 w-64 bg-gray-300 rounded mb-2 animate-pulse"></div>
                    <div className="flex justify-between">
                        <div className="h-3 w-16 bg-gray-300 rounded animate-pulse"></div>
                        <div className="h-3 w-8 bg-gray-300 rounded ml-2 animate-pulse"></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MessageSkeleton;