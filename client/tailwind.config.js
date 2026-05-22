/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sage: {
          300: '#C2D4A0',
          500: '#8FAF6E',
          700: '#6B8E4E',
          900: '#4A6635',
        },
        cream: {
          50: '#FDF6E3',
          100: '#F4E8C8',
          200: '#E8E8C8',
        },
        forest: {
          700: '#3B4A2F',
          900: '#2A3622',
        },
        mist: {
          100: '#F8F5EC',
        },
        ink: {
          500: '#5C6B4F',
          700: '#3B4A2F',
        },
        danger: { 500: '#C75B4A' },
        warning: { 500: '#D4A84B' },
      },
      fontFamily: {
        serif: ['Fraunces', 'ui-serif', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(58, 70, 47, 0.08)',
        lift: '0 12px 32px -8px rgba(58, 70, 47, 0.18)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: 0, transform: 'translateY(8px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'slide-down': {
          from: { opacity: 0, transform: 'translateY(-4px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float-y': {
          '0%, 100%': { transform: 'translateY(-2px)' },
          '50%': { transform: 'translateY(2px)' },
        },
        'shake-x': {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-4px)' },
          '40%, 80%': { transform: 'translateX(4px)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 300ms cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-down': 'slide-down 150ms cubic-bezier(0.4, 0, 0.2, 1)',
        'shimmer': 'shimmer 1.6s linear infinite',
        'float-y': 'float-y 3s cubic-bezier(0.4, 0, 0.2, 1) infinite',
        'shake-x': 'shake-x 320ms cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
