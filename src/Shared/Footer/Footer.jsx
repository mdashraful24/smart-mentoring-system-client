const Footer = () => {
    return (
        <div className="p-4 bg-gradient-to-tr from-teal-950 to-gray-900 text-white text-center flex flex-col justify-center gap-1">
            <h2 className='text-xl md:text-2xl font-extrabold'>Smart Monitoring System</h2>
            <p className="text-sm">&copy; {new Date().getFullYear()} . All rights reserved.</p>
            <p className="text-sm">Designed, Developed and Maintained by student of ICE, DIU.</p>
        </div>
    );
};

export default Footer;