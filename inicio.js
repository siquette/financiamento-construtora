/* Veste o visual escolhido antes de a tela aparecer, para não piscar. */
try { document.documentElement.dataset.tema = localStorage.getItem('construtora-visual') || 'neon'; } catch (e) { document.documentElement.dataset.tema = 'neon'; }
