import React, { useMemo, useState } from 'react';
import { Scale } from 'lucide-react';
import {
  Alert,
  Button,
  Input,
  Select,
  SlideOver
} from '../../../shared/components/index.js';
import { formatINR } from '../../../shared/utils/formatters.js';
import { useCopy } from '../../../core/constants/index.js';
import { useIssueGrn } from '../hooks/useIntake.js';
import { GRADE_OPTIONS } from '../constants/intake.constants.js';

function kgPerUnitEstimate(unit) {
  if (unit === 'KG') return 1;
  if (unit === 'QUINTAL') return 100;
  if (unit === 'BAG') return 50;
  return 1;
}

export function WeighGrnDrawer({ token, isOpen, onClose }) {
  const copy = useCopy();
  const intakeCopy = copy.intake;
  const drawerCopy = intakeCopy.drawer;

  const [grossWeight, setGrossWeight] = useState('');
  const [tareWeight, setTareWeight] = useState('0');
  const [measuredMoisture, setMeasuredMoisture] = useState('11.5');
  const [moistureDedKg, setMoistureDedKg] = useState('0');
  const [foreignDedKg, setForeignDedKg] = useState('0');
  const [gradeCode, setGradeCode] = useState(
    () => token?.gradeCode || token?.grade || 'GRADE_A'
  );
  const [extraDedInr, setExtraDedInr] = useState('0');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const gradeOptions = useMemo(() => {
    const rawSpecs = Array.isArray(token?.gradeSpecs) ? token.gradeSpecs : [];
    const options =
      rawSpecs.length > 0
        ? rawSpecs
            .filter((spec) => spec && spec.code)
            .map((spec) => {
              const code = String(spec.code).trim();
              const label = spec.label ? String(spec.label).trim() : code;
              const labelHi = spec.labelHi ? ` (${String(spec.labelHi).trim()})` : '';
              return { value: code, label: `${label}${labelHi}` };
            })
        : [...GRADE_OPTIONS];

    const tokenGrade = (token?.gradeCode || token?.grade || '').trim();
    if (tokenGrade && !options.some((opt) => opt.value === tokenGrade)) {
      options.unshift({ value: tokenGrade, label: tokenGrade });
    }
    return options;
  }, [token]);

  const issueMutation = useIssueGrn({
    onSuccess: () => {
      onClose();
    }
  });

  const resetForToken = () => {
    if (!token) return;
    const estKg = Number(token.estimatedQuantity || 0) * kgPerUnitEstimate(token.unit);
    setGrossWeight(estKg > 0 ? String(estKg) : '');
    setTareWeight('0');
    setMoistureDedKg('0');
    setForeignDedKg('0');
    setGradeCode(token.gradeCode || token.grade || 'GRADE_A');
    setExtraDedInr('0');
    setNotes('');
    setFormError('');
  };

  const preview = useMemo(() => {
    if (!token) return null;
    const gross = Number(grossWeight) || 0;
    const tare = Number(tareWeight) || 0;
    const netWeight = Math.max(0, gross - tare);
    const dedKg = (Number(moistureDedKg) || 0) + (Number(foreignDedKg) || 0);
    const billableKg = Math.max(0, netWeight - dedKg);
    const ratePerKg =
      Number(token.lockedRatePerUnit || 0) / kgPerUnitEstimate(token.unit);
    const grossPayable = netWeight * ratePerKg;
    const totalDeduction = dedKg * ratePerKg + (Number(extraDedInr) || 0);
    const netPayable = Math.max(0, grossPayable - totalDeduction);

    return {
      netWeight: netWeight.toFixed(2),
      billableKg: billableKg.toFixed(2),
      grossPayable,
      totalDeduction,
      netPayable
    };
  }, [token, grossWeight, tareWeight, moistureDedKg, foreignDedKg, extraDedInr]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!token) return;

    const gross = Number(grossWeight);
    const tare = Number(tareWeight || 0);
    if (!Number.isFinite(gross) || gross <= 0 || gross <= tare) {
      setFormError('Gross weight (kg) must be greater than tare weight.');
      return;
    }

    setFormError('');
    issueMutation.mutate({
      tokenId: token.id,
      payload: {
        grossWeight: gross,
        tareWeight: tare,
        measuredMoisture:
          measuredMoisture !== '' ? Number(measuredMoisture) : null,
        moistureDeductionWeight: Number(moistureDedKg || 0),
        foreignMatterDeductionWeight: Number(foreignDedKg || 0),
        gradeCode,
        deductionAmount: Number(extraDedInr || 0),
        notes: notes.trim() || null
      }
    });
  };

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={drawerCopy.title}
      subtitle={
        token
          ? `${drawerCopy.subtitlePrefix}: ${token.tokenNumber} • ${token.farmer?.name || ''}`
          : undefined
      }
      size="lg"
    >
      {token && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && <Alert type="error">{formError}</Alert>}

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-gray-900">
                {token.cropName} • {token.varietyName}
              </span>
              <span className="block text-gray-500">
                {token.hub?.code} • {token.vehicleNumber} • Est.{' '}
                {token.estimatedQuantity} {token.unit}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetForToken}
            >
              Use Est. Weight
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={drawerCopy.grossWeightLabel}
              type="number"
              step="0.01"
              required
              value={grossWeight}
              onChange={(e) => setGrossWeight(e.target.value)}
            />
            <Input
              label={drawerCopy.tareWeightLabel}
              type="number"
              step="0.01"
              value={tareWeight}
              onChange={(e) => setTareWeight(e.target.value)}
            />
            <Input
              label={drawerCopy.moistureLabel}
              type="number"
              step="0.1"
              value={measuredMoisture}
              onChange={(e) => setMeasuredMoisture(e.target.value)}
            />
            <Select
              label={drawerCopy.gradeLabel}
              options={gradeOptions}
              value={gradeCode}
              onChange={(e) => setGradeCode(e.target.value)}
            />
            <Input
              label={drawerCopy.moistureDedLabel}
              type="number"
              step="0.01"
              value={moistureDedKg}
              onChange={(e) => setMoistureDedKg(e.target.value)}
            />
            <Input
              label={drawerCopy.foreignDedLabel}
              type="number"
              step="0.01"
              value={foreignDedKg}
              onChange={(e) => setForeignDedKg(e.target.value)}
            />
            <Input
              label={drawerCopy.extraDedLabel}
              type="number"
              step="0.01"
              value={extraDedInr}
              onChange={(e) => setExtraDedInr(e.target.value)}
            />
            <Input
              label={drawerCopy.notesLabel}
              placeholder={drawerCopy.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {preview && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2 text-xs">
              <div className="font-semibold text-gray-900 flex items-center gap-2">
                <Scale className="w-4 h-4 text-ktc-green" />
                <span>{drawerCopy.previewTitle}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <span className="text-gray-500 block">
                    {drawerCopy.netWeightLabel}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {preview.netWeight} kg
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">
                    {drawerCopy.billableLabel}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {preview.billableKg} kg
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">
                    {drawerCopy.deductionsTotalLabel}
                  </span>
                  <span className="font-semibold text-amber-700">
                    {formatINR(preview.totalDeduction)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">
                    {drawerCopy.netPayableLabel}
                  </span>
                  <span className="font-bold text-ktc-green text-sm">
                    {formatINR(preview.netPayable)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <Alert type="info">{drawerCopy.autoStockHint}</Alert>

          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <Button type="button" variant="ghost" onClick={onClose}>
              {intakeCopy.actions.cancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={Scale}
              loading={issueMutation.isPending}
            >
              {intakeCopy.actions.issueGrnSubmit}
            </Button>
          </div>
        </form>
      )}
    </SlideOver>
  );
}
