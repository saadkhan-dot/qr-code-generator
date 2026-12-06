import { useState } from 'react';
import { exportQrCode, PNG_RESOLUTION_OPTIONS } from '../lib/qr';
import { buildDownloadFilename } from '../lib/validators';
import type { QrCustomization } from '../types/customization';
import type { ExportFormat, PngResolution, QrType } from '../types/qr';

interface ExportButtonsProps {
  qrType: QrType;
  value: string;
  customization: QrCustomization;
  pngResolution: PngResolution;
  onPngResolutionChange: (resolution: PngResolution) => void;
  filenameLabel?: string;
  disabled: boolean;
}

export function ExportButtons({
  qrType,
  value,
  customization,
  pngResolution,
  onPngResolutionChange,
  filenameLabel,
  disabled,
}: ExportButtonsProps) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(format: ExportFormat) {
    if (disabled || exporting) {
      return;
    }

    setExporting(format);
    setError(null);

    try {
      const filename = buildDownloadFilename(qrType, value, filenameLabel);
      await exportQrCode(value, format, filename, customization, pngResolution);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to export QR code.';
      setError(message);
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
        <span className="text-xs font-medium text-slate-600">Image Size</span>
        <div className="inline-flex rounded-md bg-slate-100 p-0.5" role="radiogroup" aria-label="PNG Resolution">
          {PNG_RESOLUTION_OPTIONS.map((res) => {
            const isSelected = pngResolution === res;
            return (
              <button
                key={res}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onPngResolutionChange(res)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {res}px
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          disabled={disabled || exporting !== null}
          onClick={() => handleExport('png')}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          {exporting === 'png' ? 'Exporting...' : `Download PNG (${pngResolution}px)`}
        </button>

        <button
          type="button"
          disabled={disabled || exporting !== null}
          onClick={() => handleExport('jpg')}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:border-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          {exporting === 'jpg' ? 'Exporting...' : `Download JPG (${pngResolution}px)`}
        </button>

        <button
          type="button"
          disabled={disabled || exporting !== null}
          onClick={() => handleExport('webp')}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:border-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          {exporting === 'webp' ? 'Exporting...' : `Download WebP (${pngResolution}px)`}
        </button>

        <button
          type="button"
          disabled={disabled || exporting !== null}
          onClick={() => handleExport('svg')}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:border-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          {exporting === 'svg' ? 'Exporting...' : 'Download SVG'}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600 text-center">
          {error}
        </p>
      )}
    </div>
  );
}
