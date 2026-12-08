import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-900/70">
      <section
        aria-label="Footer summary"
        className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <article className="space-y-1">
          <p className="font-semibold text-slate-200">The Lost &amp; Found Detective</p>
          <p>
            Agentic multimodal matching, blind ownership verification, and safe item recovery.
          </p>
          <small className="block text-slate-500">
            Built with Semantic HTML5 &amp; WCAG 2.1 AA landmarks
          </small>
        </article>

        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap items-center gap-5">
            <li>
              <Link to="/" className="hover:text-sky-300">
                Home
              </Link>
            </li>
            <li>
              <Link to="/explore" className="hover:text-sky-300">
                Browse Items
              </Link>
            </li>
            <li>
              <Link to="/report-lost" className="hover:text-sky-300">
                Report Lost
              </Link>
            </li>
            <li>
              <Link to="/report-found" className="hover:text-sky-300">
                Report Found
              </Link>
            </li>
            <li>
              <Link to="/dashboard" className="hover:text-sky-300">
                Dashboard
              </Link>
            </li>
          </ul>
        </nav>
      </section>
    </footer>
  );
}
