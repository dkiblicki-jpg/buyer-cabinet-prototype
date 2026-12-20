import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/golos-text';
import '@fontsource-variable/jetbrains-mono';
import App from './App';
import './styles/tokens.css';
import './styles/demo-bar.css';
import './styles/layout.css';
import './styles/status.css';
import './styles/items.css';
import './styles/details.css';
import './styles/responsive.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Не найден контейнер #root для монтирования приложения');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
