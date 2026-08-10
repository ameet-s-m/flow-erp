import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2, Lock, Mail, ArrowRight, ShieldCheck, Zap, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Role } from '../types';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { success, error } = useToast();

  const [email, setEmail] = useState('admin@flowerp.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(email, password);
      success('Welcome back! Successfully authenticated.', 'Login Successful');
      navigate(from, { replace: true });
    } catch (err: any) {
      error(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (role: Role, credEmail: string, credKey: string) => {
    setEmail(credEmail);
    setPassword(credKey);
  };

  const demoAccounts = [
    {
      role: 'ADMIN' as Role,
      title: 'Administrator',
      email: 'admin@flowerp.com',
      tokenKey: 'Admin@123',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      description: 'Full access to CRM, Products, Inventory, Challans, & Reports',
    },
    {
      role: 'SALES' as Role,
      title: 'Sales Operations',
      email: 'sales@flowerp.com',
      tokenKey: 'Sales@123',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      description: 'Manage customers, follow-ups, and create/confirm sales challans',
    },
    {
      role: 'WAREHOUSE' as Role,
      title: 'Warehouse & Logistics',
      email: 'warehouse@flowerp.com',
      tokenKey: 'Warehouse@123',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      description: 'Manage stock levels, IN/OUT adjustments, and view product inventory',
    },
    {
      role: 'ACCOUNTS' as Role,
      title: 'Accounts & Finance',
      email: 'accounts@flowerp.com',
      tokenKey: 'Accounts@123',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      description: 'Review confirmed challans, revenue telemetry, and invoice downloads',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative Glow Elements */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-500 text-white shadow-xl shadow-brand-500/25 mb-4">
          <Building2 className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white">
          Flow<span className="text-brand-400">ERP</span>
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Wholesale & Industrial Distribution Operations Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-4xl relative z-10 px-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          {/* Main Login Form */}
          <div className="md:col-span-6 bg-white/95 backdrop-blur-md rounded-3xl p-8 shadow-2xl border border-white/20 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <ShieldCheck className="w-5 h-5 text-brand-600" />
                <h3 className="text-lg font-bold text-slate-800">Secure Employee Sign In</h3>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Business Email Address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@flowerp.com"
                  leftIcon={<Mail className="w-4 h-4" />}
                />

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  leftIcon={<Lock className="w-4 h-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-slate-400 hover:text-slate-600 focus:outline-none p-1 transition-colors"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 text-slate-600" />
                      ) : (
                        <Eye className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  }
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full mt-2"
                  isLoading={isLoading}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Sign In to Portal
                </Button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-400">
              Protected by JWT session authentication & Role-Based Access Control
            </div>
          </div>

          {/* Quick Demo Switcher Panel for Evaluators */}
          <div className="md:col-span-6 bg-slate-800/80 backdrop-blur-md rounded-3xl p-6 shadow-2xl border border-slate-700/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="flex items-center gap-2 text-sm font-bold text-white">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Quick Evaluator Demo Logins
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                  1-Click Select
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                Click any role card below to auto-fill verified test credentials:
              </p>

              <div className="space-y-2.5">
                {demoAccounts.map((account) => (
                  <button
                    key={account.role}
                    type="button"
                    onClick={() => handleQuickLogin(account.role, account.email, account.tokenKey)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all ${
                      email === account.email
                        ? 'bg-brand-600/20 border-brand-500 shadow-md ring-1 ring-brand-500'
                        : 'bg-slate-900/60 border-slate-700 hover:border-slate-600 hover:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-xs text-white">{account.title}</div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${account.badgeColor}`}>
                        {account.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">{account.description}</div>
                    <div className="text-[10px] font-mono text-slate-500 mt-1">
                      {account.email} / {account.tokenKey}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-700/60 text-[11px] text-slate-400 text-center">
              All demo users are pre-seeded with rich Indian wholesale distributor data.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
