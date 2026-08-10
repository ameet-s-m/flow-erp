import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Building,
  Phone,
  Mail,
  FileSpreadsheet,
} from 'lucide-react';
import { customerApi } from '../../api/customer.api';
import { Customer, CustomerStatus, CustomerType, PaginationMeta } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Modal } from '../../components/common/Modal';
import { CustomerStatusBadge, CustomerTypeBadge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';
import { RoleGate } from '../../components/layout/RoleGate';
import { formatDate } from '../../utils/formatters';

export const CustomerList: React.FC = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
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
  const [customerType, setCustomerType] = useState<string>('');
  const [status, setStatus] = useState<string>('');

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form fields
  const [formData, setFormData] = useState({
    name: '',
    businessName: '',
    email: '',
    phone: '',
    gstNumber: '',
    customerType: 'WHOLESALE' as CustomerType,
    address: '',
    status: 'ACTIVE' as CustomerStatus,
    followUpDate: '',
    notes: '',
  });

  const fetchCustomers = async (page = 1, currentLimit = pagination.limit) => {
    setIsLoading(true);
    try {
      const res = await customerApi.list({
        page,
        limit: currentLimit,
        search: search.trim() || undefined,
        customerType: (customerType as CustomerType) || undefined,
        status: (status as CustomerStatus) || undefined,
      });
      setCustomers(res.customers);
      setPagination(res.pagination);
    } catch (err: any) {
      error(err.message || 'Failed to fetch customers');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, customerType, status]);

  const handleOpenCreateModal = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      businessName: '',
      email: '',
      phone: '',
      gstNumber: '',
      customerType: 'WHOLESALE',
      address: '',
      status: 'ACTIVE',
      followUpDate: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cust: Customer) => {
    setEditingCustomer(cust);
    setFormData({
      name: cust.name,
      businessName: cust.businessName,
      email: cust.email || '',
      phone: cust.phone,
      gstNumber: cust.gstNumber || '',
      customerType: cust.customerType,
      address: cust.address,
      status: cust.status,
      followUpDate: cust.followUpDate ? new Date(cust.followUpDate).toISOString().split('T')[0] : '',
      notes: cust.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: any = {
        ...formData,
        followUpDate: formData.followUpDate ? new Date(formData.followUpDate).toISOString() : null,
      };

      if (editingCustomer) {
        await customerApi.update(editingCustomer.id, payload);
        success('Customer details updated successfully', 'Customer Updated');
      } else {
        await customerApi.create(payload);
        success('New customer registered successfully', 'Customer Created');
      }

      setIsModalOpen(false);
      fetchCustomers(pagination.page);
    } catch (err: any) {
      error(err.message || 'Failed to save customer details');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-600" />
            Customer Relationship Management (CRM)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage wholesale, distributor, and retail customer accounts, contacts, and follow-ups.
          </p>
        </div>

        <RoleGate allowedRoles={['ADMIN', 'SALES']}>
          <Button
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={handleOpenCreateModal}
          >
            Add New Customer
          </Button>
        </RoleGate>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="flex-1 w-full">
          <Input
            placeholder="Search by customer name, business, phone, or GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <div className="w-full md:w-44">
            <Select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value)}
              options={[
                { value: '', label: 'All Customer Types' },
                { value: 'WHOLESALE', label: 'Wholesale' },
                { value: 'DISTRIBUTOR', label: 'Distributor' },
                { value: 'RETAIL', label: 'Retail' },
              ]}
            />
          </div>

          <div className="w-full md:w-40">
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'ACTIVE', label: 'Active' },
                { value: 'LEAD', label: 'Lead' },
                { value: 'INACTIVE', label: 'Inactive' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : customers.length === 0 ? (
          <EmptyState
            title="No customers found"
            description="No customer accounts match your active search or filter parameters."
            actionText="Register Customer"
            onAction={handleOpenCreateModal}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 pl-6">Business / Customer</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Next Follow-Up</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((cust) => (
                  <tr
                    key={cust.id}
                    className="hover:bg-slate-50/70 transition-colors group"
                  >
                    <td className="py-4 pl-6">
                      <div
                        onClick={() => navigate(`/customers/${cust.id}`)}
                        className="font-bold text-slate-900 hover:text-brand-600 cursor-pointer flex items-center gap-1.5"
                      >
                        <Building className="w-3.5 h-3.5 text-slate-400" />
                        {cust.businessName}
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">{cust.name}</div>
                      {cust.gstNumber && (
                        <div className="text-[10px] font-mono text-indigo-600 font-semibold mt-0.5">
                          GST: {cust.gstNumber}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 text-slate-600 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{cust.phone}</span>
                      </div>
                      {cust.email && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Mail className="w-3 h-3" />
                          <span>{cust.email}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4">
                      <CustomerTypeBadge type={cust.customerType} />
                    </td>

                    <td className="py-4 px-4">
                      <CustomerStatusBadge status={cust.status} />
                    </td>

                    <td className="py-4 px-4 text-slate-600">
                      {cust.followUpDate ? (
                        <span className="inline-flex items-center gap-1 font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md text-[11px]">
                          {formatDate(cust.followUpDate)}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">None scheduled</span>
                      )}
                    </td>

                    <td className="py-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => navigate(`/customers/${cust.id}`)}
                        >
                          View
                        </Button>

                        <RoleGate allowedRoles={['ADMIN', 'SALES']}>
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenEditModal(cust)}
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
            onPageChange={(page) => fetchCustomers(page)}
            onLimitChange={(limit) => fetchCustomers(1, limit)}
          />
        </div>
      </div>

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCustomer ? 'Edit Customer Information' : 'Register New Customer Account'}
        description="Fill out the essential business, contact, and billing details."
        maxWidth="2xl"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Business / Enterprise Name"
              required
              placeholder="e.g. Apex Electricals Pvt Ltd"
              value={formData.businessName}
              onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
            />

            <Input
              label="Contact Person Name"
              required
              placeholder="e.g. Rajesh Sharma"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <Input
              label="Phone / Mobile Number"
              required
              placeholder="e.g. +91 98201 45872"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="e.g. rajesh@company.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />

            <Input
              label="GST Number (Optional)"
              placeholder="e.g. 27AABCK1234F1Z8"
              value={formData.gstNumber}
              onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
            />

            <Select
              label="Customer Account Type"
              required
              value={formData.customerType}
              onChange={(e) => setFormData({ ...formData, customerType: e.target.value as CustomerType })}
              options={[
                { value: 'WHOLESALE', label: 'Wholesale' },
                { value: 'DISTRIBUTOR', label: 'Distributor' },
                { value: 'RETAIL', label: 'Retail' },
              ]}
            />

            <Select
              label="Status"
              required
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as CustomerStatus })}
              options={[
                { value: 'ACTIVE', label: 'Active' },
                { value: 'LEAD', label: 'Lead' },
                { value: 'INACTIVE', label: 'Inactive' },
              ]}
            />

            <Input
              label="Next Follow-Up Date"
              type="date"
              value={formData.followUpDate}
              onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
            />
          </div>

          <div className="w-full">
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Complete Billing / Shipping Address <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              className="w-full text-sm rounded-lg border border-slate-300 bg-white px-3.5 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              placeholder="Street, Industrial Area, City, State, PIN Code"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="w-full">
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Account Notes / Business Preferences
            </label>
            <textarea
              rows={2}
              className="w-full text-sm rounded-lg border border-slate-300 bg-white px-3.5 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              placeholder="Credit terms, preferred transporters, regional branch notes..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingCustomer ? 'Update Customer' : 'Save Customer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
