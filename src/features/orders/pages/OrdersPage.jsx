import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Package,
  RefreshCw,
  RotateCcw,
  Truck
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
import { formatDateTime, formatINR } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { useHubsList } from '../../hubs/hooks/useHubs.js';
import { useOrdersList, useOrdersUrlState } from '../hooks/useOrders.js';
import {
  ORDER_STATUS_BADGE_VARIANT,
  ORDER_STATUS_FILTER_OPTIONS
} from '../constants/orders.constants.js';
import { OrderDetailSlideOver } from '../components/OrderDetailSlideOver.jsx';

export function OrdersPage() {
  const copy = useCopy();
  const ordersCopy = copy.orders;

  const activeRole = useAuthStore((state) => state.activeRole);
  const canReadHubs = usePermission(ACTIONS.HUB.READ);

  const { params, setParam, resetParams, pageSizeOptions } =
    useOrdersUrlState();
  const [selectedOrder, setSelectedOrder] = useState(null);

  const { data, isLoading, isFetching, refetch } = useOrdersList(params);
  const orders = useMemo(() => data?.items ?? [], [data?.items]);
  const meta = data?.meta ?? {
    page: params.page,
    limit: params.limit,
    total: 0,
    totalPages: 1
  };
  const summary = data?.summary ?? {
    activeCount: 0,
    placedCount: 0,
    outForDeliveryCount: 0,
    deliveredCount: 0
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
      ORDER_STATUS_FILTER_OPTIONS.map((value) => ({
        value,
        label:
          value === 'ALL'
            ? ordersCopy.allStatuses
            : ordersCopy.statuses[value] || value
      })),
    [ordersCopy]
  );

  const hubOptions = useMemo(
    () => [
      { value: '', label: ordersCopy.allHubs },
      ...hubs.map((h) => ({ value: h.id, label: `${h.code} • ${h.name}` }))
    ],
    [hubs, ordersCopy.allHubs]
  );

  const columns = useMemo(
    () => [
      {
        key: 'orderNumber',
        header: ordersCopy.columns.order,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-mono font-bold text-gray-900 block">
              {row.orderNumber}
            </span>
            <span className="text-gray-500">
              {formatDateTime(row.createdAt)}
            </span>
          </div>
        )
      },
      {
        key: 'buyer',
        header: ordersCopy.columns.buyer,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-semibold text-gray-900 block">
              {row.buyer?.name || 'Buyer'}
            </span>
            <span className="text-gray-500">
              {ordersCopy.fulfillment[row.fulfillmentType] ||
                row.fulfillmentType}
              {row.deliveryAddress?.cityOrTown
                ? ` • ${row.deliveryAddress.cityOrTown}`
                : ''}
            </span>
          </div>
        )
      },
      {
        key: 'items',
        header: ordersCopy.columns.items,
        render: (_v, row) => {
          const first = row.items?.[0];
          const extra = Math.max(0, (row.items?.length || 0) - 1);
          return (
            <div className="text-xs">
              <span className="font-medium text-gray-900 block">
                {first
                  ? `${first.cropName} (${first.quantity} ${first.unit})`
                  : '—'}
              </span>
              <span className="text-gray-500">
                {extra > 0
                  ? `+${extra} more item${extra > 1 ? 's' : ''}`
                  : first?.gradeCode || ''}
              </span>
            </div>
          );
        }
      },
      {
        key: 'totalAmount',
        header: ordersCopy.columns.total,
        render: (val, row) => (
          <div className="text-xs">
            <span className="text-sm font-bold text-ktc-green block">
              {formatINR(val)}
            </span>
            <span className="text-gray-500">
              {row.paymentMethod?.replaceAll('_', ' ')}
            </span>
          </div>
        )
      },
      {
        key: 'hub',
        header: ordersCopy.columns.hub,
        render: (_v, row) => (
          <span className="text-xs font-medium text-gray-800 inline-flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-ktc-green" />
            {row.hub?.code || 'HUB'}
          </span>
        )
      },
      {
        key: 'status',
        header: ordersCopy.columns.status,
        render: (val) => (
          <StatusBadge
            status={ORDER_STATUS_BADGE_VARIANT[val] || 'neutral'}
            size="sm"
          >
            {ordersCopy.statuses[val] || val}
          </StatusBadge>
        )
      },
      {
        key: 'actions',
        header: ordersCopy.columns.actions,
        align: 'right',
        render: (_v, row) => (
          <Button
            variant="secondary"
            size="sm"
            icon={Eye}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedOrder(row);
            }}
          >
            {ordersCopy.actions.viewOrder}
          </Button>
        )
      }
    ],
    [ordersCopy]
  );

  const hasFilters = Boolean(
    params.search || params.status !== 'ALL' || params.hubId
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={ordersCopy.eyebrow}
        title={ordersCopy.title}
        subtitle={ordersCopy.subtitle}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={isFetching && !isLoading}
            onClick={() => refetch()}
          >
            {ordersCopy.refresh}
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={ordersCopy.stats.activeOrders}
          value={summary.activeCount}
          icon={Package}
        />
        <StatCard
          title={ordersCopy.stats.awaitingConfirm}
          value={summary.placedCount}
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title={ordersCopy.stats.inTransit}
          value={summary.outForDeliveryCount}
          icon={Truck}
          variant="info"
        />
        <StatCard
          title={ordersCopy.stats.deliveredTotal}
          value={summary.deliveredCount}
          icon={CheckCircle2}
          variant="success"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex-1 min-w-0">
          <SearchBar
            value={params.search}
            onChange={(val) => setParam('search', val)}
            placeholder={ordersCopy.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            options={statusOptions}
            value={params.status}
            onChange={(e) => setParam('status', e.target.value)}
            className="w-48"
          />
          {canReadHubs &&
            activeRole !== 'HUB_MANAGER' &&
            activeRole !== 'STORE_OPERATOR' && (
              <Select
                options={hubOptions}
                value={params.hubId}
                onChange={(e) => setParam('hubId', e.target.value)}
                className="w-52"
              />
            )}
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={resetParams}
            >
              {ordersCopy.clearFilters}
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={orders}
        loading={isLoading}
        emptyTitle={ordersCopy.emptyTitle}
        emptyDescription={ordersCopy.emptyDesc}
        onRowClick={(row) => setSelectedOrder(row)}
        pagination={{
          page: meta.page,
          pageSize: meta.limit,
          totalItems: meta.total,
          pageSizeOptions,
          onPageChange: (page) => setParam('page', page, { resetPage: false }),
          onPageSizeChange: (limit) => setParam('limit', limit)
        }}
      />

      <OrderDetailSlideOver
        key={selectedOrder?.id || 'order-slideover'}
        order={selectedOrder}
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
