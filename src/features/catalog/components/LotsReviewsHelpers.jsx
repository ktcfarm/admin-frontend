import React from 'react';
import {
  CheckCircle2,
  EyeOff,
  Pencil,
  ShieldCheck,
  Star,
  XCircle
} from 'lucide-react';
import { Can } from '../../../core/rbac/Can.jsx';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { Button, StatusBadge } from '../../../shared/components/index.js';

export const LOT_STATUS_BADGE = Object.freeze({
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  ARCHIVED: 'neutral'
});

export const REVIEW_STATUS_BADGE = Object.freeze({
  PENDING: 'warning',
  APPROVED: 'success',
  HIDDEN: 'neutral'
});

export function buildLotColumns({
  lotsCopy,
  actionsCopy,
  onEditLot,
  onApproveLot,
  onOpenRejectModal,
  isUpdatingStatus
}) {
  return [
    {
      key: 'lotCode',
      header: lotsCopy.columns.lotCode,
      render: (_v, row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              {row.lotCode}
            </span>
            {row.isVerifiedLot && (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
          </div>
          <p className="text-xs text-gray-600 mt-1 truncate">
            {row.farmer?.name || row.farmerDisplayName || 'Partner Farmer'}
          </p>
        </div>
      )
    },
    {
      key: 'variety',
      header: lotsCopy.columns.varietyHub,
      render: (_v, row) => (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">
            {row.cropVariety?.name}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {row.hub?.code} • {row.hub?.name}
          </p>
        </div>
      )
    },
    {
      key: 'grade',
      header: lotsCopy.columns.gradeQty,
      render: (_v, row) => (
        <div className="text-xs">
          <span className="font-semibold text-gray-800 block">
            {row.gradeCode}
          </span>
          <span className="text-gray-500">
            {row.availableQty} {row.unit}
          </span>
        </div>
      )
    },
    {
      key: 'pricing',
      header: lotsCopy.columns.pricing,
      render: (_v, row) => (
        <div className="text-xs">
          <span className="font-semibold text-gray-900 block">
            ₹{row.pricePerUnit}/{row.unit}
          </span>
          {row.strikePricePerUnit != null && (
            <span className="text-gray-400 line-through">
              ₹{row.strikePricePerUnit}
            </span>
          )}
        </div>
      )
    },
    {
      key: 'moisture',
      header: lotsCopy.columns.moisture,
      render: (_v, row) => (
        <span className="text-xs font-medium text-gray-700">
          {row.moisturePercent != null ? `${row.moisturePercent}%` : '—'}
        </span>
      )
    },
    {
      key: 'approvalStatus',
      header: lotsCopy.columns.status,
      render: (value) => (
        <StatusBadge status={LOT_STATUS_BADGE[value] || 'neutral'} size="sm">
          {lotsCopy.statuses[value] || value}
        </StatusBadge>
      )
    },
    {
      key: 'actions',
      header: lotsCopy.columns.actions,
      align: 'right',
      render: (_v, row) => (
        <div
          className="flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Can action={ACTIONS.HARVEST_LOT.UPDATE}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={Pencil}
              onClick={() => onEditLot(row)}
            >
              {actionsCopy.edit}
            </Button>
          </Can>
          <Can action={ACTIONS.HARVEST_LOT.APPROVE}>
            {row.approvalStatus !== 'APPROVED' && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={CheckCircle2}
                disabled={isUpdatingStatus}
                className="text-emerald-700 hover:bg-emerald-50"
                onClick={() => onApproveLot(row)}
              >
                {actionsCopy.approve}
              </Button>
            )}
            {row.approvalStatus !== 'REJECTED' && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={XCircle}
                disabled={isUpdatingStatus}
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => onOpenRejectModal(row)}
              >
                {actionsCopy.reject}
              </Button>
            )}
          </Can>
        </div>
      )
    }
  ];
}

export function buildReviewColumns({
  reviewsCopy,
  actionsCopy,
  onModerateReview,
  isModerating
}) {
  return [
    {
      key: 'buyer',
      header: reviewsCopy.columns.buyer,
      render: (_v, row) => (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">
            {row.buyer?.name || 'Buyer'}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {row.buyer?.buyerProfile?.businessName ||
              row.buyer?.buyerProfile?.city ||
              ''}
          </p>
          <div className="flex flex-wrap gap-1 mt-1">
            {row.isVerifiedBuyer && (
              <StatusBadge status="success" size="sm" dot={false}>
                {reviewsCopy.verifiedBuyerBadge}
              </StatusBadge>
            )}
            {row.isRepeatBuyer && (
              <StatusBadge status="info" size="sm" dot={false}>
                {reviewsCopy.repeatBuyerBadge}
              </StatusBadge>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'variety',
      header: reviewsCopy.columns.variety,
      render: (_v, row) => (
        <div className="text-xs">
          <span className="font-semibold text-gray-900 block">
            {row.cropVariety?.name}
          </span>
          {row.harvestLot?.lotCode && (
            <span className="font-mono text-gray-500">
              {row.harvestLot.lotCode}
            </span>
          )}
        </div>
      )
    },
    {
      key: 'rating',
      header: reviewsCopy.columns.rating,
      render: (_v, row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs font-bold text-amber-700">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{row.rating}.0</span>
          </div>
          {Array.isArray(row.highlights) && row.highlights.length > 0 && (
            <p className="text-[11px] text-gray-500 truncate max-w-[180px]">
              {row.highlights.join(' • ')}
            </p>
          )}
        </div>
      )
    },
    {
      key: 'comment',
      header: reviewsCopy.columns.comment,
      render: (_v, row) => (
        <p className="text-xs text-gray-700 line-clamp-2 max-w-[260px]">
          {row.comment}
        </p>
      )
    },
    {
      key: 'moderationStatus',
      header: reviewsCopy.columns.status,
      render: (value) => (
        <StatusBadge status={REVIEW_STATUS_BADGE[value] || 'neutral'} size="sm">
          {reviewsCopy.statuses[value] || value}
        </StatusBadge>
      )
    },
    {
      key: 'actions',
      header: reviewsCopy.columns.actions,
      align: 'right',
      render: (_v, row) => (
        <Can action={ACTIONS.REVIEW.MODERATE}>
          <div
            className="flex items-center justify-end gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {row.moderationStatus !== 'APPROVED' && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={CheckCircle2}
                disabled={isModerating}
                className="text-emerald-700 hover:bg-emerald-50"
                onClick={() => onModerateReview(row, 'APPROVED')}
              >
                {actionsCopy.approve}
              </Button>
            )}
            {row.moderationStatus !== 'HIDDEN' && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={EyeOff}
                disabled={isModerating}
                className="text-gray-600 hover:bg-gray-100"
                onClick={() => onModerateReview(row, 'HIDDEN')}
              >
                {actionsCopy.hide}
              </Button>
            )}
          </div>
        </Can>
      )
    }
  ];
}
