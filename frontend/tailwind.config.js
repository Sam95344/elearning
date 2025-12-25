/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './app/**/*.{js,jsx}',
    './src/**/*.{js,jsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: '#E6E4DF',
        input: '#E6E4DF',
        ring: '#1A3C34',
        background: '#FDFBF7',
        foreground: '#1A1A1A',
        primary: {
          DEFAULT: '#1A3C34',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#E8E6E1',
          foreground: '#1A3C34',
        },
        destructive: {
          DEFAULT: '#FF4D4D',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: '#F2F0EB',
          foreground: '#6B6965',
        },
        accent: {
          DEFAULT: '#D4F238',
          foreground: '#1A3C34',
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#1A1A1A',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#1A1A1A',
        },
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        heading: ['Manrope', 'sans-serif'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
