import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useForms } from '../context/FormContext';
import Toggle from '../components/Toggle';
import './FormSettings.css';

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'presentation', label: 'Presentation' },
  { id: 'submission', label: 'Submission' },
  { id: 'delivery', label: 'Delivery' },
];

export default function FormSettings() {
  const { formId } = useParams();
  const navigate = useNavigate();
  const { getForm, updateForm } = useForms();
  const form = getForm(formId);
  const [tab, setTab] = useState('general');
  const [emailInput, setEmailInput] = useState('');

  if (!form) {
    return (
      <div className="settings-missing">
        <p>Form not found.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  const settings = form.settings || {};
  const delivery = settings.delivery || {};

  const patchSettings = (partial) => {
    updateForm(form.id, {
      settings: { ...settings, ...partial },
    });
  };

  const patchDelivery = (partial) => {
    patchSettings({ delivery: { ...delivery, ...partial } });
  };

  const addEmail = () => {
    const email = emailInput.trim();
    if (!email) return;
    if ((delivery.emailRecipients || []).includes(email)) {
      setEmailInput('');
      return;
    }
    patchDelivery({ emailRecipients: [...(delivery.emailRecipients || []), email] });
    setEmailInput('');
  };

  const removeEmail = (email) => {
    patchDelivery({
      emailRecipients: (delivery.emailRecipients || []).filter((e) => e !== email),
    });
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateForm(form.id, { logo: reader.result });
    reader.readAsDataURL(file);
  };

  return (
    <div className="settings-page">
      <header className="settings-header">
        <button type="button" className="btn btn-ghost" onClick={() => navigate(`/builder/${form.id}`)}>
          <ArrowLeft size={18} /> Back to form
        </button>
        <h1>Settings</h1>
        <span className="settings-form-name">{form.title}</span>
      </header>

      <div className="settings-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`settings-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="settings-body">
        {tab === 'general' && (
          <section className="settings-panel">
            <label className="settings-field">
              <span>Form Title</span>
              <input
                className="input"
                value={form.title}
                onChange={(e) => updateForm(form.id, { title: e.target.value })}
              />
            </label>
            <label className="settings-field">
              <span>Form Description</span>
              <textarea
                className="textarea"
                rows={3}
                value={form.description || ''}
                onChange={(e) => updateForm(form.id, { description: e.target.value })}
              />
            </label>
            <div className="settings-field">
              <span>Company Logo</span>
              <div className="logo-settings">
                <img src={form.logo || '/logo.jpg'} alt="Logo" />
                <label className="btn btn-secondary">
                  Upload logo
                  <input type="file" accept="image/*" hidden onChange={handleLogoUpload} />
                </label>
              </div>
            </div>
          </section>
        )}

        {tab === 'presentation' && (
          <section className="settings-panel">
            <div className="settings-toggle-row">
              <div>
                <strong>Form theme</strong>
                <p>Colors, header style, and font for this form</p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate(`/builder/${form.id}`)}
              >
                Customize theme
              </button>
            </div>
            <label className="settings-field">
              <span>Confirmation Message</span>
              <textarea
                className="textarea"
                rows={3}
                value={settings.confirmationMessage || ''}
                onChange={(e) => patchSettings({ confirmationMessage: e.target.value })}
              />
            </label>
            <div className="settings-toggle-row">
              <div>
                <strong>Progress Bar</strong>
                <p>Show progress across sections</p>
              </div>
              <Toggle
                on={settings.showProgressBar !== false}
                onChange={(v) => patchSettings({ showProgressBar: v })}
                label="Progress bar"
              />
            </div>
            <div className="settings-toggle-row">
              <div>
                <strong>Shuffle Questions</strong>
                <p>Randomize question order for respondents</p>
              </div>
              <Toggle
                on={!!settings.shuffleQuestions}
                onChange={(v) => patchSettings({ shuffleQuestions: v })}
                label="Shuffle questions"
              />
            </div>
            <div className="settings-toggle-row">
              <div>
                <strong>Allow Submit Another Response</strong>
                <p>Show option after successful submission</p>
              </div>
              <Toggle
                on={settings.allowAnotherResponse !== false}
                onChange={(v) => patchSettings({ allowAnotherResponse: v })}
                label="Allow another response"
              />
            </div>
            <div className="settings-toggle-row">
              <div>
                <strong>Declaration / Consent</strong>
                <p>Require consent checkbox before submit</p>
              </div>
              <Toggle
                on={settings.requireConsent === true}
                onChange={(v) => patchSettings({ requireConsent: v })}
                label="Require consent"
              />
            </div>
            {settings.requireConsent === true && (
              <label className="settings-field">
                <span>Consent Text</span>
                <textarea
                  className="textarea"
                  rows={3}
                  value={
                    settings.consentText ||
                    'I confirm that the information provided is true and I authorize contact regarding this loan enquiry.'
                  }
                  onChange={(e) => patchSettings({ consentText: e.target.value })}
                />
              </label>
            )}
            <div className="settings-toggle-row">
              <div>
                <strong>Lead Insight Score</strong>
                <p>Show CIBIL / income based insight after submit</p>
              </div>
              <Toggle
                on={settings.showLeadInsight !== false}
                onChange={(v) => patchSettings({ showLeadInsight: v })}
                label="Lead insight"
              />
            </div>
            <div className="settings-toggle-row">
              <div>
                <strong>Duplicate Mobile Warning</strong>
                <p>Warn when the same mobile was submitted before</p>
              </div>
              <Toggle
                on={settings.warnDuplicateMobile !== false}
                onChange={(v) => patchSettings({ warnDuplicateMobile: v })}
                label="Duplicate mobile warning"
              />
            </div>
          </section>
        )}

        {tab === 'submission' && (
          <section className="settings-panel">
            <div className="settings-toggle-row">
              <div>
                <strong>Form is Open</strong>
                <p>Accept new responses</p>
              </div>
              <Toggle
                on={settings.isOpen !== false}
                onChange={(v) => patchSettings({ isOpen: v })}
                label="Form open"
              />
            </div>
            <div className="settings-row-2">
              <label className="settings-field">
                <span>Start Date</span>
                <input
                  type="date"
                  className="input"
                  value={settings.startDate || ''}
                  onChange={(e) => patchSettings({ startDate: e.target.value })}
                />
              </label>
              <label className="settings-field">
                <span>End Date</span>
                <input
                  type="date"
                  className="input"
                  value={settings.endDate || ''}
                  onChange={(e) => patchSettings({ endDate: e.target.value })}
                />
              </label>
            </div>
            <label className="settings-field">
              <span>Maximum Responses</span>
              <input
                type="number"
                min="1"
                className="input"
                placeholder="Unlimited"
                value={settings.maxResponses || ''}
                onChange={(e) => patchSettings({ maxResponses: e.target.value })}
              />
            </label>
            <div className="settings-toggle-row">
              <div>
                <strong>Restrict Access</strong>
                <p>Require an access code to open the form</p>
              </div>
              <Toggle
                on={!!settings.restrictAccess}
                onChange={(v) => patchSettings({ restrictAccess: v })}
                label="Restrict access"
              />
            </div>
            {settings.restrictAccess && (
              <label className="settings-field">
                <span>Access Code</span>
                <input
                  className="input"
                  value={settings.accessCode || ''}
                  onChange={(e) => patchSettings({ accessCode: e.target.value })}
                  placeholder="e.g. PARTNER2026"
                />
              </label>
            )}
          </section>
        )}

        {tab === 'delivery' && (
          <section className="settings-panel">
            <div className="settings-toggle-row">
              <div>
                <strong>Send Submission to WhatsApp</strong>
                <p>
                  After submit, show a button so the partner can send the lead to your WhatsApp
                  number
                </p>
              </div>
              <Toggle
                on={!!delivery.whatsapp}
                onChange={(v) => patchDelivery({ whatsapp: v })}
                label="WhatsApp delivery"
              />
            </div>
            {delivery.whatsapp && (
              <label className="settings-field">
                <span>WhatsApp Recipient Number</span>
                <input
                  className="input"
                  placeholder="e.g. 919876543210 (with country code)"
                  value={delivery.whatsappNumber || ''}
                  onChange={(e) => patchDelivery({ whatsappNumber: e.target.value })}
                />
              </label>
            )}

            <div className="settings-toggle-row">
              <div>
                <strong>Send Submission to Email</strong>
                <p>After submit, show a button to email the structured response to your team</p>
              </div>
              <Toggle
                on={!!delivery.email}
                onChange={(v) => patchDelivery({ email: v })}
                label="Email delivery"
              />
            </div>
            {delivery.email && (
              <div className="settings-field">
                <span>Recipient Email Addresses</span>
                <div className="email-add-row">
                  <input
                    className="input"
                    placeholder="name@company.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addEmail())}
                  />
                  <button type="button" className="btn btn-secondary" onClick={addEmail}>
                    Add
                  </button>
                </div>
                <div className="email-chips">
                  {(delivery.emailRecipients || []).map((email) => (
                    <span key={email} className="email-chip">
                      {email}
                      <button type="button" onClick={() => removeEmail(email)} aria-label="Remove">
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="settings-toggle-row">
              <div>
                <strong>Save for Excel Export</strong>
                <p>Store responses for Excel / CSV download</p>
              </div>
              <Toggle
                on={delivery.excel !== false}
                onChange={(v) => patchDelivery({ excel: v })}
                label="Excel export"
              />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
