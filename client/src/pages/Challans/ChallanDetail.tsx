import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Building,
  Calendar,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { challanApi } from '../../api/challan.api';
import { Challan } from '../../types';
import { Button } from '../../components/common/Button';
import { ChallanStatusBadge, RoleBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { RoleGate } from '../../components/layout/RoleGate';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { exportChallanPdfClient } from '../../utils/pdfExport';

export const ChallanDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [challan, setChallan] = useState<Challan | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Dialogs
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchChallan = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await challanApi.getById(id);
      setChallan(data);
    } catch (err: any) {
      error(err.message || 'Failed to load challan');
      navigate('/challans');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChallan();
  }, [id]);

  const handleConfirmChallan = async () => {
    if (!challan) return;
    setIsConfirming(true);
    try {
      const updated = await challanApi.confirm(challan.id);
      success(
        `Challan ${updated.challanNumber} confirmed! Stock successfully deducted.`,
        'Challan Confirmed'
      );
      setIsConfirmDialogOpen(false);
      fetchChallan();
    } catch (err: any) {
      error(err.message || 'Failed to confirm challan. Please check warehouse stock availability.');
      setIsConfirmDialogOpen(false);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancelChallan = async () => {
    if (!challan) return;
    setIsCancelling(true);
    try {
      const updated = await challanApi.cancel(challan.id);
      success(`Challan ${updated.challanNumber} has been cancelled.`, 'Challan Cancelled');
      setIsCancelDialogOpen(false);
      fetchChallan();
    } catch (err: any) {
      error(err.message || 'Failed to cancel challan');
      setIsCancelDialogOpen(false);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDownloadServerPdf = async () => {
    if (!challan) return;
    try {
      const url = challanApi.getPdfUrl(challan.id);
      window.open(url, '_blank');
    } catch (err: any) {
      error('Failed to open PDF delivery document');
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Retrieving Challan details and snapshot logs..." size="lg" />;
  }

  if (!challan) return null;

  return (
    <div className="space-y-8">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold font-mono text-slate-900 tracking-tight">
                {challan.challanNumber}
              </h2>
              <ChallanStatusBadge status={challan.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Created on {formatDateTime(challan.createdAt)}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {challan.status === 'DRAFT' && (
            <RoleGate allowedRoles={['ADMIN', 'SALES']}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                onClick={() => setIsConfirmDialogOpen(true)}
              >
                Confirm & Deduct Stock
              </Button>
            </RoleGate>
          )}

          {challan.status !== 'CANCELLED' && (
            <RoleGate allowedRoles={['ADMIN', 'ACCOUNTS']}>
              <Button
                variant="outline"
                size="sm"
                className="text-rose-600 border-rose-200 hover:bg-rose-50"
                leftIcon={<XCircle className="w-4 h-4" />}
                onClick={() => setIsCancelDialogOpen(true)}
              >
                Cancel Challan
              </Button>
            </RoleGate>
          )}

          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-4 h-4 text-indigo-600" />}
            onClick={() => exportChallanPdfClient(challan)}
          >
            Export PDF
          </Button>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<Printer className="w-4 h-4 text-slate-600" />}
            onClick={handleDownloadServerPdf}
          >
            Official Print
          </Button>
        </div>
      </div>

      {/* Confirmed / Status Alert Banner */}
      {challan.status === 'CONFIRMED' && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Delivery Challan Confirmed
              </div>
              <p className="text-xs text-emerald-700 mt-0.5">
                Stock was deducted from warehouse inventory on {formatDateTime(challan.confirmedAt)}. All line item prices and descriptions are locked as historical snapshots.
              </p>
            </div>
          </div>
        </div>
      )}

      {challan.status === 'DRAFT' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3 shadow-sm">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Draft Challan — Pending Confirmation
            </div>
            <p className="text-xs text-amber-700 mt-0.5">
              Stock has NOT yet been deducted from the warehouse. Confirming this challan will atomically verify stock availability and deduct quantities.
            </p>
          </div>
        </div>
      )}

      {/* Metadata Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Consignee Info */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Consignee Details
            </span>
            <Building className="w-4 h-4 text-slate-400" />
          </div>

          <div className="text-xs space-y-2">
            <div className="font-bold text-sm text-slate-900">{challan.customer.businessName}</div>
            <div className="text-slate-600">Attn: {challan.customer.name}</div>
            <div className="text-slate-600">Phone: {challan.customer.phone}</div>
            {challan.customer.gstNumber && (
              <div className="font-mono text-indigo-700 font-bold">
                GSTIN: {challan.customer.gstNumber}
              </div>
            )}
            <div className="text-slate-600 leading-relaxed pt-1">{challan.customer.address}</div>
          </div>
        </div>

        {/* Dispatch Metadata */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Dispatch Metadata
            </span>
            <ShieldCheck className="w-4 h-4 text-slate-400" />
          </div>

          <div className="text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Created By:</span>
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <span>{challan.createdBy.name}</span>
                <RoleBadge role={challan.createdBy.role} />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400">Creation Date:</span>
              <span className="font-medium text-slate-800">{formatDateTime(challan.createdAt)}</span>
            </div>

            {challan.confirmedAt && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Confirmation Date:</span>
                <span className="font-bold text-emerald-700">{formatDateTime(challan.confirmedAt)}</span>
              </div>
            )}

            {challan.cancelledAt && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Cancelled Date:</span>
                <span className="font-bold text-rose-700">{formatDateTime(challan.cancelledAt)}</span>
              </div>
            )}

            {challan.notes && (
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block text-[11px]">Transporter / Notes:</span>
                <p className="text-slate-700 italic mt-0.5">{challan.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Snapshot Line Items Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Historical Snapshot Line Items</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Frozen product pricing and SKU descriptions at the time of order issuance
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
            {challan.items.length} items
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 pl-4">#</th>
                <th className="py-3 px-4">Product Name Snapshot</th>
                <th className="py-3 px-4">SKU Snapshot</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-right">Unit Price Snapshot</th>
                <th className="py-3 pr-4 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {challan.items.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 pl-4 text-slate-400 font-medium">{idx + 1}</td>
                  <td className="py-4 px-4 font-bold text-slate-900 text-sm">
                    {item.productNameSnapshot}
                  </td>
                  <td className="py-4 px-4 font-mono font-bold text-indigo-600">
                    {item.skuSnapshot}
                  </td>
                  <td className="py-4 px-4 text-right font-extrabold text-sm text-slate-900">
                    {item.quantity}
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-slate-700">
                    {formatCurrency(item.unitPriceSnapshot)}
                  </td>
                  <td className="py-4 pr-4 text-right font-extrabold text-sm text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Summary Calculation Breakdown */}
        <div className="flex justify-end pt-4 border-t border-slate-100">
          <div className="w-full sm:w-80 space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Total Units Dispatched:</span>
              <span className="font-bold text-slate-900">{challan.totalQuantity} units</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-bold text-slate-900">{formatCurrency(challan.subTotal)}</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span>GST ({challan.taxRate}%):</span>
              <span className="font-bold text-slate-900">{formatCurrency(challan.taxAmount)}</span>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="font-extrabold text-sm text-slate-900">Grand Total:</span>
              <span className="font-extrabold text-xl text-brand-600">
                {formatCurrency(challan.grandTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={handleConfirmChallan}
        title="Confirm Delivery Challan"
        message={`Are you sure you want to confirm Challan ${challan.challanNumber}? This will run an atomic transaction to verify stock for all line items, reduce warehouse inventory, and create immutable OUT movement audit logs.`}
        confirmText="Confirm & Deduct Stock"
        variant="primary"
        isLoading={isConfirming}
      />

      {/* Cancellation Dialog */}
      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        onClose={() => setIsCancelDialogOpen(false)}
        onConfirm={handleCancelChallan}
        title="Cancel Delivery Challan"
        message={`Are you sure you want to cancel Challan ${challan.challanNumber}? If this challan was already confirmed, stock will be automatically restored to the warehouse.`}
        confirmText="Yes, Cancel Challan"
        variant="danger"
        isLoading={isCancelling}
      />
    </div>
  );
};
