import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/supabaseClient';
import { User, Calendar, Users, Droplet, Heart, Target, CheckCircle, ArrowRight } from 'lucide-react';

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    age: '',
    gender: '',
    ethnicity: '',
    skin_type: '',
    lifestyle_factors: '',
    health_goals: '',
  });

  // Pre-fill form if editing existing profile
  useEffect(() => {
    if (profile && profile.onboarding_completed) {
      setIsEditing(true);
      setFormData({
        age: profile.age?.toString() || '',
        gender: profile.gender || '',
        ethnicity: profile.ethnicity || '',
        skin_type: profile.skin_type || '',
        lifestyle_factors: profile.lifestyle_factors || '',
        health_goals: profile.health_goals || '',
      });
    }
  }, [profile]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('You must be logged in to complete onboarding');
      return;
    }

    // Validate required fields
    if (!formData.age || !formData.gender || !formData.ethnicity) {
      setError('Please fill in all required fields (Age, Gender, Ethnicity)');
      return;
    }

    // Validate age
    const ageNum = parseInt(formData.age);
    if (isNaN(ageNum) || ageNum < 13 || ageNum > 120) {
      setError('Please enter a valid age between 13 and 120');
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await profileService.updateDemographics(user.id, {
        age: ageNum,
        gender: formData.gender,
        ethnicity: formData.ethnicity,
        skin_type: formData.skin_type || null,
        lifestyle_factors: formData.lifestyle_factors || null,
        health_goals: formData.health_goals || null,
        onboarding_completed: true,
      });

      if (updateError) {
        throw updateError;
      }

      await refreshProfile();
      
      // Navigate based on context
      if (isEditing) {
        navigate('/profile'); // Return to profile page after editing
      } else {
        navigate('/analysis'); // Go to analysis after initial onboarding
      }
    } catch (err: any) {
      console.error('Onboarding error:', err);
      setError(err.message || 'Failed to save profile information');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      await profileService.updateDemographics(user.id, {
        onboarding_completed: true,
      });
      await refreshProfile();
      navigate('/analysis');
    } catch (err) {
      console.error('Skip onboarding error:', err);
      navigate('/analysis');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-liquid flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-3xl relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center justify-center w-16 h-16 bg-sage-50 rounded-full mb-6"
          >
            <User className="w-8 h-8 text-sage-100" />
          </motion.div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-normal text-black mb-4 tracking-tight">
            {isEditing ? 'Edit Your Profile' : 'Welcome to FACE│SCIENT'}
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 max-w-2xl mx-auto leading-relaxed">
            {isEditing 
              ? 'Update your demographic information to continue receiving personalized facial analysis results.'
              : 'Help us personalize your facial analysis by sharing a few details about yourself. This enables more accurate, demographic-specific insights.'}
          </p>
        </div>

        {/* Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="glass-card p-8 sm:p-10 md:p-12"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-error-50 border border-error-200 rounded-lg p-4"
              >
                <p className="text-sm text-error-700">{error}</p>
              </motion.div>
            )}

            {/* Age */}
            <div>
              <label htmlFor="age" className="flex items-center gap-2 text-sm font-normal text-black mb-2">
                <Calendar className="w-4 h-4 text-neutral-500" />
                Age <span className="text-error-600">*</span>
              </label>
              <input
                id="age"
                type="number"
                min="13"
                max="120"
                value={formData.age}
                onChange={(e) => handleChange('age', e.target.value)}
                required
                className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-black"
                placeholder="Enter your age"
              />
            </div>

            {/* Gender */}
            <div>
              <label htmlFor="gender" className="flex items-center gap-2 text-sm font-normal text-black mb-2">
                <Users className="w-4 h-4 text-neutral-500" />
                Gender <span className="text-error-600">*</span>
              </label>
              <select
                id="gender"
                value={formData.gender}
                onChange={(e) => handleChange('gender', e.target.value)}
                required
                className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-black bg-white"
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="non-binary">Non-binary</option>
                <option value="prefer-not-to-say">Prefer not to say</option>
              </select>
            </div>

            {/* Ethnicity */}
            <div>
              <label htmlFor="ethnicity" className="flex items-center gap-2 text-sm font-normal text-black mb-2">
                <Users className="w-4 h-4 text-neutral-500" />
                Ethnic Background <span className="text-error-600">*</span>
              </label>
              <select
                id="ethnicity"
                value={formData.ethnicity}
                onChange={(e) => handleChange('ethnicity', e.target.value)}
                required
                className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-black bg-white"
              >
                <option value="">Select ethnic background</option>
                <option value="caucasian">Caucasian/European</option>
                <option value="african">African/African American</option>
                <option value="east-asian">East Asian</option>
                <option value="south-asian">South Asian</option>
                <option value="hispanic">Hispanic/Latino</option>
                <option value="middle-eastern">Middle Eastern</option>
                <option value="mixed">Mixed/Multiracial</option>
                <option value="other">Other</option>
                <option value="prefer-not-to-say">Prefer not to say</option>
              </select>
              <p className="mt-1 text-xs text-neutral-500">
                This helps apply appropriate cephalometric standards for accurate analysis
              </p>
            </div>

            {/* Skin Type */}
            <div>
              <label htmlFor="skin_type" className="flex items-center gap-2 text-sm font-normal text-black mb-2">
                <Droplet className="w-4 h-4 text-neutral-500" />
                Skin Type
              </label>
              <select
                id="skin_type"
                value={formData.skin_type}
                onChange={(e) => handleChange('skin_type', e.target.value)}
                className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-black bg-white"
              >
                <option value="">Select skin type (optional)</option>
                <option value="oily">Oily</option>
                <option value="dry">Dry</option>
                <option value="combination">Combination</option>
                <option value="normal">Normal</option>
                <option value="sensitive">Sensitive</option>
              </select>
            </div>

            {/* Lifestyle Factors */}
            <div>
              <label htmlFor="lifestyle_factors" className="flex items-center gap-2 text-sm font-normal text-black mb-2">
                <Heart className="w-4 h-4 text-neutral-500" />
                Lifestyle Factors
              </label>
              <select
                id="lifestyle_factors"
                value={formData.lifestyle_factors}
                onChange={(e) => handleChange('lifestyle_factors', e.target.value)}
                className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-black bg-white"
              >
                <option value="">Select lifestyle (optional)</option>
                <option value="active">Active (regular exercise)</option>
                <option value="moderate">Moderate activity</option>
                <option value="sedentary">Sedentary</option>
                <option value="athlete">Athlete/High performance</option>
              </select>
              <p className="mt-1 text-xs text-neutral-500">
                Helps provide relevant skincare and wellness recommendations
              </p>
            </div>

            {/* Health Goals */}
            <div>
              <label htmlFor="health_goals" className="flex items-center gap-2 text-sm font-normal text-black mb-2">
                <Target className="w-4 h-4 text-neutral-500" />
                Health & Beauty Goals
              </label>
              <textarea
                id="health_goals"
                value={formData.health_goals}
                onChange={(e) => handleChange('health_goals', e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-black resize-none"
                placeholder="e.g., Improve skin texture, reduce fine lines, enhance facial symmetry..."
              />
              <p className="mt-1 text-xs text-neutral-500">
                Optional: Share your goals for personalized recommendations
              </p>
            </div>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={loading}
                  className="flex-1 px-8 py-3 border border-neutral-300 text-black rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-normal"
                >
                  Skip for now
                </button>
              )}
              {isEditing && (
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  disabled={loading}
                  className="flex-1 px-8 py-3 border border-neutral-300 text-black rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-normal"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-8 py-3 btn-glass flex items-center justify-center gap-2"
              >
                {loading ? (
                  'Saving...'
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    {isEditing ? 'Update Profile' : 'Complete Setup'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>

        {/* Privacy Notice */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 text-center"
        >
          <p className="text-xs text-neutral-500 max-w-xl mx-auto">
            🔒 Your information is encrypted and used solely to improve analysis accuracy. We never share your personal data with third parties.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
