import React from 'react';
import { ChallanStatus, CustomerStatus, CustomerType, Role } from '../../types';

interface BadgeProps {
  children?: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'amber';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  const variantClasses = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium',
    warning: 'bg-amber-50 text-amber-700 border-amber-200 font-medium',
    danger: 'bg-rose-50 text-rose-700 border-rose-200 font-medium',
    info: 'bg-blue-50 text-blue-700 border-blue-200 font-medium',
    purple: 'bg-purple-50 text-purple-700 border-purple-200 font-medium',
    amber: 'bg-orange-50 text-orange-700 border-orange-200 font-medium',
  }[variant];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border ${sizeClasses} ${variantClasses} ${className}`}
    >
      {children}
    </span>
  );
};

export const RoleBadge: React.FC<{ role: Role }> = ({ role }) => {
  switch (role) {
    case 'ADMIN':
      return <Badge variant="purple">👑 Admin</Badge>;
    case 'SALES':
      return <Badge variant="info">💼 Sales</Badge>;
    case 'WAREHOUSE':
      return <Badge variant="warning">📦 Warehouse</Badge>;
    case 'ACCOUNTS':
      return <Badge variant="success">📊 Accounts</Badge>;
  }
};

export const ChallanStatusBadge: React.FC<{ status: ChallanStatus }> = ({ status }) => {
  switch (status) {
    case 'CONFIRMED':
      return <Badge variant="success">● Confirmed</Badge>;
    case 'DRAFT':
      return <Badge variant="warning">○ Draft</Badge>;
    case 'CANCELLED':
      return <Badge variant="danger">✕ Cancelled</Badge>;
  }
};

export const CustomerStatusBadge: React.FC<{ status: CustomerStatus }> = ({ status }) => {
  switch (status) {
    case 'ACTIVE':
      return <Badge variant="success">Active</Badge>;
    case 'LEAD':
      return <Badge variant="amber">Lead</Badge>;
    case 'INACTIVE':
      return <Badge variant="default">Inactive</Badge>;
  }
};

export const CustomerTypeBadge: React.FC<{ type: CustomerType }> = ({ type }) => {
  switch (type) {
    case 'DISTRIBUTOR':
      return <Badge variant="purple">Distributor</Badge>;
    case 'WHOLESALE':
      return <Badge variant="info">Wholesale</Badge>;
    case 'RETAIL':
      return <Badge variant="default">Retail</Badge>;
  }
};
