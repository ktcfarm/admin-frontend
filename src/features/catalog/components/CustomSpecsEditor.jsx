import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useCopy } from '../../../core/constants/index.js';
import { Button, Input, Select } from '../../../shared/components/index.js';

const SPEC_ICON_OPTIONS = [
  { value: '', label: 'Auto' },
  { value: 'moisture', label: 'Moisture' },
  { value: 'size', label: 'Size / Length' },
  { value: 'purity', label: 'Purity / Verified' },
  { value: 'oil', label: 'Oil / Lab Metric' },
  { value: 'shelf_life', label: 'Shelf Life / Aging' },
  { value: 'grain', label: 'Grain / Broken %' },
  { value: 'package', label: 'Curing / Packing' },
  { value: 'unit', label: 'Unit / Weight' }
];

export function CustomSpecsEditor({ rows = [], onChange, disabled = false }) {
  const copy = useCopy();
  const specsCopy = copy.catalog.specsEditor;

  const handleAddRow = () => {
    onChange([...rows, { label: '', value: '', icon: '' }]);
  };

  const handleRowChange = (index, field, value) => {
    onChange(
      rows.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveRow = (index) => {
    onChange(rows.filter((_, idx) => idx !== index));
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-gray-900">{specsCopy.title}</h4>
          <p className="text-xs text-gray-500 mt-0.5">{specsCopy.subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={Plus}
          disabled={disabled || rows.length >= 20}
          onClick={handleAddRow}
        >
          {specsCopy.addBtn}
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-gray-500 bg-white rounded-lg border border-dashed border-gray-200 px-3 py-2.5">
          {specsCopy.emptyNotice}
        </p>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row, index) => (
            <div
              key={`spec-row-${index}`}
              className="rounded-xl border border-gray-200 bg-white p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
            >
              <div className="sm:col-span-5">
                <Input
                  label={specsCopy.labelField}
                  disabled={disabled}
                  value={row.label || ''}
                  placeholder={specsCopy.labelPlaceholder}
                  onChange={(e) => handleRowChange(index, 'label', e.target.value)}
                />
              </div>
              <div className="sm:col-span-4">
                <Input
                  label={specsCopy.valueField}
                  disabled={disabled}
                  value={row.value || ''}
                  placeholder={specsCopy.valuePlaceholder}
                  onChange={(e) => handleRowChange(index, 'value', e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Select
                  label={specsCopy.iconField}
                  disabled={disabled}
                  options={SPEC_ICON_OPTIONS}
                  value={row.icon || ''}
                  onChange={(e) =>
                    handleRowChange(index, 'icon', e?.target?.value ?? '')
                  }
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => handleRemoveRow(index)}
                  className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2"
                  aria-label="Remove parameter"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CustomSpecsEditor;
