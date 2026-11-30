import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileText,
  RefreshCw,
  RotateCcw,
  Scale,
  Truck
} from 'lucide-react';
import {
  Button,
  DataTable,
  PageHeader,
  SearchBar,
  Select,
  StatusBadge
} from '../../../shared/components/index.js';
import { formatDateTime, formatINR } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { Can } from '../../../core/rbac/Can.jsx';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { useHubsList } from '../../hubs/hooks/useHubs.js';
import {
  useIntakeGrns,
  useIntakeTokens,
  useIntakeUrlState
} from '../hooks/useIntake.js';
import {
  GRN_PAYMENT_BADGE_VARIANT,
  TOKEN_STATUS_BADGE_VARIANT
} from '../constants/intake.constants.js';
import { WeighGrnDrawer } from '../components/WeighGrnDrawer.jsx';

export function IntakePage() {
  const copy = useCopy();
  const intakeCopy = copy.intake;

  const activeRole = useAuthStore((state) => state.activeRole);
  const canReadHubs = usePermission(ACTIONS.HUB.READ);

  const { params, setParam, resetParams, pageSizeOptions } =
    useIntakeUrlState();

  const [selectedToken, setSelectedToken] = useState(null);

  const {
    data: tokensData,
    isLoading: tokensLoading,
    isFetching: tokensFetching,
    refetch: refetchTokens
  } = useIntakeTokens(params);
  const {
    data: grnsData,
    isLoading: grnsLoading,
    isFetching: grnsFetching,
    refetch: refetchGrns
  } = useIntakeGrns(params);

  const { data: hubsData } = useHubsList({
    page: 1,
    limit: 100,
    isActive: 'all',
    onboardingStatus: 'all',
    sortBy: 'name',
    sortOrder: 'asc'
  });
  const hubs = useMemo(() => hubsData?.items ?? [], [hubsData?.items]);

  const hubFilterOptions = useMemo(
    () => [
      { value: '', label: intakeCopy.allHubs },
      ...hubs.map((h) => ({ value: h.id, label: `${h.code} • ${h.name}` }))
    ],
    [hubs, intakeCopy.allHubs]
  );

  const tokenStatusOptions = useMemo(
    () => [
      { value: 'BOOKED', label: intakeCopy.tokenStatuses.BOOKED },
      { value: 'GRN_ISSUED', label: intakeCopy.tokenStatuses.GRN_ISSUED },
      { value: 'ALL', label: intakeCopy.allStatuses }
    ],
    [intakeCopy]
  );

  const grnPaymentOptions = useMemo(
    () => [
      { value: 'ALL', label: intakeCopy.allPayments },
      { value: 'UNPAID', label: intakeCopy.paymentStatuses.UNPAID },
      { value: 'PAID', label: intakeCopy.paymentStatuses.PAID }
    ],
    [intakeCopy]
  );

  const tokenColumns = useMemo(
    () => [
      {
        key: 'tokenNumber',
        header: intakeCopy.columns.token,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-mono font-bold text-gray-900 block">
              {row.tokenNumber}
            </span>
            <span className="text-gray-500">
              {row.slotDate} • {row.slotStartTime}
            </span>
          </div>
        )
      },
      {
        key: 'farmer',
        header: intakeCopy.columns.farmer,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-semibold text-gray-900 block">
              {row.farmer?.name || 'Farmer'}
            </span>
            <span className="text-gray-500 inline-flex items-center gap-1">
              <Truck className="w-3 h-3" />
              {row.vehicleNumber || row.vehicleType}
            </span>
          </div>
        )
      },
      {
        key: 'cropName',
        header: intakeCopy.columns.crop,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-medium text-gray-900 block">
              {row.cropName} ({row.varietyName})
            </span>
            <span className="text-gray-500">{row.gradeCode}</span>
          </div>
        )
      },
      {
        key: 'estimatedQuantity',
        header: intakeCopy.columns.estimate,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-semibold text-gray-900 block">
              {row.estimatedQuantity} {row.unit}
            </span>
            <span className="text-gray-500">
              @ {formatINR(row.lockedRatePerUnit)} / {row.unit}
            </span>
          </div>
        )
      },
      {
        key: 'hub',
        header: intakeCopy.columns.hub,
        render: (_v, row) => (
          <span className="text-xs font-medium text-gray-800 inline-flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-ktc-green" />
            {row.hub?.code || 'HUB'}
          </span>
        )
      },
      {
        key: 'status',
        header: intakeCopy.columns.status,
        render: (val) => (
          <StatusBadge
            status={TOKEN_STATUS_BADGE_VARIANT[val] || 'neutral'}
            size="sm"
          >
            {intakeCopy.tokenStatuses[val] || val}
          </StatusBadge>
        )
      },
      {
        key: 'actions',
        header: intakeCopy.columns.actions,
        align: 'right',
        render: (_v, row) =>
          row.status === 'BOOKED' ||
          row.status === 'ARRIVED' ||
          row.status === 'WEIGHED' ? (
            <Can action={ACTIONS.GRN.ISSUE}>
              <Button
                variant="primary"
                size="sm"
                icon={Scale}
                onClick={() => setSelectedToken(row)}
              >
                {intakeCopy.actions.weighGrn}
              </Button>
            </Can>
          ) : (
            <span className="text-xs text-gray-500 inline-flex items-center gap-1">
              {row.goodsReceiptNote && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              )}
              {row.goodsReceiptNote?.grnNumber || intakeCopy.actions.grnIssued}
            </span>
          )
      }
    ],
    [intakeCopy]
  );

  const grnColumns = useMemo(
    () => [
      {
        key: 'grnNumber',
        header: intakeCopy.columns.grn,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-mono font-bold text-gray-900 block">
              {row.grnNumber}
            </span>
            <span className="text-gray-500">{row.tokenNumber || '—'}</span>
          </div>
        )
      },
      {
        key: 'farmer',
        header: intakeCopy.columns.farmer,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-semibold text-gray-900 block">
              {row.farmer?.name || 'Farmer'}
            </span>
            <span className="text-gray-500">{row.farmer?.phone || '—'}</span>
          </div>
        )
      },
      {
        key: 'cropName',
        header: intakeCopy.columns.crop,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-medium text-gray-900 block">
              {row.cropName} ({row.varietyName})
            </span>
            <span className="text-gray-500">
              {row.gradeCode || row.assignedGrade}
              {row.measuredMoisture != null
                ? ` • ${row.measuredMoisture}% moisture`
                : ''}
            </span>
          </div>
        )
      },
      {
        key: 'netBillableWeight',
        header: intakeCopy.columns.netWeight,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-semibold text-gray-900 block">
              {row.netBillableWeight} kg
            </span>
            <span className="text-gray-500">
              Issued {formatDateTime(row.issuedAt)}
            </span>
          </div>
        )
      },
      {
        key: 'netPayableAmount',
        header: intakeCopy.columns.netPayable,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-bold text-ktc-green block">
              {formatINR(row.netPayableAmount)}
            </span>
            <span className="text-gray-500">
              {row.payout?.payoutNumber || 'Queued'}
            </span>
          </div>
        )
      },
      {
        key: 'paymentStatus',
        header: intakeCopy.columns.status,
        render: (val) => (
          <StatusBadge
            status={GRN_PAYMENT_BADGE_VARIANT[val] || 'neutral'}
            size="sm"
          >
            {intakeCopy.paymentStatuses[val] || val}
          </StatusBadge>
        )
      }
    ],
    [intakeCopy]
  );

  const isTokensTab = params.tab === 'tokens';
  const activeData = isTokensTab ? tokensData : grnsData;
  const activeItems = activeData?.items ?? [];
  const meta = activeData?.meta ?? {
    page: params.page,
    limit: params.limit,
    total: 0,
    totalPages: 1
  };
  const isLoading = isTokensTab ? tokensLoading : grnsLoading;
  const isFetching = isTokensTab ? tokensFetching : grnsFetching;

  const hasFilters = Boolean(
    params.search ||
      params.hubId ||
      (isTokensTab ? params.status !== 'BOOKED' : params.paymentStatus !== 'ALL')
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={intakeCopy.eyebrow}
        title={intakeCopy.title}
        subtitle={intakeCopy.subtitle}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={isFetching && !isLoading}
            onClick={() => (isTokensTab ? refetchTokens() : refetchGrns())}
          >
            {intakeCopy.refresh}
          </Button>
        }
      />

      <div className="flex items-center gap-2 border-b border-gray-200 pb-1">
        <button
          type="button"
          onClick={() => setParam('tab', 'tokens')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
            isTokensTab
              ? 'border-ktc-green text-ktc-green bg-emerald-50/50'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Scale className="w-4 h-4" />
          {intakeCopy.tabs.tokens}
        </button>
        <button
          type="button"
          onClick={() => setParam('tab', 'grns')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
            !isTokensTab
              ? 'border-ktc-green text-ktc-green bg-emerald-50/50'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          {intakeCopy.tabs.grns}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex-1 min-w-0">
          <SearchBar
            value={params.search}
            onChange={(val) => setParam('search', val)}
            placeholder={intakeCopy.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isTokensTab ? (
            <Select
              options={tokenStatusOptions}
              value={params.status}
              onChange={(e) => setParam('status', e.target.value)}
              className="w-52"
            />
          ) : (
            <Select
              options={grnPaymentOptions}
              value={params.paymentStatus}
              onChange={(e) => setParam('paymentStatus', e.target.value)}
              className="w-52"
            />
          )}
          {canReadHubs &&
            activeRole !== 'HUB_MANAGER' &&
            activeRole !== 'STORE_OPERATOR' && (
              <Select
                options={hubFilterOptions}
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
              {intakeCopy.clearFilters}
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={isTokensTab ? tokenColumns : grnColumns}
        data={activeItems}
        loading={isLoading}
        emptyTitle={
          isTokensTab ? intakeCopy.emptyTokensTitle : intakeCopy.emptyGrnsTitle
        }
        emptyDescription={
          isTokensTab ? intakeCopy.emptyTokensDesc : intakeCopy.emptyGrnsDesc
        }
        pagination={{
          page: meta.page,
          pageSize: meta.limit,
          totalItems: meta.total,
          pageSizeOptions,
          onPageChange: (page) => setParam('page', page, { resetPage: false }),
          onPageSizeChange: (limit) => setParam('limit', limit)
        }}
      />

      <WeighGrnDrawer
        key={selectedToken?.id || 'weigh-drawer'}
        token={selectedToken}
        isOpen={Boolean(selectedToken)}
        onClose={() => setSelectedToken(null)}
      />
    </div>
  );
}
