import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Download,
  Building,
  CheckCircle2,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { challanApi } from '../../api/challan.api';
import { Challan, ChallanStatus, PaginationMeta } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { ChallanStatusBadge, RoleBadge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { RoleGate } from '../../components/layout/RoleGate';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { exportChallanPdfClient } from '../../utils/pdfExport';

export const ChallanList: React.FC = () => {
  const navigate = useNavigate();
  const [challans, setChallans] = useState<Challan[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('');

  const fetchChallans = async (page = 1, currentLimit = pagination.limit) => {
    setIsLoading(true);
    try {
      const res = await challanApi.list({
        page,
        limit: currentLimit,
        search: search.trim() || undefined,
        status: (status as ChallanStatus) || undefined,
      });
      setChallans(res.challans);
      setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchChallans(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, status]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-brand-600" />
            Sales Delivery Challans
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage sales dispatches, verify stock snapshots, issue delivery notes, and generate PDF invoices.
          </p>
        </div>

        <RoleGate allowedRoles={['ADMIN', 'SALES']}>
          <Button
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/challans/create')}
          >
            Create New Challan
          </Button>
        </RoleGate>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="flex-1 w-full">
          <Input
            placeholder="Search by challan number (e.g. CH-2026-00001) or customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="w-full sm:w-52">
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All Challan Statuses' },
              { value: 'DRAFT', label: 'Draft (Pending Dispatch)' },
              { value: 'CONFIRMED', label: 'Confirmed (Stock Deducted)' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ]}
          />
        </div>
      </div>

      {/* Challans Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : challans.length === 0 ? (
          <EmptyState
            title="No challans found"
            description="No sales challans match your active search filters."
            actionText="Create Challan"
            onAction={() => navigate('/challans/create')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 pl-6">Challan #</th>
                  <th className="py-3.5 px-4">Consignee Customer</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Quantity & Amount</th>
                  <th className="py-3.5 px-4">Issued By</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {challans.map((ch) => (
                  <tr key={ch.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="py-4 pl-6">
                      <div
                        onClick={() => navigate(`/challans/${ch.id}`)}
                        className="font-mono font-bold text-sm text-brand-600 hover:underline cursor-pointer"
                      >
                        {ch.challanNumber}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {formatDate(ch.createdAt)}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-slate-400" />
                        {ch.customer?.businessName || 'Customer'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{ch.customer?.name}</div>
                    </td>

                    <td className="py-4 px-4">
                      <ChallanStatusBadge status={ch.status} />
                      {ch.confirmedAt && (
                        <div className="text-[10px] text-emerald-600 font-medium mt-1">
                          Stock deducted
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-extrabold text-sm text-slate-900">
                        {formatCurrency(ch.grandTotal)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {ch.totalQuantity} units ({ch.items?.length || 0} line items)
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-800 text-xs">
                          {ch.createdBy?.name}
                        </span>
                        {ch.createdBy?.role && <RoleBadge role={ch.createdBy.role} />}
                      </div>
                    </td>

                    <td className="py-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => navigate(`/challans/${ch.id}`)}
                        >
                          View Details
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Download className="w-3.5 h-3.5 text-indigo-600" />}
                          onClick={() => exportChallanPdfClient(ch)}
                          title="Export PDF"
                        >
                          PDF
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 border-t border-slate-100">
          <Pagination
            meta={pagination}
            onPageChange={(page) => fetchChallans(page)}
            onLimitChange={(limit) => fetchChallans(1, limit)}
          />
        </div>
      </div>
    </div>
  );
};
