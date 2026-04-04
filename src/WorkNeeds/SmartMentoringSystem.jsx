import { useState } from 'react';

const SmartMentoringSystemPresentation = () => {
    const [activeSection, setActiveSection] = useState('overview');

    const surveyPercentage = 75;
    const knowPercentage = 25;

    const navItems = [
        { id: 'hero', label: 'Home' },
        { id: 'overview', label: 'Overview' },
        { id: 'why', label: 'Why This Project' },
        { id: 'features', label: 'Key Features' },
        { id: 'website', label: 'Live Website' },
        { id: 'deploy-cost', label: 'Deployment & Cost' },
        { id: 'commercial', label: 'Commercial' }
    ];

    const modules = [
        { label: "Dashboard & Notification", icon: "📊", desc: "Centralized analytics, overview & alert" },
        { label: "Course Counselling", icon: "🧠", desc: "AI-powered academic guidance" },
        { label: "Meetings", icon: "📆", desc: "Schedule & manage sessions" },
        { label: "Mentor Group", icon: "👥", desc: "Collaborative mentor circles" },
        { label: "Courses Group", icon: "📚", desc: "Organized course materials" },
        { label: "Announce-ments", icon: "📰", desc: "Real-time updates" },
        { label: "Thought Share", icon: "📝", desc: "Knowledge exchange platform" },
        { label: "Open Discussion", icon: "💬", desc: "Community forum" },
        { label: "AI Recommenda-tions", icon: "🤖", desc: "Personalized suggestions" },
    ];

    const infrastructureItems = [
        { name: "Services", details: "Twilio + EmailJS for real-time alerts" },
        { name: "AI Libraries", details: "NumPy, Pandas, Scikit-learn, TensorFlow" },
        { name: "Database + Server + Hosting", details: "Stores, manages, and delivers application data through a connected server system." },
        { name: "SQA Testing Tools", details: "Cypress/Jest + BrowserStack for automated testing" },
        { name: "Security Standards", details: "SSL (Let's Encrypt), Sucuri monitoring" },
        { name: "Miscellaneous", details: "Contingency fund for unforeseen expenses" }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
            {/* Navigation Bar */}
            <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-sm border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-3">
                        <div className="flex items-center space-x-2">
                            <span className="text-2xl">🎓</span>
                            <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Smart Mentoring System</span>
                        </div>
                        <div className="hidden md:flex space-x-6">
                            {navItems.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        const element = document.getElementById(item.id);
                                        if (element) element.scrollIntoView({ behavior: 'smooth' });
                                        setActiveSection(item.id);
                                    }}
                                    className="text-gray-600 hover:text-blue-600 transition-colors font-medium text-sm"
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                        <div className="md:hidden">
                            <button className="text-gray-600 text-xl">☰</button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section id="hero" className="bg-white border-b border-gray-100 scroll-mt-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
                        <div className="flex-1 text-center lg:text-left">
                            <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
                                <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                                PRODUCTION READY
                            </div>
                            <h1 className="text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight">
                                Smart Mentoring <br />
                                <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">System (SMS)</span>
                            </h1>
                            <p className="text-lg text-gray-600 mt-4 max-w-xl mx-auto lg:mx-0">
                                A modern, web-based full-stack platform providing a scalable, secure, and intelligent mentoring solution.
                            </p>
                            <div className="flex flex-wrap gap-4 mt-6 justify-center lg:justify-start">
                                <a href="https://smart-mentoring-system.netlify.app/" target="_blank" rel="noopener noreferrer" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-md hover:shadow-lg flex items-center gap-2">
                                    <i className="fas fa-external-link-alt"></i> Live Demo
                                </a>
                                {/* <button className="border-2 border-gray-300 hover:border-blue-500 text-gray-700 px-6 py-3 rounded-xl font-semibold transition-all flex items-center gap-2">
                                    <i className="fas fa-file-alt"></i> Project Report
                                </button> */}
                            </div>
                        </div>

                        {/* Circular Modules */}
                        <div className="relative w-[480px] h-[480px] flex items-center justify-center">

                            {/* Decorative Ring */}
                            <div className="absolute w-[400px] h-[400px] rounded-full border-2 border-gray-500"></div>

                            {/* Center Logo / Title */}
                            <div className="absolute text-center z-20 text-xl font-bold italic">
                                <h2 className="text-xl font-bold text-gray-800">SMS Core</h2>
                                <p className="text-xs text-gray-500">9 Integrated Modules</p>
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
                                        <div className="w-[6.3rem] h-[6.3rem] bg-white drop-shadow rounded-2xl border border-gray-200 flex flex-col items-center justify-center p-2 cursor-default">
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
                </div>
            </section>

            {/* Project Overview - Extended with Technical Details */}
            <section id="overview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-8 border border-blue-100">
                    <h2 className="text-3xl font-bold text-gray-800 mb-4">
                        <i className="fas fa-rocket text-blue-600"></i> Project Overview & Technical Description
                    </h2>

                    <p className="text-gray-700 text-lg leading-relaxed mb-4">
                        Smart Mentoring System (SMS) is a modern web-based full-stack platform that provides a scalable, secure, and intelligent mentoring solution. It overcomes existing system limitations by enabling seamless communication between students and teachers or mentors.
                    </p>

                    <p className="text-gray-700 text-lg leading-relaxed">
                        The platform features an AI-powered recommendation engine that analyzes student performance, attendance, and academic results to deliver personalized mentoring. It also supports real-time messaging, open discussion, early identification of at-risk students, and thought/achievement sharing. With predictive analytics, SMS helps increase student engagement and optimize overall academic performance.
                    </p>

                    {/* Project Structure */}
                    <div className="mt-6 grid md:grid-cols-2 gap-6">
                        <div className="bg-white/70 rounded-xl p-5">
                            <h3 className="font-bold text-xl mb-3"><i className="fab fa-react text-blue-500"></i> Frontend (Client Side)</h3>
                            <p className="text-gray-600"><strong>Technology:</strong> React.js</p>
                            <ul className="mt-2 space-y-1 text-gray-600 text-sm">
                                <li>✓ User Interface (UI) Development</li>
                                <li>✓ User Interaction Management</li>
                                <li>✓ Components, Pages, Routes, Hooks, Layouts</li>
                            </ul>
                        </div>
                        <div className="bg-white/70 rounded-xl p-5">
                            <h3 className="font-bold text-xl mb-3"><i className="fab fa-node-js text-green-600"></i> Backend (Server Side)</h3>
                            <p className="text-gray-600"><strong>Technology:</strong> Node.js + Express.js</p>
                            <ul className="mt-2 space-y-1 text-gray-600 text-sm">
                                <li>✓ User Authentication & Authorization (JWT)</li>
                                <li>✓ API Creation & Management</li>
                                <li>✓ Database Operations & Server Logic</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Why Choose This Project - with Problems & Solutions */}
            <section id="why" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
                <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-8">
                    <h2 className="text-3xl font-bold text-gray-800 mb-6">
                        <i className="fas fa-question-circle text-yellow-500"></i> Survey, Difference & Purpose of the Project
                    </h2>

                    {/* Survey */}
                    <div className="bg-gray-900 text-white rounded-2xl p-8 mb-8">
                        <div className="flex flex-col md:flex-row items-center gap-8">
                            <div className="relative w-48 h-48">
                                <svg viewBox="0 0 100 100" className="transform -rotate-90 w-48 h-48">
                                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#374151" strokeWidth="12" />
                                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#ef4444" strokeWidth="12" strokeDasharray={`${surveyPercentage * 2.513} 251.2`} strokeLinecap="round" />
                                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#10b981" strokeWidth="12" strokeDasharray={`${knowPercentage * 2.513} 251.2`} strokeDashoffset={`-${surveyPercentage * 2.513}`} />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-3xl font-bold">{surveyPercentage}%</span>
                                </div>
                            </div>
                            <div className="flex-1 space-y-3">
                                <div className="flex items-center gap-3"><div className="w-5 h-5 bg-red-500 rounded"></div><span><strong>70-80% students</strong> have no knowledge of existing academic mentoring tools</span></div>
                                <div className="flex items-center gap-3"><div className="w-5 h-5 bg-green-500 rounded"></div><span><strong>70-80% dropout rate reduction</strong> through early identification and intervention of at-risk students</span></div>
                                <div className="bg-white/10 p-4 rounded-lg mt-3"><i className="fas fa-lightbulb text-yellow-400"></i> <span className="font-medium">Opportunity:</span> By addressing the awareness gap and enabling early risk detection, SMS can significantly reduce student dropouts while improving engagement.</div>
                            </div>
                        </div>
                    </div>

                    {/* Existing Problems */}
                    <div className="mb-8">
                        <h3 className="text-xl font-bold text-red-600 mb-3 flex items-center gap-2"><i className="fas fa-exclamation-triangle"></i> Existing System Limitations (MMS)</h3>
                        <div className="grid md:grid-cols-2 gap-3">
                            <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded"><i className="fas fa-comment-slash text-red-500 mr-2"></i> Mentors can provide information but students cannot interact (1-way communication)</div>
                            <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded"><i className="fas fa-chart-line text-red-500 mr-2"></i> Unable to track student engagement and performance</div>
                            <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded"><i className="fas fa-clock text-red-500 mr-2"></i> Delayed guidance based on student performance</div>
                            <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded"><i className="fas fa-user-graduate text-red-500 mr-2"></i> Cannot quickly identify at-risk students</div>
                            <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded col-span-2"><i className="fas fa-tasks text-red-500 mr-2"></i> Increased workload for mentors</div>
                        </div>
                    </div>

                    {/* SMS Solutions */}
                    <div>
                        <h3 className="text-xl font-bold text-green-600 mb-3 flex items-center gap-2"><i className="fas fa-check-circle"></i> Smart Mentoring System Solutions</h3>
                        <div className="grid md:grid-cols-2 gap-3">
                            <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded"><i className="fas fa-exchange-alt text-green-500 mr-2"></i> 2-way communication - Students can also respond</div>
                            <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded"><i className="fas fa-chart-simple text-green-500 mr-2"></i> Performance tracking & engagement increase</div>
                            <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded"><i className="fas fa-robot text-green-500 mr-2"></i> AI-driven real-time guidelines & recommendations</div>
                            <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded"><i className="fas fa-shield-alt text-green-500 mr-2"></i> Early identification system for at-risk students (Reduce Dropout rate)</div>
                            <div className="bg-green-50 border-l-4 border-green-500 p-3 rounded col-span-2"><i className="fas fa-microchip text-green-500 mr-2"></i> Reduce mentor workload with automated tools</div>
                        </div>
                    </div>

                    <div className="mt-6 bg-blue-50 p-4 rounded-lg text-center">
                        <p className="text-gray-700"><strong className="text-blue-700">Purpose:</strong> To make the mentoring process more personalized, interactive, and efficient.</p>
                    </div>
                </div>
            </section>

            {/* Key Features - Highlighting Strong Points */}
            <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
                <div className='border rounded-2xl p-5 shadow bg-gray-50'>
                    <h2 className="text-3xl font-bold text-gray-800 mb-8 text-center flex items-center justify-center gap-2">
                        <i className="fas fa-star text-yellow-500"></i> Key Features <i className="fas fa-star text-yellow-500"></i>
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {modules.map((mod, idx) => (
                            <div key={idx} className="bg-white rounded-xl p-5 border border-gray-200 hover:shadow-lg transition-shadow group">
                                <div className="text-4xl mb-3">{mod.icon}</div>
                                <h3 className="font-bold text-lg text-gray-800">{mod.label}</h3>
                                <p className="text-gray-500 text-sm mt-1">{mod.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Live Website Section */}
            <section id="website" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-8 border border-indigo-100">
                    <h2 className="text-3xl font-bold text-gray-800 mb-4">
                        <i className="fas fa-globe text-indigo-600"></i> Live Website
                    </h2>
                    <p className="text-gray-700 mb-4">Experience the fully functional Smart Mentoring System deployed on Netlify.</p>
                    <div className="bg-white rounded-xl shadow-md p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <i className="fas fa-link text-blue-500 text-xl"></i>
                            <a href="https://smart-mentoring-system.netlify.app/" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-mono hover:underline break-all">
                                https://smart-mentoring-system.netlify.app/
                            </a>
                        </div>
                        <a href="https://smart-mentoring-system.netlify.app/" target="_blank" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
                            <i className="fas fa-arrow-right"></i> Launch Demo
                        </a>
                    </div>
                    <div className="mt-6 bg-white/60 rounded-lg p-4 text-center text-sm">
                        <i className="fas fa-check-circle text-green-500 mr-1"></i> Fully responsive • Scalable • Secure • JWT Authentication
                    </div>
                </div>
            </section>

            {/* Deployment & Cost Combined Section */}
            <section id="deploy-cost" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20">
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                    <div className="bg-gray-800 text-white px-6 py-4">
                        <h2 className="text-2xl font-bold">
                            <i className="fas fa-cloud-upload-alt"></i> Project Running Process & Deployment
                        </h2>
                    </div>

                    {/* Running Process */}
                    <div className="p-6 border-b border-gray-200 bg-gray-50">
                        <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <i className="fas fa-cogs text-blue-500"></i> Project Running Process
                        </h3>
                        <div className="grid md:grid-cols-4 gap-3 text-center">
                            <div className="bg-white rounded-lg p-3 shadow-sm"><span className="font-bold text-blue-600">1.</span><br />Agile Sprint Planning</div>
                            <div className="bg-white rounded-lg p-3 shadow-sm"><span className="font-bold text-blue-600">2.</span><br />Development & Testing</div>
                            <div className="bg-white rounded-lg p-3 shadow-sm"><span className="font-bold text-blue-600">3.</span><br />CI/CD Deployment</div>
                            <div className="bg-white rounded-lg p-3 shadow-sm"><span className="font-bold text-blue-600">4.</span><br />Monitoring & Updates</div>
                        </div>
                    </div>

                    {/* Infrastructure Components */}
                    <div className="p-6">
                        <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <i className="fas fa-cubes text-blue-500"></i> Infrastructure Components
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {infrastructureItems.map((item, idx) => (
                                <div key={idx} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                                    <div className="font-semibold text-gray-800">{item.name}</div>
                                    <div className="text-xs text-gray-500 mt-1">{item.details}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Commercial Section */}
            <section id="commercial" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 scroll-mt-20 mb-12">
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl shadow-xl p-8 border border-emerald-200">
                    <h2 className="text-3xl font-bold text-gray-800 mb-4">
                        <i className="fas fa-chart-simple text-emerald-600"></i> Commercial Possibility
                    </h2>

                    <div className="grid md:grid-cols-2 gap-8">
                        <div>
                            <h3 className="font-bold text-xl mb-3 flex items-center gap-2">
                                <i className="fas fa-coins text-emerald-600"></i> Revenue Streams
                            </h3>
                            <ul className="space-y-3 text-gray-700">
                                <li className="flex items-start gap-2"><i className="fas fa-check-circle text-emerald-500 mt-1"></i> <span><strong>SaaS Subscription</strong> (Monthly or Annual Subscription)</span></li>
                                <li className="flex items-start gap-2"><i className="fas fa-check-circle text-emerald-500 mt-1"></i> <span><strong>Premium AI Modules</strong> - Additional features as premium service</span></li>
                                <li className="flex items-start gap-2"><i className="fas fa-check-circle text-emerald-500 mt-1"></i> <span><strong>White-label Solution</strong> for institutions</span></li>
                                <li className="flex items-start gap-2"><i className="fas fa-check-circle text-emerald-500 mt-1"></i> <span><strong>Implementation & Training</strong> fees</span></li>
                            </ul>
                        </div>
                        <div>
                            <h3 className="font-bold text-xl mb-3 flex items-center gap-2">
                                <i className="fas fa-chart-line text-emerald-600"></i> Market Potential
                            </h3>
                            <ul className="space-y-3 text-gray-700">
                                <li><i className="fas fa-building mr-2 text-gray-600"></i> <span><strong>Target:</strong> Universities & colleges</span></li>
                                <li><i className="fas fa-handshake mr-2 text-gray-600"></i> <span><strong>Partnership</strong> with EdTech firms and educational institutions</span></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-gray-900 text-white py-8">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-gray-500 text-sm">© 2025 Smart Mentoring System | Full Stack Project Presentation</p>
                </div>
            </footer>
        </div>
    );
};

export default SmartMentoringSystemPresentation;
