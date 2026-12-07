import './ui/styles.css';
import { App } from './core/App';

const app = new App();

// Em desenvolvimento o app fica acessível pelo console: ajustar o campo ao vivo
// (forças, brilho, câmera) é muito mais rápido que reeditar e recarregar.
if (import.meta.env.DEV) {
  (globalThis as unknown as { __atman: App }).__atman = app;
}

window.addEventListener('resize', () => app.resize());

// Recuperar a aba depois de horas não deve gerar um dt gigante no próximo frame.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) app.resyncClock();
});

window.addEventListener('beforeunload', () => app.dispose());
