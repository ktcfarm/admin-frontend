import React, { useMemo, useState } from 'react';
import { useCopy } from '../../../core/constants/index.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { useUiStore } from '../../../core/ui/ui.store.js';
import {
  Alert,
  Button,
  FileUploadField,
  Input,
  Select,
  SlideOver,
  StatusBadge,
  Toggle
} from '../../../shared/components/index.js';
import { catalogApi } from '../api/catalog.api.js';
import {
  PERISHABILITY_BADGE_VARIANT,
  buildConversionRows,
  normalizeGradeCode,
  serializeConversionRows
} from '../constants/catalog.constants.js';
import { useCatalogMutations, useCropOptions } from '../hooks/useCatalog.js';
import { CustomSpecsEditor } from './CustomSpecsEditor.jsx';
import { GradeSpecsEditor } from './GradeSpecsEditor.jsx';
import { UnitConversionsEditor } from './UnitConversionsEditor.jsx';

const INITIAL_FORM = {
  cropId: '',
  en: '',
  hi: '',
  slug: '',
  imageUrl: '',
  description: '',
  descriptionHi: '',
  originRegion: '',
  packagingSpec: '',
  curingLabel: '',
  featuredFarmerName: '',
  galleryUrlsText: '',
  certificateUrl: '',
  isActive: true
};

export function VarietyFormDrawer({ isOpen, onClose, initialVariety = null }) {
  const copy = useCopy();
  const catalogCopy = copy.catalog;
  const formCopy = catalogCopy.forms;
  const actionsCopy = catalogCopy.actions;

  const isEdit = Boolean(initialVariety?.id);
  const canCreate = usePermission(ACTIONS.CROP.CREATE);
  const canUpdate = usePermission(ACTIONS.CROP.UPDATE);
  const canMutate = isEdit ? canUpdate : canCreate;

  const addToast = useUiStore((state) => state.addToast);
  const { data: cropsData } = useCropOptions(isOpen && canMutate);
  const { createVariety, updateVariety } = useCatalogMutations();

  const [form, setForm] = useState(() =>
    initialVariety
      ? {
          cropId: initialVariety.cropId || '',
          en: initialVariety.translations?.en || initialVariety.name || '',
          hi: initialVariety.translations?.hi || '',
          slug: initialVariety.slug || '',
          imageUrl: initialVariety.imageUrl || '',
          description:
            initialVariety.description || initialVariety.metadata?.description || '',
          descriptionHi:
            initialVariety.descriptionHi ||
            initialVariety.metadata?.descriptionHi ||
            '',
          originRegion:
            initialVariety.originRegion ||
            initialVariety.metadata?.originRegion ||
            '',
          packagingSpec:
            initialVariety.packagingSpec ||
            initialVariety.metadata?.packagingSpec ||
            '',
          curingLabel:
            initialVariety.curingLabel ||
            initialVariety.metadata?.curingLabel ||
            '',
          featuredFarmerName: initialVariety.metadata?.featuredFarmer?.name || '',
          galleryUrlsText: Array.isArray(initialVariety.galleryUrls)
            ? initialVariety.galleryUrls.join(', ')
            : '',
          certificateUrl: initialVariety.certificateUrl || '',
          isActive: initialVariety.isActive ?? true
        }
      : INITIAL_FORM
  );
  const [showMarketplaceMeta, setShowMarketplaceMeta] = useState(() =>
    Boolean(
      initialVariety?.description ||
        initialVariety?.metadata?.description ||
        initialVariety?.originRegion ||
        initialVariety?.metadata?.originRegion ||
        initialVariety?.packagingSpec ||
        initialVariety?.certificateUrl ||
        initialVariety?.metadata?.featuredFarmer?.name
    )
  );
  const [conversionRows, setConversionRows] = useState(() =>
    initialVariety
      ? buildConversionRows(
          initialVariety.unitConversions,
          initialVariety.crop?.baseUnit || 'KG'
        )
      : []
  );
  const [gradeRows, setGradeRows] = useState(() =>
    Array.isArray(initialVariety?.gradeSpecs)
      ? initialVariety.gradeSpecs.map((g) => ({
          code: g.code || '',
          label: g.label || '',
          labelHi: g.labelHi || '',
          maxMoisturePercent:
            g.maxMoisturePercent !== null && g.maxMoisturePercent !== undefined
              ? String(g.maxMoisturePercent)
              : '',
          maxForeignMatterPercent:
            g.maxForeignMatterPercent !== null && g.maxForeignMatterPercent !== undefined
              ? String(g.maxForeignMatterPercent)
              : '',
          notes: g.notes || ''
        }))
      : []
  );
  const [specRows, setSpecRows] = useState(() => {
    const raw =
      initialVariety?.specs ?? initialVariety?.metadata?.customSpecs ?? [];
    return Array.isArray(raw)
      ? raw.map((s) => ({
          label: s?.label || '',
          value: s?.value || '',
          icon: s?.icon || ''
        }))
      : [];
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCertificate, setUploadingCertificate] = useState(false);

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorMsg('');
  };

  const cropsList = useMemo(() => cropsData?.items || [], [cropsData?.items]);

  const selectedCrop = useMemo(
    () =>
      cropsList.find((c) => c.id === form.cropId) ||
      (initialVariety?.crop?.id === form.cropId ? initialVariety.crop : null),
    [cropsList, form.cropId, initialVariety]
  );

  const cropOptions = useMemo(
    () =>
      cropsList.map((crop) => ({
        value: crop.id,
        label: crop.translations?.hi ? `${crop.name} (${crop.translations.hi})` : crop.name,
        subtitle: `${crop.baseUnit} • ${catalogCopy.perishability[crop.perishabilityType] || crop.perishabilityType}`
      })),
    [cropsList, catalogCopy.perishability]
  );

  const effectiveBaseUnit = selectedCrop?.baseUnit || 'KG';

  const handleCropChange = (event) => {
    const nextCropId = event?.target?.value ?? '';
    const targetCrop = cropsList.find((c) => c.id === nextCropId);
    setForm((prev) => ({ ...prev, cropId: nextCropId }));
    if (targetCrop?.baseUnit) {
      setConversionRows((prev) => prev.filter((row) => row.unit !== targetCrop.baseUnit));
    }
    clearFieldError('cropId');
  };

  const handlePhotoUpload = async (file) => {
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const uploaded = await catalogApi.uploadCatalogPhoto(file);
      setForm((prev) => ({ ...prev, imageUrl: uploaded.imageUrl || '' }));
      addToast({
        type: 'success',
        title: catalogCopy.toasts.imageUploaded,
        message: catalogCopy.toasts.imageUploadedMsg
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to upload variety photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCertificateUpload = async (file) => {
    setUploadingCertificate(true);
    setErrorMsg('');
    try {
      const uploaded = await catalogApi.uploadCatalogPhoto(file);
      setForm((prev) => ({ ...prev, certificateUrl: uploaded.imageUrl || '' }));
      addToast({
        type: 'success',
        title: catalogCopy.toasts.imageUploaded,
        message: catalogCopy.toasts.imageUploadedMsg
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to upload certificate');
    } finally {
      setUploadingCertificate(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canMutate) return;

    const en = form.en.trim();
    const hi = form.hi.trim();
    const nextErrors = {};

    if (!form.cropId) {
      nextErrors.cropId = formCopy.validationCropRequired;
    }
    if (!en) {
      nextErrors.en = formCopy.validationNameEnRequired;
    }
    if (!hi) {
      nextErrors.hi = formCopy.validationNameHiRequired;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg(formCopy.validationSummary);
      return;
    }

    for (const row of conversionRows) {
      const num = Number(row.factor);
      if (!Number.isFinite(num) || num <= 0) {
        setFieldErrors({});
        setErrorMsg(formCopy.validationConversionPositive);
        return;
      }
    }

    const seenCodes = new Set();
    const normalizedGrades = [];
    for (const row of gradeRows) {
      const code = normalizeGradeCode(row.code);
      const label = (row.label || '').trim();
      if (!code || !label || seenCodes.has(code)) {
        setFieldErrors({});
        setErrorMsg(formCopy.validationGradeRequired);
        return;
      }
      seenCodes.add(code);
      normalizedGrades.push({
        code,
        label,
        labelHi: (row.labelHi || '').trim(),
        maxMoisturePercent:
          row.maxMoisturePercent !== '' && row.maxMoisturePercent !== null
            ? Number(row.maxMoisturePercent)
            : null,
        maxForeignMatterPercent:
          row.maxForeignMatterPercent !== '' && row.maxForeignMatterPercent !== null
            ? Number(row.maxForeignMatterPercent)
            : null,
        notes: (row.notes || '').trim()
      });
    }

    const normalizedSpecs = [];
    for (const row of specRows) {
      const label = (row.label || '').trim();
      const value = (row.value || '').trim();
      const icon = (row.icon || '').trim();
      if (!label && !value) continue;
      if (!label || !value) {
        setFieldErrors({});
        setErrorMsg(formCopy.validationSpecRequired);
        return;
      }
      normalizedSpecs.push({
        label,
        value,
        ...(icon ? { icon } : {})
      });
    }

    setFieldErrors({});
    setErrorMsg('');
    const trimmedDesc = form.description.trim();
    const trimmedDescHi = form.descriptionHi.trim();
    const trimmedOrigin = form.originRegion.trim();
    const trimmedPackaging = form.packagingSpec.trim();
    const trimmedCuring = form.curingLabel.trim();
    const trimmedFarmer = form.featuredFarmerName.trim();
    const parsedGalleryUrls = form.galleryUrlsText
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u));

    const payload = {
      cropId: form.cropId,
      name: en,
      translations: { en, hi },
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      unitConversions: serializeConversionRows(conversionRows, effectiveBaseUnit),
      gradeSpecs: normalizedGrades.length > 0 ? normalizedGrades : null,
      specs: normalizedSpecs,
      imageUrl: form.imageUrl.trim() || null,
      description: trimmedDesc || null,
      descriptionHi: trimmedDescHi || null,
      originRegion: trimmedOrigin || null,
      packagingSpec: trimmedPackaging || null,
      curingLabel: trimmedCuring || null,
      galleryUrls: parsedGalleryUrls,
      certificateUrl: form.certificateUrl.trim() || null,
      featuredFarmer: trimmedFarmer
        ? {
            ...(initialVariety?.metadata?.featuredFarmer || {}),
            name: trimmedFarmer,
            verified: initialVariety?.metadata?.featuredFarmer?.verified ?? true
          }
        : null,
      isActive: form.isActive
    };

    try {
      if (isEdit) {
        await updateVariety.mutateAsync({ id: initialVariety.id, payload });
      } else {
        await createVariety.mutateAsync(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to save crop variety');
    }
  };

  const isSaving = createVariety.isPending || updateVariety.isPending;

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={isEdit ? formCopy.varietyEditTitle : formCopy.varietyCreateTitle}
      description={formCopy.varietyDesc}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            {actionsCopy.cancel}
          </Button>
          {canMutate && (
            <Button
              type="submit"
              form="variety-form"
              loading={isSaving}
              disabled={uploadingPhoto || uploadingCertificate}
            >
              {isEdit ? actionsCopy.saveUpdate : actionsCopy.saveCreate}
            </Button>
          )}
        </>
      }
    >
      <form id="variety-form" noValidate onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && <Alert type="error" title={errorMsg} />}

        <div className="space-y-2">
          <Select
            label={formCopy.cropSelectLabel}
            required
            disabled={!canMutate}
            placeholder={formCopy.cropSelectPlaceholder}
            options={cropOptions}
            value={form.cropId}
            error={fieldErrors.cropId}
            onChange={handleCropChange}
          />
          {selectedCrop && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <StatusBadge status="neutral" size="sm" dot={false}>
                {catalogCopy.columns.baseUnit}: {selectedCrop.baseUnit}
              </StatusBadge>
              <StatusBadge
                status={
                  PERISHABILITY_BADGE_VARIANT[selectedCrop.perishabilityType] || 'neutral'
                }
                size="sm"
              >
                {catalogCopy.perishability[selectedCrop.perishabilityType] ||
                  selectedCrop.perishabilityType}
              </StatusBadge>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={formCopy.nameEnLabel}
            required
            disabled={!canMutate}
            value={form.en}
            error={fieldErrors.en}
            placeholder={formCopy.nameEnPlaceholder}
            onChange={(e) => {
              setForm((p) => ({ ...p, en: e.target.value }));
              clearFieldError('en');
            }}
          />
          <Input
            label={formCopy.nameHiLabel}
            required
            disabled={!canMutate}
            value={form.hi}
            error={fieldErrors.hi}
            placeholder={formCopy.nameHiPlaceholder}
            onChange={(e) => {
              setForm((p) => ({ ...p, hi: e.target.value }));
              clearFieldError('hi');
            }}
          />
        </div>

        <Input
          label={formCopy.slugLabel}
          disabled={!canMutate}
          value={form.slug}
          placeholder={formCopy.slugPlaceholder}
          onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
        />

        <UnitConversionsEditor
          baseUnit={effectiveBaseUnit}
          rows={conversionRows}
          onChange={setConversionRows}
          inheritedConversions={selectedCrop?.unitConversions || null}
          disabled={!canMutate}
        />

        <GradeSpecsEditor
          rows={gradeRows}
          onChange={setGradeRows}
          disabled={!canMutate}
        />

        <CustomSpecsEditor
          rows={specRows}
          onChange={setSpecRows}
          disabled={!canMutate}
        />

        <FileUploadField
          label={formCopy.imageLabel}
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          acceptedFormatsLabel={formCopy.imageFormats}
          fileName={form.imageUrl ? form.imageUrl.split('/').pop() : ''}
          status={form.imageUrl ? 'VERIFIED' : undefined}
          uploading={uploadingPhoto}
          disabled={!canMutate}
          uploadLabel={formCopy.uploadImageBtn}
          replaceLabel={formCopy.replaceImageBtn}
          uploadingLabel={formCopy.uploadingImageBtn}
          onFileSelect={handlePhotoUpload}
          onPreview={
            form.imageUrl
              ? () => window.open(form.imageUrl, '_blank', 'noopener,noreferrer')
              : undefined
          }
          onRemove={
            canMutate && form.imageUrl
              ? () => setForm((p) => ({ ...p, imageUrl: '' }))
              : undefined
          }
        />

        {form.imageUrl && (
          <div className="rounded-xl border border-gray-200 p-2 bg-gray-50 inline-block">
            <img
              src={form.imageUrl}
              alt={form.en || 'Variety preview'}
              className="h-24 w-24 object-cover rounded-lg"
            />
          </div>
        )}

        <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
          <button
            type="button"
            onClick={() => setShowMarketplaceMeta((prev) => !prev)}
            className="w-full flex items-center justify-between text-left"
          >
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {formCopy.marketplaceDetailsTitle}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {formCopy.marketplaceDetailsHint}
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700">
              {showMarketplaceMeta ? 'Hide' : 'Edit'}
            </span>
          </button>

          {showMarketplaceMeta && (
            <div className="space-y-3 pt-2 border-t border-gray-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700">
                    {formCopy.descriptionEnLabel}
                  </label>
                  <textarea
                    rows={3}
                    disabled={!canMutate}
                    value={form.description}
                    placeholder={formCopy.descriptionEnPlaceholder}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 disabled:bg-gray-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700">
                    {formCopy.descriptionHiLabel}
                  </label>
                  <textarea
                    rows={3}
                    disabled={!canMutate}
                    value={form.descriptionHi}
                    placeholder={formCopy.descriptionHiPlaceholder}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, descriptionHi: e.target.value }))
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 disabled:bg-gray-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={formCopy.originRegionLabel}
                  disabled={!canMutate}
                  value={form.originRegion}
                  placeholder={formCopy.originRegionPlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, originRegion: e.target.value }))
                  }
                />
                <Input
                  label={formCopy.featuredFarmerLabel}
                  disabled={!canMutate}
                  value={form.featuredFarmerName}
                  placeholder={formCopy.featuredFarmerPlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      featuredFarmerName: e.target.value
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={formCopy.packagingSpecLabel}
                  disabled={!canMutate}
                  value={form.packagingSpec}
                  placeholder={formCopy.packagingSpecPlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, packagingSpec: e.target.value }))
                  }
                />
                <Input
                  label={formCopy.curingLabel}
                  disabled={!canMutate}
                  value={form.curingLabel}
                  placeholder={formCopy.curingPlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, curingLabel: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">
                  {formCopy.galleryUrlsLabel}
                </label>
                <textarea
                  rows={2}
                  disabled={!canMutate}
                  value={form.galleryUrlsText}
                  placeholder={formCopy.galleryUrlsPlaceholder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, galleryUrlsText: e.target.value }))
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 disabled:bg-gray-100"
                />
              </div>

              <FileUploadField
                label={formCopy.certificateLabel}
                accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
                acceptedFormatsLabel={formCopy.certificateFormats}
                fileName={
                  form.certificateUrl ? form.certificateUrl.split('/').pop() : ''
                }
                status={form.certificateUrl ? 'VERIFIED' : undefined}
                uploading={uploadingCertificate}
                disabled={!canMutate}
                uploadLabel={formCopy.uploadCertificateBtn}
                replaceLabel={formCopy.replaceCertificateBtn}
                uploadingLabel={formCopy.uploadingImageBtn}
                onFileSelect={handleCertificateUpload}
                onPreview={
                  form.certificateUrl
                    ? () =>
                        window.open(
                          form.certificateUrl,
                          '_blank',
                          'noopener,noreferrer'
                        )
                    : undefined
                }
                onRemove={
                  canMutate && form.certificateUrl
                    ? () => setForm((p) => ({ ...p, certificateUrl: '' }))
                    : undefined
                }
              />
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-gray-100">
          <Toggle
            label={formCopy.activeLabel}
            description={formCopy.activeDesc}
            checked={form.isActive}
            disabled={!canMutate}
            onChange={(checked) => setForm((p) => ({ ...p, isActive: checked }))}
          />
        </div>
      </form>
    </SlideOver>
  );
}

export default VarietyFormDrawer;
