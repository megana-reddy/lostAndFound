import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

/**
 * Root semantic page shell.
 * Guarantees exactly one <main> landmark per rendered route.
 */
export default function MainLayout() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main id="main-content" className="mx-auto min-h-[calc(100vh-11rem)] w-full max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
