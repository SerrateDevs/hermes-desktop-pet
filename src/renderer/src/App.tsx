/**
 * App — root renderer component.
 *
 * Multi-window routing:
 *  - Default route (#)  → Pet window (transparent, small, walks around)
 *  - #/chat              → Chat window (transparent panel)
 *  - #/settings         → Settings window (normal OS window)
 *
 * Each window loads the same index.html but shows a different component
 * based on the hash route.
 */

import { useState, useEffect } from 'react';
import Pet from './components/Pet';
import ChatPanel from './components/ChatPanel';
import SettingsPanel from './components/SettingsPanel';

type Route = 'pet' | 'chat' | 'settings';

function getRoute(): Route {
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  if (hash === '#/chat') return 'chat';
  if (hash === '#/settings') return 'settings';
  return 'pet';
}

export default function App() {
  const [route, setRoute] = useState<Route>(getRoute);

  useEffect(() => {
    const handler = () => setRoute(getRoute());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  if (route === 'settings') {
    return <SettingsPanel />;
  }

  if (route === 'chat') {
    return (
      <>
        <style>{keyframes}</style>
        <ChatPanel />
      </>
    );
  }

  return (
    <>
      <style>{keyframes}</style>
      <Pet />
    </>
  );
}

// ── CSS keyframes injected as a string ─────────────────────────────

const keyframes = `
@keyframes pet-walk-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes pet-idle-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2px); }
}
@keyframes pet-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.03); }
}
@keyframes pet-think-bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
@keyframes pet-z-float {
  0% { transform: translateY(0) scale(1); opacity: 0.6; }
  50% { transform: translateY(-8px) scale(1.2); opacity: 1; }
  100% { transform: translateY(-16px) scale(0.8); opacity: 0; }
}
@keyframes pet-talk {
  0% { height: 4px; }
  100% { height: 8px; }
}
@keyframes pet-yawn {
  0%, 100% { transform: translateX(-50%) scale(1); }
  50% { transform: translateX(-50%) scale(1.5); }
}
@keyframes pet-think-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}
@keyframes chat-slide-up {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
@keyframes chat-typing-dot {
  0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
  30% { opacity: 1; transform: translateY(-3px); }
}
@keyframes menu-appear {
  from { opacity: 0; transform: scale(0.95) translateY(-4px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
`;
