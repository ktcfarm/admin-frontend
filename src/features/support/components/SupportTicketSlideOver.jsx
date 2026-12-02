import React, { useState } from 'react';
import { Building2, CheckCircle2, FileText, Phone, User } from 'lucide-react';
import {
  Button,
  Select,
  SlideOver,
  StatusBadge
} from '../../../shared/components/index.js';
import { formatDateTime } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { Can } from '../../../core/rbac/Can.jsx';
import { TICKET_STATUS_BADGE_VARIANT } from '../constants/support.constants.js';
import { useUpdateSupportTicket } from '../hooks/useSupportTickets.js';

export function SupportTicketSlideOver({ ticket, isOpen, onClose }) {
  const copy = useCopy();
  const supportCopy = copy.support;

  const [status, setStatus] = useState(() => ticket?.status || 'OPEN');
  const [adminNotes, setAdminNotes] = useState(() => ticket?.adminNotes || '');
  const [prevTicketId, setPrevTicketId] = useState(() => ticket?.id || null);

  if (ticket?.id !== prevTicketId) {
    setPrevTicketId(ticket?.id || null);
    setStatus(ticket?.status || 'OPEN');
    setAdminNotes(ticket?.adminNotes || '');
  }

  const mutation = useUpdateSupportTicket({
    onSuccess: () => onClose?.()
  });

  if (!ticket) return null;

  const statusOptions = [
    { value: 'OPEN', label: supportCopy.statuses.OPEN },
    { value: 'IN_PROGRESS', label: supportCopy.statuses.IN_PROGRESS },
    { value: 'RESOLVED', label: supportCopy.statuses.RESOLVED },
    { value: 'CLOSED', label: supportCopy.statuses.CLOSED }
  ];

  const handleSave = (e) => {
    e.preventDefault();
    mutation.mutate({
      ticketId: ticket.id,
      payload: {
        status,
        adminNotes: adminNotes.trim() || null
      }
    });
  };

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={`${ticket.ticketNumber} • ${supportCopy.categories[ticket.category] || ticket.category}`}
      subtitle={formatDateTime(ticket.createdAt)}
      size="lg"
    >
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              {supportCopy.drawer.currentStatus}
            </p>
            <div className="mt-1">
              <StatusBadge variant={TICKET_STATUS_BADGE_VARIANT[ticket.status] || 'neutral'}>
                {supportCopy.statuses[ticket.status] || ticket.status}
              </StatusBadge>
            </div>
          </div>
          {ticket.referenceCode && (
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {supportCopy.drawer.referenceCode}
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-gray-900">
                {ticket.referenceCode}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
              <User className="h-3.5 w-3.5" />
              {supportCopy.drawer.submittedBy}
            </div>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {ticket.user?.name || 'User'}
            </p>
            {ticket.user?.phone && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-600">
                <Phone className="h-3 w-3" />
                {ticket.user.phone}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
              <Building2 className="h-3.5 w-3.5" />
              {supportCopy.drawer.assignedHub}
            </div>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {ticket.hub ? `${ticket.hub.code} • ${ticket.hub.name}` : supportCopy.allHubs}
            </p>
            {ticket.hub?.cityOrTown && (
              <p className="mt-0.5 text-xs text-gray-600">{ticket.hub.cityOrTown}</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
            <FileText className="h-3.5 w-3.5" />
            {supportCopy.drawer.issueDetails}
          </div>
          <p className="mt-1.5 text-sm font-bold text-gray-900">{ticket.subject}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
            {ticket.description}
          </p>
        </div>

        <Can action={ACTIONS.DISPUTE.RESOLVE}>
          <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
            <Select
              label={supportCopy.drawer.updateStatus}
              options={statusOptions}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                {supportCopy.drawer.adminNotesLabel}
              </label>
              <textarea
                rows={4}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder={supportCopy.drawer.adminNotesPlaceholder}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#0E4B2E] focus:outline-none focus:ring-2 focus:ring-[#0E4B2E]/20"
              />
              <p className="mt-1 text-xs text-gray-500">
                {supportCopy.drawer.resolveNotifyHint}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {supportCopy.drawer.cancel}
              </Button>
              <Button type="submit" loading={mutation.isPending}>
                <CheckCircle2 className="mr-1.5 h-4 w-4" />
                {supportCopy.drawer.saveAction}
              </Button>
            </div>
          </div>
        </Can>
      </form>
    </SlideOver>
  );
}
