import './ui/styles.css';
import { App } from './core/App';

const app = new App();

window.addEventListener('resize', () => app.resize());

// Recuperar a aba depois de horas não deve gerar um dt gigante no próximo frame.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) app.resyncClock();
});

window.addEventListener('beforeunload', () => app.dispose());
