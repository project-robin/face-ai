import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Shield, TrendingUp, Award, Target, Ruler, Eye, Smile, Activity, ArrowDown } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
import { ImageUpload } from '../components/ImageUpload';

export function UploadPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation() as any;
  const uploadRef = useRef<HTMLDivElement>(null);

  // Surface any error passed back from analyzing
  const inboundError = location.state?.error as string | undefined;

  useEffect(() => {
    if (inboundError && error !== inboundError) {
      setError(inboundError);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [inboundError, error, navigate, location.pathname]);

  const handleImageReady = (file: File) => {
    setSelectedFile(file);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    navigate('/analyzing', { state: { file: selectedFile } });
  };

  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  useEffect(() => {
    // Defer GSAP animations to prevent blocking initial render
    const timer = setTimeout(() => {
      // GSAP scroll animations for sections
      gsap.fromTo(
        '.fade-in-section',
        { opacity: 0, y: 60 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          stagger: 0.2,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.fade-in-section',
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        '.feature-card',
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.feature-card',
            start: 'top 85%',
          },
        }
      );
    }, 100);

    return () => {
      clearTimeout(timer);
      // Clean up ScrollTrigger instances
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  const scrollToUpload = () => {
    uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const features = [
    { icon: Shield, title: 'Scientific Accuracy', description: 'Based on Farkas (1994), Powell (1984), and Wen et al. (2015) cephalometric standards' },
    { icon: TrendingUp, title: 'Calibrated Scoring', description: 'Population-normalized scores with no inflation bias - average truly means average' },
    { icon: Award, title: 'Comprehensive Analysis', description: '15+ facial metrics including jaw, eyes, nose, proportions, and symmetry' },
    { icon: Target, title: 'Actionable Insights', description: 'Prioritized improvement recommendations with realistic impact assessments' },
  ];

  const metrics = [
    { icon: Eye, name: 'Eye Area', details: 'Canthal tilt, palpebral fissure, under-eye support, eyebrow position' },
    { icon: Ruler, name: 'Facial Proportions', details: 'Facial thirds, rule of fifths, width-to-height ratio, facial index' },
    { icon: Activity, name: 'Jaw & Profile', details: 'Gonial angle, chin projection, jaw definition, submental region' },
    { icon: Smile, name: 'Features & Harmony', details: 'Nose, lips, cheekbones, symmetry, skin quality, overall balance' },
  ];

  // Unused for now - kept for potential future feature
  // const whyUseReasons = [
  //   {
  //     emoji: '🎯',
  //     title: 'Precision You Can Trust',
  //     description: 'Unlike subjective ratings, our AI analyzes 15+ cephalometric measurements backed by peer-reviewed research from leading institutions.',
  //   },
  //   {
  //     emoji: '⚡',
  //     title: 'Instant, Actionable Results',
  //     description: 'Receive a comprehensive analysis in seconds, complete with prioritized improvement recommendations and realistic impact assessments.',
  //   },
  //   {
  //     emoji: '🔬',
  //     title: 'Evidence-Based Methodology',
  //     description: 'Every measurement follows established standards from Farkas (1994), Powell (1984), and modern facial aesthetics research.',
  //   },
  //   {
  //     emoji: '📊',
  //     title: 'Calibrated, Honest Scoring',
  //     description: 'No grade inflation. Our population-normalized 0-10 scale ensures average truly means average, with scores reflecting real percentiles.',
  //   },
  // ];

  return (
    <div className="relative bg-white">
      {/* Full-Screen Hero - Muse Style with Background Video */}
      <motion.section 
        style={{ opacity, scale }}
        className="min-h-screen flex flex-col items-center justify-center relative px-6 py-16 overflow-hidden"
      >
        {/* Background Video Layer - Muse Pattern */}
        <div className="absolute inset-0 w-full h-full -z-10" aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/70 to-white/80" />
          {/* Placeholder: Replace with actual video */}
          <div className="absolute inset-0 bg-gradient-to-br from-neutral-100 via-sage-50/20 to-neutral-100 opacity-30">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(152, 153, 144, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(152, 153, 144, 0.1) 0%, transparent 50%)',
              animation: 'pulse 8s ease-in-out infinite'
            }} />
          </div>
        </div>
        <div className="max-w-5xl mx-auto text-center space-y-12">
          {/* Minimal badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="inline-block"
          >
            <span className="text-xs uppercase tracking-wider text-neutral-600 font-normal">
              AI-Powered Analysis
            </span>
          </motion.div>

          {/* Hero Heading - Muse large typography */}
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-normal text-sage-100 leading-tight tracking-tight"
          >
            The Future
            <br />
            <span className="text-black">of</span>
            <br />
            Facial Analysis
          </motion.h1>

          {/* Subtitle */}
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="text-base sm:text-lg text-black max-w-3xl mx-auto leading-relaxed"
          >
            Scientific Aesthetic Analysis Platform — Precision Metrics, Proportion Studies & Evidence-Based Insights
          </motion.p>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.2 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 cursor-pointer"
          onClick={scrollToUpload}
        >
          <span className="text-xs text-neutral-600 font-normal">Scroll</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <ArrowDown className="w-5 h-5 text-neutral-600" />
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Features Section with GSAP animations */}
      <section className="fade-in-section py-26 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">Features</p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black mb-6 tracking-tight">
              Built With Museums,<br />for Museums.
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto">
              Let FACE│SCIENT handle the operations—so you can focus on what matters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, idx) => (
              <div key={idx} className="feature-card card-muse p-8">
                <div className="mb-4 text-4xl" role="img" aria-label={feature.title}>
                  {['🏛️', '🎫', '💎', '🎯'][idx]}
                </div>
                <h3 className="text-h3 font-normal text-black mb-3">{feature.title}</h3>
                <p className="text-base text-neutral-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Metrics Section */}
      <section className="fade-in-section py-26 px-6 bg-neutral-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-normal text-black mb-6 tracking-tight">
              Comprehensive Analysis
            </h2>
            <p className="text-base text-neutral-600 max-w-2xl mx-auto">
              15+ cephalometric parameters across 4 major categories
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {metrics.map((metric, idx) => (
              <div key={idx} className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-sm border border-gray-300">
                  <metric.icon className="w-8 h-8 text-black" />
                </div>
                <div>
                  <h3 className="text-lg font-normal text-black mb-2">{metric.name}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{metric.details}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial / Social Proof Section - Sage Background */}
      <section className="fade-in-section py-26 px-6 bg-sage-50 relative overflow-hidden">
        {/* Decorative Background Elements - Muse Pattern */}
        <div className="absolute top-10 left-10 w-32 h-32 bg-white/30 rounded-full blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-neutral-900/5 rounded-full blur-3xl" aria-hidden="true" />
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-sage-100/10 rounded-full blur-3xl -translate-x-1/2" aria-hidden="true" />
        
        <div className="max-w-4xl mx-auto text-center space-y-12 relative z-10">
          <p className="text-xs uppercase tracking-wider text-neutral-600">Testimonial</p>
          
          <blockquote className="text-3xl sm:text-4xl md:text-5xl font-normal text-black leading-tight tracking-tight">
            “We turned to FACE│SCIENT to modernize systems, streamline operations, and maximize accuracy through one unified platform.”
          </blockquote>
          
          <div className="space-y-2">
            <p className="text-base font-normal text-black">Leading Research Institute</p>
            <p className="text-sm text-neutral-600">Facial Aesthetics Division</p>
          </div>
        </div>
      </section>

      {/* Stats Section - White Background */}
      <section className="fade-in-section py-16 px-6 bg-white border-y border-gray-300">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 text-center">
            {[
              { stat: '50+', label: 'Research Papers' },
              { stat: '15+', label: 'Cephalometric Measurements' },
              { stat: '100%', label: 'Evidence-Based' },
            ].map((item, idx) => (
              <div key={idx}>
                <p className="text-5xl sm:text-6xl font-normal text-black mb-3">{item.stat}</p>
                <p className="text-base text-neutral-600">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Use FACE│SCIENT Section - Muse Comparison Style */}
      <section className="fade-in-section py-32 px-6 bg-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Header - Muse Style with underline emphasis */}
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal text-neutral-400 mb-4 tracking-tight leading-tight">
              Why Facial Analysts are
              <br />
              <span className="text-black relative inline-block">
                Moving to 
                <span className="relative">
                  <span className="relative z-10">FACE│SCIENT</span>
                  <span className="absolute bottom-1 left-0 right-0 h-0.5 bg-black" aria-hidden="true"></span>
                </span>
              </span>
            </h2>
            <p className="text-base sm:text-lg text-black max-w-2xl mx-auto leading-relaxed mt-8">
              Old systems keep your analysis stuck in the past.
              <br />
              FACE│SCIENT moves you forward.
            </p>
          </div>

          {/* Two-Column Comparison - Muse Style */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 max-w-5xl mx-auto">
            {/* Left Column - Legacy Problems (Muted) */}
            <div className="space-y-8">
              <div className="space-y-6">
                <h3 className="text-2xl sm:text-3xl font-normal text-neutral-400 mb-12 tracking-tight">
                  Legacy Software
                </h3>
                
                <div className="space-y-8">
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-neutral-400 text-xl mt-1" aria-hidden="true">✕</span>
                    <p className="text-base text-black leading-relaxed">
                      Generic nonprofits & performing arts solutions.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-neutral-400 text-xl mt-1" aria-hidden="true">✕</span>
                    <p className="text-base text-black leading-relaxed">
                      Cumbersome, overly complex, and not user-friendly.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-neutral-400 text-xl mt-1" aria-hidden="true">✕</span>
                    <p className="text-base text-black leading-relaxed">
                      Disparate solutions connected via APIs.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-neutral-400 text-xl mt-1" aria-hidden="true">✕</span>
                    <p className="text-base text-black leading-relaxed">
                      Limited AI adoption leading to inefficiencies.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-neutral-400 text-xl mt-1" aria-hidden="true">✕</span>
                    <p className="text-base text-black leading-relaxed">
                      Overcomplicated & dragged-out migration process.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <span className="text-neutral-400 text-xl mt-1" aria-hidden="true">✕</span>
                    <p className="text-base text-black leading-relaxed">
                      Outdated, stagnant, and often on-premise software.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - FACE│SCIENT Solutions (Highlighted) */}
            <div className="space-y-8">
              <div className="space-y-6">
                <h3 className="text-2xl sm:text-3xl font-normal text-black mb-12 tracking-tight relative inline-block">
                  <span className="relative">
                    FACE│SCIENT
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-black" aria-hidden="true"></span>
                  </span>
                </h3>
                
                <div className="space-y-8">
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-3xl" role="img" aria-label="Museum">🏛️</span>
                    <p className="text-base text-black leading-relaxed">
                      Purpose-built specifically for facial analysis operations.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-3xl" role="img" aria-label="Simple">💡</span>
                    <p className="text-base text-black leading-relaxed">
                      Simple, modern, and intuitive.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-3xl" role="img" aria-label="Unified">📌</span>
                    <p className="text-base text-black leading-relaxed">
                      A single source of truth.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-3xl" role="img" aria-label="AI-Powered">✨</span>
                    <p className="text-base text-black leading-relaxed">
                      Leverages AI to deliver actionable insights.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4 pb-6 border-b border-neutral-200">
                    <span className="text-3xl" role="img" aria-label="Migration">⚙️</span>
                    <p className="text-base text-black leading-relaxed">
                      Expert-led, streamlined migration process.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <span className="text-3xl" role="img" aria-label="Cloud">☁️</span>
                    <p className="text-base text-black leading-relaxed">
                      Cloud-based, future-ready platform for facial analysis.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom CTA Text - Muse Style */}
          <div className="mt-20 text-center max-w-3xl mx-auto">
            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
              Whether you're considering aesthetic improvements, tracking progress, or simply curious about your facial proportions, FACE│SCIENT provides the scientific foundation you need to make informed decisions.
            </p>
          </div>
        </div>
      </section>

      {/* Upload CTA Section - Clean Muse Design */}
      <section ref={uploadRef} className="fade-in-section py-32 px-6 scroll-mt-20 bg-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          {/* Header - Minimal Muse Style */}
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black mb-8 tracking-tight leading-tight">
              Ready to See
              <br />
              <span className="relative inline-block">
                <span className="relative z-10">FACE│SCIENT in Action?</span>
                <span className="absolute bottom-1 left-0 right-0 h-0.5 bg-black" aria-hidden="true"></span>
              </span>
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto leading-relaxed">
              Upload your photo and receive a comprehensive analysis in seconds, complete with scientific measurements and actionable insights.
            </p>
          </div>

          {/* Upload Form - Clean White Card */}
          <div className="bg-white border border-neutral-200 rounded-lg p-8 sm:p-12 shadow-sm hover:shadow-md transition-shadow duration-300">
            <ImageUpload onImageReady={handleImageReady} onAnalyze={handleAnalyze} analyzing={false} />
          </div>

          {/* Tips Section - Integrated Below */}
          <div className="mt-12 max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-6 text-center">For Best Results</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm text-neutral-600">
              <div className="flex items-start gap-3">
                <span className="text-neutral-400 mt-0.5">•</span>
                <span>Face camera directly with neutral expression</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-neutral-400 mt-0.5">•</span>
                <span>Include full head and neck in frame</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-neutral-400 mt-0.5">•</span>
                <span>Use natural, even lighting</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-neutral-400 mt-0.5">•</span>
                <span>Stand 2 meters from camera</span>
              </div>
              <div className="flex items-start gap-3 sm:col-span-2">
                <span className="text-neutral-400 mt-0.5">•</span>
                <span>Remove glasses and ensure face is clearly visible</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto bg-error-50 border border-error-200 rounded-2xl p-6 shadow-luxury"
        >
          <p className="text-error-900 font-semibold mb-3 text-lg">Analysis Error</p>
          <div className="text-sm text-error-700 leading-relaxed whitespace-pre-line">
            {error}
          </div>
          <button
            onClick={() => setError(null)}
            className="mt-4 text-sm text-error-600 hover:text-error-800 font-normal underline"
          >
            Dismiss
          </button>
        </motion.div>
      )}
    </div>
  );
}
