/** @type {import('tailwindcss').Config} */
// NexaHire Design System (Google Stitch) — locked tokens. See docs/design-system.md
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#4F46E5', container: '#EEF2FF', onContainer: '#3730A3' },
        verified: { DEFAULT: '#10B981', text: '#047857', bg: '#ECFDF5' },
        pending: { DEFAULT: '#F59E0B', text: '#B45309', bg: '#FFFBEB' },
        error: { DEFAULT: '#DC2626', bg: '#FEF2F2' },
        canvas: '#F8FAFC',
        card: '#FFFFFF',
        line: '#E2E8F0',
        ink: '#0F172A',
        muted: '#64748B',
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Red Hat Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { card: '12px', control: '8px', pill: '9999px' },
      boxShadow: { card: '0 1px 2px rgba(15, 23, 42, 0.04)' },
      transitionDuration: { state: '120ms', surface: '200ms' },
    },
  },
  plugins: [],
};
