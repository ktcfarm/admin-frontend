import React, { useMemo, useState } from 'react';
import { useCopy } from '../../../core/constants/index.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import {
  Alert,
  Button,
  Input,
  Select,
  SlideOver,
  Toggle
} from '../../../shared/components/index.js';
import { TRADE_UNITS } from '../constants/catalog.constants.js';
import {
  useCatalogMutations,
  useHubOptions,
  useVarietiesList
} from '../hooks/useCatalog.js';

export function HarvestLotDrawer({ isOpen, onClose, initialLot = null }) {
  const copy = useCopy();
  const lotsCopy = copy.catalog.lots;
  const actionsCopy = copy.catalog.actions;
  const user = useAuthStore((s) => s.user);
  const activeRole = useAuthStore((s) => s.activeRole);

  const isEdit = Boolean(initialLot?.id);
  const canCreate = usePermission(ACTIONS.HARVEST_LOT.CREATE);
  const canUpdate = usePermission(ACTIONS.HARVEST_LOT.UPDATE);
  const canApprove = usePermission(ACTIONS.HARVEST_LOT.APPROVE);
  const canMutate = isEdit ? canUpdate : canCreate;

  const { data: varietiesData } = useVarietiesList(
    { page: 1, limit: 100, isActive: 'true' },
    isOpen && canMutate
  );
  const { data: hubsData } = useHubOptions(isOpen && canMutate);
  const { createLot, updateLot } = useCatalogMutations();

  const assignedHubIds = useMemo(
    () =>
      (user?.staffAssignments || [])
        .filter((s) => s.isActive && s.role === 'HUB_MANAGER')
        .map((s) => s.hubId),
    [user]
  );

  const [form, setForm] = useState(() =>
    initialLot
      ? {
          cropVarietyId: initialLot.cropVarietyId || '',
          hubId: initialLot.hubId || '',
          lotCode: initialLot.lotCode || '',
          farmerDisplayName: initialLot.farmerDisplayName || '',
          gradeCode: initialLot.gradeCode || 'GRADE_A',
          unit: initialLot.unit || 'KG',
          availableQty: String(initialLot.availableQty ?? ''),
          pricePerUnit: String(initialLot.pricePerUnit ?? ''),
          strikePricePerUnit:
            initialLot.strikePricePerUnit != null
              ? String(initialLot.strikePricePerUnit)
              : '',
          moisturePercent:
            initialLot.moisturePercent != null
              ? String(initialLot.moisturePercent)
              : '',
          isVerifiedLot: Boolean(initialLot.isVerifiedLot)
        }
      : {
          cropVarietyId: '',
          hubId:
            activeRole === 'HUB_MANAGER' && assignedHubIds.length === 1
              ? assignedHubIds[0]
              : '',
          lotCode: '',
          farmerDisplayName: '',
          gradeCode: 'GRADE_A',
          unit: 'KG',
          availableQty: '500',
          pricePerUnit: '',
          strikePricePerUnit: '',
          moisturePercent: '',
          isVerifiedLot: false
        }
  );
  const [errorMsg, setErrorMsg] = useState('');

  const varietyOptions = useMemo(
    () =>
      (varietiesData?.items || []).map((v) => ({
        value: v.id,
        label: v.translations?.hi ? `${v.name} (${v.translations.hi})` : v.name,
        subtitle: v.crop?.name || ''
      })),
    [varietiesData?.items]
  );

  const hubOptions = useMemo(() => {
    const raw = hubsData?.items || [];
    const filtered =
      activeRole === 'HUB_MANAGER' && assignedHubIds.length > 0
        ? raw.filter((h) => assignedHubIds.includes(h.id))
        : raw;
    return filtered.map((h) => ({
      value: h.id,
      label: `${h.code} — ${h.name}`,
      subtitle: `${h.cityOrTown}, ${h.state}`
    }));
  }, [hubsData?.items, activeRole, assignedHubIds]);

  const unitOptions = useMemo(
    () => TRADE_UNITS.map((u) => ({ value: u, label: u })),
    []
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canMutate) return;

    if (!form.cropVarietyId || !form.hubId) {
      setErrorMsg(copy.catalog.forms.validationSummary);
      return;
    }

    const qty = Number(form.availableQty);
    const price = Number(form.pricePerUnit);
    if (!Number.isFinite(qty) || qty < 0 || !Number.isFinite(price) || price <= 0) {
      setErrorMsg(copy.catalog.forms.validationSummary);
      return;
    }

    setErrorMsg('');
    const payload = {
      cropVarietyId: form.cropVarietyId,
      hubId: form.hubId,
      ...(form.lotCode.trim() ? { lotCode: form.lotCode.trim() } : {}),
      farmerDisplayName: form.farmerDisplayName.trim() || null,
      gradeCode: form.gradeCode.trim() || 'GRADE_A',
      unit: form.unit,
      availableQty: qty,
      pricePerUnit: price,
      strikePricePerUnit:
        form.strikePricePerUnit !== '' ? Number(form.strikePricePerUnit) : null,
      moisturePercent:
        form.moisturePercent !== '' ? Number(form.moisturePercent) : null,
      ...(canApprove ? { isVerifiedLot: form.isVerifiedLot } : {})
    };

    try {
      if (isEdit) {
        await updateLot.mutateAsync({ id: initialLot.id, payload });
      } else {
        await createLot.mutateAsync(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to save harvest lot');
    }
  };

  const isSaving = createLot.isPending || updateLot.isPending;

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={isEdit ? lotsCopy.editTitle : lotsCopy.createTitle}
      description={lotsCopy.desc}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            {actionsCopy.cancel}
          </Button>
          {canMutate && (
            <Button type="submit" form="harvest-lot-form" loading={isSaving}>
              {isEdit ? actionsCopy.saveUpdate : actionsCopy.saveCreate}
            </Button>
          )}
        </>
      }
    >
      <form id="harvest-lot-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <Alert type="error" title={errorMsg} />}

        <Select
          label={lotsCopy.fields.varietyLabel}
          required
          disabled={!canMutate}
          placeholder={lotsCopy.fields.varietyPlaceholder}
          options={varietyOptions}
          value={form.cropVarietyId}
          onChange={(e) => setForm((p) => ({ ...p, cropVarietyId: e?.target?.value ?? '' }))}
        />

        <Select
          label={lotsCopy.fields.hubLabel}
          required
          disabled={!canMutate || (isEdit && activeRole === 'HUB_MANAGER')}
          placeholder={lotsCopy.fields.hubPlaceholder}
          options={hubOptions}
          value={form.hubId}
          onChange={(e) => setForm((p) => ({ ...p, hubId: e?.target?.value ?? '' }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={lotsCopy.fields.farmerNameLabel}
            disabled={!canMutate}
            value={form.farmerDisplayName}
            placeholder={lotsCopy.fields.farmerNamePlaceholder}
            onChange={(e) =>
              setForm((p) => ({ ...p, farmerDisplayName: e.target.value }))
            }
          />
          <Input
            label={lotsCopy.fields.lotCodeLabel}
            disabled={!canMutate}
            value={form.lotCode}
            placeholder={lotsCopy.fields.lotCodePlaceholder}
            onChange={(e) => setForm((p) => ({ ...p, lotCode: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label={lotsCopy.fields.gradeCodeLabel}
            disabled={!canMutate}
            value={form.gradeCode}
            placeholder={lotsCopy.fields.gradeCodePlaceholder}
            onChange={(e) =>
              setForm((p) => ({ ...p, gradeCode: e.target.value.toUpperCase() }))
            }
          />
          <Select
            label={lotsCopy.fields.unitLabel}
            disabled={!canMutate}
            options={unitOptions}
            value={form.unit}
            onChange={(e) => setForm((p) => ({ ...p, unit: e?.target?.value ?? 'KG' }))}
          />
          <Input
            label={lotsCopy.fields.availableQtyLabel}
            type="number"
            required
            disabled={!canMutate}
            value={form.availableQty}
            onChange={(e) => setForm((p) => ({ ...p, availableQty: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label={lotsCopy.fields.pricePerUnitLabel}
            type="number"
            step="0.01"
            required
            disabled={!canMutate}
            value={form.pricePerUnit}
            onChange={(e) => setForm((p) => ({ ...p, pricePerUnit: e.target.value }))}
          />
          <Input
            label={lotsCopy.fields.strikePriceLabel}
            type="number"
            step="0.01"
            disabled={!canMutate}
            value={form.strikePricePerUnit}
            onChange={(e) =>
              setForm((p) => ({ ...p, strikePricePerUnit: e.target.value }))
            }
          />
          <Input
            label={lotsCopy.fields.moistureLabel}
            type="number"
            step="0.1"
            disabled={!canMutate}
            value={form.moisturePercent}
            onChange={(e) => setForm((p) => ({ ...p, moisturePercent: e.target.value }))}
          />
        </div>

        {canApprove && (
          <div className="pt-2 border-t border-gray-100">
            <Toggle
              label={lotsCopy.fields.verifiedLabel}
              description={lotsCopy.fields.verifiedDesc}
              checked={form.isVerifiedLot}
              onChange={(checked) => setForm((p) => ({ ...p, isVerifiedLot: checked }))}
            />
          </div>
        )}
      </form>
    </SlideOver>
  );
}

export default HarvestLotDrawer;
