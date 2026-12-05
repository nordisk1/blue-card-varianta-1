/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        fb: {
          bg: '#F0F2F5',
          card: '#FFFFFF',
          blue: '#1877F2',
          text: {
            main: '#050505',
            sec: '#65676B',
          },
          'button-secondary': '#E4E6EB',
          hover: '#F2F2F2',
        },
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        fontFamily: {
          sans: ['"Segoe UI Historic"', '"Segoe UI"', 'Helvetica', 'Arial', 'sans-serif'],
        },
        gold: {
          300: '#fde68a',
          400: '#fbbf24',
          500: '#f59e0b',
        },
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.7s ease-out both',
      },
    },
  },
  plugins: [],
};
