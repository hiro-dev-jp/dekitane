import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/styles.css';

// 新しい版の Service Worker に切り替わったら、1回だけ読み込み直して 新しい画面にする
// （ホーム画面のアプリは 開き直しても古い版のまま残ることがあるため）
try {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });
  }
} catch (e) {
  // 使えない端末では何もしない
}

createRoot(document.getElementById('root') as HTMLElement).render(<App />);
