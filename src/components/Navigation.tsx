import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Home, Sparkles, User, Mail, Shirt, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function Navigation() {
    const [isOpen, setIsOpen] = useState(false);
    const { user, signOut } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    // Close menu on route change
    useEffect(() => {
        setIsOpen(false);
    }, [location.pathname]);

    // Close menu when viewport changes to desktop
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768 && isOpen) {
                setIsOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isOpen]);

    // Prevent body scroll when menu is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
    };

    const navItems = [
        { to: '/', label: 'Home', icon: Home },
        { to: '/analysis', label: 'Analyze', icon: Sparkles },
        { to: '/style-check', label: 'Style Check', icon: Sparkles },
        { to: '/virtual-try-on', label: 'Virtual Try-On', icon: Shirt },
        ...(user ? [{ to: '/profile', label: 'Profile', icon: User }] : []),
        { to: '/contact', label: 'Contact', icon: Mail },
    ];

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-200">
            <div className="max-w-7xl mx-auto px-4 md:px-6">
                <div className="flex items-center justify-between h-16 md:h-20">
                    {/* Logo */}
                    <Link to="/" className="text-xl md:text-2xl font-light tracking-tight text-black z-50">
                        GLOW
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center gap-8">
                        {navItems.map((item) => (
                            <Link
                                key={item.to}
                                to={item.to}
                                className={`text-sm font-normal transition-colors ${location.pathname === item.to
                                        ? 'text-black'
                                        : 'text-neutral-500 hover:text-black'
                                    }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </div>

                    {/* Desktop Auth Buttons */}
                    <div className="hidden md:flex items-center gap-4">
                        {user ? (
                            <button
                                onClick={handleSignOut}
                                className="text-sm font-normal text-neutral-500 hover:text-black transition-colors"
                            >
                                Sign Out
                            </button>
                        ) : (
                            <div className="flex items-center gap-4">
                                <Link
                                    to="/login"
                                    className="text-sm font-normal text-neutral-500 hover:text-black transition-colors"
                                >
                                    Sign In
                                </Link>
                                <Link
                                    to="/signup"
                                    className="px-5 py-2 bg-black text-white text-sm font-normal rounded-lg hover:bg-neutral-800 transition-colors"
                                >
                                    Get Started
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="md:hidden p-2 -mr-2 text-black z-50"
                        aria-label="Toggle menu"
                    >
                        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 top-16 bg-white z-40 md:hidden flex flex-col overflow-y-auto"
                    >
                        <div className="p-4 space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = location.pathname === item.to;

                                return (
                                    <Link
                                        key={item.to}
                                        to={item.to}
                                        onClick={() => setIsOpen(false)}
                                        className={`flex items-center gap-3 px-4 py-4 rounded-xl transition-colors ${isActive
                                                ? 'bg-neutral-100 text-black'
                                                : 'text-neutral-600 hover:bg-neutral-50'
                                            }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span className="text-base font-normal">{item.label}</span>
                                    </Link>
                                );
                            })}
                        </div>

                        <div className="mt-auto p-4 border-t border-neutral-100 bg-neutral-50">
                            {user ? (
                                <button
                                    onClick={() => {
                                        handleSignOut();
                                        setIsOpen(false);
                                    }}
                                    className="flex items-center gap-3 w-full px-4 py-4 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                >
                                    <LogOut className="w-5 h-5" />
                                    <span className="text-base font-normal">Sign Out</span>
                                </button>
                            ) : (
                                <div className="space-y-3">
                                    <Link
                                        to="/login"
                                        onClick={() => setIsOpen(false)}
                                        className="flex items-center justify-center w-full px-4 py-3 border border-neutral-200 rounded-xl text-black font-normal hover:bg-neutral-50 transition-colors"
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        to="/signup"
                                        onClick={() => setIsOpen(false)}
                                        className="flex items-center justify-center w-full px-4 py-3 bg-black text-white rounded-xl font-normal hover:bg-neutral-800 transition-colors"
                                    >
                                        Get Started
                                    </Link>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
}
