import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Home, User, LogOut, Sparkles, Mail, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();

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
    setIsOpen(false);
    window.location.href = '/';
  };

  const navItems = user ? [
    { to: '/', label: 'Home', icon: Home },
    { to: '/analysis', label: 'Analyze', icon: Sparkles },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/contact', label: 'Contact', icon: Mail },
  ] : [
    { to: '/', label: 'Home', icon: Home },
    { to: '/contact', label: 'Contact', icon: Mail },
    { to: '/login', label: 'Sign In', icon: User },
  ];

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden p-2 rounded-lg hover:bg-neutral-100 active:bg-neutral-200 transition-all focus-ring"
        aria-label={isOpen ? "Close menu" : "Toggle menu"}
        aria-expanded={isOpen}
      >
        <motion.div
          animate={isOpen ? "open" : "closed"}
          variants={{
            open: { rotate: 90 },
            closed: { rotate: 0 }
          }}
          transition={{ duration: 0.2 }}
        >
          {isOpen ? (
            <X className="w-6 h-6 text-black" />
          ) : (
            <Menu className="w-6 h-6 text-black" />
          )}
        </motion.div>
      </button>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[70] md:hidden"
            />

            {/* Menu Panel - Glassmorphism */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 w-[280px] z-[80] md:hidden"
            >
              <div className="h-full glass-card rounded-l-3xl border-l border-white/30 shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-neutral-200/50">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-lg font-normal text-black">Menu</span>
                    <button
                      onClick={() => setIsOpen(false)}
                      className="p-2 rounded-full hover:bg-neutral-100 transition-colors focus-ring"
                      aria-label="Close menu"
                    >
                      <X className="w-5 h-5 text-black" />
                    </button>
                  </div>
                  
                  {user && (
                    <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
                      <div className="w-10 h-10 bg-neutral-200 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-neutral-700" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-black truncate">
                          {user.email?.split('@')[0]}
                        </p>
                        <p className="text-xs text-neutral-600 truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Navigation Items */}
                <nav className="p-4 flex-1 overflow-y-auto">
                  <ul className="space-y-2">
                    {navItems.map((item) => {
                      const isActive = location.pathname === item.to;
                      const Icon = item.icon;
                      
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 focus-ring ${
                              isActive
                                ? 'bg-black text-white shadow-soft'
                                : 'text-neutral-700 hover:bg-neutral-50'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                            <span className="text-sm font-normal">{item.label}</span>
                            {isActive && (
                              <motion.div
                                layoutId="activeIndicator"
                                className="ml-auto w-2 h-2 bg-white rounded-full"
                              />
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Sign Up CTA for non-authenticated users */}
                  {!user && (
                    <div className="mt-6">
                      <Link
                        to="/signup"
                        className="block text-center px-6 py-3 bg-black text-white rounded-xl hover:bg-neutral-900 transition-all focus-ring shadow-soft hover:shadow-soft-md"
                      >
                        Get Started Free
                      </Link>
                    </div>
                  )}

                  {/* Sign Out Button */}
                  {user && (
                    <button
                      onClick={handleSignOut}
                      className="w-full mt-6 flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-all duration-200 focus-ring"
                    >
                      <LogOut className="w-5 h-5" />
                      <span className="text-sm font-normal">Sign Out</span>
                    </button>
                  )}
                </nav>

                {/* Footer */}
                <div className="p-4 border-t border-neutral-200/50">
                  <div className="flex items-center justify-center gap-4 text-xs text-neutral-500">
                    <Link to="/privacy-policy" className="hover:text-black transition-colors">
                      Privacy
                    </Link>
                    <span>•</span>
                    <Link to="/terms-of-service" className="hover:text-black transition-colors">
                      Terms
                    </Link>
                  </div>
                  <p className="text-center text-xs text-neutral-400 mt-2">
                    © 2025 FACE│SCIENT v2
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
