import React, { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Package,
  Phone,
  Truck,
  XCircle
} from 'lucide-react';
import {
  Alert,
  Button,
  Input,
  SlideOver,
  StatusBadge
} from '../../../shared/components/index.js';
import { formatDateTime, formatINR } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { Can } from '../../../core/rbac/Can.jsx';
import { useOrderDetail, useUpdateOrderStatus } from '../hooks/useOrders.js';
import {
  ORDER_STATUS_BADGE_VARIANT,
  PAYMENT_STATUS_BADGE_VARIANT
} from '../constants/orders.constants.js';

export function OrderDetailSlideOver({ order, isOpen, onClose }) {
  const copy = useCopy();
  const ordersCopy = copy.orders;
  const drawerCopy = ordersCopy.drawer;

  const { data: liveOrder } = useOrderDetail(order?.id, isOpen);
  const current = liveOrder || order;

  const [vehicleNumber, setVehicleNumber] = useState(
    () => current?.dispatchInfo?.vehicleNumber || ''
  );
  const [driverName, setDriverName] = useState(
    () => current?.dispatchInfo?.driverName || ''
  );
  const [driverPhone, setDriverPhone] = useState(
    () => current?.dispatchInfo?.driverPhone || ''
  );
  const [notes, setNotes] = useState('');
  const [cancelMode, setCancelMode] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [markPaymentCollected, setMarkPaymentCollected] = useState(
    () => current?.paymentMethod === 'CASH'
  );

  const mutation = useUpdateOrderStatus({
    onSuccess: () => {
      setCancelMode(false);
      setCancelReason('');
      setNotes('');
    }
  });

  if (!current) {
    return null;
  }

  const status = current.status;
  const isSelfPickup = current.fulfillmentType === 'SELF_PICKUP';
  const canCancel =
    status === 'PLACED' || status === 'CONFIRMED' || status === 'PACKED';

  const triggerTransition = (targetStatus) => {
    mutation.mutate({
      orderId: current.id,
      payload: {
        status: targetStatus,
        ...(vehicleNumber.trim() && { vehicleNumber: vehicleNumber.trim() }),
        ...(driverName.trim() && { driverName: driverName.trim() }),
        ...(driverPhone.trim() && { driverPhone: driverPhone.trim() }),
        ...(notes.trim() && { notes: notes.trim() }),
        ...(targetStatus === 'CANCELLED' && {
          cancelReason: cancelReason.trim() || 'Cancelled by hub desk'
        }),
        ...(targetStatus === 'DELIVERED' && { markPaymentCollected })
      }
    });
  };

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={`${drawerCopy.title} • ${current.orderNumber}`}
      subtitle={`${formatDateTime(current.createdAt)} • ${ordersCopy.fulfillment[current.fulfillmentType] || current.fulfillmentType}`}
      size="lg"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              status={ORDER_STATUS_BADGE_VARIANT[status] || 'neutral'}
              size="md"
            >
              {ordersCopy.statuses[status] || status}
            </StatusBadge>
            <StatusBadge
              status={
                PAYMENT_STATUS_BADGE_VARIANT[current.paymentStatus] || 'neutral'
              }
              size="sm"
            >
              {current.paymentMethod?.replaceAll('_', ' ')} •{' '}
              {ordersCopy.paymentStatuses[current.paymentStatus] ||
                current.paymentStatus}
            </StatusBadge>
          </div>
          <span className="text-lg font-bold text-ktc-green">
            {formatINR(current.totalAmount)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 p-3.5 space-y-1.5 text-xs">
            <h4 className="font-semibold text-gray-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-ktc-green" />
              {drawerCopy.buyerSection}
            </h4>
            <p className="font-semibold text-gray-900">
              {current.buyer?.name || 'Wholesale Buyer'}
            </p>
            {current.buyer?.phone && (
              <p className="text-gray-600 inline-flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {current.buyer.phone}
              </p>
            )}
            {current.deliveryAddress ? (
              <p className="text-gray-600 leading-relaxed pt-1">
                {current.deliveryAddress.contactName} (
                {current.deliveryAddress.contactPhone})
                <br />
                {current.deliveryAddress.addressLine1}
                {current.deliveryAddress.addressLine2
                  ? `, ${current.deliveryAddress.addressLine2}`
                  : ''}
                <br />
                {current.deliveryAddress.cityOrTown},{' '}
                {current.deliveryAddress.district},{' '}
                {current.deliveryAddress.state} -{' '}
                {current.deliveryAddress.pinCode}
              </p>
            ) : (
              <p className="text-gray-500 pt-1">
                {ordersCopy.fulfillment.SELF_PICKUP}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 p-3.5 space-y-1.5 text-xs">
            <h4 className="font-semibold text-gray-900 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-ktc-green" />
              {drawerCopy.hubSection}
            </h4>
            <p className="font-semibold text-gray-900">
              {current.hub?.name || 'KTC Hub'} ({current.hub?.code || 'HUB'})
            </p>
            <p className="text-gray-600">
              {[
                current.hub?.addressLine,
                current.hub?.cityOrTown,
                current.hub?.district,
                current.hub?.state
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            {current.hub?.contactPhone && (
              <p className="text-gray-600">Phone: {current.hub.contactPhone}</p>
            )}
            {current.dispatchWindow && (
              <p className="text-emerald-700 font-medium pt-1">
                Window: {current.dispatchWindow}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200 text-xs font-semibold text-gray-700">
            {drawerCopy.itemsSection} ({current.items?.length || 0})
          </div>
          <div className="divide-y divide-gray-100">
            {(current.items || []).map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">
                    {item.cropName} ({item.varietyName})
                  </p>
                  <p className="text-gray-500">
                    {item.gradeCode || item.grade}
                    {item.lotCode ? ` • Lot ${item.lotCode}` : ''}
                    {item.farmerName ? ` • ${item.farmerName}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold text-gray-900">
                    {item.quantity} {item.unit} × {formatINR(item.unitPrice)}
                  </p>
                  <p className="font-bold text-ktc-green">
                    {formatINR(item.subtotal)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 p-4 space-y-2 text-xs">
          <h4 className="font-semibold text-gray-900 mb-1">
            {drawerCopy.chargesSection}
          </h4>
          <div className="flex justify-between text-gray-600">
            <span>{drawerCopy.subtotalLabel}</span>
            <span className="font-medium text-gray-900">
              {formatINR(current.subtotalAmount)}
            </span>
          </div>
          {(current.charges || []).map((c) => (
            <div key={c.id} className="flex justify-between text-gray-600">
              <span>{c.name}</span>
              <span className="font-medium text-gray-900">
                {c.direction === 'DEDUCTION' ? '-' : '+'}
                {formatINR(c.amount)}
              </span>
            </div>
          ))}
          {Number(current.totalSavings || 0) > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>{drawerCopy.savingsLabel}</span>
              <span className="font-semibold">
                -{formatINR(current.totalSavings)}
              </span>
            </div>
          )}
          <div className="border-t border-gray-100 pt-2 flex justify-between text-sm font-bold text-gray-900">
            <span>{drawerCopy.totalLabel}</span>
            <span className="text-ktc-green">
              {formatINR(current.totalAmount)}
            </span>
          </div>
        </div>

        {status !== 'DELIVERED' && status !== 'CANCELLED' && (
          <div className="rounded-xl border border-gray-200 p-4 space-y-3">
            <h4 className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-ktc-green" />
              {drawerCopy.dispatchSection}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label={drawerCopy.vehicleLabel}
                placeholder={drawerCopy.vehiclePlaceholder}
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
              />
              <Input
                label={drawerCopy.driverNameLabel}
                placeholder={drawerCopy.driverNamePlaceholder}
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
              />
              <Input
                label={drawerCopy.driverPhoneLabel}
                placeholder={drawerCopy.driverPhonePlaceholder}
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
              />
            </div>
            <Input
              label={drawerCopy.notesLabel}
              placeholder={drawerCopy.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            {(status === 'OUT_FOR_DELIVERY' ||
              (status === 'PACKED' && isSelfPickup)) &&
              current.paymentStatus !== 'COLLECTED' && (
                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 pt-1">
                  <input
                    type="checkbox"
                    checked={markPaymentCollected}
                    onChange={(e) => setMarkPaymentCollected(e.target.checked)}
                    className="rounded border-gray-300 text-ktc-green focus:ring-ktc-green"
                  />
                  {drawerCopy.markPaidLabel}
                </label>
              )}
            {status === 'PACKED' && (
              <Alert type="info">{drawerCopy.dispatchHint}</Alert>
            )}
          </div>
        )}

        {cancelMode && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 space-y-3">
            <Alert type="warning">{drawerCopy.cancelHint}</Alert>
            <Input
              label={drawerCopy.cancelReasonLabel}
              placeholder={drawerCopy.cancelReasonPlaceholder}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCancelMode(false)}
              >
                {drawerCopy.close || ordersCopy.actions.close}
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={XCircle}
                loading={mutation.isPending}
                onClick={() => triggerTransition('CANCELLED')}
              >
                {ordersCopy.actions.confirmCancel}
              </Button>
            </div>
          </div>
        )}

        {status === 'CANCELLED' && current.cancelReason && (
          <Alert type="error" title={ordersCopy.statuses.CANCELLED}>
            {current.cancelReason}
          </Alert>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
          <div>
            {canCancel && !cancelMode && (
              <Can action={ACTIONS.ORDER.CANCEL}>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={XCircle}
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => setCancelMode(true)}
                >
                  {ordersCopy.actions.cancelOrder}
                </Button>
              </Can>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={onClose}>
              {ordersCopy.actions.close}
            </Button>

            {status === 'PLACED' && (
              <Can action={ACTIONS.ORDER.DISPATCH}>
                <Button
                  variant="primary"
                  icon={CheckCircle2}
                  loading={mutation.isPending}
                  onClick={() => triggerTransition('CONFIRMED')}
                >
                  {ordersCopy.actions.confirmOrder}
                </Button>
              </Can>
            )}

            {status === 'CONFIRMED' && (
              <Can action={ACTIONS.ORDER.DISPATCH}>
                <Button
                  variant="primary"
                  icon={Package}
                  loading={mutation.isPending}
                  onClick={() => triggerTransition('PACKED')}
                >
                  {ordersCopy.actions.markPacked}
                </Button>
              </Can>
            )}

            {status === 'PACKED' && !isSelfPickup && (
              <Can action={ACTIONS.ORDER.DISPATCH}>
                <Button
                  variant="primary"
                  icon={Truck}
                  loading={mutation.isPending}
                  onClick={() => triggerTransition('OUT_FOR_DELIVERY')}
                >
                  {ordersCopy.actions.dispatchOrder}
                </Button>
              </Can>
            )}

            {(status === 'OUT_FOR_DELIVERY' ||
              (status === 'PACKED' && isSelfPickup)) && (
              <Can action={ACTIONS.ORDER.DELIVER}>
                <Button
                  variant="primary"
                  icon={CheckCircle2}
                  loading={mutation.isPending}
                  onClick={() => triggerTransition('DELIVERED')}
                >
                  {ordersCopy.actions.markDelivered}
                </Button>
              </Can>
            )}
          </div>
        </div>
      </div>
    </SlideOver>
  );
}
