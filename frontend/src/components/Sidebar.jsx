import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Laptop,
  Key,
  Wrench,
  Users,
  ShieldAlert,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const Sidebar = ({ isCollapsed, setIsCollapsed }) => {
  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Assets', path: '/assets', icon: Laptop },
    { name: 'Leases', path: '/leases', icon: Key },
    { name: 'Maintenance', path: '/maintenance', icon: Wrench },
    { name: 'Clients', path: '/clients', icon: Users },
  ];

  return (
    <aside
      className={`bg-sidebar-bg border-r border-border-main flex flex-col h-screen sticky top-0 transition-all duration-300 ease-in-out shrink-0 z-30 ${
        isCollapsed ? 'w-20' : 'w-56'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-border-main gap-3 transition-all duration-300 relative ${
          isCollapsed ? 'px-4 justify-center' : 'px-6 justify-between'
        }`}
      >
        <div className="flex items-center gap-3 overflow-hidden select-none">
          <div className="bg-primary p-1.5 rounded-lg text-white shrink-0">
            <ShieldAlert size={20} />
          </div>
          {!isCollapsed && (
            <span className="font-sans font-bold text-lg tracking-tight text-text-main animate-fade-in truncate">
              AssetFlow
            </span>
          )}
        </div>

        {/* Expand/Collapse Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`p-1 hover:bg-neutral-bg text-text-muted hover:text-text-main rounded-md border border-border-main bg-white transition-all shadow-xs cursor-pointer focus:outline-none ${
            isCollapsed ? 'absolute -right-3 top-4 z-40 p-0.5 rounded-full' : ''
          }`}
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 py-6 px-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            title={isCollapsed ? item.name : undefined}
            className={({ isActive }) =>
              `flex items-center rounded-lg text-sm font-medium transition-all duration-200 relative group ${
                isCollapsed ? 'justify-center py-3 px-0' : 'px-4 py-3 gap-3.5'
              } ${
                isActive
                  ? 'bg-primary-light text-primary'
                  : 'text-text-muted hover:bg-neutral-bg hover:text-text-main'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {/* Active left indicator bar */}
                {isActive && (
                  <span className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-primary rounded-r" />
                )}
                <item.icon
                  size={18}
                  className={`shrink-0 ${
                    isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-main'
                  }`}
                />
                {!isCollapsed && (
                  <span className="truncate transition-opacity duration-200">
                    {item.name}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
