import './utils/browserCompat';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './duel-field.css';
import './controls.css';
import './online-pvp-adjustments.css';
import './ranked.css';
import './pvp-screens.css';
import './special-events.css';
import './shop.css';
import './exit-loading.css';
import './profile.css';
import './friends.css';
import './settings.css';
import './free-duel.css';
import './deck-editor.css';
import './legal.css';
import './auth-login.css';
import { App } from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Elemento #root não encontrado');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
