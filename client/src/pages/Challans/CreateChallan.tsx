import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  AlertTriangle,
  Building,
  CheckCircle2,
  FileCheck,
  Save,
  Package,
  IndianRupee,
} from 'lucide-react';
import { customerApi } from '../../api/customer.api';
import { productApi } from '../../api/product.api';
import { challanApi } from '../../api/challan.api';
import { Customer, Product } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { LoadingSpinner } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';

interface ChallanRow {
  id: string;
  productId: string;
  quantity: number;
}

export const CreateChallan: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { success, error } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    searchParams.get('customerId') || ''
  );
  const [notes, setNotes] = useState('');
  const [taxRate, setTaxRate] = useState(18.0);
  const [items, setItems] = useState<ChallanRow[]>([
    { id: 'row-1', productId: '', quantity: 1 },
  ]);

  const [isSubmittingDraft, setIsSubmittingDraft] = useState(false);
  const [isSubmittingConfirm, setIsSubmittingConfirm] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoadingData(true);
      try {
        const [custRes, prodRes] = await Promise.all([
          customerApi.list({ limit: 100, status: 'ACTIVE' }),
          productApi.list({ limit: 100 }),
        ]);
        setCustomers(custRes.customers);
        setProducts(prodRes.products);
      } catch (err: any) {
        error(err.message || 'Failed to load customers and products');
      } finally {
        setIsLoadingData(false);
      }
    };

    loadInitialData();
  }, []);

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Row Manipulation
  const handleAddRow = () => {
    setItems((prev) => [...prev, { id: `row-${Date.now()}`, productId: '', quantity: 1 }]);
  };

  const handleRemoveRow = (id: string) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleProductChange = (rowId: string, productId: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === rowId ? { ...item, productId } : item))
    );
  };

  const handleQuantityChange = (rowId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === rowId ? { ...item, quantity: Math.max(1, quantity) } : item))
    );
  };

  // Calculations
  let totalQuantity = 0;
  let subTotal = 0;
  let hasInsufficientStockWarning = false;

  items.forEach((item) => {
    if (item.productId) {
      const prod = productMap.get(item.productId);
      if (prod) {
        totalQuantity += item.quantity;
        subTotal += prod.unitPrice * item.quantity;
        if (item.quantity > prod.currentStock) {
          hasInsufficientStockWarning = true;
        }
      }
    }
  });

  const taxAmount = (subTotal * taxRate) / 100;
  const grandTotal = subTotal + taxAmount;

  const handleSubmitChallan = async (status: 'DRAFT' | 'CONFIRMED') => {
    if (!selectedCustomerId) {
      error('Please select a customer for this delivery challan.');
      return;
    }

    const validItems = items.filter((i) => i.productId && i.quantity > 0);
    if (validItems.length === 0) {
      error('Please add at least one valid product line item.');
      return;
    }

    // Check unique products in line items
    const selectedIds = new Set(validItems.map((i) => i.productId));
    if (selectedIds.size !== validItems.length) {
      error('Duplicate products found in line items. Please consolidate quantities into a single row.');
      return;
    }

    if (status === 'CONFIRMED' && hasInsufficientStockWarning) {
      error(
        'Cannot confirm challan: One or more products have requested quantities exceeding available warehouse stock.',
        'Insufficient Stock'
      );
      return;
    }

    if (status === 'DRAFT') setIsSubmittingDraft(true);
    if (status === 'CONFIRMED') setIsSubmittingConfirm(true);

    try {
      const res = await challanApi.create({
        customerId: selectedCustomerId,
        items: validItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        status,
        notes: notes.trim() || null,
        taxRate,
      });

      if (status === 'CONFIRMED') {
        success(
          `Challan ${res.challanNumber} confirmed! Stock deducted and delivery recorded.`,
          'Challan Confirmed'
        );
      } else {
        success(
          `Challan ${res.challanNumber} saved as Draft. Stock has not been deducted.`,
          'Draft Saved'
        );
      }

      navigate(`/challans/${res.id}`);
    } catch (err: any) {
      error(err.message || 'Failed to create sales challan');
    } finally {
      setIsSubmittingDraft(false);
      setIsSubmittingConfirm(false);
    }
  };

  if (isLoadingData) {
    return <LoadingSpinner message="Loading catalog and customer records..." size="lg" />;
  }

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => navigate('/challans')}
          >
            Back to Challans
          </Button>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Create Delivery Challan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Build a multi-product sales dispatch note with automatic price snapshot and inventory verification.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Form Left, Calculations Summary Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Customer & Product Items Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* Customer Selection Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building className="w-4 h-4 text-brand-600" />
              <h3 className="text-sm font-bold text-slate-900">Consignee Customer Information</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Select
                  label="Select Customer Account"
                  required
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.businessName} ({c.name})
                    </option>
                  ))}
                </Select>
              </div>

              {selectedCustomer && (
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1">
                  <div className="font-bold text-slate-900">{selectedCustomer.businessName}</div>
                  <div className="text-slate-500">Attn: {selectedCustomer.name} • {selectedCustomer.phone}</div>
                  {selectedCustomer.gstNumber && (
                    <div className="font-mono text-[10px] text-indigo-700 font-semibold">
                      GSTIN: {selectedCustomer.gstNumber}
                    </div>
                  )}
                  <div className="text-slate-600 text-[11px] truncate">{selectedCustomer.address}</div>
                </div>
              )}
            </div>
          </div>

          {/* Line Items Builder Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-600" />
                <h3 className="text-sm font-bold text-slate-900">Challan Line Items</h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddRow}
              >
                Add Item Row
              </Button>
            </div>

            {/* Items Rows */}
            <div className="space-y-4">
              {items.map((row, index) => {
                const prod = productMap.get(row.productId);
                const isOverStock = prod && row.quantity > prod.currentStock;
                const lineTotal = prod ? prod.unitPrice * row.quantity : 0;

                return (
                  <div
                    key={row.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Item #{index + 1}</span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                          title="Remove Row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      {/* Product Selector */}
                      <div className="sm:col-span-6">
                        <Select
                          label="Product Item"
                          required
                          value={row.productId}
                          onChange={(e) => handleProductChange(row.id, e.target.value)}
                        >
                          <option value="">-- Choose Product --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} [{p.sku}] — Stock: {p.currentStock}
                            </option>
                          ))}
                        </Select>
                      </div>

                      {/* Quantity */}
                      <div className="sm:col-span-3">
                        <Input
                          label="Quantity"
                          type="number"
                          min="1"
                          required
                          value={row.quantity}
                          onChange={(e) =>
                            handleQuantityChange(row.id, parseInt(e.target.value, 10) || 1)
                          }
                        />
                      </div>

                      {/* Line Total */}
                      <div className="sm:col-span-3 text-right">
                        <span className="text-xs text-slate-400 block mb-1.5 font-medium">Line Total</span>
                        <div className="text-sm font-extrabold text-slate-900 bg-white px-3 py-2 rounded-lg border border-slate-200">
                          {formatCurrency(lineTotal)}
                        </div>
                      </div>
                    </div>

                    {/* Stock Telemetry & Alerts for this item */}
                    {prod && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-xs">
                        <div className="flex items-center gap-3 text-[11px] text-slate-600">
                          <span>
                            Unit Price: <span className="font-bold">{formatCurrency(prod.unitPrice)}</span>
                          </span>
                          <span>•</span>
                            <span>
                            Available Stock: <span className="font-bold">{prod.currentStock} units</span>
                          </span>
                        </div>

                        {isOverStock && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            <AlertTriangle className="w-3 h-3" /> Insufficient Warehouse Stock (Short by{' '}
                            {row.quantity - prod.currentStock} units)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notes Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <label className="text-xs font-bold text-slate-700 block mb-2">
              Dispatch Notes & Transporter Details
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Transporter: VRL Logistics, LR No: 994812, Driver contact..."
              className="w-full text-xs rounded-xl border border-slate-300 bg-white p-3 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        {/* Right Column: Billing Summary & Submission */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Delivery Financial Summary
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Total Units:</span>
                <span className="font-bold text-slate-900">{totalQuantity} units</span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Line Items:</span>
                <span className="font-bold text-slate-900">
                  {items.filter((i) => i.productId).length} items
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal (INR):</span>
                <span className="font-bold text-slate-900">{formatCurrency(subTotal)}</span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>GST Tax Rate:</span>
                <div className="flex items-center gap-1 w-24">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-xs text-right font-bold"
                  />
                  <span className="text-slate-400 font-bold">%</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>GST Amount:</span>
                <span className="font-bold text-slate-900">{formatCurrency(taxAmount)}</span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-extrabold text-sm text-slate-900">Grand Total:</span>
                <span className="font-extrabold text-lg text-brand-600">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>

            {/* Warning if stock insufficient */}
            {hasInsufficientStockWarning && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
                <div className="font-bold flex items-center gap-1 text-rose-900 mb-0.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Stock Shortage Detected
                </div>
                You can still save this challan as a <strong>Draft</strong>, but direct confirmation will fail until inventory is restocked.
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={isSubmittingConfirm}
                disabled={isSubmittingDraft || hasInsufficientStockWarning || totalQuantity === 0}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                onClick={() => handleSubmitChallan('CONFIRMED')}
              >
                Confirm & Dispatch Stock
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                className="w-full"
                isLoading={isSubmittingDraft}
                disabled={isSubmittingConfirm || totalQuantity === 0}
                leftIcon={<Save className="w-4 h-4 text-slate-600" />}
                onClick={() => handleSubmitChallan('DRAFT')}
              >
                Save as Draft (No Stock Change)
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
