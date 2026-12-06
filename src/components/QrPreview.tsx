import { useEffect, useRef, useState } from 'react';
import type QRCodeStyling from 'qr-code-styling';
import { createPreviewQr, getQrOptions, PREVIEW_SIZE } from '../lib/qr';
import { assessQrReliability } from '../lib/reliability';
import type { QrCustomization } from '../types/customization';
import type { PngResolution, ValidationResult } from '../types/qr';

interface QrPreviewProps {
  validation: ValidationResult;
  customization: QrCustomization;
  pngResolution: PngResolution;
  caption?: string;
  onRenderErrorChange?: (hasError: boolean) => void;
}

export function QrPreview({
  validation,
  customization,
  pngResolution,
  caption,
  onRenderErrorChange,
}: QrPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    if (!validation.isValid || !validation.normalizedValue) {
      container.innerHTML = '';
      qrInstanceRef.current = null;
      setRenderError(null);
      onRenderErrorChange?.(false);
      return;
    }

    try {
      if (!qrInstanceRef.current) {
        const instance = createPreviewQr(validation.normalizedValue, customization);
        qrInstanceRef.current = instance;
        container.innerHTML = '';
        instance.append(container);
      } else {
        qrInstanceRef.current.update(
          getQrOptions(validation.normalizedValue, customization, PREVIEW_SIZE, 'svg')
        );
      }
      setRenderError(null);
      onRenderErrorChange?.(false);
    } catch {
      container.innerHTML = '';
      qrInstanceRef.current = null;
      setRenderError('Unable to generate QR code for this input. Please shorten or adjust the content.');
      onRenderErrorChange?.(true);
    }
  }, [validation.isValid, validation.normalizedValue, customization, onRenderErrorChange]);

  useEffect(() => {
    const container = containerRef.current;
    return () => {
      if (container) {
        container.innerHTML = '';
      }
      qrInstanceRef.current = null;
    };
  }, []);

  const showPlaceholder = !validation.isValid || Boolean(renderError);
  const reliability =
    validation.isValid && validation.normalizedValue && !renderError
      ? assessQrReliability(validation.normalizedValue, customization, pngResolution)
      : null;

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div
        className="relative flex w-full max-w-[280px] aspect-square items-center justify-center rounded-lg border border-slate-100 bg-white overflow-hidden"
      >
        <div
          ref={containerRef}
          aria-label={!showPlaceholder ? 'Generated QR Code' : undefined}
          className={showPlaceholder ? 'hidden' : 'flex items-center justify-center w-full h-full [&>svg]:max-w-full [&>svg]:h-auto'}
        />

        {showPlaceholder && (
          <div className="px-6 text-center text-sm">
            {renderError ? (
              <p role="alert" className="text-red-600">
                {renderError}
              </p>
            ) : (
              <span className="text-slate-400">
                {validation.isEmpty
                  ? 'Fill in the required fields to generate a QR code.'
                  : validation.error ?? 'Fix the input error to preview your QR code.'}
              </span>
            )}
          </div>
        )}
      </div>

      {!showPlaceholder && caption && (
        <p className="mt-3 max-w-[280px] truncate text-xs text-slate-500" title={caption}>
          {caption}
        </p>
      )}

      {reliability && (
        <p className="mt-1 text-[11px] text-slate-400">
          Est. Version {reliability.metrics.version} • {reliability.metrics.moduleCount}×{reliability.metrics.moduleCount} modules • Contrast {reliability.contrast.contrastRatio}:1
        </p>
      )}

      {reliability && reliability.warnings.length > 0 && (
        <div
          role="status"
          aria-label="QR Readability Warnings"
          className="mt-3 w-full rounded-lg border border-amber-200 bg-amber-50 p-3 text-left"
        >
          <p className="text-xs font-semibold text-amber-900 mb-1">Readability Notice</p>
          <ul className="list-disc pl-4 space-y-1 text-[11px] text-amber-800">
            {reliability.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
