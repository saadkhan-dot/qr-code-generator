export type QrType = 'url' | 'text' | 'wifi' | 'vcard' | 'google-review' | 'upi';

export type ExportFormat = 'png' | 'jpg' | 'webp' | 'svg';

export type PngResolution = 512 | 1024 | 2048;

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';

export interface WifiInput {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
}

export interface VcardInput {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  organization: string;
  jobTitle: string;
  website: string;
}

export interface UpiInput {
  vpa: string;
  payeeName: string;
  amount: string;
  note: string;
}

export interface ValidationResult {
  isValid: boolean;
  isEmpty: boolean;
  normalizedValue: string;
  error?: string;
  notice?: string;
  fieldErrors?: Record<string, string>;
}
