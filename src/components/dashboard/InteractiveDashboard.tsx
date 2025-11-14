import { useState, useEffect, useRef } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Target, Zap, AlertCircle, CheckCircle, Clock, Award } from 'lucide-react';
import { AnalysisResult } from '../../services/geminiService';
import { MetricCard } from './MetricCard';
import { ActionCard } from './ActionCard';
import { ProgressBar } from './ProgressBar';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface InteractiveDashboardProps {
  results: AnalysisResult;
  onReset: () => void;
}

export function InteractiveDashboard({ results, onReset }: InteractiveDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [scrollProgress, setScrollProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Safety check: Ensure arrays exist
  if (!results.features || !Array.isArray(results.features)) {
    results.features = [];
  }
  if (!results.topActions || !Array.isArray(results.topActions)) {
    results.topActions = [];
  }

  // Normalize scores (handle both 0-10 and 0-100 scales)
  const normalizeScore = (score: number): number => {
    return score <= 10 ? score : score / 10;
  };

  const displayAbs = normalizeScore(results.abs);
  const displayShortTerm = normalizeScore(results.shortTerm);
  const displayLongTerm = normalizeScore(results.longTerm);
  const displayWeakLinkScore = normalizeScore(results.weakLinkScore);

  // Rating progression data for line chart
  const ratingData = [
    { stage: 'Current', rating: displayAbs, percentile: results.percentile, color: '#E11D48' }, // error-600
    { stage: '3 Months', rating: Math.min(displayAbs + 0.5, 10), percentile: results.percentile + 10, color: '#0284C7' }, // info-600
    { stage: '6 Months', rating: displayShortTerm, percentile: results.percentile + 20, color: '#0284C7' }, // info-600
    { stage: 'Max Potential', rating: displayLongTerm, percentile: Math.min(results.percentile + 30, 95), color: '#059669' } // success-600
  ];

  // Feature impact data for bar chart
  const failoHaloData = results.features.map(feature => ({
    feature: typeof feature.name === 'string' ? feature.name : String(feature.name || 'Feature'),
    score: normalizeScore(feature.score || 0) * 10, // Convert to 0-100 for visualization
    type: (feature.score || 0) >= 60 ? 'halo' : (feature.score || 0) >= 40 ? 'neutral' : 'failo',
    impact: feature.z || 0
  }));

  // Improvement potential data
  const improvementPotential = results.features.slice(0, 5).map(feature => ({
    category: (typeof feature.name === 'string' && feature.name) ? feature.name.split(' ')[0] : String(feature.name || 'Feature'), // Shorten names
    current: normalizeScore(feature.score) * 10,
    potential: Math.min(normalizeScore(feature.score) * 10 + 20, 95)
  }));

  // Timeline data
  const timelineData = [
    { week: 'Week 1-2', progress: 5 },
    { week: 'Month 1', progress: 15 },
    { week: 'Month 2', progress: 35 },
    { week: 'Month 3', progress: 50 },
    { week: 'Month 4', progress: 70 },
    { week: 'Month 6', progress: 90 },
  ];

  // Symmetry radar chart data (mock - you can enhance this with real data)
  const symmetryData = [
    { feature: 'Eyes', left: 85, right: 82 },
    { feature: 'Eyebrows', left: 80, right: 83 },
    { feature: 'Cheeks', left: 78, right: 80 },
    { feature: 'Jawline', left: 75, right: 77 },
    { feature: 'Lips', left: 88, right: 87 },
  ];

  // Priority actions with enhanced data
  const tier1Actions = results.topActions.map((action, idx) => {
    const actionStr = typeof action.action === 'string' ? action.action : String(action.action || 'Action');
    return {
      title: actionStr.split(',')[0] || actionStr,
      priority: idx === 0 ? 'CRITICAL' as const : 'HIGH' as const,
      impact: `+${action.impact} points`,
      timeline: idx === 0 ? '3-4 months' : idx === 1 ? '2-3 weeks' : '4-6 weeks',
      steps: actionStr.split('.').filter(s => s.trim().length > 0),
      cost: idx === 0 ? '$50-100/month' : idx === 1 ? '$30-50' : '$80-120',
      difficulty: idx === 0 ? 'High discipline required' : idx === 1 ? 'Easy' : 'Medium'
    };
  });

  const tabs = [
    { id: 'overview', label: 'Glow Overview' },
    { id: 'roadmap', label: 'Styling Roadmap' },
    { id: 'analysis', label: 'Deep Dive' },
    { id: 'features', label: 'Feature Stories' }
  ];

  useEffect(() => {
    // Scroll progress indicator
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (scrollTop / docHeight) * 100;
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', handleScroll);

    // Animate cards on scroll
    gsap.fromTo(
      '.fade-in-card',
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        },
      }
    );

    return () => {
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
      window.removeEventListener('scroll', handleScroll);
    };
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-liquid p-4 md:p-8 relative">
      {/* Scroll progress indicator */}
      <div className="fixed top-0 left-0 w-full h-1 bg-neutral-200 z-50">
        <motion.div
          className="h-full bg-black"
          style={{ width: `${scrollProgress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      {/* Decorative background elements */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-96 h-96 bg-sage-100/5 rounded-full blur-3xl" style={{ animation: 'pulse 8s ease-in-out infinite' }} />
        <div className="absolute bottom-20 left-10 w-80 h-80 bg-neutral-900/3 rounded-full blur-3xl" style={{ animation: 'pulse 10s ease-in-out infinite 2s' }} />
      </div>

      <div className="max-w-7xl mx-auto relative z-10" ref={containerRef}>
        {/* Header */}
        <motion.div
          className="glass-card p-4 sm:p-6 md:p-8 lg:p-10 mb-6 sm:mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-black font-normal mb-1 tracking-tight">Your Glow Journey</h1>
              <p className="text-neutral-600 text-xs sm:text-sm font-normal">Confident styling guidance grounded in evidence.</p>
            </div>
          </div>
        </motion.div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <MetricCard
            title="CURRENT GLOW"
            value={`${displayAbs.toFixed(1)}/10`}
            subtitle={`${results.percentile}th percentile`}
            icon={AlertCircle}
            color="#E11D48"
            trend="Glow boost available"
            delay={0}
          />
          <MetricCard
            title="30-DAY BOOST"
            value={`${displayShortTerm.toFixed(1)}/10`}
            subtitle="Momentum next month"
            icon={Target}
            color="#0284C7"
            delay={0.1}
          />
          <MetricCard
            title="SIGNATURE POTENTIAL"
            value={`${displayLongTerm.toFixed(1)}/10`}
            subtitle={`+${(displayLongTerm - displayAbs).toFixed(1)} point gain`}
            icon={Award}
            color="#989990"
            trend={`Glow lift +${Math.round((displayLongTerm - displayAbs) * 10)}%`}
            delay={0.2}
          />
          <MetricCard
            title="STYLE TIMELINE"
            value="6-12 months"
            subtitle="To full glow"
            icon={Clock}
            color="#989990"
            delay={0.3}
          />
        </div>

        {/* Tabs - Horizontal Scroll on Mobile */}
        <div className="glass-card mb-6 sm:mb-8 overflow-hidden">
          <div className="flex overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory -mx-px">
            {tabs.map((tab, index) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 min-w-[90px] sm:min-w-[110px] md:flex-1 py-2.5 sm:py-3 px-3 sm:px-4 md:px-6 font-normal text-[10px] sm:text-xs uppercase tracking-wider transition-all snap-start touch-manipulation ${
                  activeTab === tab.id
                    ? 'bg-black text-white shadow-sm'
                    : 'bg-white text-neutral-600 hover:bg-sage-50 border-r border-gray-300'
                } ${index === tabs.length - 1 ? 'border-r-0' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Transformation Path */}
            <motion.div 
              className="fade-in-card glass-card p-4 md:p-8"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-h2 font-normal mb-4 md:mb-6 text-black">Your Glow Path</h2>
              <div className="h-[240px] md:h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={ratingData}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="stage" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="rating" 
                      stroke="#989990" 
                      strokeWidth={2} 
                      dot={{ r: 5, fill: '#989990' }}
                      activeDot={{ r: 7, fill: '#000000' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-4 md:mt-8">
                {ratingData.map((stage, idx) => (
                  <div key={idx} className="text-center p-3 sm:p-4 glass-card-sage">
                    <p className="text-[11px] sm:text-xs text-neutral-500 mb-1 uppercase tracking-wide truncate">{stage.stage}</p>
                    <p className="text-xl sm:text-h3 font-normal text-black">
                      {stage.rating.toFixed(1)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-neutral-600">Top {100 - stage.percentile}%</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Feature Impact */}
            <motion.div 
              className="fade-in-card glass-card p-4 md:p-8"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-h2 font-normal mb-6 text-black">How Each Feature Supports Your Glow</h2>
              <div className="space-y-4">
                {failoHaloData.map((item, idx) => {
                  const color = item.type === 'halo' ? '#059669' : item.type === 'neutral' ? '#D97706' : '#E11D48';
                  return (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                      <div className="w-full sm:w-48 text-sm font-medium text-gray-700 truncate text-center sm:text-left">
                        {item.feature}
                      </div>
                      <div className="flex-1 w-full">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-4 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${item.score}%` }}
                              transition={{ delay: idx * 0.05, duration: 0.6 }}
                              className="h-4 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                          </div>
                          <span className="text-sm font-bold w-14 text-right" style={{ color }}>
                            {item.impact > 0 ? '+' : ''}{item.impact.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Improvement Potential */}
            <motion.div 
              className="fade-in-card feature-card-glass"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-h2 font-normal mb-6 text-black">Where to Focus Next</h2>
              <div className="h-[340px] md:h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={improvementPotential}
                    margin={{ top: 20, right: 12, left: -12, bottom: 70 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis 
                      dataKey="category" 
                      angle={-40}
                      textAnchor="end"
                      height={70}
                      tick={{ fontSize: 11 }}
                      interval={0}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} iconType="square" />
                    <Bar dataKey="current" fill="#CBD5E1" name="Current" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="potential" fill="#989990" name="Potential" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </motion.div>
        )}

        {activeTab === 'roadmap' && (
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Critical Actions */}
            <motion.div 
              className="fade-in-card feature-card-glass"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <Zap size={24} className="text-black" />
                <h2 className="text-h2 font-normal text-black">Stylist-Picked Priorities</h2>
                <span className="ml-auto bg-black text-white px-4 py-1.5 rounded-sm text-xs font-normal uppercase tracking-wider">
                  START HERE
                </span>
              </div>
              <div className="space-y-4">
                {tier1Actions.map((action, idx) => (
                  <ActionCard key={idx} action={action} index={idx} />
                ))}
              </div>
            </motion.div>

            {/* Timeline */}
            <motion.div 
              className="fade-in-card feature-card-glass"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-h2 font-normal mb-6 text-black">Confidence Timeline</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="progress" fill="#989990" radius={[2, 2, 0, 0]}>
                    {timelineData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.progress === 100 ? '#000000' : '#989990'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Quick Wins & Long-term */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div 
                className="fade-in-card feature-card-glass"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="text-black" size={20} />
                  <h3 className="text-h3 font-normal text-black">Quick Glow Wins</h3>
                </div>
                <ul className="space-y-3">
                  {results.shortTermTweaks.map((tweak, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-black mt-1">•</span>
                      <span className="text-sm text-neutral-700">{tweak}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div 
                className="fade-in-card feature-card-glass"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Target className="text-black" size={20} />
                  <h3 className="text-h3 font-normal text-black">Long-Term Glow Plan</h3>
                </div>
                <ul className="space-y-3">
                  {results.longTermTweaks.map((tweak, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-black mt-1">•</span>
                      <span className="text-sm text-neutral-700">{tweak}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </motion.div>
        )}

        {activeTab === 'analysis' && (
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Weak Link Analysis */}
            <motion.div 
              className="fade-in-card feature-card-glass"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-center">
                <p className="text-xs uppercase tracking-wider text-neutral-500 mb-2">Top Opportunity</p>
                <h3 className="text-h2 font-normal text-black mb-4">{results.weakLink}</h3>
                <div className="inline-flex items-center gap-4 bg-sage-50 border border-sage-100 rounded-sm p-6">
                  <span className="text-hero font-normal text-black">
                    {displayWeakLinkScore.toFixed(1)}
                  </span>
                  <div className="text-left">
                    <p className="text-sm text-neutral-600">Current Glow</p>
                    <p className="text-xs text-neutral-500">Biggest improvement opportunity</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Symmetry Analysis */}
            <motion.div 
              className="fade-in-card feature-card-glass"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-h2 font-normal mb-6 text-black">Symmetry Insights</h2>
              <ResponsiveContainer width="100%" height={400}>
                <RadarChart data={symmetryData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="feature" />
                  <PolarRadiusAxis domain={[0, 100]} />
                  <Radar name="Left Side" dataKey="left" stroke="#989990" fill="#989990" fillOpacity={0.3} />
                  <Radar name="Right Side" dataKey="right" stroke="#000000" fill="#000000" fillOpacity={0.2} />
                  <Legend />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Regional Analysis */}
            <motion.div 
              className="fade-in-card feature-card-glass"
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-h2 font-normal mb-6 text-black">Regional Glow Readout</h2>
              <div className="space-y-4">
                {results.features.map((feature, idx) => {
                  const score = normalizeScore(feature.score);
                  const color = score >= 7 ? '#10b981' : score >= 5 ? '#f59e0b' : '#ef4444';
                  return (
                    <ProgressBar
                      key={idx}
                      value={score}
                      max={10}
                      color={color}
                      label={feature.name}
                      delay={idx * 0.05}
                    />
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}

        {activeTab === 'features' && (
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-h2 font-normal text-black mb-6">Detailed Glow Breakdown</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {results.features.map((feature, idx) => {
                const score = normalizeScore(feature.score);
                const color = score >= 7 ? '#059669' : score >= 5 ? '#D97706' : '#E11D48';
                
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1, duration: 0.5 }}
                    className="feature-card-glass"
                  >
                    <div className="text-center mb-4">
                      <h3 className="text-base font-normal text-black mb-3">{feature.name}</h3>
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border-2" style={{ borderColor: color }}>
                        <span className="text-xl font-normal" style={{ color }}>
                          {score.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-2">z-score: {feature.z.toFixed(2)}</p>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-xs uppercase text-neutral-500 font-normal mb-1 tracking-wide">Measured</p>
                        <p className="text-neutral-700">{feature.measured}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase text-neutral-500 font-normal mb-1 tracking-wide">Ideal</p>
                        <p className="text-neutral-700">{feature.goldilocks}</p>
                      </div>
                      <div className="pt-3 border-t border-gray-200">
                        <p className="text-xs uppercase text-neutral-500 font-normal mb-1 tracking-wide">Action</p>
                        <p className="text-black font-normal">{feature.leverage}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <motion.div 
          className="mt-12 feature-card-glass"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-h3 font-normal text-black mb-4">Evidence Sources</h3>
              <div className="space-y-2">
                {results.citations && results.citations.length > 0 ? (
                  results.citations.map((citation, idx) => (
                    <p key={idx} className="text-xs text-neutral-600">{citation}</p>
                  ))
                ) : (
                  <p className="text-xs text-neutral-500">No citations were provided for this recommendation.</p>
                )}
              </div>
            </div>
            <div className="flex flex-col justify-between">
              <div className="bg-sage-50 border border-sage-100 rounded-sm p-4 mb-4">
                <p className="text-xs text-neutral-600">
                  <span className="font-normal text-black">Disclaimer:</span> This analysis is for informational purposes only. Consult licensed professionals for any medical or cosmetic procedures.
                </p>
              </div>
              <button
                onClick={onReset}
                className="btn-muse w-full"
              >
                Start New Glow Report
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
