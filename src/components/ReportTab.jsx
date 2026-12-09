import { useState } from 'react';
import { Building2, Camera, Loader2, Sparkles, UploadCloud, X } from 'lucide-react';
import { getPickupDesk } from '../agents/recoveryCoordinatorAgent';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../data/demoItems';
import { DEMO_THUMBNAILS } from '../data/demoThumbnails';

function compressImageToDataUrl(file, maxDimension = 480) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read uploaded image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getDefaultLocalDateTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

export function ReportTab({ onSubmitReport, isAnalyzing, hasApiKey }) {
  const [type, setType] = useState('Found');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState(CAMPUS_LOCATIONS[0]);
  const [timestamp, setTimestamp] = useState(getDefaultLocalDateTime);
  const [category, setCategory] = useState('Auto-Detect (AI)');
  const [description, setDescription] = useState('');
  const [hiddenDetail, setHiddenDetail] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imageName, setImageName] = useState('');
  const [error, setError] = useState('');

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    setError('');
    setImageName(file.name);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImagePreview(compressed);
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    }
  }

  function clearImage() {
    setImagePreview('');
    setImageName('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please enter both an item title and description.');
      return;
    }
    setError('');

    const fallbackThumb =
      title.toLowerCase().includes('wallet')
        ? DEMO_THUMBNAILS.wallet
        : title.toLowerCase().includes('earbud') || title.toLowerCase().includes('airpod')
          ? DEMO_THUMBNAILS.earbuds
          : title.toLowerCase().includes('book') || title.toLowerCase().includes('dbms')
            ? DEMO_THUMBNAILS.textbook
            : title.toLowerCase().includes('bottle')
              ? DEMO_THUMBNAILS.waterBottle
              : title.toLowerCase().includes('charger')
                ? DEMO_THUMBNAILS.laptopCharger
                : DEMO_THUMBNAILS.studentId;

    await onSubmitReport({
      type,
      title: title.trim(),
      location,
      timestamp,
      userCategory: category,
      description: description.trim(),
      userHiddenDetail: hiddenDetail.trim(),
      reporterName: reporterName.trim() || 'Campus Member',
      imageDataUrl: imagePreview || fallbackThumb,
      hasUploadedPhoto: Boolean(imagePreview),
    });

    setTitle('');
    setDescription('');
    setHiddenDetail('');
    setReporterName('');
    setCategory('Auto-Detect (AI)');
    clearImage();
  }

  const inputClass =
    'w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream';

  return (
    <div className="mx-auto max-w-3xl">
      <section
        aria-label="Report a Lost or Found Campus Item"
        className="rounded-2xl border border-line bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#171C2B] sm:p-8"
      >
        <div className="flex flex-col gap-2 border-b border-line pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-vermilion">
              Vision Intake Agent
            </p>
            <h1 className="mt-1 font-serif text-3xl text-ink dark:text-cream">
              Report Lost or Found Item
            </h1>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {hasApiKey ? 'gemini-2.5-flash-lite Vision' : 'Smart Offline AI Intake'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-vermilion/30 bg-vermilion/10 px-4 py-3 text-sm text-vermilion"
            >
              {error}
            </div>
          )}

          <fieldset>
            <legend className="mb-2 block text-sm font-semibold text-ink dark:text-cream">
              Report Type
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {['Lost', 'Found'].map((option) => (
                <label
                  key={option}
                  htmlFor={`report-type-${option.toLowerCase()}`}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    type === option
                      ? option === 'Lost'
                        ? 'border-vermilion bg-vermilion/10 text-vermilion'
                        : 'border-teal bg-teal/10 text-teal'
                      : 'border-line bg-cream text-gray-500 hover:border-ink/40 dark:border-slate-700 dark:bg-[#111520] dark:text-slate-400'
                  }`}
                >
                  <input
                    id={`report-type-${option.toLowerCase()}`}
                    type="radio"
                    name="reportType"
                    value={option}
                    checked={type === option}
                    onChange={() => setType(option)}
                    className="sr-only"
                  />
                  <span>{option === 'Lost' ? 'I Lost an Item' : 'I Found an Item'}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="item-title" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Item Title <span className="text-vermilion">*</span>
              </label>
              <input
                id="item-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Black Fossil Wallet or AirPods Pro"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="item-location" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Campus Location <span className="text-vermilion">*</span>
              </label>
              <select
                id="item-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputClass}
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-timestamp" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Date &amp; Time {type === 'Lost' ? 'Lost' : 'Found'} <span className="text-vermilion">*</span>
              </label>
              <input
                id="item-timestamp"
                type="datetime-local"
                required
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="item-category" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Category (Optional)
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                <option value="Auto-Detect (AI)">Auto-Detect (Vision Intake Agent)</option>
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="item-description" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
              Visual &amp; Context Description <span className="text-vermilion">*</span>
            </label>
            <textarea
              id="item-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe color, brand, condition, and where exactly it was lost or found..."
              className={inputClass}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="item-hidden-detail" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Hidden Verification Detail
              </label>
              <input
                id="item-hidden-detail"
                type="text"
                value={hiddenDetail}
                onChange={(e) => setHiddenDetail(e.target.value)}
                placeholder="e.g., Rocket sticker inside lid or initials A.K."
                className={inputClass}
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Used by Ownership Verifier Agent to challenge claimants.
              </p>
            </div>

            <div>
              <label htmlFor="reporter-name" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
                Your Name / Campus Desk
              </label>
              <input
                id="reporter-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="e.g., Maya Chen"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-photo-upload" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
              Item Photo (Optional)
            </label>
            <div className="flex flex-col gap-4 rounded-xl border border-dashed border-line bg-cream p-4 dark:border-slate-700 dark:bg-[#111520] sm:flex-row sm:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <UploadCloud className="h-6 w-6 text-vermilion" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-ink dark:text-cream">
                      Upload a clear photo of the item
                    </p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      PNG, JPG, or WEBP. Automatically compressed for fast analysis.
                    </p>
                  </div>
                </div>
                <input
                  id="item-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="mt-3 block w-full cursor-pointer text-xs text-gray-500 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-cream hover:file:opacity-90 dark:file:bg-cream dark:file:text-ink"
                />
              </div>

              {imagePreview ? (
                <div className="relative shrink-0">
                  <img
                    src={imagePreview}
                    alt={imageName ? `Preview of uploaded item photo: ${imageName}` : 'Uploaded item photo preview'}
                    className="h-24 w-32 rounded-xl border border-line object-cover shadow-sm dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove uploaded image"
                    className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-ink shadow ring-1 ring-line hover:bg-vermilion hover:text-white dark:bg-[#171C2B] dark:text-cream"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex h-24 w-32 shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-white text-gray-400 dark:border-slate-800 dark:bg-[#171C2B]">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span className="mt-1 text-[11px]">No photo</span>
                </div>
              )}
            </div>
          </div>

          {type === 'Found' && (
            <div className="flex items-start gap-3 rounded-xl border border-teal/30 bg-teal/10 p-3.5 text-xs text-ink dark:text-cream">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
              <div>
                <p className="font-semibold text-teal">Finder Drop-Off Instruction</p>
                <p className="mt-0.5 opacity-90">
                  After submitting (no student login required), please hand the item in at{' '}
                  <strong>{getPickupDesk(location)}</strong>.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end pt-2">
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 rounded-full bg-vermilion px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-vermilion"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Vision Intake Agent Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Submit &amp; Run AI Detective Pipeline</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
