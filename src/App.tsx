import { useEffect, useState } from 'react';
import { CustomizationPanel } from './components/customization/CustomizationPanel';
import { ExportButtons } from './components/ExportButtons';
import { InputPanel } from './components/InputPanel';
import { QrPreview } from './components/QrPreview';
import { DEFAULT_CUSTOMIZATION, getErrorCorrectionLevel } from './lib/customization';
import { validateGoogleReviewUrl } from './lib/payloads/googleReview';
import { validateUpiInput } from './lib/payloads/upi';
import { validateVcardInput } from './lib/payloads/vcard';
import { validateWifiInput } from './lib/payloads/wifi';
import { DEFAULT_PNG_RESOLUTION } from './lib/qr';
import { validateQrCapacity } from './lib/reliability';
import { validateQrInput } from './lib/validators';
import type { QrCustomization } from './types/customization';
import type { PngResolution, QrType, UpiInput, ValidationResult, VcardInput, WifiInput } from './types/qr';

const DEBOUNCE_MS = 120;

const INITIAL_WIFI: WifiInput = {
  ssid: '',
  password: '',
  security: 'WPA',
  hidden: false,
};

const INITIAL_VCARD: VcardInput = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  organization: '',
  jobTitle: '',
  website: '',
};

const INITIAL_UPI: UpiInput = {
  vpa: '',
  payeeName: '',
  amount: '',
  note: '',
};

function validateByType(
  qrType: QrType,
  textValue: string,
  wifiValue: WifiInput,
  vcardValue: VcardInput,
  upiValue: UpiInput,
  hasLogo: boolean
): ValidationResult {
  let result: ValidationResult;
  if (qrType === 'wifi') {
    result = validateWifiInput(wifiValue);
  } else if (qrType === 'vcard') {
    result = validateVcardInput(vcardValue);
  } else if (qrType === 'upi') {
    result = validateUpiInput(upiValue);
  } else if (qrType === 'google-review') {
    result = validateGoogleReviewUrl(textValue);
  } else {
    result = validateQrInput(qrType, textValue);
  }

  if (!result.isValid || !result.normalizedValue) {
    return result;
  }

  const capacity = validateQrCapacity(result.normalizedValue, getErrorCorrectionLevel(hasLogo));
  if (!capacity.fits) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedValue: '',
      error: capacity.error,
    };
  }

  return result;
}

function getSafeCaption(
  qrType: QrType,
  validation: ValidationResult,
  wifiValue: WifiInput,
  vcardValue: VcardInput,
  upiValue: UpiInput
): string | undefined {
  if (!validation.isValid) {
    return undefined;
  }
  if (qrType === 'wifi') {
    const securityLabel = wifiValue.security === 'nopass' ? 'Open' : wifiValue.security;
    return `Wi-Fi: ${wifiValue.ssid.trim()} (${securityLabel})`;
  }
  if (qrType === 'vcard') {
    const fullName = [vcardValue.firstName.trim(), vcardValue.lastName.trim()].filter(Boolean).join(' ');
    return `Contact: ${fullName}`;
  }
  if (qrType === 'upi') {
    const amt = upiValue.amount.trim();
    return amt ? `UPI: ${upiValue.payeeName.trim()} (₹${amt})` : `UPI: ${upiValue.payeeName.trim()}`;
  }
  return validation.normalizedValue;
}

function getFilenameLabel(
  qrType: QrType,
  wifiValue: WifiInput,
  vcardValue: VcardInput,
  upiValue: UpiInput
): string | undefined {
  if (qrType === 'wifi') {
    return wifiValue.ssid;
  }
  if (qrType === 'vcard') {
    return [vcardValue.firstName, vcardValue.lastName].filter(Boolean).join(' ');
  }
  if (qrType === 'upi') {
    return upiValue.payeeName;
  }
  return undefined;
}

export function App() {
  const [qrType, setQrType] = useState<QrType>('url');
  const [textValue, setTextValue] = useState<string>('');
  const [wifiValue, setWifiValue] = useState<WifiInput>(INITIAL_WIFI);
  const [vcardValue, setVcardValue] = useState<VcardInput>(INITIAL_VCARD);
  const [upiValue, setUpiValue] = useState<UpiInput>(INITIAL_UPI);
  const [customization, setCustomization] = useState<QrCustomization>(DEFAULT_CUSTOMIZATION);
  const [pngResolution, setPngResolution] = useState<PngResolution>(DEFAULT_PNG_RESOLUTION);
  const [previewRenderError, setPreviewRenderError] = useState(false);

  const [debouncedState, setDebouncedState] = useState({
    qrType,
    textValue,
    wifiValue,
    vcardValue,
    upiValue,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedState({ qrType, textValue, wifiValue, vcardValue, upiValue });
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [qrType, textValue, wifiValue, vcardValue, upiValue]);

  const hasLogo = Boolean(customization.logo);
  const inputValidation = validateByType(qrType, textValue, wifiValue, vcardValue, upiValue, hasLogo);
  const previewValidation = validateByType(
    debouncedState.qrType,
    debouncedState.textValue,
    debouncedState.wifiValue,
    debouncedState.vcardValue,
    debouncedState.upiValue,
    hasLogo
  );

  function resetAllInputs(nextType: QrType) {
    setTextValue('');
    setWifiValue(INITIAL_WIFI);
    setVcardValue(INITIAL_VCARD);
    setUpiValue(INITIAL_UPI);
    setDebouncedState({
      qrType: nextType,
      textValue: '',
      wifiValue: INITIAL_WIFI,
      vcardValue: INITIAL_VCARD,
      upiValue: INITIAL_UPI,
    });
  }

  function handleTypeChange(nextType: QrType) {
    if (nextType === qrType) {
      return;
    }
    setQrType(nextType);
    resetAllInputs(nextType);
  }

  const caption = getSafeCaption(
    debouncedState.qrType,
    previewValidation,
    debouncedState.wifiValue,
    debouncedState.vcardValue,
    debouncedState.upiValue
  );

  const filenameLabel = getFilenameLabel(
    debouncedState.qrType,
    debouncedState.wifiValue,
    debouncedState.vcardValue,
    debouncedState.upiValue
  );

  const isExportSyncing = inputValidation.normalizedValue !== previewValidation.normalizedValue;

  return (
    <main className="min-h-screen px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            QR Code Generator
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Generate, customize, and download static URL, text, Wi-Fi, vCard, Google Review, or UPI QR codes instantly in your browser.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <InputPanel
                qrType={qrType}
                textValue={textValue}
                wifiValue={wifiValue}
                vcardValue={vcardValue}
                upiValue={upiValue}
                validation={inputValidation}
                onTypeChange={handleTypeChange}
                onTextChange={setTextValue}
                onWifiChange={setWifiValue}
                onVcardChange={setVcardValue}
                onUpiChange={setUpiValue}
                onClearStructured={() => resetAllInputs(qrType)}
              />
            </div>

            <CustomizationPanel
              value={customization}
              onChange={setCustomization}
              onReset={() => setCustomization(DEFAULT_CUSTOMIZATION)}
            />
          </div>

          <div className="space-y-4 md:sticky md:top-8">
            <QrPreview
              validation={previewValidation}
              customization={customization}
              pngResolution={pngResolution}
              caption={caption}
              onRenderErrorChange={setPreviewRenderError}
            />
            <ExportButtons
              qrType={debouncedState.qrType}
              value={previewValidation.normalizedValue}
              customization={customization}
              pngResolution={pngResolution}
              onPngResolutionChange={setPngResolution}
              filenameLabel={filenameLabel}
              disabled={!inputValidation.isValid || !previewValidation.isValid || isExportSyncing || previewRenderError}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default App;
