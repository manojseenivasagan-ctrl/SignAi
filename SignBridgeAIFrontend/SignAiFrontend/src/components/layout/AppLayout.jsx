import { APP_INFO } from '../../constants/appInfo';
import { Navbar } from './Navbar';

export function AppLayout({ children }) {
  return (
    <div className="d-flex flex-column min-vh-100">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-grow-1 py-4">
        <div className="container">{children}</div>
      </main>

      <footer className="border-top py-3 bg-white">
        <div className="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 small text-muted">
          <span>
            {APP_INFO.name} <strong>v{APP_INFO.version}</strong> — Accessible two-way communication
          </span>
          <span>Privacy-first: camera &amp; microphone media stay on your device by default</span>
        </div>
      </footer>
    </div>
  );
}
