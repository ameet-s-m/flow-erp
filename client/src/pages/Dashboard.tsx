import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Package,
  IndianRupee,
  AlertTriangle,
  FileText,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Phone,
  Plus,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { dashboardApi } from '../api/dashboard.api';
import { DashboardMetrics } from '../types';
import { StatCard } from '../components/common/StatCard';
import { LoadingSpinner } from '../components/common/LoadingState';
import { Badge, CustomerStatusBadge, CustomerTypeBadge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { RoleGate } from '../components/layout/RoleGate';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await dashboardApi.getMetrics();
        setMetrics(data);
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (isLoading) {
    return <LoadingSpinner message="Aggregating operational metrics..." size="lg" />;
  }

  if (!metrics) {
    return <div className="text-center text-slate-500 py-12">Failed to load metrics.</div>;
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Operations Portal</span>
              <span>•</span>
              <span className="bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-400/30 text-indigo-200">
                {user?.role} Access
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.name}!
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-xl">
              Apex Electrical & Industrial Supplies — Wholesale Distribution & Inventory ERP
            </p>
          </div>

          {/* Quick Action Shortcuts */}
          <div className="flex flex-wrap items-center gap-2.5">
            <RoleGate allowedRoles={['ADMIN', 'SALES']}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => navigate('/challans/create')}
              >
                New Challan
              </Button>
            </RoleGate>

            <RoleGate allowedRoles={['ADMIN', 'SALES']}>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Users className="w-4 h-4" />}
                onClick={() => navigate('/customers')}
              >
                Add Customer
              </Button>
            </RoleGate>

            <RoleGate allowedRoles={['ADMIN', 'WAREHOUSE']}>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Package className="w-4 h-4" />}
                onClick={() => navigate('/products')}
              >
                Manage Stock
              </Button>
            </RoleGate>
          </div>
        </div>
      </div>

      {/* Low Stock Warning Banner */}
      {metrics.inventory.lowStockCount > 0 && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 shadow-sm animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Low Inventory Alert
              </div>
              <p className="text-xs text-amber-700 mt-0.5">
                <span className="font-bold">{metrics.inventory.lowStockCount} product(s)</span> are currently at or below minimum alert thresholds.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="border-amber-300 text-amber-900 hover:bg-amber-100"
            onClick={() => navigate('/products?lowStock=true')}
          >
            Inspect Items
          </Button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Customers"
          value={metrics.customers.total}
          subtitle={`${metrics.customers.active} Active • ${metrics.customers.leads} Leads`}
          icon={<Users className="w-5 h-5" />}
          color="blue"
          onClick={() => navigate('/customers')}
        />

        <StatCard
          title="Inventory Valuation"
          value={formatCurrency(metrics.inventory.totalInventoryValue)}
          subtitle={`${metrics.inventory.totalUnitsInStock} total units across ${metrics.inventory.totalProducts} products`}
          icon={<IndianRupee className="w-5 h-5" />}
          color="emerald"
          onClick={() => navigate('/products')}
        />

        <StatCard
          title="Low Stock Items"
          value={metrics.inventory.lowStockCount}
          subtitle="Items requiring replenishment"
          icon={<AlertTriangle className="w-5 h-5" />}
          color={metrics.inventory.lowStockCount > 0 ? 'amber' : 'brand'}
          onClick={() => navigate('/products?lowStock=true')}
        />

        <StatCard
          title="Confirmed Revenue"
          value={formatCurrency(metrics.challans.confirmedRevenue)}
          subtitle={`${metrics.challans.confirmedCount} Confirmed • ${metrics.challans.draftCount} Draft Challans`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          color="purple"
          onClick={() => navigate('/challans')}
        />
      </div>

      {/* Main Grid: Recent Activities, Follow-Ups, Recent Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Recent Stock Movements & Recent Challans */}
        <div className="lg:col-span-8 space-y-8">
          {/* Recent Stock Movements Feed */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Recent Stock Movements</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time inventory audit trail</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => navigate('/inventory/movements')}
              >
                View All
              </Button>
            </div>

            {metrics.recentMovements.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No recent stock movements.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {metrics.recentMovements.map((m: any) => (
                  <div key={m.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-xl border ${
                          m.type === 'IN'
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}
                      >
                        {m.type === 'IN' ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{m.product.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span className="font-mono">{m.product.sku}</span>
                          <span>•</span>
                          <span>{m.reason}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-bold ${
                          m.type === 'IN' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {m.type === 'IN' ? `+${m.quantity}` : `-${m.quantity}`} units
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {formatDateTime(m.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Customers Table */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Recently Added Customers</h3>
                <p className="text-xs text-slate-500 mt-0.5">New wholesale & distribution accounts</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => navigate('/customers')}
              >
                View CRM
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Customer & Business</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 pr-2 text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.recentCustomers.map((cust) => (
                    <tr
                      key={cust.id}
                      onClick={() => navigate(`/customers/${cust.id}`)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 pl-2">
                        <div className="font-bold text-slate-900">{cust.businessName}</div>
                        <div className="text-slate-500 text-[11px]">{cust.name}</div>
                      </td>
                      <td className="py-3">
                        <CustomerTypeBadge type={cust.customerType} />
                      </td>
                      <td className="py-3">
                        <CustomerStatusBadge status={cust.status} />
                      </td>
                      <td className="py-3 pr-2 text-right text-slate-500">
                        {formatDate(cust.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Pending Follow-Ups & Operational Shortcuts */}
        <div className="lg:col-span-4 space-y-8">
          {/* Pending CRM Follow-Ups */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Upcoming CRM Follow-Ups</h3>
              </div>
              <Badge variant="purple">{metrics.pendingFollowUps.length}</Badge>
            </div>

            {metrics.pendingFollowUps.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No pending follow-ups scheduled.</p>
            ) : (
              <div className="space-y-3">
                {metrics.pendingFollowUps.map((fu) => (
                  <div
                    key={fu.id}
                    onClick={() => navigate(`/customers/${fu.id}`)}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-100 hover:border-indigo-200/60 cursor-pointer transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900">{fu.businessName}</span>
                      <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                        {formatDate(fu.followUpDate)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{fu.phone}</span>
                    </div>
                    {fu.notes && (
                      <p className="text-[11px] text-slate-600 mt-2 line-clamp-2 italic bg-white p-2 rounded-lg border border-slate-100">
                        "{fu.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Business Insights Card */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-50 to-brand-50 border border-indigo-100 p-6">
            <div className="flex items-center gap-2 text-indigo-900 font-bold text-sm mb-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Operational Flow Summary
            </div>
            <p className="text-xs text-indigo-800 leading-relaxed">
              Delivery Challans strictly prevent negative stock dispatch. Confirmed challans automatically record immutable product pricing snapshots and deduct warehouse inventory via atomic PostgreSQL transactions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
