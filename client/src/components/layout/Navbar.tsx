import React, { useState, useRef, useEffect } from 'react';
import { Menu, LogOut, ChevronDown, UserCheck, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Role } from '../../types';
import { RoleBadge } from '../common/Badge';

interface NavbarProps {
  onMenuToggle: () => void;
  pageTitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuToggle, pageTitle = 'Dashboard' }) => {
  const { user, logout, switchDemoRole } = useAuth();
  const { info } = useToast();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRoleSwitch = async (role: Role) => {
    try {
      await switchDemoRole(role);
      info(`Switched active session to ${role} Role`, 'Role Changed');
      setDropdownOpen(false);
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 sm:px-8 backdrop-blur-md">
      {/* Left section: Hamburger & Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-800 tracking-tight">{pageTitle}</h1>
      </div>

      {/* Right section: Demo Role Switcher & User Profile Menu */}
      <div className="flex items-center gap-3">
        {/* Quick Demo Switcher Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3 py-1.5 text-xs font-semibold text-indigo-900 transition-all hover:bg-indigo-100 shadow-sm"
          >
            <Shield className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Role:</span>
            <span className="font-bold text-indigo-700">{user?.role}</span>
            <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150 z-50">
              <div className="px-3 py-2 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1-Click Role Switcher
              </div>
              {(['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'] as Role[]).map((r) => (
                <button
                  key={r}
                  onClick={() => handleRoleSwitch(r)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                    user?.role === r
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5" />
                    {r}
                  </span>
                  {user?.role === r && <span className="text-[10px] text-indigo-600 font-bold">Active</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* User Info & Logout Button */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-bold text-slate-800">{user?.name}</span>
            <span className="text-[11px] text-slate-400 truncate max-w-[140px]">{user?.email}</span>
          </div>

          <button
            onClick={logout}
            title="Log Out"
            className="flex items-center justify-center p-2 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors border border-transparent hover:border-rose-100"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
