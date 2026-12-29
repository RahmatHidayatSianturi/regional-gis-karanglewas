/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        gis: {
          primary: '#315B72',
          'primary-hover': '#274A5D',
          'primary-light': '#EAF1F5',
          secondary: '#6B91A5',
          accent: '#A9C5B5',
          bg: '#F5F7FA',
          surface: '#FFFFFF',
          text: '#263445',
          muted: '#718096',
          border: '#E5EAF0',
        },
        cat: {
          kesehatan: '#6C9B87',
          pendidikan: '#7397C1',
          pemerintahan: '#8C86B8',
          transportasi: '#D6A66D',
          ruangpublik: '#78AFA2',
          darurat: '#D98282',
        },
      },
      borderRadius: {
        gis: '12px',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(38, 52, 69, 0.04), 0 1px 3px 0 rgba(38, 52, 69, 0.03)',
        panel: '0 6px 20px -4px rgba(38, 52, 69, 0.08), 0 2px 6px -1px rgba(38, 52, 69, 0.04)',
      },
    },
  },
  plugins: [],
};
