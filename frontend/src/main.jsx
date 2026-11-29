import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/patrick-hand/400.css';
import '@fontsource/caveat/500.css';
import '@fontsource/caveat/700.css';
import App from './App';
import { applyTheme, savedTheme } from './lib/theme';
import './styles.css';

applyTheme(savedTheme());   // before first paint, so a saved choice never flashes the other theme

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
