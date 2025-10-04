import PropTypes from 'prop-types';
import { useMemo, useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import { createPaymentLink } from '../services/paymentApi';
import { describeApiError } from '../utils/httpError';
import { StatusMessage } from './StatusMessage';

const joinSitePath = (base, path) => {
  const normalizedBase = base.replace(/\/$/, '');
  return `${normalizedBase}${path.startsWith('/') ? path : `/${path}`}`;
};

const formatCurrency = (amount, currency) => {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '';
  }

  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: (currency || 'USD').toUpperCase(),
      minimumFractionDigits: 2,
    }).format(amount / 100);
  } catch (error) {
    console.warn('Unable to format currency', error);
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
};

const sanitizeMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }

  return Object.entries(metadata).reduce((accumulator, [key, value]) => {
    if (value === undefined || value === null) {
      return accumulator;
    }

    const stringValue = String(value).trim();
    if (stringValue.length === 0) {
      return accumulator;
    }

    accumulator[key] = stringValue;
    return accumulator;
  }, {});
};

export const HostedCheckoutPanel = ({
  item,
  customerEmail,
  siteBaseUrl,
  shippingCountries = ['GB'],
  metadataOverrides,
}) => {
  const [linkState, setLinkState] = useState({ data: null, isLoading: false, error: null });
  const [clipboardNotice, setClipboardNotice] = useState(null);
  const qrRef = useRef(null);

  const normalizedBase = useMemo(() => {
    if (siteBaseUrl) {
      return siteBaseUrl;
    }

    if (typeof window !== 'undefined' && window.location.origin.includes('localhost')) {
      return window.location.origin;
    }

    return 'https://samuelstarconsultancy.co.uk';
  }, [siteBaseUrl]);

  const sanitizedItem = useMemo(() => {
    if (!item || !item.customAmount || item.customAmount <= 0) {
      return null;
    }

    const quantity = item.quantity ?? 1;
    const payload = {
      customAmount: Math.round(item.customAmount),
      currency: (item.currency || 'USD').toUpperCase(),
      quantity,
    };

    if (item.name) {
      payload.name = item.name;
    }

    if (item.description !== undefined) {
      payload.description = item.description;
    }

    if (item.adjustableQuantity?.enabled) {
      payload.adjustableQuantity = {
        enabled: true,
        minimum: item.adjustableQuantity.minimum ?? 1,
        maximum:
          item.adjustableQuantity.maximum ?? Math.max(item.adjustableQuantity.minimum ?? 1, quantity ?? 1),
      };
    }

    return payload;
  }, [item]);

  const lineItems = useMemo(() => (sanitizedItem ? [sanitizedItem] : []), [sanitizedItem]);

  const sharedMetadata = useMemo(() => {
    const base = sanitizeMetadata({
      itemName: item?.name || 'Custom payment',
      itemCurrency: (item?.currency || 'USD').toUpperCase(),
      ...(item?.description ? { itemDescription: item.description } : {}),
      environment:
        typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'admin-local' : 'production',
    });

    const overrides = sanitizeMetadata(metadataOverrides);

    return { ...base, ...overrides };
  }, [item, metadataOverrides]);

  const paymentLinkRedirectUrl = useMemo(
    () => joinSitePath(normalizedBase, '/payments/confirmation'),
    [normalizedBase],
  );

  const handleCopyToClipboard = async (value) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      setClipboardNotice('Clipboard access is unavailable in this browser. Copy the link manually.');
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setClipboardNotice('Copied to clipboard.');
      setTimeout(() => setClipboardNotice(null), 2500);
    } catch (error) {
      console.warn('Clipboard write failed', error);
      setClipboardNotice('Unable to copy automatically. Please copy the link manually.');
    }
  };

  const getQrSvgElement = () => {
    if (!qrRef.current) {
      return null;
    }

    if (qrRef.current instanceof SVGSVGElement) {
      return qrRef.current;
    }

    return qrRef.current.querySelector('svg');
  };

  const handleDownloadQrSvg = () => {
    if (typeof window === 'undefined' || !linkState.data?.url) {
      return;
    }

    const svgElement = getQrSvgElement();

    if (!svgElement) {
      return;
    }

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'stripe-payment-link-qr.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  };

  const handleDownloadQrPng = () => {
    if (typeof window === 'undefined' || !linkState.data?.url) {
      return;
    }

    const svgElement = getQrSvgElement();

    if (!svgElement) {
      return;
    }

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const size = Math.max(image.naturalWidth || 0, image.naturalHeight || 0) || 160;
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');

      if (!context) {
        URL.revokeObjectURL(svgUrl);
        return;
      }

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        const link = document.createElement('a');
        link.download = 'stripe-payment-link-qr.png';

        if (!blob) {
          link.href = canvas.toDataURL('image/png');
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(svgUrl);
          return;
        }

        const downloadUrl = URL.createObjectURL(blob);
        link.href = downloadUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(downloadUrl);
        URL.revokeObjectURL(svgUrl);
      }, 'image/png');
    };

    image.onerror = () => {
      URL.revokeObjectURL(svgUrl);
    };

    image.src = svgUrl;
  };

  const handleCreatePaymentLink = async () => {
    setClipboardNotice(null);
    setLinkState((previous) => ({ ...previous, isLoading: true, error: null }));

    if (lineItems.length === 0) {
      setLinkState({ data: null, isLoading: false, error: 'Enter a valid amount before generating a Payment Link.' });
      return;
    }

    try {
      const payload = {
        items: lineItems,
        customerEmail: customerEmail || undefined,
        metadata: Object.keys(sharedMetadata).length ? sharedMetadata : undefined,
        allowPromotionCodes: true,
        automaticTax: false,
        collectPhoneNumber: true,
        shippingAddressCollection: shippingCountries,
        billingAddressCollection: 'auto',
        afterCompletion: {
          type: 'redirect',
          redirectUrl: paymentLinkRedirectUrl,
        },
      };

      const data = await createPaymentLink(payload);
      setLinkState({ data, isLoading: false, error: null });
    } catch (error) {
      setLinkState({ data: null, isLoading: false, error: describeApiError(error, 'Unable to create payment link.') });
    }
  };

  return (
    <div className="rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-100 backdrop-blur">
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">Admin only</p>
        <h3 className="text-lg font-semibold text-slate-900">Generate Stripe Payment Links</h3>
        <p className="text-sm text-slate-600">
          Create shareable Payment Links with validated pricing, optional metadata, and redirect URLs that bring the
          customer back to your production site.
        </p>
      </div>

      {clipboardNotice ? (
        <div className="mt-4">
          <StatusMessage variant="info" title={clipboardNotice} />
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        <button
          type="button"
          onClick={handleCreatePaymentLink}
          disabled={linkState.isLoading || lineItems.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {linkState.isLoading ? 'Creating Payment Link…' : 'Create Payment Link'}
        </button>

        {lineItems.length === 0 ? (
          <StatusMessage
            variant="warning"
            title="Enter amount details"
            message="Provide a valid amount and currency before generating a Payment Link."
          />
        ) : null}

        {linkState.error ? (
          <StatusMessage variant="error" title="Payment Link error" message={linkState.error} />
        ) : null}

        {linkState.data ? (
          <div className="space-y-4">
            <StatusMessage
              variant="success"
              title="Payment Link ready"
              message={`Share ${linkState.data.url} to collect ${formatCurrency(linkState.data.amount, linkState.data.currency)}.`}
              action={
                <div className="flex flex-wrap gap-3">
                  <a
                    href={linkState.data.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    Open hosted link
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyToClipboard(linkState.data.url)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-700"
                  >
                    Copy URL
                  </button>
                </div>
              }
              footer={
                Object.keys(sharedMetadata).length ? (
                  <div className="mt-3 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    Metadata saved with link:
                    <ul className="mt-2 space-y-1 text-[11px] normal-case text-slate-500">
                      {Object.entries(sharedMetadata).map(([key, value]) => (
                        <li key={key}>
                          <span className="font-medium text-slate-600">{key}</span>: {String(value)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null
              }
            />

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/80 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">QR ready</p>
              <h4 className="mt-1 text-sm font-semibold text-slate-900">Scan to pay</h4>
              <div className="mt-4 flex flex-col items-center justify-center gap-3">
                <div className="rounded-2xl bg-white p-4 shadow-inner" ref={qrRef}>
                  <QRCode value={linkState.data.url} size={160} fgColor="#312e81" bgColor="#ffffff" />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    Download QR (SVG)
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadQrPng}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    Download QR (PNG)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyToClipboard(linkState.data.url)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-700"
                  >
                    Copy URL
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

HostedCheckoutPanel.propTypes = {
  item: PropTypes.shape({
    customAmount: PropTypes.number,
    currency: PropTypes.string,
    name: PropTypes.string,
    description: PropTypes.string,
    quantity: PropTypes.number,
    adjustableQuantity: PropTypes.shape({
      enabled: PropTypes.bool,
      minimum: PropTypes.number,
      maximum: PropTypes.number,
    }),
  }).isRequired,
  customerEmail: PropTypes.string,
  siteBaseUrl: PropTypes.string,
  shippingCountries: PropTypes.arrayOf(PropTypes.string),
  metadataOverrides: PropTypes.object,
};

export default HostedCheckoutPanel;
