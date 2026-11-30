import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileCheck2,
  Landmark,
  MapPin,
  Phone,
  Sprout,
  UserCheck,
  XCircle
} from 'lucide-react';
import {
  Alert,
  Button,
  Input,
  Modal,
  Select,
  SlideOver,
  StatusBadge
} from '../../../shared/components/index.js';
import { formatDateTime } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { Can } from '../../../core/rbac/Can.jsx';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { useHubsList } from '../../hubs/hooks/useHubs.js';
import {
  useFarmerDetail,
  useUpdateFarmerKycStatus
} from '../hooks/useFarmers.js';
import { FARMER_KYC_BADGE_VARIANT } from '../constants/farmers.constants.js';

export function FarmerKycSlideOver({ farmerId, isOpen, onClose }) {
  const copy = useCopy();
  const farmersCopy = copy.farmers;
  const detailCopy = farmersCopy.detail;

  const canApprove = usePermission(ACTIONS.FARMER_KYC.APPROVE);

  const { data: farmer, isLoading } = useFarmerDetail(
    isOpen ? farmerId : null
  );
  const { data: hubsData } = useHubsList({
    page: 1,
    limit: 100,
    isActive: 'true',
    onboardingStatus: 'all',
    sortBy: 'name',
    sortOrder: 'asc'
  });

  const hubs = useMemo(() => hubsData?.items ?? [], [hubsData?.items]);
  const [selectedHubOverride, setSelectedHubOverride] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');

  const effectiveHubId =
    selectedHubOverride || farmer?.assignedHubId || '';

  const hubOptions = useMemo(
    () => [
      { value: '', label: detailCopy.assignHubPlaceholder },
      ...hubs.map((h) => ({
        value: h.id,
        label: `${h.code} • ${h.name} (${h.district})`
      }))
    ],
    [hubs, detailCopy.assignHubPlaceholder]
  );

  const reviewMutation = useUpdateFarmerKycStatus({
    onSuccess: () => {
      setRejectModalOpen(false);
      setRejectionReason('');
      setRejectionError('');
      setSelectedHubOverride('');
    }
  });

  const handleApprove = () => {
    if (!farmer) return;
    reviewMutation.mutate({
      farmerId: farmer.id,
      payload: {
        status: 'VERIFIED',
        ...(effectiveHubId ? { assignedHubId: effectiveHubId } : {})
      }
    });
  };

  const handleOpenReject = () => {
    setRejectionReason(farmer?.kycRejectionReason || '');
    setRejectionError('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = () => {
    if (!farmer) return;
    if (!rejectionReason.trim()) {
      setRejectionError(detailCopy.rejectionReasonRequired);
      return;
    }
    reviewMutation.mutate({
      farmerId: farmer.id,
      payload: {
        status: 'REJECTED',
        rejectionReason: rejectionReason.trim(),
        ...(effectiveHubId ? { assignedHubId: effectiveHubId } : {})
      }
    });
  };

  return (
    <>
      <SlideOver
        isOpen={isOpen}
        onClose={() => {
          setSelectedHubOverride('');
          onClose();
        }}
        title={farmer?.name || detailCopy.title}
        subtitle={farmer?.phone || undefined}
        size="lg"
      >
        {isLoading || !farmer ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-24 bg-gray-100 rounded-xl" />
            <div className="h-32 bg-gray-100 rounded-xl" />
            <div className="h-32 bg-gray-100 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-6">
            {!canApprove && (
              <Alert variant="info" description={detailCopy.readOnlyNotice} />
            )}

            {farmer.kycStatus === 'REJECTED' && farmer.kycRejectionReason && (
              <Alert
                variant="error"
                title={farmersCopy.statuses.REJECTED}
                description={farmer.kycRejectionReason}
              />
            )}

            {/* Header summary card */}
            <div className="flex items-start gap-4 p-4 rounded-xl border border-gray-200 bg-gray-50/70">
              {farmer.avatarUrl ? (
                <img
                  src={farmer.avatarUrl}
                  alt={farmer.name}
                  className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  <UserCheck className="w-7 h-7 text-ktc-green" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900 truncate">
                    {farmer.name}
                  </h3>
                  <StatusBadge
                    status={FARMER_KYC_BADGE_VARIANT[farmer.kycStatus] || 'neutral'}
                    size="sm"
                  >
                    {farmersCopy.statuses[farmer.kycStatus] || farmer.kycStatus}
                  </StatusBadge>
                  <StatusBadge status="info" size="sm" dot={false}>
                    {farmersCopy.onboardingSteps[farmer.onboardingStep] ||
                      farmer.onboardingStep}
                  </StatusBadge>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                  {farmer.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-gray-400" />
                      {farmer.phone}
                    </span>
                  )}
                  {farmer.kycReviewedAt && (
                    <span>
                      {detailCopy.reviewedAtLabel}:{' '}
                      {formatDateTime(farmer.kycReviewedAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Identity & Aadhaar */}
            <div className="rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <FileCheck2 className="w-4 h-4 text-ktc-green" />
                <span>{detailCopy.identityTitle}</span>
              </div>
              {farmer.aadhaar ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-gray-500 block">Aadhaar</span>
                    <span className="font-mono font-semibold text-gray-900">
                      {farmer.aadhaar.maskedNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Status</span>
                    <StatusBadge
                      status={
                        FARMER_KYC_BADGE_VARIANT[farmer.aadhaar.status] ||
                        'neutral'
                      }
                      size="sm"
                    >
                      {farmersCopy.statuses[farmer.aadhaar.status] ||
                        farmer.aadhaar.status}
                    </StatusBadge>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-500">{detailCopy.noAadhaar}</p>
              )}
            </div>

            {/* Farm Location & Produce */}
            <div className="rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <MapPin className="w-4 h-4 text-ktc-green" />
                <span>{detailCopy.locationTitle}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-500 block">Address</span>
                  <span className="font-medium text-gray-900">
                    {[farmer.village, farmer.tehsil, farmer.district]
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </span>
                  <span className="block text-gray-500">
                    {[farmer.state, farmer.pinCode].filter(Boolean).join(' • ')}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">
                    {detailCopy.gpsLabel}
                  </span>
                  <span className="font-mono text-gray-900">
                    {farmer.farmLocation?.latitude != null &&
                    farmer.farmLocation?.longitude != null
                      ? `${farmer.farmLocation.latitude.toFixed(5)}, ${farmer.farmLocation.longitude.toFixed(5)}`
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">
                    {detailCopy.landSizeLabel}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {farmer.landSizeRange && farmer.landSizeAcres != null
                      ? `${farmer.landSizeRange} (${farmer.landSizeAcres} ${detailCopy.acresSuffix})`
                      : farmer.landSizeRange ||
                        (farmer.landSizeAcres != null
                          ? `${farmer.landSizeAcres} ${detailCopy.acresSuffix}`
                          : '—')}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">
                    {detailCopy.primaryCropsLabel}
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(farmer.primaryCrops || []).length > 0 ? (
                      farmer.primaryCrops.map((crop) => (
                        <span
                          key={crop}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-medium"
                        >
                          <Sprout className="w-3 h-3" />
                          {crop}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bank Account */}
            <div className="rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <Landmark className="w-4 h-4 text-ktc-green" />
                <span>{detailCopy.bankTitle}</span>
              </div>
              {farmer.bankAccount ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-gray-500 block">Account Holder</span>
                    <span className="font-medium text-gray-900">
                      {farmer.bankAccount.accountHolderName}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">
                      {farmer.bankAccount.payoutChannel === 'UPI'
                        ? 'UPI Channel'
                        : 'Bank & IFSC'}
                    </span>
                    <span className="font-medium text-gray-900">
                      {farmer.bankAccount.payoutChannel === 'UPI'
                        ? 'UPI Instant Settlement'
                        : `${farmer.bankAccount.bankName || 'Bank'} • `}
                      {farmer.bankAccount.ifscCode && (
                        <span className="font-mono">
                          {farmer.bankAccount.ifscCode}
                        </span>
                      )}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">
                      {farmer.bankAccount.payoutChannel === 'UPI'
                        ? 'UPI VPA'
                        : 'Account Number'}
                    </span>
                    <span className="font-mono font-semibold text-gray-900">
                      {farmer.bankAccount.accountNumber ||
                        farmer.bankAccount.accountNumberMasked ||
                        farmer.bankAccount.upiVpa ||
                        '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Payout Status</span>
                    <StatusBadge
                      status={farmer.bankAccount.isVerified ? 'success' : 'warning'}
                      size="sm"
                    >
                      {farmer.bankAccount.isVerified ? 'Verified' : 'Unverified'}
                    </StatusBadge>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-500">{detailCopy.noBank}</p>
              )}
            </div>

            {/* Assigned Hub & Admin Review Actions */}
            <div className="rounded-xl border border-gray-200 p-4 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <Building2 className="w-4 h-4 text-ktc-green" />
                <span>{detailCopy.reviewTitle}</span>
              </div>

              <Can
                action={ACTIONS.FARMER_KYC.APPROVE}
                fallback={
                  <div className="text-xs text-gray-700">
                    {farmer.assignedHub
                      ? `${farmer.assignedHub.code} • ${farmer.assignedHub.name} (${farmer.assignedHub.district})`
                      : detailCopy.noHubAssigned}
                  </div>
                }
              >
                <Select
                  label={detailCopy.assignHubLabel}
                  options={hubOptions}
                  value={effectiveHubId}
                  onChange={(e) => setSelectedHubOverride(e.target.value)}
                />

                {farmer.kycStatus === 'VERIFIED' ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      {farmersCopy.actions.verifiedPill}
                    </span>
                    <Button
                      variant="secondary"
                      icon={Building2}
                      disabled={
                        !selectedHubOverride ||
                        selectedHubOverride === (farmer.assignedHubId || '')
                      }
                      loading={reviewMutation.isPending}
                      onClick={handleApprove}
                    >
                      {farmersCopy.actions.updateHub}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-gray-100">
                    <Button
                      variant="danger"
                      icon={XCircle}
                      loading={reviewMutation.isPending}
                      onClick={handleOpenReject}
                    >
                      {farmersCopy.actions.reject}
                    </Button>
                    <Button
                      variant="primary"
                      icon={CheckCircle2}
                      loading={reviewMutation.isPending}
                      onClick={handleApprove}
                    >
                      {farmersCopy.actions.approve}
                    </Button>
                  </div>
                )}
              </Can>
            </div>
          </div>
        )}
      </SlideOver>

      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={farmersCopy.actions.reject}
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label={detailCopy.rejectionReasonLabel}
            placeholder={detailCopy.rejectionReasonPlaceholder}
            value={rejectionReason}
            onChange={(e) => {
              setRejectionReason(e.target.value);
              setRejectionError('');
            }}
            error={rejectionError}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => setRejectModalOpen(false)}
            >
              {farmersCopy.actions.cancel}
            </Button>
            <Button
              variant="danger"
              loading={reviewMutation.isPending}
              onClick={handleConfirmReject}
            >
              {farmersCopy.actions.confirmReject}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
