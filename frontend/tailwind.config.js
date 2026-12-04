/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: 'var(--servana-bg)',
          soft: 'var(--servana-bg-soft)',
          deep: 'var(--servana-navy)',
        },
        brand: {
          teal: 'var(--servana-teal)',
          turquoise: 'var(--servana-turquoise)',
          cyan: 'var(--servana-cyan)',
          blue: 'var(--servana-blue)',
        },
        navy: {
          950: '#06101F',
          900: '#0A1A2F',
          800: '#102744',
          700: '#173456',
          600: '#214566',
          500: '#2E5A7C',
        },
        teal: {
          50: '#ECFDF8',
          100: '#D1FAEE',
          200: '#A7F3D0',
          300: '#6EE7C7',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
        },
        cloud: '#F5F8FC',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 35px -12px rgba(10, 26, 47, 0.16)',
        lift: '0 24px 60px -20px rgba(10, 26, 47, 0.28)',
        glow: '0 12px 36px -10px rgba(13, 148, 136, 0.55)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out both',
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}
