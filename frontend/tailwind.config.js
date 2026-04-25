module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Manrope','Inter','system-ui','sans-serif'] },
      colors: { surface: { 0:'#000000',1:'#111111',2:'#161616',3:'#1E1E1E',border:'#2A2A2A' }, ink: { primary:'#FFFFFF',secondary:'#BFBFBF',muted:'#6B6B6B' }},
      keyframes: {
        shimmer: {'0%':{backgroundPosition:'-200% 0'},'100%':{backgroundPosition:'200% 0'}},
        fadeUp: {'0%':{opacity:0,transform:'translateY(16px)'},'100%':{opacity:1,transform:'translateY(0)'}},
        fadeIn: {'0%':{opacity:0},'100%':{opacity:1}},
        slideIn: {'0%':{transform:'translateX(-20px)',opacity:0},'100%':{transform:'translateX(0)',opacity:1}},
        pulse2: {'0%,100%':{opacity:1},'50%':{opacity:0.4}},
        scoreBar: {'0%':{width:'0%'},'100%':{width:'var(--w)'}},
        typing: {'0%,100%':{opacity:1},'50%':{opacity:0}},
      },
      animation: {
        shimmer: 'shimmer 1.8s linear infinite',
        fadeUp: 'fadeUp 0.4s ease both',
        fadeIn: 'fadeIn 0.3s ease both',
        slideIn: 'slideIn 0.3s ease both',
        scoreBar: 'scoreBar 0.9s ease-out both',
        typing: 'typing 1s ease infinite',
      },
    },
  },
  plugins: [],
};
