import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  SearchCheck,
  Compass,
  FilePlus2,
  PackageCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`;

export default function Header() {
  const { user, profile, isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();

  const displayName = profile?.name || user?.displayName || user?.email || 'Authenticated User';
  const photoURL = profile?.photoURL || user?.photoURL || null;

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
      <section
        aria-label="Site header bar"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-white hover:text-sky-300"
        >
          <SearchCheck className="h-6 w-6 text-sky-400" aria-hidden="true" />
          <strong>The Lost &amp; Found Detective</strong>
        </Link>

        <nav aria-label="Primary navigation">
          <ul className="flex flex-wrap items-center gap-2">
            <li>
              <NavLink to="/explore" className={navLinkClass}>
                <Compass className="h-4 w-4" aria-hidden="true" />
                Browse Items
              </NavLink>
            </li>
            <li>
              <NavLink to="/report-lost" className={navLinkClass}>
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Report Lost
              </NavLink>
            </li>
            <li>
              <NavLink to="/report-found" className={navLinkClass}>
                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                Report Found
              </NavLink>
            </li>
            <li>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Dashboard
              </NavLink>
            </li>
            {isAuthenticated ? (
              <li className="flex items-center gap-2 pl-1">
                <figure className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                  {photoURL ? (
                    <img
                      src={photoURL}
                      alt={`${displayName} profile`}
                      className="h-6 w-6 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserCircle2 className="h-5 w-5 text-sky-400" aria-hidden="true" />
                  )}
                  <figcaption className="max-w-32 truncate text-xs font-medium text-slate-200">
                    {displayName}
                  </figcaption>
                </figure>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 hover:text-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
              </li>
            ) : (
              <li>
                <NavLink to="/login" className={navLinkClass}>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign In
                </NavLink>
              </li>
            )}
          </ul>
        </nav>
      </section>
    </header>
  );
}
