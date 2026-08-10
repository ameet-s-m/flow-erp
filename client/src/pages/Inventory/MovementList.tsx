import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Filter,
  Package,
} from 'lucide-react';
import { inventoryApi } from '../../api/inventory.api';
import { InventoryMovement, MovementType, PaginationMeta } from '../../types';
import { Select } from '../../components/common/Select';
import { RoleBadge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export const MovementList: React.FC = () => {
  const navigate = useNavigate();
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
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
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [refTypeFilter, setRefTypeFilter] = useState<string>('');

  const fetchMovements = async (page = 1, currentLimit = pagination.limit) => {
    setIsLoading(true);
    try {
      const res = await inventoryApi.listMovements({
        page,
        limit: currentLimit,
        type: (typeFilter as MovementType) || undefined,
        referenceType: refTypeFilter || undefined,
      });
      setMovements(res.movements);
      setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMovements(1);
  }, [typeFilter, refTypeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <ArrowLeftRight className="w-6 h-6 text-brand-600" />
          Inventory Stock Movement Audit Log
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Immutable audit trail of all warehouse stock intakes, sales dispatches, returns, and manual adjustments.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:w-56">
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={[
              { value: '', label: 'All Movement Directions' },
              { value: 'IN', label: '📥 IN (Intake & Returns)' },
              { value: 'OUT', label: '📤 OUT (Challans & Scrap)' },
            ]}
          />
        </div>

        <div className="w-full sm:w-64">
          <Select
            value={refTypeFilter}
            onChange={(e) => setRefTypeFilter(e.target.value)}
            options={[
              { value: '', label: 'All Transaction Reference Types' },
              { value: 'RESTOCK', label: 'Restock / Vendor Intake' },
              { value: 'CHALLAN_CONFIRMATION', label: 'Challan Confirmation Dispatch' },
              { value: 'CHALLAN_CANCELLATION', label: 'Challan Cancellation Return' },
              { value: 'MANUAL_ADJUSTMENT', label: 'Manual Cycle Count Adjustment' },
            ]}
          />
        </div>
      </div>

      {/* Movements Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={8} cols={5} />
        ) : movements.length === 0 ? (
          <EmptyState
            title="No movements recorded"
            description="No inventory transactions match your active filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 pl-6">Direction & SKU</th>
                  <th className="py-3.5 px-4">Quantity Changed</th>
                  <th className="py-3.5 px-4">Audit Reason & Reference</th>
                  <th className="py-3.5 px-4">Action Logged By</th>
                  <th className="py-3.5 pr-6 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 pl-6">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center justify-center p-2 rounded-xl border ${
                            m.type === 'IN'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {m.type === 'IN' ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </span>
                        <div>
                          <div
                            onClick={() => m.product && navigate(`/products/${m.product.id}`)}
                            className="font-bold text-slate-900 hover:text-brand-600 cursor-pointer"
                          >
                            {m.product?.name || 'Product'}
                          </div>
                          <div className="text-[11px] font-mono text-indigo-600 font-semibold mt-0.5">
                            {m.product?.sku}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 font-extrabold text-sm text-slate-900">
                      <span className={m.type === 'IN' ? 'text-emerald-600' : 'text-rose-600'}>
                        {m.type === 'IN' ? `+${m.quantity}` : `-${m.quantity}`} units
                      </span>
                    </td>

                    <td className="py-4 px-4 text-slate-700">
                      <div className="font-medium text-xs text-slate-800">{m.reason}</div>
                      <span className="inline-block mt-1 text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        Ref: {m.referenceType}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      {m.createdBy ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800 text-xs">
                            {m.createdBy.name}
                          </span>
                          <RoleBadge role={m.createdBy.role} />
                        </div>
                      ) : (
                        <span className="text-slate-400">Automated System</span>
                      )}
                    </td>

                    <td className="py-4 pr-6 text-right font-medium text-slate-500 text-[11px]">
                      {formatDateTime(m.createdAt)}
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
            onPageChange={(page) => fetchMovements(page)}
            onLimitChange={(limit) => fetchMovements(1, limit)}
          />
        </div>
      </div>
    </div>
  );
};
