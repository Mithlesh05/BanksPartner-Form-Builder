import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Copy, Mail, MessageCircle, Upload, X } from 'lucide-react';
import { useForms } from '../context/FormContext';
import { getAllQuestions } from '../data/templates';
import { validateField, getInputMode } from '../utils/validation';
import {
  isQuestionVisible,
  getFormAvailability,
  getDocumentChecklist,
  formatINR,
} from '../utils/formRules';
import { decodePublishedForm } from '../utils/publish';
import { getThemeStyle } from '../utils/theme';
import './PublicForm.css';

function shuffleStable(arr, seed) {
  const copy = [...arr];
  let s = seed;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function PublicForm({
  preview = false,
  formId: propFormId,
  embeddedForm = null,
}) {
  const params = useParams();
  const formId = propFormId || params.formId;
  const [searchParams] = useSearchParams();
  const { resolveForm, submitResponse, getResponses, showToast, getForm } = useForms();

  const decodedFromQuery = useMemo(() => {
    const d = searchParams.get('d');
    return d ? decodePublishedForm(d) : null;
  }, [searchParams]);

  const form = embeddedForm || decodedFromQuery || resolveForm(formId, null);

  const partnerId = searchParams.get('partner') || '';
  const partnerName = searchParams.get('partnerName') || '';

  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [deliveryActions, setDeliveryActions] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [accessUnlocked, setAccessUnlocked] = useState(false);
  const [accessInput, setAccessInput] = useState('');
  const [consent, setConsent] = useState(false);
  const [duplicateWarn, setDuplicateWarn] = useState(null);
  const [shuffleSeed] = useState(() => Math.floor(Math.random() * 1e9));

  const existingResponses = form ? getResponses(form.id) : [];

  const hasConditions = useMemo(() => {
    if (!form) return false;
    return getAllQuestions(form).some((q) => q.conditions?.questionId);
  }, [form]);

  const sections = useMemo(() => {
    if (!form) return [];
    return form.sections.map((section) => {
      let questions = [...section.questions];
      if (form.settings?.shuffleQuestions && !preview && !hasConditions) {
        const titles = questions.filter((q) => q.type === 'title' || q.type === 'image');
        const rest = questions.filter((q) => q.type !== 'title' && q.type !== 'image');
        questions = [...titles, ...shuffleStable(rest, shuffleSeed)];
      }
      return { ...section, questions };
    });
  }, [form, preview, shuffleSeed, hasConditions]);

  if (!form) {
    return (
      <div className="public-page">
        <div className="public-sheet empty-state">
          <p>This form is unavailable or the link is incomplete.</p>
          <p className="public-hint">Ask your admin to share the portable link from Share → Copy Link.</p>
          <Link to="/">Go home</Link>
        </div>
      </div>
    );
  }

  const settings = form.settings || {};
  const themeVars = getThemeStyle(settings.theme);
  const availability = getFormAvailability(form, existingResponses.length);

  if (!preview && !availability.ok) {
    return (
      <div className="public-page" style={themeVars}>
        <div className="public-sheet success-sheet">
          <img src={form.logo || '/logo.jpg'} alt="" className="public-logo" />
          <h1>{form.title}</h1>
          <p className="form-banner-error">{availability.reason}</p>
        </div>
      </div>
    );
  }

  if (settings.restrictAccess && settings.accessCode && !accessUnlocked && !preview) {
    return (
      <div className="public-page" style={themeVars}>
        <div className="public-sheet success-sheet">
          <img src={form.logo || '/logo.jpg'} alt="" className="public-logo" />
          <h1>{form.title}</h1>
          <p>Enter the access code provided by your partner manager.</p>
          <input
            className="input"
            style={{ maxWidth: 280, margin: '12px 0' }}
            value={accessInput}
            onChange={(e) => setAccessInput(e.target.value)}
            placeholder="Access code"
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (accessInput === settings.accessCode) setAccessUnlocked(true);
              else showToast('Incorrect access code');
            }}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  const section = sections[sectionIndex];
  const isLast = sectionIndex === sections.length - 1;
  const progress = ((sectionIndex + 1) / Math.max(sections.length, 1)) * 100;
  const allQuestions = getAllQuestions(form);
  const checklist = getDocumentChecklist(allQuestions, answers);

  const setAnswer = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const visibleQuestions = (section?.questions || []).filter((q) =>
    isQuestionVisible(q, answers)
  );

  const validateSection = () => {
    const nextErrors = {};
    visibleQuestions.forEach((q) => {
      if (q.type === 'title' || q.type === 'image') return;
      const err = validateField(q, answers[q.id]);
      if (err) nextErrors[q.id] = err;
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateSection()) return;
    setSectionIndex((i) => Math.min(i + 1, sections.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setSectionIndex((i) => Math.max(i - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClear = () => {
    setAnswers({});
    setErrors({});
    setSectionIndex(0);
    setConsent(false);
    setDuplicateWarn(null);
  };

  const handleFile = (question, file) => {
    if (!file) {
      setAnswer(question.id, null);
      return;
    }
    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.type) && !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      setErrors((prev) => ({
        ...prev,
        [question.id]: 'Only PDF, JPG, JPEG, or PNG files are allowed',
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        [question.id]: 'File must be under 5 MB',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAnswer(question.id, {
        name: file.name,
        size: file.size,
        type: file.type,
        url: reader.result,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (preview) {
      setSubmitted({ submissionId: 'PREVIEW-00000', leadInsight: null });
      return;
    }
    if (!validateSection()) return;

    if (settings.requireConsent === true && !consent) {
      setSubmitError('Please accept the declaration to submit.');
      return;
    }

    const allVisible = allQuestions.filter((q) => isQuestionVisible(q, answers));
    const nextErrors = {};
    allVisible.forEach((q) => {
      if (q.type === 'title' || q.type === 'image') return;
      const err = validateField(q, answers[q.id]);
      if (err) nextErrors[q.id] = err;
    });
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      const firstErrorId = Object.keys(nextErrors)[0];
      const idx = sections.findIndex((s) => s.questions.some((q) => q.id === firstErrorId));
      if (idx >= 0) setSectionIndex(idx);
      return;
    }

    const result = submitResponse(form.id, answers, {
      partnerId,
      partnerName,
      accessCode: accessInput || settings.accessCode,
      formSnapshot: form,
      source: decodedFromQuery ? 'portable' : 'local',
      force: !!duplicateWarn,
    });

    if (result?.error) {
      if (result.needsConfirm) {
        setDuplicateWarn(result.duplicate);
      }
      setSubmitError(result.error);
      return;
    }

    setSubmitError('');
    setDuplicateWarn(null);
    setSubmitted(result.submission);
    setDeliveryActions(result.deliveryActions);
  };

  if (submitted) {
    return (
      <div className="public-page" style={themeVars}>
        {preview && <div className="preview-banner">Preview mode — responses are not saved</div>}
        <div className="public-sheet success-sheet">
          <img src={form.logo || '/logo.jpg'} alt="" className="public-logo" />
          <h1>Response Submitted Successfully</h1>
          <p>
            {settings.confirmationMessage ||
              'Thank you. Your response has been recorded successfully.'}
          </p>
          <p className="submission-id">
            Submission ID: <strong>{submitted.submissionId}</strong>
            {submitted.formVersion ? ` · Form v${submitted.formVersion}` : ''}
          </p>

          {!preview && (
            <div className="saved-banner">
              Response saved on this device.
              {getForm(form.id) ? (
                <Link to={`/responses/${form.id}`}>View in Responses →</Link>
              ) : (
                <span>Open Partner Forms on this same browser to manage responses.</span>
              )}
            </div>
          )}

          {submitted.leadInsight && settings.showLeadInsight !== false && (
            <div className={`insight-card band-${submitted.leadInsight.band.toLowerCase()}`}>
              <strong>Lead Insight: {submitted.leadInsight.band}</strong>
              <span>Score {submitted.leadInsight.score}/100</span>
              {submitted.leadInsight.notes?.length > 0 && (
                <ul>
                  {submitted.leadInsight.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {deliveryActions && (deliveryActions.whatsappUrl || deliveryActions.mailtoUrl) && (
            <div className="handoff-box">
              <h3>Notify your relationship manager</h3>
              <p>Tap below to send this lead on WhatsApp or email.</p>
              <div className="handoff-actions">
                {deliveryActions.whatsappUrl && (
                  <a className="btn btn-primary" href={deliveryActions.whatsappUrl} target="_blank" rel="noreferrer">
                    <MessageCircle size={16} /> Send on WhatsApp
                  </a>
                )}
                {deliveryActions.mailtoUrl && (
                  <a className="btn btn-secondary" href={deliveryActions.mailtoUrl}>
                    <Mail size={16} /> Send Email
                  </a>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    await navigator.clipboard.writeText(deliveryActions.message || '');
                    showToast('Response summary copied');
                  }}
                >
                  <Copy size={16} /> Copy Summary
                </button>
              </div>
            </div>
          )}

          {!preview && settings.allowAnotherResponse !== false && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={() => {
                setSubmitted(null);
                setDeliveryActions(null);
                handleClear();
              }}
            >
              Submit Another Response
            </button>
          )}
          {preview && (
            <Link className="btn btn-secondary" to={`/builder/${form.id}`}>
              Back to editor
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="public-page" style={themeVars}>
      {preview && <div className="preview-banner">Preview mode — responses are not saved</div>}
      <form className="public-sheet" onSubmit={handleSubmit} noValidate>
        <div className={`public-header ${settings.theme?.headerImage ? 'has-banner' : ''}`}>
          {settings.theme?.headerImage ? (
            <div className="public-header-banner">
              <img src={settings.theme.headerImage} alt="" />
            </div>
          ) : (
            <>
              <div className="public-header-bar" />
              <img src={form.logo || '/logo.jpg'} alt="" className="public-logo" />
            </>
          )}
          <h1>{form.title}</h1>
          {form.description && <p className="public-desc">{form.description}</p>}
          {partnerId && (
            <p className="partner-tag">Partner: {partnerName || partnerId}</p>
          )}
          {form.version && <p className="version-tag">Form v{form.version}</p>}
        </div>

        {checklist && (
          <div className="checklist-bar">
            <div className="checklist-meta">
              <strong>Document checklist</strong>
              <span>
                {checklist.uploaded}/{checklist.total} uploaded
                {checklist.required
                  ? ` · ${checklist.requiredDone}/${checklist.required} required`
                  : ''}
              </span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${checklist.percent}%` }} />
            </div>
          </div>
        )}

        {settings.showProgressBar !== false && sections.length > 1 && (
          <div className="progress-wrap">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span>
              Section {sectionIndex + 1} of {sections.length}
              {section?.title ? ` · ${section.title}` : ''}
            </span>
          </div>
        )}

        {sections.length > 1 && section && (
          <div className="section-intro">
            {section.title && <h2>{section.title}</h2>}
            {section.description && <p>{section.description}</p>}
          </div>
        )}

        {submitError && <div className="form-banner-error">{submitError}</div>}

        <div className="public-questions">
          {visibleQuestions.map((question) => {
            if (question.type === 'title') {
              return (
                <div key={question.id} className="public-title-block">
                  <h3>{question.title}</h3>
                  {question.description && <p>{question.description}</p>}
                </div>
              );
            }
            if (question.type === 'image') {
              return (
                <div key={question.id} className="public-q-block">
                  {question.imageUrl && (
                    <img src={question.imageUrl} alt={question.title} className="public-image" />
                  )}
                </div>
              );
            }

            const value = answers[question.id];
            const error = errors[question.id];
            const isMoney =
              question.templateKey === 'loanAmount' ||
              question.templateKey === 'monthlyIncome' ||
              question.templateKey === 'existingEmi';

            return (
              <div key={question.id} className={`public-q-block ${error ? 'has-error' : ''}`}>
                <label className="public-q-label">
                  {question.title}
                  {question.required && <span className="required-star">*</span>}
                </label>
                {question.description && (
                  <p className="public-q-desc">{question.description}</p>
                )}

                {question.type === 'short' && (
                  <div className={isMoney ? 'money-wrap' : ''}>
                    {isMoney && <span className="money-prefix">₹</span>}
                    <input
                      className="input-underline"
                      value={value || ''}
                      onChange={(e) => {
                        let v = e.target.value;
                        if (question.templateKey === 'pan' || question.validation?.type === 'pan') {
                          v = v.toUpperCase();
                        }
                        if (isMoney) {
                          v = v.replace(/[^\d]/g, '');
                        }
                        setAnswer(question.id, v);
                      }}
                      onBlur={() => {
                        if (isMoney && value) setAnswer(question.id, String(value).replace(/[^\d]/g, ''));
                      }}
                      inputMode={getInputMode(question)}
                      placeholder={isMoney ? '0' : 'Your answer'}
                      maxLength={
                        question.validation?.exactLength ||
                        (question.templateKey === 'mobile' ? 10 : undefined) ||
                        (question.templateKey === 'aadhaar' ? 12 : undefined) ||
                        (question.templateKey === 'pincode' ? 6 : undefined) ||
                        (question.templateKey === 'pan' ? 10 : undefined)
                      }
                    />
                    {isMoney && value && (
                      <span className="money-hint">{formatINR(value)}</span>
                    )}
                  </div>
                )}

                {question.type === 'paragraph' && (
                  <textarea
                    className="textarea"
                    rows={3}
                    value={value || ''}
                    onChange={(e) => setAnswer(question.id, e.target.value)}
                    placeholder="Your answer"
                  />
                )}

                {question.type === 'date' && (
                  <input
                    type="date"
                    className="input"
                    value={value || ''}
                    onChange={(e) => setAnswer(question.id, e.target.value)}
                  />
                )}

                {question.type === 'time' && (
                  <input
                    type="time"
                    className="input"
                    value={value || ''}
                    onChange={(e) => setAnswer(question.id, e.target.value)}
                  />
                )}

                {question.type === 'dropdown' && (
                  <select
                    className="select"
                    value={value || ''}
                    onChange={(e) => setAnswer(question.id, e.target.value)}
                  >
                    <option value="">Choose</option>
                    {(question.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {question.type === 'multiple' && (
                  <div className="choice-list">
                    {(question.options || []).map((opt) => (
                      <label key={opt} className="choice-row">
                        <input
                          type="radio"
                          name={question.id}
                          checked={value === opt}
                          onChange={() => setAnswer(question.id, opt)}
                        />
                        {opt}
                      </label>
                    ))}
                    {question.allowOther && (
                      <label className="choice-row">
                        <input
                          type="radio"
                          name={question.id}
                          checked={typeof value === 'string' && value.startsWith('Other:')}
                          onChange={() => setAnswer(question.id, 'Other:')}
                        />
                        Other:
                        <input
                          className="input-underline other-input"
                          value={
                            typeof value === 'string' && value.startsWith('Other:')
                              ? value.slice(6)
                              : ''
                          }
                          onChange={(e) => setAnswer(question.id, `Other:${e.target.value}`)}
                          onFocus={() => {
                            if (!(typeof value === 'string' && value.startsWith('Other:'))) {
                              setAnswer(question.id, 'Other:');
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}

                {question.type === 'checkboxes' && (
                  <div className="choice-list">
                    {(question.options || []).map((opt) => {
                      const selected = Array.isArray(value) ? value : [];
                      return (
                        <label key={opt} className="choice-row">
                          <input
                            type="checkbox"
                            checked={selected.includes(opt)}
                            onChange={(e) => {
                              if (e.target.checked) setAnswer(question.id, [...selected, opt]);
                              else setAnswer(question.id, selected.filter((v) => v !== opt));
                            }}
                          />
                          {opt}
                        </label>
                      );
                    })}
                    {question.allowOther && (
                      <label className="choice-row">
                        <input
                          type="checkbox"
                          checked={(Array.isArray(value) ? value : []).some((v) =>
                            String(v).startsWith('Other:')
                          )}
                          onChange={(e) => {
                            const selected = Array.isArray(value) ? value.filter((v) => !String(v).startsWith('Other:')) : [];
                            if (e.target.checked) setAnswer(question.id, [...selected, 'Other:']);
                            else setAnswer(question.id, selected);
                          }}
                        />
                        Other:
                        <input
                          className="input-underline other-input"
                          value={
                            (Array.isArray(value) ? value : [])
                              .find((v) => String(v).startsWith('Other:'))
                              ?.slice(6) || ''
                          }
                          onChange={(e) => {
                            const selected = Array.isArray(value)
                              ? value.filter((v) => !String(v).startsWith('Other:'))
                              : [];
                            setAnswer(question.id, [...selected, `Other:${e.target.value}`]);
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}

                {question.type === 'file' && (
                  <div className="file-upload">
                    {!value?.name ? (
                      <label className="file-btn">
                        <Upload size={16} />
                        Upload
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          hidden
                          onChange={(e) => handleFile(question, e.target.files?.[0])}
                        />
                      </label>
                    ) : (
                      <div className="file-selected">
                        <div>
                          <strong>{value.name}</strong>
                          <span>{(value.size / 1024).toFixed(1)} KB</span>
                        </div>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setAnswer(question.id, null)}
                          aria-label="Remove file"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {error && <div className="field-error">{error}</div>}
              </div>
            );
          })}
        </div>

        {isLast && settings.requireConsent === true && (
          <label className="consent-row checkbox-row">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              {settings.consentText ||
                'I confirm that the information provided is true and I authorize contact regarding this loan enquiry.'}
            </span>
          </label>
        )}

        <div className="public-actions">
          <div className="public-nav">
            {sectionIndex > 0 && (
              <button type="button" className="btn btn-secondary" onClick={handleBack}>
                Back
              </button>
            )}
            {!isLast && (
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                Next
              </button>
            )}
            {isLast && (
              <button type="submit" className="btn btn-primary">
                Submit
              </button>
            )}
          </div>
          <button type="button" className="btn btn-text" onClick={handleClear}>
            Clear Form
          </button>
        </div>
      </form>
    </div>
  );
}
