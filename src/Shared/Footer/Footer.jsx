import useAuth from "../../Hooks/useAuth";

const Footer = () => {
    const { user } = useAuth();

    if (!user) return null;

    return (
        <div className="p-4 bg-gradient-to-tr from-teal-950 to-gray-900 text-white text-center flex flex-col justify-center gap-1">
            {/* <h2 className="text-base font-extrabold">Smart Mentoring System</h2>
            <p className="text-xs">&copy; {new Date().getFullYear()}. All rights reserved.</p>
            <p className="text-xs">Designed, developed, and maintained by students of the ICE dept of DIU.</p> */}

            <p className="text-xs">&copy; {new Date().getFullYear()}. Developed by students of the ICE department of DIU.</p>
        </div>
    );
};

export default Footer;
