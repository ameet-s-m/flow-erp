import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Boxes,
  MapPin,
  Tag,
  IndianRupee,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ShieldCheck,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { inventoryApi } from '../../api/inventory.api';
import { MovementType, Product } from '../../types';
import { Button } from '../../components/common/Button';
import { Badge, RoleBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { useToast } from '../../context/ToastContext';
import { RoleGate } from '../../components/layout/RoleGate';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';

export const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    type: 'IN' as MovementType,
    quantity: 1,
    reason: '',
  });

  const fetchProduct = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await productApi.getById(id);
      setProduct(data);
    } catch (err: any) {
      error(err.message || 'Product not found');
      navigate('/products');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;

    setIsSubmittingAdjust(true);
    try {
      await inventoryApi.adjustStock({
        productId: product.id,
        type: adjustForm.type,
        quantity: Number(adjustForm.quantity),
        reason: adjustForm.reason.trim(),
        referenceType: adjustForm.type === 'IN' ? 'RESTOCK' : 'MANUAL_ADJUSTMENT',
      });

      success('Inventory stock level updated successfully', 'Stock Adjusted');
      setIsAdjustModalOpen(false);
      fetchProduct();
    } catch (err: any) {
      error(err.message || 'Failed to adjust stock');
    } finally {
      setIsSubmittingAdjust(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Retrieving inventory telemetry & movement audit..." size="lg" />;
  }

  if (!product) return null;

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => navigate('/products')}
          >
            Back to Products
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">{product.name}</h2>
              {product.isLowStock && <Badge variant="danger">Low Stock Alert</Badge>}
            </div>
            <p className="text-xs font-mono font-bold text-indigo-600 mt-0.5">SKU: {product.sku}</p>
          </div>
        </div>

        <RoleGate allowedRoles={['ADMIN', 'WAREHOUSE']}>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<ArrowLeftRight className="w-4 h-4" />}
            onClick={() => {
              setAdjustForm({ type: 'IN', quantity: 1, reason: '' });
              setIsAdjustModalOpen(true);
            }}
          >
            Adjust Stock
          </Button>
        </RoleGate>
      </div>

      {/* Product Telemetry Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Available Stock</span>
            <Boxes className="w-4 h-4 text-brand-600" />
          </div>
          <div
            className={`mt-2 text-3xl font-extrabold ${
              product.isLowStock ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {product.currentStock}{' '}
            <span className="text-xs font-medium text-slate-500">units</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Min Alert Threshold: <span className="font-semibold text-slate-700">{product.minStockAlert} units</span>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Unit Price</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {formatCurrency(product.unitPrice)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Excluding standard 18% GST</div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Stock Valuation</span>
            <Tag className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-indigo-900">
            {formatCurrency(product.currentStock * product.unitPrice)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Total on-hand inventory value</div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Warehouse Zone</span>
            <MapPin className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-800 truncate">{product.location}</div>
          <div className="text-xs text-slate-400 mt-1">Category: {product.category}</div>
        </div>
      </div>

      {/* Movement Audit Trail for this product */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">Movement History for {product.sku}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete chronological audit trail of all IN and OUT movements for this SKU
            </p>
          </div>
          <Badge variant="purple">{product.movements?.length || 0} Movements Logged</Badge>
        </div>

        {(!product.movements || product.movements.length === 0) ? (
          <p className="text-xs text-slate-400 py-6 text-center">No movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 pl-4">Type</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Audit Reason</th>
                  <th className="py-3 px-4">Logged By</th>
                  <th className="py-3 pr-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {product.movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-xs ${
                          m.type === 'IN'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {m.type === 'IN' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        {m.type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-sm text-slate-900">
                      {m.type === 'IN' ? `+${m.quantity}` : `-${m.quantity}`}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {m.reason}
                      {m.referenceType && (
                        <span className="text-[10px] text-slate-400 ml-2 font-mono">
                          [{m.referenceType}]
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      {m.createdBy ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800">{m.createdBy.name}</span>
                          <RoleBadge role={m.createdBy.role} />
                        </div>
                      ) : (
                        'System'
                      )}
                    </td>

                    <td className="py-3.5 pr-4 text-right text-slate-500 font-medium">
                      {formatDateTime(m.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Adjust Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={`Adjust Stock — ${product.name}`}
        description={`Current on-hand stock: ${product.currentStock} units`}
        maxWidth="md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <Select
            label="Adjustment Type"
            required
            value={adjustForm.type}
            onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value as MovementType })}
            options={[
              { value: 'IN', label: '📥 IN — Restock / Intake' },
              { value: 'OUT', label: '📤 OUT — Manual Deduction / Scrap / Audit' },
            ]}
          />

          <Input
            label="Quantity"
            type="number"
            min="1"
            required
            value={adjustForm.quantity || ''}
            onChange={(e) => setAdjustForm({ ...adjustForm, quantity: parseInt(e.target.value, 10) || 1 })}
          />

          {adjustForm.type === 'OUT' && (
            <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
              ⚠️ Available stock is {product.currentStock} units. Cannot reduce below 0.
            </div>
          )}

          <Input
            label="Reason for Adjustment"
            required
            placeholder="e.g. Physical inventory cycle count reconciliation"
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAdjustModalOpen(false)}
              disabled={isSubmittingAdjust}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmittingAdjust}>
              Submit Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
