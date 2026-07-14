import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/authSlice';
import { Search, ArrowLeft, LogOut, User } from 'lucide-react';

const Topbar = ({ title, searchQuery, setSearchQuery, backPath, backLabel, searchPlaceholder }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white border-b border-border-main flex items-center justify-between px-8 sticky top-0 z-20">
      
      {/* Left section: Title or Back Link */}
      <div className="flex flex-col justify-center">
        {backPath ? (
          <Link
            to={backPath}
            className="flex items-center gap-1.5 text-xs text-primary font-medium hover:underline mb-0.5"
          >
            <ArrowLeft size={12} />
            <span>{backLabel || 'Back'}</span>
          </Link>
        ) : null}
        <h1 className="text-lg font-bold text-text-main leading-tight tracking-tight">
          {title}
        </h1>
      </div>

      {/* Center section: Search Bar */}
      <div className="flex-1 max-w-md mx-8">
        {setSearchQuery !== undefined ? (
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
              <Search size={16} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder || "Search by Serial Number, MAC Address, Brand..."}
              className="w-full pl-9 pr-4 py-1.5 bg-neutral-bg text-sm text-text-main border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-200"
            />
          </div>
        ) : null}
      </div>

      {/* Right section: System Utilities & Profile */}
      <div className="flex items-center gap-4">
        {/* Profile Dropdown Container */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 hover:bg-neutral-bg p-1.5 rounded-lg transition-colors cursor-pointer focus:outline-none select-none text-left"
          >
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-text-main leading-3">{user?.name || 'Admin User'}</p>
              <span className="text-[10px] text-text-muted tracking-wide capitalize">{user?.role?.replace('_', ' ')}</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold ring-2 ring-primary-light">
              {user?.name?.slice(0, 2).toUpperCase() || 'AD'}
            </div>
          </button>

          {/* Floating Dropdown Modal */}
          {dropdownOpen && (
            <div className="absolute right-0 top-12 mt-2 w-56 bg-white border border-border-main rounded-xl shadow-xl z-50 py-2.5 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Header Context */}
              <div className="px-4 py-2 border-b border-border-main pb-2.5 mb-2">
                <p className="text-xs font-bold text-text-main leading-tight">{user?.name || 'Admin User'}</p>
                <p className="text-[10px] text-text-muted leading-tight mt-0.5 truncate">{user?.email || 'admin@gmail.com'}</p>
              </div>

              {/* Action options */}
              <div className="px-1.5 space-y-0.5">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/clients'); // fallback or route redirect
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text-main hover:bg-neutral-bg rounded-lg transition-colors cursor-pointer"
                >
                  <User size={14} className="text-text-muted" />
                  <span>My Profile</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-light rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
