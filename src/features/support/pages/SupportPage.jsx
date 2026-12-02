import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Headset,
  RefreshCw,
  RotateCcw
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
import { formatDateTime } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { useHubsList } from '../../hubs/hooks/useHubs.js';
import {
  TICKET_CATEGORY_OPTIONS,
  TICKET_STATUS_BADGE_VARIANT,
  TICKET_STATUS_OPTIONS
} from '../constants/support.constants.js';
import {
  useSupportTicketsList,
  useSupportUrlState
} from '../hooks/useSupportTickets.js';
import { SupportTicketSlideOver } from '../components/SupportTicketSlideOver.jsx';

export function SupportPage() {
  const copy = useCopy();
  const supportCopy = copy.support;

  const activeRole = useAuthStore((state) => state.activeRole);
  const canReadHubs = usePermission(ACTIONS.HUB.READ);

  const { params, setParam, resetParams, pageSizeOptions } = useSupportUrlState();
  const [selectedTicket, setSelectedTicket] = useState(null);

  const { data, isLoading, isFetching, refetch } = useSupportTicketsList(params);
  const tickets = useMemo(() => data?.items ?? [], [data?.items]);
  const meta = data?.meta ?? {
    page: params.page,
    limit: params.limit,
    total: 0,
    totalPages: 1
  };
  const summary = data?.summary ?? {
    openCount: 0,
    inProgressCount: 0,
    resolvedCount: 0,
    totalCount: 0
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

  const statusOptions = useMemo(
    () =>
      TICKET_STATUS_OPTIONS.map((value) => ({
        value,
        label:
          value === 'ALL'
            ? supportCopy.allStatuses
            : supportCopy.statuses[value] || value
      })),
    [supportCopy]
  );

  const categoryOptions = useMemo(
    () =>
      TICKET_CATEGORY_OPTIONS.map((value) => ({
        value,
        label:
          value === 'ALL'
            ? supportCopy.allCategories
            : supportCopy.categories[value] || value
      })),
    [supportCopy]
  );

  const hubOptions = useMemo(
    () => [
      { value: '', label: supportCopy.allHubs },
      ...hubs.map((h) => ({ value: h.id, label: `${h.code} • ${h.name}` }))
    ],
    [hubs, supportCopy.allHubs]
  );

  const columns = useMemo(
    () => [
      {
        key: 'ticketNumber',
        header: supportCopy.columns.ticket,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="block font-mono font-bold text-gray-900">
              {row.ticketNumber}
            </span>
            <span className="text-gray-500">{formatDateTime(row.createdAt)}</span>
          </div>
        )
      },
      {
        key: 'user',
        header: supportCopy.columns.user,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="block font-semibold text-gray-900">
              {row.user?.name || 'User'}
            </span>
            <span className="text-gray-500">
              {row.user?.phone || row.user?.email || '—'}
            </span>
          </div>
        )
      },
      {
        key: 'category',
        header: supportCopy.columns.issue,
        render: (_v, row) => (
          <div className="max-w-xs text-xs">
            <span className="block font-semibold text-gray-900">
              {supportCopy.categories[row.category] || row.category}
            </span>
            <span className="line-clamp-1 text-gray-600">
              {row.referenceCode ? `[${row.referenceCode}] ` : ''}
              {row.description}
            </span>
          </div>
        )
      },
      {
        key: 'hub',
        header: supportCopy.columns.hub,
        render: (_v, row) => (
          <span className="text-xs text-gray-700">
            {row.hub ? `${row.hub.code}` : '—'}
          </span>
        )
      },
      {
        key: 'status',
        header: supportCopy.columns.status,
        render: (_v, row) => (
          <StatusBadge variant={TICKET_STATUS_BADGE_VARIANT[row.status] || 'neutral'}>
            {supportCopy.statuses[row.status] || row.status}
          </StatusBadge>
        )
      },
      {
        key: 'actions',
        header: supportCopy.columns.actions,
        render: (_v, row) => (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTicket(row);
            }}
          >
            <Eye className="mr-1 h-3.5 w-3.5" />
            {supportCopy.reviewAction}
          </Button>
        )
      }
    ],
    [supportCopy]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={supportCopy.eyebrow}
        title={supportCopy.title}
        subtitle={supportCopy.subtitle}
        actions={
          <Button
            variant="outline"
            onClick={() => refetch()}
            loading={isFetching}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            {supportCopy.refresh}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={supportCopy.stats.openTitle}
          value={summary.openCount}
          subtitle={supportCopy.stats.openSubtitle}
          icon={AlertCircle}
          accent="amber"
        />
        <StatCard
          title={supportCopy.stats.inProgressTitle}
          value={summary.inProgressCount}
          subtitle={supportCopy.stats.inProgressSubtitle}
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title={supportCopy.stats.resolvedTitle}
          value={summary.resolvedCount}
          subtitle={supportCopy.stats.resolvedSubtitle}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title={supportCopy.stats.totalTitle}
          value={summary.totalCount}
          subtitle={supportCopy.stats.totalSubtitle}
          icon={Headset}
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchBar
              value={params.search}
              onChange={(val) => setParam('search', val)}
              placeholder={supportCopy.searchPlaceholder}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              options={statusOptions}
              value={params.status}
              onChange={(e) => setParam('status', e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              options={categoryOptions}
              value={params.category}
              onChange={(e) => setParam('category', e.target.value)}
            />
          </div>
          {canReadHubs && activeRole !== 'HUB_MANAGER' && activeRole !== 'STORE_OPERATOR' && (
            <div className="md:col-span-2">
              <Select
                options={hubOptions}
                value={params.hubId}
                onChange={(e) => setParam('hubId', e.target.value)}
              />
            </div>
          )}
          <div className="md:col-span-1 flex justify-end">
            <Button variant="ghost" onClick={resetParams} title={supportCopy.clearFilters}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={tickets}
          loading={isLoading}
          onRowClick={(row) => setSelectedTicket(row)}
          emptyTitle={supportCopy.emptyTitle}
          emptyDescription={supportCopy.emptyDescription}
          pagination={{
            page: meta.page,
            limit: meta.limit,
            total: meta.total,
            totalPages: meta.totalPages,
            pageSizeOptions,
            onPageChange: (p) => setParam('page', p),
            onLimitChange: (l) => setParam('limit', l)
          }}
        />
      </div>

      <SupportTicketSlideOver
        ticket={selectedTicket}
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
      />
    </div>
  );
}
export default SupportPage;
