import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TrendingUp, Zap, Award, ArrowDown, CheckCircle, Target, Clock, AlertCircle } from 'lucide-react';
import { AnalysisResult } from '../services/geminiService';

gsap.registerPlugin(ScrollTrigger);

interface ImmersiveResultsViewProps {
  results: AnalysisResult;
  onReset: () => void;
}

export function ImmersiveResultsView({ results, onReset }: ImmersiveResultsViewProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const transformationRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Normalize scores
  const normalizeScore = (score: number): number => score <= 10 ? score : score / 10;
  
  const currentScore = normalizeScore(results.abs);
  const shortTermScore = normalizeScore(results.shortTerm);
  const maxPotential = normalizeScore(results.longTerm);
  const improvement = maxPotential - currentScore;

  useEffect(() => {
    // Hero section animations
    gsap.fromTo(
      '.hero-content',
      { opacity: 0, y: 100 },
      { 
        opacity: 1, 
        y: 0, 
        duration: 1.5, 
        ease: 'power3.out',
        stagger: 0.2 
      }
    );

    // Scroll progress indicator
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (scrollTop / docHeight) * 100;
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', handleScroll);

    // Transformation arc animation
    gsap.fromTo(
      '.transformation-stage',
      { opacity: 0, scale: 0.8, y: 80 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 1,
        stagger: 0.3,
        ease: 'back.out(1.2)',
        scrollTrigger: {
          trigger: transformationRef.current,
          start: 'top 70%',
          toggleActions: 'play none none reverse',
        },
      }
    );

    // Feature cards stagger
    gsap.fromTo(
      '.feature-card',
      { opacity: 0, x: -60 },
      {
        opacity: 1,
        x: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: featuresRef.current,
          start: 'top 75%',
          toggleActions: 'play none none reverse',
        },
      }
    );

    return () => {
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div className="relative bg-white overflow-hidden">
      {/* Progress indicator */}
      <div className="fixed top-0 left-0 w-full h-1 bg-neutral-200 z-50">
        <motion.div
          className="h-full bg-black"
          style={{ width: `${scrollProgress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      {/* Hero Section */}
      <section 
        ref={heroRef}
        className="min-h-screen flex flex-col items-center justify-center relative px-6 py-20"
      >
        {/* Decorative background */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute top-20 left-10 w-96 h-96 bg-sage-100/10 rounded-full blur-3xl" style={{ animation: 'pulse 8s ease-in-out infinite' }} />
          <div className="absolute bottom-20 right-10 w-80 h-80 bg-neutral-900/5 rounded-full blur-3xl" style={{ animation: 'pulse 10s ease-in-out infinite 2s' }} />
        </div>

        <div className="max-w-5xl mx-auto text-center space-y-12 z-10">
          <motion.div
            className="hero-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <span className="inline-block px-4 py-2 bg-black text-white text-xs uppercase tracking-wider rounded-sm mb-6">
              Analysis Complete
            </span>
          </motion.div>

          <h1 className="hero-content text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-normal text-sage-100 tracking-tight leading-tight">
            Your Transformation
            <br />
            <span className="text-black">Journey Begins</span>
          </h1>

          <p className="hero-content text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto leading-relaxed">
            Discover your unique path to aesthetic excellence with data-driven insights and personalized strategies
          </p>

          {/* Current score spotlight */}
          <motion.div
            className="hero-content inline-flex flex-col items-center bg-white border border-gray-300 rounded-md p-10 shadow-soft-lg"
            whileHover={{ scale: 1.02, boxShadow: '0px 0px 32px rgba(152, 153, 144, 0.3)' }}
            transition={{ duration: 0.3 }}
          >
            <p className="text-xs uppercase tracking-wider text-neutral-500 mb-3">Current Rating</p>
            <div className="relative">
              <svg className="w-40 h-40 transform -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                  fill="none"
                />
                <motion.circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="#000000"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${2 * Math.PI * 70}`}
                  initial={{ strokeDashoffset: 2 * Math.PI * 70 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 70 * (1 - currentScore / 10) }}
                  transition={{ duration: 2, ease: 'easeOut', delay: 0.5 }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-normal text-black">{currentScore.toFixed(1)}</span>
                <span className="text-sm text-neutral-600">/10</span>
              </div>
            </div>
            <p className="text-sm text-neutral-600 mt-4">{results.percentile}th Percentile</p>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="hero-content flex flex-col items-center gap-2 mt-16 opacity-60"
          >
            <span className="text-xs text-neutral-600 uppercase tracking-wider">Discover More</span>
            <ArrowDown className="w-5 h-5 text-neutral-600" />
          </motion.div>
        </div>
      </section>

      {/* Transformation Arc */}
      <section ref={transformationRef} className="min-h-screen py-26 px-6 bg-sage-50 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">Your Path Forward</p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black tracking-tight">
              Transformation Timeline
            </h2>
            <p className="text-base text-neutral-600 mt-6 max-w-2xl mx-auto">
              See how strategic improvements compound over time
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { stage: 'Current', score: currentScore, time: 'Today', icon: AlertCircle, color: '#E11D48' },
              { stage: '3 Months', score: Math.min(currentScore + 0.5, 10), time: 'Quick Wins', icon: Target, color: '#0284C7' },
              { stage: '6 Months', score: shortTermScore, time: 'Solid Progress', icon: TrendingUp, color: '#989990' },
              { stage: 'Max Potential', score: maxPotential, time: '12+ Months', icon: Award, color: '#059669' }
            ].map((stage, idx) => (
              <motion.div
                key={idx}
                className="transformation-stage bg-white border border-gray-300 rounded-md p-8 text-center relative overflow-hidden"
                whileHover={{ y: -5, boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.08)' }}
                transition={{ duration: 0.3 }}
              >
                <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: stage.color }} />
                
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${stage.color}15` }}>
                    <stage.icon className="w-6 h-6" style={{ color: stage.color }} />
                  </div>
                </div>

                <h3 className="text-lg font-normal text-black mb-2">{stage.stage}</h3>
                <p className="text-xs uppercase tracking-wider text-neutral-500 mb-6">{stage.time}</p>
                
                <div className="text-5xl font-normal text-black mb-2">{stage.score.toFixed(1)}</div>
                <p className="text-sm text-neutral-600">/10</p>

                {idx > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <span className="text-sm font-normal" style={{ color: stage.color }}>
                      +{(stage.score - currentScore).toFixed(1)} points
                    </span>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Potential gain highlight */}
          <motion.div
            className="mt-16 bg-white border border-gray-300 rounded-md p-10 text-center"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.6, duration: 0.8 }}
          >
            <Zap className="w-12 h-12 mx-auto mb-4 text-sage-100" />
            <h3 className="text-h2 font-normal text-black mb-3">
              +{improvement.toFixed(1)} Point Potential
            </h3>
            <p className="text-neutral-600">
              That's a <strong className="text-black font-normal">{Math.round(improvement / currentScore * 100)}% improvement</strong> from where you are today
            </p>
          </motion.div>
        </div>
      </section>

      {/* Features Breakdown */}
      <section ref={featuresRef} className="py-26 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">Deep Dive</p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black tracking-tight">
              Feature Analysis
            </h2>
          </div>

          <div className="space-y-4">
            {results.features.map((feature, idx) => {
              const score = normalizeScore(feature.score);
              const percentage = (score / 10) * 100;
              const color = score >= 7 ? '#059669' : score >= 5 ? '#D97706' : '#E11D48';

              return (
                <motion.div
                  key={idx}
                  className="feature-card bg-white border border-gray-300 rounded-md p-6 hover:border-sage-100 transition-all"
                  whileHover={{ x: 5, boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.06)' }}
                >
                  <div className="flex items-center gap-6">
                    <div className="w-48">
                      <h3 className="text-base font-normal text-black mb-1">{feature.name}</h3>
                      <p className="text-xs text-neutral-500">z-score: {feature.z.toFixed(2)}</p>
                    </div>

                    <div className="flex-1">
                      <div className="relative h-4 bg-neutral-200 rounded-full overflow-hidden">
                        <motion.div
                          className="absolute h-full rounded-full"
                          style={{ backgroundColor: color }}
                          initial={{ width: 0 }}
                          whileInView={{ width: `${percentage}%` }}
                          viewport={{ once: true }}
                          transition={{ delay: idx * 0.05, duration: 0.8, ease: 'easeOut' }}
                        />
                      </div>
                      <div className="flex justify-between mt-2">
                        <span className="text-xs text-neutral-600">{feature.measured}</span>
                        <span className="text-xs font-normal" style={{ color }}>{score.toFixed(1)}/10</span>
                      </div>
                    </div>

                    <div className="w-12 text-right">
                      <span className="text-sm font-normal" style={{ color }}>
                        {feature.z > 0 ? '+' : ''}{feature.z.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Action Plan */}
      <section className="py-26 px-6 bg-black text-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-wider text-sage-100 mb-4">Priority Actions</p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight">
              Your Next Steps
            </h2>
          </div>

          <div className="space-y-6">
            {results.topActions.slice(0, 3).map((action, idx) => (
              <motion.div
                key={idx}
                className="bg-neutral-900 border border-neutral-800 rounded-md p-8"
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2, duration: 0.6 }}
                whileHover={{ backgroundColor: '#262626' }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-sage-100 text-black rounded-full flex items-center justify-center font-normal">
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-normal mb-2">{action.action}</h3>
                    <div className="flex gap-6 text-sm text-neutral-400">
                      <span>Impact: <strong className="text-sage-100">+{action.impact} pts</strong></span>
                      <span>Timeline: {idx === 0 ? '3-4 months' : idx === 1 ? '2-3 weeks' : '4-6 weeks'}</span>
                    </div>
                  </div>
                  <CheckCircle className="w-6 h-6 text-sage-100" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Wins vs Long-term */}
      <section className="py-26 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <motion.div
            className="bg-white border border-gray-300 rounded-md p-10"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <Zap className="w-8 h-8 text-sage-100" />
              <h3 className="text-h2 font-normal text-black">Quick Wins</h3>
            </div>
            <ul className="space-y-4">
              {results.shortTermTweaks.map((tweak, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700">{tweak}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            className="bg-white border border-gray-300 rounded-md p-10"
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <Target className="w-8 h-8 text-black" />
              <h3 className="text-h2 font-normal text-black">Long-term Strategy</h3>
            </div>
            <ul className="space-y-4">
              {results.longTermTweaks.map((tweak, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-info-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700">{tweak}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <section className="py-16 px-6 bg-sage-50 border-t border-gray-300">
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-h2 font-normal text-black mb-6">Ready to Begin?</h3>
          <p className="text-neutral-600 mb-8 max-w-2xl mx-auto">
            Your personalized roadmap is complete. Start with quick wins and build momentum toward your aesthetic goals.
          </p>
          <button
            onClick={onReset}
            className="btn-muse"
          >
            Start New Analysis
          </button>

          <div className="mt-12 pt-12 border-t border-gray-300">
            <p className="text-xs text-neutral-600 mb-4">Scientific Citations:</p>
            <div className="space-y-2 text-xs text-neutral-500">
              {results.citations.slice(0, 3).map((citation, idx) => (
                <p key={idx}>{citation}</p>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
