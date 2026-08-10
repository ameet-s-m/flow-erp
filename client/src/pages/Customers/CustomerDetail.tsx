import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
  MessageSquarePlus,
  Clock,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { customerApi } from '../../api/customer.api';
import { Customer } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { CustomerStatusBadge, CustomerTypeBadge, ChallanStatusBadge, RoleBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingState';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { RoleGate } from '../../components/layout/RoleGate';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';

export const CustomerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error } = useToast();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Follow-up form
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);

  // Status Change
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Delete dialog
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCustomer = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await customerApi.getById(id);
      setCustomer(data);
    } catch (err: any) {
      error(err.message || 'Failed to load customer details');
      navigate('/customers');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomer();
  }, [id]);

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !followUpNotes.trim()) return;

    setIsSubmittingFollowUp(true);
    try {
      await customerApi.addFollowUp(customer.id, {
        notes: followUpNotes.trim(),
        nextFollowUpDate: nextDate ? new Date(nextDate).toISOString() : null,
      });
      success('Follow-up record added to timeline', 'Follow-Up Saved');
      setFollowUpNotes('');
      setNextDate('');
      fetchCustomer();
    } catch (err: any) {
      error(err.message || 'Failed to record follow-up');
    } finally {
      setIsSubmittingFollowUp(false);
    }
  };

  const handleStatusChange = async (newStatus: 'ACTIVE' | 'LEAD' | 'INACTIVE') => {
    if (!customer) return;
    setIsUpdatingStatus(true);
    try {
      await customerApi.update(customer.id, { status: newStatus });
      success(`Customer status changed to ${newStatus}`, 'Status Updated');
      fetchCustomer();
    } catch (err: any) {
      error(err.message || 'Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!customer) return;
    setIsDeleting(true);
    try {
      await customerApi.delete(customer.id);
      success('Customer record removed successfully', 'Customer Deleted');
      navigate('/customers');
    } catch (err: any) {
      error(err.message || 'Could not delete customer');
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Retrieving customer profile and timeline..." size="lg" />;
  }

  if (!customer) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Header & Back Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => navigate('/customers')}
          >
            Back to CRM
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                {customer.businessName}
              </h2>
              <CustomerStatusBadge status={customer.status} />
              <CustomerTypeBadge type={customer.customerType} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Account created on {formatDate(customer.createdAt)}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <RoleGate allowedRoles={['ADMIN', 'SALES']}>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => navigate(`/challans/create?customerId=${customer.id}`)}
            >
              Create Challan
            </Button>
          </RoleGate>

          <RoleGate allowedRoles={['ADMIN']}>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="w-4 h-4" />}
              onClick={() => setIsDeleteDialogOpen(true)}
            >
              Delete
            </Button>
          </RoleGate>
        </div>
      </div>

      {/* Profile Overview Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Contact Info Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Contact Overview
            </span>
            <Building className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Primary Contact:</span>
              <span className="font-bold text-slate-900 text-sm">{customer.name}</span>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Phone / Mobile:</span>
              <a
                href={`tel:${customer.phone}`}
                className="font-semibold text-brand-600 hover:underline flex items-center gap-1.5 mt-0.5"
              >
                <Phone className="w-3.5 h-3.5" />
                {customer.phone}
              </a>
            </div>

            {customer.email && (
              <div>
                <span className="text-slate-400 block text-[11px]">Email Address:</span>
                <a
                  href={`mailto:${customer.email}`}
                  className="font-medium text-slate-700 hover:underline flex items-center gap-1.5 mt-0.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  {customer.email}
                </a>
              </div>
            )}

            {customer.gstNumber && (
              <div>
                <span className="text-slate-400 block text-[11px]">GSTIN:</span>
                <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                  {customer.gstNumber}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Address & Preferences Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Billing & Address
            </span>
            <MapPin className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Registered Address:</span>
              <p className="font-medium text-slate-800 leading-relaxed mt-0.5">{customer.address}</p>
            </div>

            {customer.notes && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="text-slate-400 block text-[11px]">Account Notes:</span>
                <p className="text-slate-600 italic mt-0.5">{customer.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Status Quick Changer Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Account Status & Follow-Up
            </span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px] mb-1.5">Change Status:</span>
              <RoleGate
                allowedRoles={['ADMIN', 'SALES']}
                fallback={<CustomerStatusBadge status={customer.status} />}
              >
                <div className="flex items-center gap-2">
                  {(['ACTIVE', 'LEAD', 'INACTIVE'] as const).map((st) => (
                    <button
                      key={st}
                      disabled={isUpdatingStatus}
                      onClick={() => handleStatusChange(st)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                        customer.status === st
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </RoleGate>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <span className="text-slate-400 block text-[11px]">Scheduled Follow-Up:</span>
              {customer.followUpDate ? (
                <div className="flex items-center gap-1.5 font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1.5 rounded-xl border border-indigo-100 mt-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{formatDate(customer.followUpDate)}</span>
                </div>
              ) : (
                <span className="text-slate-400 italic">No upcoming follow-up</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Two Columns: Follow-Up Timeline & Related Challans */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Follow-Up Logger & Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquarePlus className="w-5 h-5 text-brand-600" />
              <h3 className="text-base font-bold text-slate-900">CRM Follow-Up Timeline</h3>
            </div>

            {/* Follow-up logger form */}
            <RoleGate allowedRoles={['ADMIN', 'SALES']}>
              <form onSubmit={handleAddFollowUp} className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 mb-6 space-y-3">
                <div className="text-xs font-bold text-slate-700">Record New Call / Meeting Note</div>
                <textarea
                  required
                  rows={2}
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  placeholder="Details of client discussion, pricing agreements, next steps..."
                  className="w-full text-xs rounded-xl border border-slate-300 bg-white p-3 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="w-full sm:w-auto flex items-center gap-2 text-xs">
                    <span className="text-slate-500 shrink-0 font-medium">Next Action Date:</span>
                    <input
                      type="date"
                      value={nextDate}
                      onChange={(e) => setNextDate(e.target.value)}
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isSubmittingFollowUp}
                    disabled={!followUpNotes.trim()}
                  >
                    Post Follow-Up
                  </Button>
                </div>
              </form>
            </RoleGate>

            {/* Timeline entries */}
            {(!customer.followUps || customer.followUps.length === 0) ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No follow-up notes recorded yet.
              </p>
            ) : (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {customer.followUps.map((fu) => (
                  <div key={fu.id} className="relative">
                    <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-brand-600 border-2 border-white shadow-sm" />
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{fu.createdBy.name}</span>
                          <RoleBadge role={fu.createdBy.role} />
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {formatDateTime(fu.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 mt-2 leading-relaxed whitespace-pre-wrap">
                        {fu.notes}
                      </p>
                      {fu.nextFollowUpDate && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center gap-1.5 text-[11px] text-indigo-700 font-semibold">
                          <Calendar className="w-3 h-3" />
                          <span>Scheduled Next Date: {formatDate(fu.nextFollowUpDate)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Related Challans History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Delivery Challans</h3>
              </div>
              <span className="text-xs font-bold text-slate-400">
                {customer.challans?.length || 0} Total
              </span>
            </div>

            {(!customer.challans || customer.challans.length === 0) ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No delivery challans issued to this customer yet.
              </p>
            ) : (
              <div className="space-y-3">
                {customer.challans.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => navigate(`/challans/${ch.id}`)}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-100 hover:border-indigo-200/60 cursor-pointer transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900">{ch.challanNumber}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {ch.totalQuantity} items • {formatCurrency(ch.grandTotal)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">{formatDate(ch.createdAt)}</div>
                    </div>
                    <ChallanStatusBadge status={ch.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDeleteCustomer}
        title="Delete Customer Account"
        message="Are you sure you want to delete this customer? This action cannot be undone. If there are confirmed challans associated with this customer, deletion will be blocked."
        confirmText="Yes, Delete Customer"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};
