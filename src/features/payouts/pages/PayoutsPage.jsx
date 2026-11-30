import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Landmark,
  RefreshCw,
  RotateCcw,
  Wallet
} from 'lucide-react';
import {
  Button,
  DataTable,
  FileUploadField,
  Input,
  Modal,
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
import { Can } from '../../../core/rbac/Can.jsx';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { httpClient } from '../../../core/http/http.factory.js';
import { storageUploadService } from '../../../core/storage/storage-upload.service.js';
import { useHubsList } from '../../hubs/hooks/useHubs.js';
import {
  usePayoutsList,
  usePayoutsUrlState,
  useSettlePayout
} from '../hooks/usePayouts.js';
import {
  PAYOUT_METHODS,
  PAYOUT_STATUS_BADGE_VARIANT
} from '../constants/payouts.constants.js';

export function PayoutsPage() {
  const copy = useCopy();
  const payoutsCopy = copy.payouts;

  const activeRole = useAuthStore((state) => state.activeRole);
  const canReadHubs = usePermission(ACTIONS.HUB.READ);

  const { params, setParam, resetParams, pageSizeOptions } =
    usePayoutsUrlState();

  const { data, isLoading, isFetching, refetch } = usePayoutsList(params);
  const payouts = useMemo(() => data?.items ?? [], [data?.items]);
  const meta = data?.meta ?? {
    page: params.page,
    limit: params.limit,
    total: 0,
    totalPages: 1
  };
  const summary = data?.summary ?? {
    totalPendingEscrow: 0,
    pendingCount: 0,
    totalSettledAmount: 0,
    settledCount: 0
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

  const [settlingPayout, setSettlingPayout] = useState(null);
  const [settledAmount, setSettledAmount] = useState('');
  const [amountError, setAmountError] = useState('');
  const [utrRef, setUtrRef] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [notes, setNotes] = useState('');
  const [utrError, setUtrError] = useState('');
  const [receiptKey, setReceiptKey] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  const settleMutation = useSettlePayout({
    onSuccess: () => {
      setSettlingPayout(null);
      setSettledAmount('');
      setAmountError('');
      setUtrRef('');
      setNotes('');
      setUtrError('');
      setReceiptKey('');
      setReceiptFileName('');
      setReceiptPreviewUrl('');
      setReceiptError('');
    }
  });

  const openSettleModal = (payout) => {
    setSettlingPayout(payout);
    setSettledAmount(payout?.amount != null ? String(Number(payout.amount)) : '');
    setAmountError('');
    setUtrRef('');
    setPaymentMethod(
      payout.paymentMethod && PAYOUT_METHODS.includes(payout.paymentMethod)
        ? payout.paymentMethod
        : 'BANK_TRANSFER'
    );
    setNotes('');
    setUtrError('');
    setReceiptKey('');
    setReceiptFileName('');
    setReceiptPreviewUrl('');
    setReceiptError('');
  };

  const handleReceiptSelect = async (file) => {
    setReceiptError('');
    setIsUploadingReceipt(true);
    try {
      const uploaded = await storageUploadService.uploadFile({
        file,
        purpose: 'PAYOUT_RECEIPT'
      });
      setReceiptKey(uploaded.key || '');
      setReceiptFileName(file.name);
      try {
        const res = await httpClient.get('/storage/access-url', {
          params: { key: uploaded.key, bucketType: uploaded.bucketType || 'PRIVATE' }
        });
        const accessUrl = res?.data?.accessUrl || res?.accessUrl || '';
        setReceiptPreviewUrl(accessUrl);
      } catch {
        setReceiptPreviewUrl('');
      }
    } catch (err) {
      setReceiptError(err?.message || 'Receipt upload failed. Please retry.');
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const handlePreviewReceipt = async () => {
    if (receiptPreviewUrl) {
      window.open(receiptPreviewUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!receiptKey) return;
    try {
      const res = await httpClient.get('/storage/access-url', {
        params: { key: receiptKey, bucketType: 'PRIVATE' }
      });
      const accessUrl = res?.data?.accessUrl || res?.accessUrl;
      if (accessUrl) {
        setReceiptPreviewUrl(accessUrl);
        window.open(accessUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      setReceiptError('Unable to load receipt preview.');
    }
  };

  const handleConfirmSettle = () => {
    if (!settlingPayout || isUploadingReceipt) return;
    const maxAmount = Number(settlingPayout.amount || 0);
    const parsedAmount = Number(settledAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > maxAmount + 0.01) {
      setAmountError(payoutsCopy.modal.amountInvalid);
      return;
    }

    const isCash = paymentMethod === 'CASH';
    if (!isCash && (!utrRef.trim() || utrRef.trim().length < 4)) {
      setUtrError(payoutsCopy.modal.utrRequired);
      return;
    }

    setAmountError('');
    setUtrError('');
    settleMutation.mutate({
      payoutId: settlingPayout.id,
      payload: {
        settledAmount: Number(Math.min(parsedAmount, maxAmount).toFixed(2)),
        utrOrTransactionRef: utrRef.trim() || null,
        paymentMethod,
        ...(receiptKey ? { receiptImageKey: receiptKey } : {}),
        ...(receiptPreviewUrl ? { receiptImageUrl: receiptPreviewUrl } : {}),
        notes: notes.trim() || null
      }
    });
  };

  const statusOptions = useMemo(
    () => [
      { value: 'ALL', label: payoutsCopy.allStatuses },
      { value: 'INITIATED', label: payoutsCopy.statuses.INITIATED },
      { value: 'PROCESSING', label: payoutsCopy.statuses.PROCESSING },
      { value: 'SUCCESS', label: payoutsCopy.statuses.SUCCESS },
      { value: 'FAILED', label: payoutsCopy.statuses.FAILED }
    ],
    [payoutsCopy]
  );

  const hubOptions = useMemo(
    () => [
      { value: '', label: payoutsCopy.allHubs },
      ...hubs.map((h) => ({ value: h.id, label: `${h.code} • ${h.name}` }))
    ],
    [hubs, payoutsCopy.allHubs]
  );

  const methodOptions = useMemo(
    () =>
      PAYOUT_METHODS.map((m) => ({
        value: m,
        label: payoutsCopy.methods[m] || m
      })),
    [payoutsCopy]
  );

  const columns = useMemo(
    () => [
      {
        key: 'payoutNumber',
        header: payoutsCopy.columns.payout,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-mono font-bold text-gray-900 block">
              {row.payoutNumber}
            </span>
            <span className="text-gray-500">
              {row.grn?.grnNumber || '—'} • {row.grn?.hub?.code || 'HUB'}
            </span>
          </div>
        )
      },
      {
        key: 'farmer',
        header: payoutsCopy.columns.farmer,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-semibold text-gray-900 block">
              {row.farmer?.name || 'Farmer'}
            </span>
            <span className="text-gray-500">
              {row.bankAccount
                ? `${row.bankAccount.ifscCode || 'UPI'} • ${row.bankAccount.accountNumberMasked || row.bankAccount.upiVpa || ''}`
                : row.farmer?.phone || 'Cash / Counter'}
            </span>
          </div>
        )
      },
      {
        key: 'grn',
        header: payoutsCopy.columns.cropWeight,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-medium text-gray-900 block">
              {row.grn?.cropName || 'Produce'} ({row.grn?.varietyName || ''})
            </span>
            <span className="text-gray-500">
              {row.allocatedWeight ?? row.grn?.netBillableWeight ?? 0} kg
            </span>
          </div>
        )
      },
      {
        key: 'amount',
        header: payoutsCopy.columns.amount,
        render: (val) => (
          <span className="text-sm font-bold text-ktc-green">
            {formatINR(val)}
          </span>
        )
      },
      {
        key: 'utrOrTransactionRef',
        header: payoutsCopy.columns.utr,
        render: (_v, row) => (
          <div className="text-xs">
            <span className="font-mono font-semibold text-gray-900 block">
              {row.utrOrTransactionRef || 'Pending UTR'}
            </span>
            <span className="text-gray-500">
              {row.paymentMethod} • {formatDateTime(row.createdAt)}
            </span>
          </div>
        )
      },
      {
        key: 'status',
        header: payoutsCopy.columns.status,
        render: (val) => (
          <StatusBadge
            status={PAYOUT_STATUS_BADGE_VARIANT[val] || 'neutral'}
            size="sm"
          >
            {payoutsCopy.statuses[val] || val}
          </StatusBadge>
        )
      },
      {
        key: 'actions',
        header: payoutsCopy.columns.actions,
        align: 'right',
        render: (_v, row) =>
          row.status !== 'SUCCESS' ? (
            <Can action={ACTIONS.PAYOUT.EXECUTE}>
              <Button
                variant="primary"
                size="sm"
                icon={Landmark}
                onClick={() => openSettleModal(row)}
              >
                {payoutsCopy.actions.settle}
              </Button>
            </Can>
          ) : (
            <div className="inline-flex items-center gap-2 justify-end">
              {row.receiptUrl && (
                <a
                  href={row.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-ktc-green hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  {payoutsCopy.actions.viewReceipt}
                </a>
              )}
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {payoutsCopy.actions.settled}
              </span>
            </div>
          )
      }
    ],
    [payoutsCopy]
  );

  const hasFilters = Boolean(
    params.search || params.status !== 'ALL' || params.hubId
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={payoutsCopy.eyebrow}
        title={payoutsCopy.title}
        subtitle={payoutsCopy.subtitle}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={isFetching && !isLoading}
            onClick={() => refetch()}
          >
            {payoutsCopy.refresh}
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={payoutsCopy.stats.pendingEscrow}
          value={formatINR(summary.totalPendingEscrow)}
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title={payoutsCopy.stats.settledTotal}
          value={formatINR(summary.totalSettledAmount)}
          icon={Wallet}
          variant="success"
        />
        <StatCard
          title={payoutsCopy.stats.pendingCount}
          value={summary.pendingCount}
          icon={Landmark}
        />
        <StatCard
          title={payoutsCopy.stats.settledCount}
          value={summary.settledCount}
          icon={CheckCircle2}
          variant="success"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex-1 min-w-0">
          <SearchBar
            value={params.search}
            onChange={(val) => setParam('search', val)}
            placeholder={payoutsCopy.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            options={statusOptions}
            value={params.status}
            onChange={(e) => setParam('status', e.target.value)}
            className="w-48"
          />
          {canReadHubs && activeRole !== 'HUB_MANAGER' && (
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
              {payoutsCopy.clearFilters}
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={payouts}
        loading={isLoading}
        emptyTitle={payoutsCopy.emptyTitle}
        emptyDescription={payoutsCopy.emptyDesc}
        pagination={{
          page: meta.page,
          pageSize: meta.limit,
          totalItems: meta.total,
          pageSizeOptions,
          onPageChange: (page) => setParam('page', page, { resetPage: false }),
          onPageSizeChange: (limit) => setParam('limit', limit)
        }}
      />

      <Modal
        isOpen={Boolean(settlingPayout)}
        onClose={() => setSettlingPayout(null)}
        title={payoutsCopy.modal.title}
        size="sm"
      >
        {settlingPayout && (() => {
          const maxAmount = Number(settlingPayout.amount || 0);
          const enteredAmount = Number(settledAmount);
          const isPartialAmount =
            Number.isFinite(enteredAmount) &&
            enteredAmount > 0 &&
            enteredAmount < maxAmount - 0.01;
          const remainingBalance = Math.max(0, maxAmount - (enteredAmount || 0));
          const isCash = paymentMethod === 'CASH';

          return (
            <div className="space-y-4">
              <div className="rounded-lg bg-gray-50 p-3 text-xs space-y-1 border border-gray-200">
                <div className="font-semibold text-gray-900">
                  {settlingPayout.farmer?.name} •{' '}
                  {formatINR(settlingPayout.amount)}
                </div>
                <div className="text-gray-500 font-mono">
                  {settlingPayout.payoutNumber} • {settlingPayout.grn?.grnNumber}
                </div>
              </div>
              <Input
                label={payoutsCopy.modal.amountLabel}
                type="number"
                step="0.01"
                min="1"
                max={maxAmount}
                required
                prefix="₹"
                value={settledAmount}
                onChange={(e) => {
                  setSettledAmount(e.target.value);
                  setAmountError('');
                }}
                helperText={
                  isPartialAmount
                    ? `${payoutsCopy.modal.remainingPrefix} ${formatINR(remainingBalance)} ${payoutsCopy.modal.remainingSuffix}`
                    : undefined
                }
                error={amountError}
              />
              <Select
                label={payoutsCopy.modal.methodLabel}
                options={methodOptions}
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  setUtrError('');
                }}
              />
              <Input
                label={
                  isCash
                    ? payoutsCopy.modal.cashRefLabel
                    : payoutsCopy.modal.utrLabel
                }
                placeholder={
                  isCash
                    ? payoutsCopy.modal.cashRefPlaceholder
                    : payoutsCopy.modal.utrPlaceholder
                }
                required={!isCash}
                value={utrRef}
                onChange={(e) => {
                  setUtrRef(e.target.value);
                  setUtrError('');
                }}
                error={utrError}
              />
              <FileUploadField
                label={payoutsCopy.modal.receiptLabel}
                required={false}
                optionalLabel={payoutsCopy.modal.receiptOptional}
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                fileName={receiptFileName}
                uploading={isUploadingReceipt}
                error={receiptError}
                uploadLabel={payoutsCopy.modal.receiptUpload}
                replaceLabel={payoutsCopy.modal.receiptReplace}
                previewLabel={payoutsCopy.modal.receiptPreview}
                uploadingLabel={payoutsCopy.modal.receiptUploading}
                onFileSelect={handleReceiptSelect}
                onPreview={handlePreviewReceipt}
                onRemove={() => {
                  setReceiptKey('');
                  setReceiptFileName('');
                  setReceiptPreviewUrl('');
                  setReceiptError('');
                }}
              />
              <Input
                label={payoutsCopy.modal.notesLabel}
                placeholder={payoutsCopy.modal.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setSettlingPayout(null)}>
                  {payoutsCopy.actions.cancel}
                </Button>
                <Button
                  variant="primary"
                  loading={settleMutation.isPending}
                  disabled={isUploadingReceipt}
                  onClick={handleConfirmSettle}
                >
                  {payoutsCopy.actions.confirmSettle}
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
