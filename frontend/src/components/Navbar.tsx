import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'text-sm font-semibold text-gray-900 underline underline-offset-4'
      : 'text-sm text-gray-600 hover:text-gray-900';

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="text-base font-semibold text-gray-900">
          Event Ticket Booking
        </Link>

        <nav className="flex flex-wrap items-center gap-4">
          {user ? (
            <>
              <NavLink to="/" end className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/my-bookings" className={linkClass}>
                My Bookings
              </NavLink>
              {user.role === 'ADMIN' && (
                <NavLink to="/admin/events" className={linkClass}>
                  Admin
                </NavLink>
              )}
              <span className="text-sm text-gray-500">
                {user.name} ({user.role === 'ADMIN' ? 'Admin' : 'User'})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Sign In
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
