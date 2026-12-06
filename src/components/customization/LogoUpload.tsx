import { useRef, useState } from 'react';
import {
  DEFAULT_LOGO_SIZE_PERCENT,
  MAX_LOGO_SIZE_PERCENT,
  MIN_LOGO_SIZE_PERCENT,
  processLogoFile,
} from '../../lib/customization';
import {
  createLogoFromGalleryItem,
  filterLogoGallery,
  LOGO_CATEGORIES,
  type GalleryLogoItem,
  type LogoCategory,
} from '../../lib/logoGallery';
import type { LogoConfig } from '../../types/customization';

interface LogoUploadProps {
  logo: LogoConfig | null;
  onLogoChange: (logo: LogoConfig | null) => void;
  onLogoSizeChange: (sizePercent: number) => void;
}

type LogoTabMode = 'gallery' | 'upload';

export function LogoUpload({ logo, onLogoChange, onLogoSizeChange }: LogoUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<LogoTabMode>('gallery');
  const [selectedCategory, setSelectedCategory] = useState<LogoCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const filteredItems = filterLogoGallery(selectedCategory, searchQuery);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setIsProcessing(true);

    try {
      const processed = await processLogoFile(file);
      onLogoChange({
        ...processed,
        sizePercent: logo?.sizePercent ?? DEFAULT_LOGO_SIZE_PERCENT,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load logo image.';
      setError(message);
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  function handleSelectGalleryItem(item: GalleryLogoItem) {
    setError(null);
    onLogoChange(createLogoFromGalleryItem(item, logo?.sizePercent ?? DEFAULT_LOGO_SIZE_PERCENT));
  }

  function handleRemove() {
    setError(null);
    onLogoChange(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
          Center Logo
        </span>
        <span className="text-[11px] text-slate-400">
          {mode === 'gallery' ? '18 bundled icons' : 'PNG or JPEG, max 2 MB'}
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Center Logo Source"
        className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'gallery'}
          onClick={() => {
            setMode('gallery');
            setError(null);
          }}
          className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
            mode === 'gallery'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Logo Gallery
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'upload'}
          onClick={() => {
            setMode('upload');
            setError(null);
          }}
          className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
            mode === 'upload'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Upload Your Own
        </button>
      </div>

      {mode === 'gallery' ? (
        <div className="space-y-2.5">
          <input
            id="logo-gallery-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search icons (e.g., wifi, pay, map)..."
            aria-label="Search logo gallery"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
          />

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Logo Categories">
            {(['All', ...LOGO_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredItems.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
              No matching icons found.
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6" role="group" aria-label="Gallery Icons">
              {filteredItems.map((item) => {
                const isSelected = logo?.galleryId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.name}
                    aria-pressed={isSelected}
                    title={item.name}
                    onClick={() => handleSelectGalleryItem(item)}
                    className={`flex flex-col items-center justify-center rounded-lg border p-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <img src={item.dataUrl} alt={item.name} className="h-7 w-7 object-contain" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div>
          <input
            ref={inputRef}
            id="logo-upload-input"
            type="file"
            accept="image/png,image/jpeg"
            onChange={handleFileChange}
            disabled={isProcessing}
            className="hidden"
          />
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => inputRef.current?.click()}
            className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isProcessing ? 'Processing image...' : 'Upload Logo (PNG / JPEG)'}
          </button>
        </div>
      )}

      {logo && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={logo.dataUrl}
                alt="Uploaded logo preview"
                className="h-9 w-9 shrink-0 rounded border border-slate-200 bg-white object-contain p-0.5"
              />
              <span className="truncate text-xs font-medium text-slate-700">{logo.fileName}</span>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Remove Logo
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="logo-size-slider" className="text-xs font-medium text-slate-700">
                Logo Size
              </label>
              <span className="text-xs font-mono text-slate-600">{logo.sizePercent}%</span>
            </div>
            <input
              id="logo-size-slider"
              type="range"
              min={MIN_LOGO_SIZE_PERCENT}
              max={MAX_LOGO_SIZE_PERCENT}
              step={1}
              value={logo.sizePercent}
              onChange={(e) => onLogoSizeChange(Number(e.target.value))}
              className="w-full accent-slate-900 cursor-pointer"
            />
          </div>

          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
            Logos can reduce QR scannability. Error correction is automatically set to High (H); test with a scanner before printing.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
