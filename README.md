# OptiPortafolio Bolivia
Página web (HTML + JavaScript, sin backend) que compara un portafolio actual con alternativas optimizadas y genera una recomendación.

- Abrir: doble clic en `index.html`, o publicar con GitHub Pages (Settings > Pages > rama main, carpeta root).
- `js/finance.js`: algoritmos (Markowitz, mínimo riesgo, máximo Sharpe, paridad de riesgo, Black-Litterman).
- `js/data.js`: lectura de Excel/CSV y cálculo de retornos, volatilidades y correlaciones desde un histórico.
- `js/recommend.js`: recomendación según el perfil (conservador, moderado, agresivo) y plan de rebalanceo.
- `js/extra2.js`: backtest (prueba ciega 70/30) e informe con IA (API de Anthropic, solo uso local).
- `js/app.js` y `js/extra.js`: interfaz. `js/xlsx.full.min.js`: librería SheetJS para leer Excel.
- `ejemplos/`: archivos de prueba (tabla de portafolio e histórico de precios, en Excel y CSV).
- Equipo: Zarai Ramirez Civera, Adrian Sanchez, Sara Medina.
