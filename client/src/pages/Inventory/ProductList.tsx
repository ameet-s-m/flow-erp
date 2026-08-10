import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  ArrowLeftRight,
  Eye,
  Edit2,
  CheckCircle2,
  Boxes,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { inventoryApi } from '../../api/inventory.api';
import { MovementType, PaginationMeta, Product } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Modal } from '../../components/common/Modal';
import { Badge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';
import { RoleGate } from '../../components/layout/RoleGate';
import { formatCurrency } from '../../utils/formatters';

export const ProductList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { success, error } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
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
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(searchParams.get('lowStock') === 'true');

  // Add / Edit Product Modal
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSubmittingProduct, setIsSubmittingProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    sku: '',
    category: '',
    unitPrice: 0,
    currentStock: 0,
    minStockAlert: 10,
    location: 'Main Warehouse Zone A',
  });

  // Stock Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedProductForAdjust, setSelectedProductForAdjust] = useState<Product | null>(null);
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    type: 'IN' as MovementType,
    quantity: 1,
    reason: '',
  });

  const fetchProducts = async (page = 1, currentLimit = pagination.limit) => {
    setIsLoading(true);
    try {
      const res = await productApi.list({
        page,
        limit: currentLimit,
        search: search.trim() || undefined,
        category: category || undefined,
        lowStock: lowStockOnly || undefined,
      });
      setProducts(res.products);
      setPagination(res.pagination);
    } catch (err: any) {
      error(err.message || 'Failed to fetch products');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const cats = await productApi.getCategories();
      setCategories(cats);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, category, lowStockOnly]);

  const handleOpenCreateProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      sku: '',
      category: '',
      unitPrice: 0,
      currentStock: 0,
      minStockAlert: 10,
      location: 'Main Warehouse Zone A',
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      unitPrice: p.unitPrice,
      currentStock: p.currentStock,
      minStockAlert: p.minStockAlert,
      location: p.location,
    });
    setIsProductModalOpen(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingProduct(true);
    try {
      if (editingProduct) {
        await productApi.update(editingProduct.id, {
          name: productForm.name,
          sku: productForm.sku,
          category: productForm.category,
          unitPrice: Number(productForm.unitPrice),
          minStockAlert: Number(productForm.minStockAlert),
          location: productForm.location,
        });
        success('Product information updated', 'Product Updated');
      } else {
        await productApi.create({
          ...productForm,
          unitPrice: Number(productForm.unitPrice),
          currentStock: Number(productForm.currentStock),
          minStockAlert: Number(productForm.minStockAlert),
        });
        success('New product catalog entry created', 'Product Created');
      }

      setIsProductModalOpen(false);
      fetchCategories();
      fetchProducts(pagination.page);
    } catch (err: any) {
      error(err.message || 'Failed to save product');
    } finally {
      setIsSubmittingProduct(false);
    }
  };

  const handleOpenAdjustModal = (p: Product) => {
    setSelectedProductForAdjust(p);
    setAdjustForm({
      type: 'IN',
      quantity: 1,
      reason: 'Procurement shipment intake',
    });
    setIsAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForAdjust) return;

    setIsSubmittingAdjust(true);
    try {
      await inventoryApi.adjustStock({
        productId: selectedProductForAdjust.id,
        type: adjustForm.type,
        quantity: Number(adjustForm.quantity),
        reason: adjustForm.reason.trim(),
        referenceType: adjustForm.type === 'IN' ? 'RESTOCK' : 'MANUAL_ADJUSTMENT',
      });

      success(
        `Successfully logged ${adjustForm.type} movement for ${selectedProductForAdjust.name}`,
        'Stock Adjusted'
      );
      setIsAdjustModalOpen(false);
      fetchProducts(pagination.page);
    } catch (err: any) {
      error(err.message || 'Failed to adjust stock');
    } finally {
      setIsSubmittingAdjust(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-brand-600" />
            Product Catalog & Inventory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track SKU stock levels, minimum alerts, pricing, and log warehouse inventory movements.
          </p>
        </div>

        <RoleGate allowedRoles={['ADMIN', 'WAREHOUSE']}>
          <Button
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={handleOpenCreateProduct}
          >
            Add New Product
          </Button>
        </RoleGate>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="flex-1 w-full">
          <Input
            placeholder="Search by product name, SKU, category, or warehouse location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-full md:w-48">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map((c) => ({ value: c, label: c })),
              ]}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 shrink-0">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500"
            />
            <span className="text-amber-700 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Low Stock Only
            </span>
          </label>
        </div>
      </div>

      {/* Products Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products found"
            description="No inventory items match your search criteria or category filters."
            actionText="Register Product"
            onAction={handleOpenCreateProduct}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 pl-6">Product Details & SKU</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Unit Price (INR)</th>
                  <th className="py-3.5 px-4">Current Stock</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="py-4 pl-6">
                      <div
                        onClick={() => navigate(`/products/${p.id}`)}
                        className="font-bold text-slate-900 hover:text-brand-600 cursor-pointer flex items-center gap-1.5"
                      >
                        <Boxes className="w-4 h-4 text-slate-400" />
                        {p.name}
                      </div>
                      <div className="text-[11px] font-mono text-indigo-600 font-semibold mt-0.5">
                        SKU: {p.sku}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-slate-600">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-[11px] font-medium">
                        {p.category}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-bold text-slate-900">
                      {formatCurrency(p.unitPrice)}
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-extrabold ${
                            p.isLowStock ? 'text-rose-600' : 'text-slate-900'
                          }`}
                        >
                          {p.currentStock} units
                        </span>
                        {p.isLowStock && (
                          <Badge variant="danger" size="sm">
                            Low (Min: {p.minStockAlert})
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-slate-500 text-[11px]">{p.location}</td>

                    <td className="py-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => navigate(`/products/${p.id}`)}
                        >
                          Telemetry
                        </Button>

                        <RoleGate allowedRoles={['ADMIN', 'WAREHOUSE']}>
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<ArrowLeftRight className="w-3.5 h-3.5 text-indigo-600" />}
                            onClick={() => handleOpenAdjustModal(p)}
                          >
                            Adjust
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenEditProduct(p)}
                          >
                            Edit
                          </Button>
                        </RoleGate>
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
            onPageChange={(page) => fetchProducts(page)}
            onLimitChange={(limit) => fetchProducts(1, limit)}
          />
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        title={editingProduct ? 'Edit Product Specifications' : 'Register New Product in Catalog'}
        description="Enter technical specifications, initial stock, pricing, and alert thresholds."
        maxWidth="xl"
      >
        <form onSubmit={handleProductSubmit} className="space-y-4">
          <Input
            label="Product Name / Model"
            required
            placeholder="e.g. Schneider 32A 4-Pole MCB Acti9"
            value={productForm.name}
            onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="SKU / Item Code"
              required
              placeholder="e.g. SCH-MCB-4P-32A"
              value={productForm.sku}
              onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })}
            />

            <Input
              label="Category"
              required
              placeholder="e.g. Switchgear, Cables, Lighting"
              value={productForm.category}
              onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
            />

            <Input
              label="Unit Price (INR)"
              type="number"
              step="0.01"
              required
              placeholder="1450.00"
              value={productForm.unitPrice || ''}
              onChange={(e) => setProductForm({ ...productForm, unitPrice: parseFloat(e.target.value) || 0 })}
            />

            {!editingProduct && (
              <Input
                label="Initial Intake Stock (Units)"
                type="number"
                required
                placeholder="100"
                value={productForm.currentStock || ''}
                onChange={(e) =>
                  setProductForm({ ...productForm, currentStock: parseInt(e.target.value, 10) || 0 })
                }
              />
            )}

            <Input
              label="Minimum Stock Alert Threshold"
              type="number"
              required
              placeholder="15"
              value={productForm.minStockAlert || ''}
              onChange={(e) =>
                setProductForm({ ...productForm, minStockAlert: parseInt(e.target.value, 10) || 0 })
              }
            />

            <Input
              label="Warehouse Zone / Location"
              required
              placeholder="e.g. Rack A-04, Floor Zone B"
              value={productForm.location}
              onChange={(e) => setProductForm({ ...productForm, location: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsProductModalOpen(false)}
              disabled={isSubmittingProduct}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmittingProduct}>
              {editingProduct ? 'Update Product' : 'Save Product'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manual Stock Adjustment Modal */}
      {selectedProductForAdjust && (
        <Modal
          isOpen={isAdjustModalOpen}
          onClose={() => setIsAdjustModalOpen(false)}
          title={`Adjust Inventory Stock — ${selectedProductForAdjust.name}`}
          description={`Current Available Stock: ${selectedProductForAdjust.currentStock} units (${selectedProductForAdjust.sku})`}
          maxWidth="md"
        >
          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            <Select
              label="Movement Action"
              required
              value={adjustForm.type}
              onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value as MovementType })}
              options={[
                { value: 'IN', label: '📥 IN — Restock / Intake / Vendor Delivery' },
                { value: 'OUT', label: '📤 OUT — Manual Deduction / Damage / Reconciliation' },
              ]}
            />

            <Input
              label="Quantity to Adjust"
              type="number"
              min="1"
              required
              value={adjustForm.quantity || ''}
              onChange={(e) => setAdjustForm({ ...adjustForm, quantity: parseInt(e.target.value, 10) || 1 })}
            />

            {adjustForm.type === 'OUT' && (
              <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                ⚠️ Outbound stock adjustments cannot exceed available stock (
                {selectedProductForAdjust.currentStock} units).
              </div>
            )}

            <Input
              label="Mandatory Audit Reason"
              required
              placeholder="e.g. Received shipment from Havells distributor"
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
                Record Movement
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
