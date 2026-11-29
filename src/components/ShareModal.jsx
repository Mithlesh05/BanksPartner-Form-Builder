import { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, MessageCircle, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useForms } from '../context/FormContext';
import { buildPartnerPublishUrl, buildPublishUrl } from '../utils/publish';
import './ShareModal.css';

export default function ShareModal({ form, onClose }) {
  const { updateForm, publishForm, showToast } = useForms();
  const [partnerId, setPartnerId] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [showQr, setShowQr] = useState(false);
  const settings = form.settings || {};

  useEffect(() => {
    publishForm(form.id);
  }, [form.id, publishForm]);

  const formLink = useMemo(() => {
    if (partnerId) return buildPartnerPublishUrl(form, partnerId, partnerName);
    return buildPublishUrl(form);
  }, [form, partnerId, partnerName]);

  const localLink = `${window.location.origin}/forms/${form.id}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(formLink);
      showToast('Portable link copied — works on any device');
    } catch {
      showToast('Unable to copy link');
    }
  };

  const shareWhatsApp = () => {
    const text = `Please fill this form: ${form.title}\n${formLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const updateSetting = (key, value) => {
    updateForm(form.id, { settings: { ...settings, [key]: value } });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Share Form</h2>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <p className="share-intro">
            Click <strong>Save</strong> in the editor first, then share. Responses submitted on{' '}
            <strong>this browser</strong> appear under Responses. For other phones/devices, partners
            should use WhatsApp handoff after submit (set your number in Settings → Delivery).
          </p>

          <label className="share-label">Collect responses on this device</label>
          <div className="share-link-row">
            <input className="input" readOnly value={localLink} />
          </div>
          <div className="share-actions" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(localLink);
                  showToast('Local form link copied');
                } catch {
                  showToast('Unable to copy');
                }
              }}
            >
              <Copy size={16} /> Copy local link
            </button>
            <a className="btn btn-secondary" href={localLink} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> Open Form
            </a>
          </div>

          <label className="share-label">Portable link (any device — form embedded)</label>
          <div className="share-link-row">
            <input className="input" readOnly value={formLink} />
          </div>
          <div className="share-actions">
            <button type="button" className="btn btn-secondary" onClick={copyLink}>
              <Copy size={16} /> Copy portable link
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowQr((v) => !v)}>
              <QrCode size={16} /> QR Code
            </button>
            <button type="button" className="btn btn-primary" onClick={shareWhatsApp}>
              <MessageCircle size={16} /> Share on WhatsApp
            </button>
          </div>

          {showQr && (
            <div className="share-qr">
              <QRCodeSVG value={formLink} size={160} bgColor="#FFFFFF" fgColor="#123B68" />
              <p>Scan portable link on mobile</p>
            </div>
          )}

          <div className="share-partner">
            <h3>Partner-specific link</h3>
            <p className="share-hint">Partner ID is stamped on every submission automatically.</p>
            <div className="share-partner-grid">
              <input
                className="input"
                placeholder="Partner ID"
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
              />
              <input
                className="input"
                placeholder="Partner Name"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
              />
            </div>
          </div>
          <div className="share-options">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={!!settings.restrictAccess}
                onChange={(e) => updateSetting('restrictAccess', e.target.checked)}
              />
              Restrict access (require access code)
            </label>
            {settings.restrictAccess && (
              <input
                className="input"
                style={{ marginTop: 8 }}
                placeholder="Access code"
                value={settings.accessCode || ''}
                onChange={(e) => updateSetting('accessCode', e.target.value)}
              />
            )}
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={settings.allowMultipleResponses !== false}
                onChange={(e) => updateSetting('allowMultipleResponses', e.target.checked)}
              />
              Allow multiple responses from same device
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
