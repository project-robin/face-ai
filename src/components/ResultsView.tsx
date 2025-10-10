// import { Star, TrendingDown, Minus } from 'lucide-react'; // Unused for now
import { AnalysisResult } from '../services/geminiService';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ResultsViewProps {
  results: AnalysisResult;
  onReset: () => void;
}

export function ResultsView({ results, onReset }: ResultsViewProps) {
  // Convert scores from 0-100 scale to 0-10 scale for display
  const normalizeScore = (score: number): number => {
    // If score is already in 0-10 range, return as is
    if (score <= 10) return score;
    // If score is in 0-100 range, convert to 0-10
    return score / 10;
  };

  const displayAbs = normalizeScore(results.abs);
  const displayShortTerm = normalizeScore(results.shortTerm);
  const displayLongTerm = normalizeScore(results.longTerm);
  const displaySexualAppeal = normalizeScore(results.sexualAppeal);
  const displayWeakLinkScore = normalizeScore(results.weakLinkScore);

  // Get attractiveness tier based on v2.0 calibration
  const getAttractivenessCategory = (score: number): { label: string; color: string; bgColor: string; description: string } => {
    if (score >= 9.0) return { 
      label: 'Exceptional', 
      color: 'text-purple-600', 
      bgColor: 'bg-purple-50 border-purple-200',
      description: 'Model-tier (Top 5%)'
    };
    if (score >= 7.0) return { 
      label: 'Attractive', 
      color: 'text-emerald-600', 
      bgColor: 'bg-emerald-50 border-emerald-200',
      description: 'Above Average (Top 20-30%)'
    };
    if (score >= 5.0) return { 
      label: 'Average', 
      color: 'text-blue-600', 
      bgColor: 'bg-blue-50 border-blue-200',
      description: 'Normal Range (50th percentile)'
    };
    if (score >= 3.0) return { 
      label: 'Below Average', 
      color: 'text-orange-600', 
      bgColor: 'bg-orange-50 border-orange-200',
      description: 'Needs Improvement'
    };
    return { 
      label: 'Significantly Below Average', 
      color: 'text-red-600', 
      bgColor: 'bg-red-50 border-red-200',
      description: 'Multiple Major Flaws'
    };
  };

  // Unused helper functions - kept for potential future use
  // const getScoreColor = (score: number) => {
  //   if (score >= 9.0) return 'text-purple-600';
  //   if (score >= 8.0) return 'text-emerald-600';
  //   if (score >= 7.0) return 'text-green-600';
  //   if (score >= 6.0) return 'text-blue-600';
  //   if (score >= 5.0) return 'text-neutral-600';
  //   if (score >= 4.0) return 'text-orange-600';
  //   if (score >= 3.0) return 'text-orange-700';
  //   return 'text-red-600';
  // };

  // const getScoreBg = (score: number) => {
  //   if (score >= 9.0) return 'bg-purple-600';
  //   if (score >= 8.0) return 'bg-emerald-600';
  //   if (score >= 7.0) return 'bg-green-600';
  //   if (score >= 6.0) return 'bg-blue-600';
  //   if (score >= 5.0) return 'bg-neutral-500';
  //   if (score >= 4.0) return 'bg-orange-500';
  //   if (score >= 3.0) return 'bg-orange-600';
  //   return 'bg-red-600';
  // };

  // const getScoreIcon = (score: number) => {
  //   if (score >= 7.0) return <Star className="w-5 h-5" />;
  //   if (score >= 5.0) return <Minus className="w-5 h-5" />;
  //   return <TrendingDown className="w-5 h-5" />;
  // };

  const category = getAttractivenessCategory(displayAbs);

  useEffect(() => {
    // GSAP scroll animations for results sections
    gsap.fromTo(
      '.results-fade-in',
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.results-fade-in',
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
      }
    );

    gsap.fromTo(
      '.feature-item',
      { opacity: 0, y: 30 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.feature-item',
          start: 'top 85%',
        },
      }
    );

    return () => {
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-12 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 border-b border-gray-300 pb-8">
        <div>
          <h1 className="text-5xl sm:text-6xl font-normal text-black tracking-tight mb-2">
            Results
          </h1>
          <p className="text-sm text-neutral-600 font-normal">v2.0 Calibrated Assessment</p>
        </div>
        <button
          onClick={onReset}
          className="px-6 py-3 bg-black hover:bg-neutral-900 text-white font-normal rounded-sm transition-all duration-300"
        >
          New Analysis
        </button>
      </div>

      {/* Overall Assessment Card - Muse Minimal */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-neutral-50 rounded-md p-12 border border-gray-300"
      >
        <div className="text-center space-y-8">
          <div>
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">Overall Score</p>
            <div className="flex items-baseline justify-center gap-3 mb-6">
              <span className="text-8xl font-normal text-black">
                {displayAbs.toFixed(1)}
              </span>
              <span className="text-4xl text-neutral-400 font-normal">/10</span>
            </div>
            <p className="text-lg text-neutral-600 font-normal">
              {category.description}
            </p>
          </div>
          
          <div className="inline-block border-t border-gray-300 pt-6">
            <p className="text-sm text-neutral-600 font-normal">
              Better than <span className="font-normal text-black">{results.percentile}%</span> of population
            </p>
          </div>
        </div>

        {/* Score Breakdown - Minimal Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-8 border-t border-gray-300">
          <div className="text-center">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-3">Short-Term</p>
            <p className="text-4xl font-normal text-black mb-2">
              {displayShortTerm.toFixed(1)}
            </p>
            <p className="text-xs text-neutral-600">First impressions</p>
          </div>

          <div className="text-center">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-3">Long-Term</p>
            <p className="text-4xl font-normal text-black mb-2">
              {displayLongTerm.toFixed(1)}
            </p>
            <p className="text-xs text-neutral-600">Relationships</p>
          </div>

          <div className="text-center">
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-3">Sexual Appeal</p>
            <p className="text-4xl font-normal text-black mb-2">
              {displaySexualAppeal.toFixed(1)}
            </p>
            <p className="text-xs text-neutral-600">Attraction</p>
          </div>
        </div>
      </motion.div>

      {/* Weak Link - Minimal */}
      <div className="results-fade-in bg-neutral-50 rounded-md p-8 border border-gray-300">
        <div className="text-center space-y-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">Primary Limiting Factor</p>
            <p className="text-2xl font-normal text-black capitalize mb-6">{results.weakLink}</p>
            <p className="text-5xl font-normal text-black">{displayWeakLinkScore.toFixed(1)}</p>
          </div>
          <p className="text-sm text-neutral-600 max-w-2xl mx-auto">
            This feature has the most significant impact on your overall score
          </p>
        </div>
      </div>

      {/* Priority Actions - Minimal */}
      <div className="py-12 border-t border-gray-300">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-normal text-black mb-3 tracking-tight">
            Priority Actions
          </h2>
          <p className="text-base text-neutral-600">Highest impact improvements</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {results.topActions.map((action, idx) => (
            <div key={idx} className="results-fade-in card-muse p-6 text-center">
              <p className="text-xs uppercase tracking-wider text-neutral-600 mb-4">#{idx + 1}</p>
              <p className="text-base font-normal text-black leading-relaxed mb-4">{action.action}</p>
              <p className="text-sm text-neutral-600">+{action.impact} impact</p>
            </div>
          ))}
        </div>
      </div>

      {/* Feature Analysis - Minimal */}
      <div className="py-12 border-t border-gray-300">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-normal text-black mb-3 tracking-tight">
            Feature Breakdown
          </h2>
          <p className="text-base text-neutral-600">Individual assessments</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.features.map((feature, idx) => {
            const normalizedFeatureScore = normalizeScore(feature.score);
            return (
              <div key={idx} className="feature-item card-muse p-6">
                <div className="text-center mb-6">
                  <h3 className="text-lg font-normal text-black mb-4">{feature.name}</h3>
                  <p className="text-4xl font-normal text-black">
                    {normalizedFeatureScore.toFixed(1)}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">z={feature.z.toFixed(2)}</p>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-neutral-600 mb-2">Measured</p>
                    <p className="text-neutral-800 leading-relaxed">{feature.measured}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-neutral-600 mb-2">Ideal</p>
                    <p className="text-neutral-800 leading-relaxed">{feature.goldilocks}</p>
                  </div>
                  <div className="pt-4 border-t border-gray-300">
                    <p className="text-xs uppercase tracking-wider text-neutral-600 mb-2">Action</p>
                    <p className="text-neutral-900 leading-relaxed font-normal">{feature.leverage}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations - Minimal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-12 border-t border-gray-300">
        <div>
          <h3 className="text-lg font-normal text-black mb-6">Quick Wins</h3>
          <ul className="space-y-3">
            {results.shortTermTweaks.map((tweak, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="text-black mt-0.5 font-normal flex-shrink-0">•</span>
                <span className="text-sm text-neutral-600 leading-relaxed">{tweak}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-lg font-normal text-black mb-6">Long-Term Strategy</h3>
          <ul className="space-y-3">
            {results.longTermTweaks.map((tweak, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="text-black mt-0.5 font-normal flex-shrink-0">•</span>
                <span className="text-sm text-neutral-600 leading-relaxed">{tweak}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Citations - Minimal Footer */}
      <div className="pt-12 border-t border-gray-300">
        <div className="mb-8">
          <h3 className="text-lg font-normal text-black mb-6">Scientific Citations</h3>
          <div className="space-y-2">
            {results.citations.map((citation, idx) => (
              <p key={idx} className="text-xs text-neutral-600 leading-relaxed">
                {citation}
              </p>
            ))}
          </div>
        </div>
        
        <div className="bg-neutral-100 rounded-sm p-6 border border-gray-300">
          <p className="text-xs text-neutral-600 leading-relaxed">
            <span className="font-normal text-black">Disclaimer:</span> This analysis is for informational purposes only. Consult licensed professionals for any medical or cosmetic procedures.
          </p>
        </div>
      </div>
    </div>
  );
}
