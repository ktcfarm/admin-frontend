import React, { useCallback, useMemo } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  RefreshCw,
  RotateCcw,
  Users,
  XCircle
} from 'lucide-react';
import {
  Button,
  DataTable,
  PageHeader,
  SearchBar,
  Select,
  StatCard,
  StatusBadge
} from '../../../shared/components/index.js';
import { useCopy } from '../../../core/constants/index.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { useHubsList } from '../../hubs/hooks/useHubs.js';
import { useFarmersList, useFarmersUrlState } from '../hooks/useFarmers.js';
import { FARMER_KYC_BADGE_VARIANT } from '../constants/farmers.constants.js';
import { FarmerKycSlideOver } from '../components/FarmerKycSlideOver.jsx';

export function FarmersPage() {
  const copy = useCopy();
  const farmersCopy = copy.farmers;

  const activeRole = useAuthStore((state) => state.activeRole);
  const canReadHubs = usePermission(ACTIONS.HUB.READ);

  const { params, setParam, resetParams, pageSizeOptions } =
    useFarmersUrlState();

  const { data, isLoading, isFetching, refetch } = useFarmersList(params);
  const farmers = useMemo(() => data?.items ?? [], [data?.items]);
  const meta = data?.meta ?? {
    page: params.page,
    limit: params.limit,
    total: 0,
    totalPages: 1
  };

  const { data: hubsData } = useHubsList({
    page: 1,
    limit: 100,
    isActive: 'all',
    onboardingStatus: 'all',
    sortBy: 'name',
    sortOrder: 'asc'
  });
  const hubs = useMemo(() => hubsData?.items ?? [], [hubsData?.items]);

  const statusFilterOptions = useMemo(
    () => [
      { value: 'all', label: farmersCopy.allStatuses },
      { value: 'PENDING', label: farmersCopy.statuses.PENDING },
      { value: 'VERIFIED', label: farmersCopy.statuses.VERIFIED },
      { value: 'REJECTED', label: farmersCopy.statuses.REJECTED }
    ],
    [farmersCopy]
  );

  const hubFilterOptions = useMemo(
    () => [
      { value: '', label: farmersCopy.allHubs },
      ...hubs.map((h) => ({
        value: h.id,
        label: `${h.code} • ${h.name}`
      }))
    ],
    [hubs, farmersCopy.allHubs]
  );

  const pendingCount = useMemo(
    () => farmers.filter((f) => f.kycStatus === 'PENDING').length,
    [farmers]
  );
  const verifiedCount = useMemo(
    () => farmers.filter((f) => f.kycStatus === 'VERIFIED').length,
    [farmers]
  );
  const rejectedCount = useMemo(
    () => farmers.filter((f) => f.kycStatus === 'REJECTED').length,
    [farmers]
  );

  const hasActiveFilters = Boolean(
    params.search || params.kycStatus !== 'all' || params.assignedHubId
  );

  const openDetail = useCallback(
    (farmer) => {
      setParam('farmerId', farmer.id, { resetPage: false });
    },
    [setParam]
  );

  const closeDetail = useCallback(() => {
    setParam('farmerId', '', { resetPage: false });
  }, [setParam]);

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: farmersCopy.columns.farmer,
        render: (_value, row) => (
          <div className="flex items-center gap-3 min-w-0">
            {row.avatarUrl ? (
              <img
                src={row.avatarUrl}
                alt={row.name}
                className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-ktc-green font-semibold text-xs flex items-center justify-center shrink-0">
                {(row.name || 'F').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <span className="font-semibold text-gray-900 block truncate">
                {row.name}
              </span>
              <span className="text-xs text-gray-500 block">
                {row.phone || row.email || '—'}
              </span>
            </div>
          </div>
        )
      },
      {
        key: 'village',
        header: farmersCopy.columns.location,
        render: (_value, row) => (
          <div className="flex items-start gap-1.5 text-xs">
            <MapPin className="w-3.5 h-3.5 text-ktc-green mt-0.5 shrink-0" />
            <div>
              <span className="font-medium text-gray-900 block">
                {[row.village, row.district].filter(Boolean).join(', ') || '—'}
              </span>
              <span className="text-gray-500">
                {[row.state, row.pinCode].filter(Boolean).join(' • ') || '—'}
              </span>
            </div>
          </div>
        )
      },
      {
        key: 'aadhaar',
        header: farmersCopy.columns.aadhaar,
        render: (_value, row) => (
          <div className="text-xs">
            <span className="font-mono font-medium text-gray-900 block">
              {row.aadhaar?.maskedNumber || '—'}
            </span>
            <span className="text-gray-500 block">
              {row.bankAccount
                ? `${row.bankAccount.ifscCode} • ${row.bankAccount.accountNumberMasked}`
                : 'No bank added'}
            </span>
          </div>
        )
      },
      {
        key: 'assignedHub',
        header: farmersCopy.columns.assignedHub,
        render: (_value, row) =>
          row.assignedHub ? (
            <div className="inline-flex items-center gap-1.5 text-xs">
              <Building2 className="w-3.5 h-3.5 text-ktc-green shrink-0" />
              <span className="font-medium text-gray-900">
                {row.assignedHub.code} • {row.assignedHub.name}
              </span>
            </div>
          ) : (
            <span className="text-xs text-gray-400">Unassigned</span>
          )
      },
      {
        key: 'kycStatus',
        header: farmersCopy.columns.kycStatus,
        render: (value) => (
          <StatusBadge
            status={FARMER_KYC_BADGE_VARIANT[value] || 'neutral'}
            size="sm"
          >
            {farmersCopy.statuses[value] || value}
          </StatusBadge>
        )
      },
      {
        key: 'actions',
        header: farmersCopy.columns.actions,
        align: 'right',
        render: (_value, row) => (
          <Button
            variant="ghost"
            size="sm"
            icon={Eye}
            onClick={(e) => {
              e.stopPropagation();
              openDetail(row);
            }}
          >
            {farmersCopy.actions.review}
          </Button>
        )
      }
    ],
    [farmersCopy, openDetail]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={farmersCopy.eyebrow}
        title={farmersCopy.title}
        subtitle={farmersCopy.subtitle}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={isFetching && !isLoading}
            onClick={() => refetch()}
          >
            {farmersCopy.refresh}
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={farmersCopy.stats.total}
          value={meta.total ?? farmers.length}
          icon={Users}
        />
        <StatCard
          title={farmersCopy.stats.pending}
          value={pendingCount}
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title={farmersCopy.stats.verified}
          value={verifiedCount}
          icon={CheckCircle2}
          variant="success"
        />
        <StatCard
          title={farmersCopy.stats.rejected}
          value={rejectedCount}
          icon={XCircle}
          variant="error"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex-1 min-w-0">
          <SearchBar
            value={params.search}
            onChange={(val) => setParam('search', val)}
            placeholder={farmersCopy.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            options={statusFilterOptions}
            value={params.kycStatus}
            onChange={(e) => setParam('kycStatus', e.target.value)}
            className="w-48"
          />
          {canReadHubs && activeRole !== 'HUB_MANAGER' && (
            <Select
              options={hubFilterOptions}
              value={params.assignedHubId}
              onChange={(e) => setParam('assignedHubId', e.target.value)}
              className="w-56"
            />
          )}
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={resetParams}>
              {farmersCopy.clearFilters}
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={farmers}
        isLoading={isLoading}
        onRowClick={openDetail}
        emptyTitle={farmersCopy.emptyTitle}
        emptyDescription={farmersCopy.emptyDesc}
        pagination={{
          page: meta.page,
          limit: meta.limit,
          total: meta.total,
          totalPages: meta.totalPages,
          pageSizeOptions,
          onPageChange: (page) => setParam('page', page, { resetPage: false }),
          onLimitChange: (limit) => setParam('limit', limit)
        }}
      />

      <FarmerKycSlideOver
        farmerId={params.farmerId}
        isOpen={Boolean(params.farmerId)}
        onClose={closeDetail}
      />
    </div>
  );
}
