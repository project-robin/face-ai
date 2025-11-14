import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Shield, TrendingUp, Award, Target, Ruler, Eye, Smile, Activity, ArrowDown, Lock, Sparkles, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  const features = [
    { icon: Shield, title: 'Evidence You Can Trust', description: 'Every recommendation is backed by calibrated facial analytics that respect real anatomy.' },
    { icon: TrendingUp, title: 'Personalized Glow Blueprint', description: 'See exactly where you can shine brighter with prioritized styling upgrades tailored to you.' },
    { icon: Award, title: 'Signature Guidance', description: 'Blend face shape, color palette, and style DNA into one confident, modern direction.' },
    { icon: Target, title: 'Next-Step Confidence', description: 'Move forward with clear, encouraging actions that feel achievable and exciting.' },
  ];

  const metrics = [
    { icon: Eye, name: 'Radiant Eyes', details: 'Lift, framing, and energy that make your gaze feel vibrant and awake.' },
    { icon: Ruler, name: 'Harmonized Proportions', details: 'Balance your thirds and fifths so every angle feels considered and intentional.' },
    { icon: Activity, name: 'Defined Profile', details: 'Support your jawline, chin, and neckline for crisp, confident structure.' },
    { icon: Smile, name: 'Glow Harmony', details: 'Layer skin, lips, and cheek definition to create effortless polish.' },
  ];

  useEffect(() => {
    const target = heroRef.current;
    if (!target) {
      setShowStickyCta(false);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyCta(!entry.isIntersecting);
      },
      { threshold: 0.4 }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div className="relative bg-white">
      {/* Full-Screen Hero */}
      <motion.section 
        ref={heroRef}
        style={{ opacity, scale }}
        className="min-h-screen flex flex-col items-center justify-center relative px-6 py-16 overflow-hidden"
      >
        {/* Background Layer */}
        <div className="absolute inset-0 w-full h-full -z-10" aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/70 to-white/80" />
          <div className="absolute inset-0 bg-gradient-to-br from-neutral-100 via-sage-50/20 to-neutral-100 opacity-30">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(152, 153, 144, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(152, 153, 144, 0.1) 0%, transparent 50%)',
              animation: 'pulse 8s ease-in-out infinite'
            }} />
          </div>
        </div>

        <div className="max-w-5xl mx-auto text-center space-y-12">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="inline-block"
          >
            <span className="text-xs uppercase tracking-wider text-neutral-600 font-normal">
              Your AI Stylist
            </span>
          </motion.div>

          {/* Hero Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-normal text-black leading-tight tracking-tight"
          >
            Your Style,
            <br />
            Elevated by AI
          </motion.h1>

          {/* Subtitle */}
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="text-base sm:text-lg text-black max-w-3xl mx-auto leading-relaxed"
          >
            Meet the stylist who knows your face, palette, and vibe. We translate precision facial analytics into empowering, easy next steps.
          </motion.p>

          {/* CTA Buttons - Conditional based on auth state */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            {user ? (
              <>
                <button
                  onClick={() => navigate('/analysis')}
                  className="px-8 py-4 bg-black text-white text-base font-normal rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2 shadow-lg"
                >
                  <Sparkles className="w-5 h-5" />
                  Create Fresh Glow Report
                </button>
                <button
                  onClick={() => navigate('/profile')}
                  className="px-8 py-4 bg-white border-2 border-black text-black text-base font-normal rounded-lg hover:bg-neutral-50 transition-colors flex items-center gap-2"
                >
                  <User className="w-5 h-5" />
                  Return to Your Closet
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate('/signup')}
                  className="px-8 py-4 bg-black text-white text-base font-normal rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2 shadow-lg"
                >
                  Discover Your Style
                  <ArrowDown className="w-5 h-5 rotate-[-90deg]" />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="px-8 py-4 bg-white border-2 border-black text-black text-base font-normal rounded-lg hover:bg-neutral-50 transition-colors"
                >
                  Sign In
                </button>
              </>
            )}
          </motion.div>

          {/* Auth Notice - Conditional based on auth state */}
          {!user && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 1.2 }}
              className="inline-flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-full px-6 py-3"
            >
              <Lock className="w-4 h-4 text-neutral-600" />
              <span className="text-sm text-neutral-600">
                Create your account to unlock personalized styling insights.
              </span>
            </motion.div>
          )}
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.4 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none"
        >
          <span className="text-xs text-neutral-600 font-normal">Explore the experience</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <ArrowDown className="w-5 h-5 text-neutral-600" />
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Features Section */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">Why it feels different</p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black mb-6 tracking-tight">
              Evidence with a stylist's touch
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto">
              We combine clinical-grade measurement with a warm, human lens so every insight feels encouraging and actionable.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="group"
              >
                <div className="bg-white border border-neutral-200 rounded-2xl p-8 hover:border-neutral-300 transition-all duration-300 hover:shadow-soft-lg">
                  <feature.icon className="w-12 h-12 text-neutral-800 mb-4 group-hover:scale-110 transition-transform duration-300" />
                  <h3 className="text-xl sm:text-2xl font-normal text-black mb-4 tracking-tight">{feature.title}</h3>
                  <p className="text-base text-neutral-600 leading-relaxed">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Metrics Section */}
      <section className="py-16 px-6 bg-neutral-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-normal text-black mb-6 tracking-tight">
              What your glow report measures
            </h2>
            <p className="text-base text-neutral-600 max-w-2xl mx-auto">
              A holistic read on structure, balance, and energy so you know exactly where to focus.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {metrics.map((metric, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="group text-center space-y-4"
              >
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white border-2 border-neutral-200 rounded-2xl group-hover:border-neutral-300 transition-all duration-300 group-hover:shadow-soft group-hover:-translate-y-1">
                  <metric.icon className="w-10 h-10 text-neutral-800 group-hover:scale-110 transition-transform duration-300" />
                </div>
                <div>
                  <h3 className="text-lg font-normal text-black mb-3 tracking-tight">{metric.name}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{metric.details}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Sticky CTA Button */}
      {showStickyCta && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          onClick={() => navigate('/analysis')}
          className="fixed bottom-8 right-8 z-50 px-8 py-4 bg-black text-white rounded-xl hover:bg-neutral-800 transition-all duration-300 flex items-center gap-3 group hover:-translate-y-1 focus-ring shadow-soft-lg"
        >
          <Sparkles className="w-5 h-5 text-white group-hover:text-neutral-200 transition-colors" />
          <span className="text-base font-normal text-white">Start Glow Analysis</span>
        </motion.button>
      )}
    </div>
  );
}
