import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User, Ticket } from 'lucide-react';

export default function Navbar({ user, setUser }: { user: any, setUser: any }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/dashboard" className="flex items-center gap-2">
              <Ticket className="h-6 w-6 text-orange-600" />
              <span className="font-bold text-xl text-gray-900">Temple Darshan</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/profile" className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
              <User className="h-4 w-4" />
              <span>{user.name}</span>
              {user.role === 'admin' && (
                <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-medium">Admin</span>
              )}
            </Link>
            {user.role === 'admin' && (
              <>
                <Link to="/admin" className="text-sm font-medium text-gray-600 hover:text-gray-900">
                  Admin Panel
                </Link>
                <Link to="/scanner" className="text-sm font-medium text-gray-600 hover:text-gray-900">
                  QR Scanner
                </Link>
              </>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-800 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
