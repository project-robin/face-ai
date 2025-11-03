/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // PROJECT PHOENIX: Glow Brand Palette
        // Primary Palette
        'glow-gold': '#F59E0B',
        'glow-coral': '#FB7185',
        'glow-sage': '#10B981',

        // Neutral Palette
        'glow-cream': '#FEF3C7',
        'glow-stone': '#78716C',
        'glow-charcoal': '#292524',

        // Accent Palette
        'glow-lavender': '#C084FC',
        'glow-teal': '#14B8A6',

        // Legacy Muse signature sage palette (keeping for backwards compatibility)
        sage: {
          50: '#E4E5DF',
          100: '#989990',
        },
        // Keep primary for backwards compatibility
        primary: {
          50: '#F8FAFC',
          100: '#E4E5DF',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#000000',
          700: '#000000',
          800: '#000000',
          900: '#0F172A',
          950: '#020617',
        },
        accent: {
          50: '#E4E5DF',
          100: '#989990',
          200: '#E4E5DF',
          300: '#989990',
          400: '#989990',
          500: '#989990',
          600: '#989990',
          700: '#989990',
          800: '#989990',
          900: '#989990',
          950: '#989990',
        },
        // Sophisticated Slate - Neutral tones
        neutral: {
          50: '#F8FAFC',  // Soft white background
          100: '#F1F5F9', // Light container
          200: '#E2E8F0', // Subtle borders
          300: '#CBD5E1', // Soft dividers
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569', // Professional text
          700: '#334155', // Strong headings
          800: '#1E293B', // Dark luxury
          900: '#0F172A', // Deep navy
          950: '#020617', // Absolute black
        },
        // Semantic colors
        success: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#10B981',
          600: '#059669', // Primary success
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        warning: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706', // Primary warning
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        info: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0284C7', // Primary info
          700: '#0369A1',
          800: '#075985',
          900: '#0C4A6E',
        },
        error: {
          50: '#FFF1F2',
          100: '#FFE4E6',
          200: '#FECDD3',
          300: '#FDA4AF',
          400: '#FB7185',
          500: '#F43F5E',
          600: '#E11D48', // Primary error
          700: '#BE123C',
          800: '#9F1239',
          900: '#881337',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'hero': ['3.333rem', { lineHeight: '48px', letterSpacing: '-1.072px' }],
        'h2': ['1.667rem', { lineHeight: '26.672px', letterSpacing: '-0.528px' }],
        'h3': ['1.5rem', { lineHeight: '26.4px', letterSpacing: '-0.24px' }],
      },
      spacing: {
        '1.5': '6px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '4.5': '18px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
        '16': '64px',
        '20': '80px',
        '24': '96px',
        '26': '104px',
        '32': '128px',
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(0, 0, 0, 0.04)',
        'soft-md': '0 4px 16px rgba(0, 0, 0, 0.06)',
        'soft-lg': '0 8px 24px rgba(0, 0, 0, 0.08)',
        'soft-xl': '0 12px 32px rgba(0, 0, 0, 0.1)',
        'luxury': '0 10px 40px -10px rgba(124, 58, 237, 0.3), 0 0 20px -5px rgba(245, 158, 11, 0.1)',
        'luxury-lg': '0 20px 60px -15px rgba(124, 58, 237, 0.4), 0 0 30px -10px rgba(245, 158, 11, 0.2)',
        'glow': '0 0 20px rgba(124, 58, 237, 0.3)',
        'glow-gold': '0 0 20px rgba(245, 158, 11, 0.4)',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out',
        'slide-up': 'slideUp 0.6s ease-out',
        'scale-in': 'scaleIn 0.5s ease-out',
        'float': 'float 3s ease-in-out infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'gradient': 'gradient 3s ease infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        gradient: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
    },
  },
  plugins: [],
};
