import { formatDateTime } from './id';

function fieldEmoji(question) {
  const key = question.templateKey || '';
  const map = {
    customerName: '👤',
    mobile: '📱',
    email: '📧',
    pan: '🪪',
    aadhaar: '🪪',
    dob: '🎂',
    address: '🏠',
    city: '📍',
    state: '📍',
    pincode: '📍',
    loanType: '🏦',
    loanAmount: '💰',
    monthlyIncome: '💵',
    employmentType: '💼',
    companyName: '🏢',
    businessName: '🏪',
    existingEmi: '💳',
    cibil: '📊',
  };
  if (map[key]) return map[key];
  if (question.type === 'file') return '📎';
  if (question.type === 'date') return '📅';
  return '•';
}

export function formatAnswer(question, value, { forWhatsApp = false } = {}) {
  if (value === undefined || value === null || value === '') return '—';
  if (Array.isArray(value)) return value.join(', ') || '—';
  if (typeof value === 'object' && value.name) {
    if (forWhatsApp) return value.name;
    return value.url && !String(value.url).startsWith('data:')
      ? `${value.name} (${value.url})`
      : value.name;
  }
  if (
    question.templateKey === 'loanAmount' ||
    question.templateKey === 'monthlyIncome' ||
    question.templateKey === 'existingEmi'
  ) {
    const num = String(value).replace(/[^\d.]/g, '');
    if (num) return `₹${Number(num).toLocaleString('en-IN')}`;
  }
  return String(value);
}

export function buildWhatsAppMessage(form, response, questions) {
  const lines = [
    '🔔 *NEW FORM RESPONSE*',
    '',
    `*Form:* ${form.title}`,
    `*Submission ID:* ${response.submissionId}`,
  ];

  if (form.version) lines.push(`*Form Version:* v${form.version}`);

  if (response.partnerId || response.partnerName) {
    lines.push(`*Partner:* ${response.partnerName || response.partnerId}`);
  }

  if (response.leadInsight) {
    lines.push(`*Lead Insight:* ${response.leadInsight.band} (${response.leadInsight.score}/100)`);
  }

  lines.push('━━━━━━━━━━━━', '');

  questions.forEach((q) => {
    if (q.type === 'title' || q.type === 'image') return;
    const val = formatAnswer(q, response.answers?.[q.id], { forWhatsApp: true });
    lines.push(`${fieldEmoji(q)} ${q.title}: ${val}`);
  });

  lines.push(
    '',
    '━━━━━━━━━━━━',
    `📅 Submitted: ${formatDateTime(response.submittedAt)}`
  );

  let message = lines.join('\n');
  if (message.length > 3500) {
    message = `${message.slice(0, 3400)}\n\n…(truncated — open Responses inbox for full details)`;
  }
  return message;
}

export function buildEmailContent(form, response, questions) {
  const subject = `New Response: ${form.title} - ${response.submissionId}`;

  const rows = questions
    .filter((q) => q.type !== 'title' && q.type !== 'image')
    .map((q) => {
      const val = formatAnswer(q, response.answers?.[q.id]);
      return `<tr><td style="padding:8px;border:1px solid #E0E0E0;">${escapeHtml(q.title)}</td><td style="padding:8px;border:1px solid #E0E0E0;">${escapeHtml(val)}</td></tr>`;
    })
    .join('');

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;color:#202124;">
      <h2 style="color:#123B68;margin:0 0 8px;">New Form Response</h2>
      <p style="margin:0 0 4px;"><strong>Form:</strong> ${escapeHtml(form.title)}</p>
      <p style="margin:0 0 4px;"><strong>Submission ID:</strong> ${escapeHtml(response.submissionId)}</p>
      ${response.partnerId ? `<p style="margin:0 0 4px;"><strong>Partner:</strong> ${escapeHtml(response.partnerName || response.partnerId)}</p>` : ''}
      <p style="margin:0 0 16px;"><strong>Submitted:</strong> ${escapeHtml(formatDateTime(response.submittedAt))}</p>
      <table style="border-collapse:collapse;width:100%;max-width:640px;">
        <thead>
          <tr style="background:#123B68;color:#fff;">
            <th style="padding:8px;text-align:left;border:1px solid #E0E0E0;">Field</th>
            <th style="padding:8px;text-align:left;border:1px solid #E0E0E0;">Response</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  const textRows = questions
    .filter((q) => q.type !== 'title' && q.type !== 'image')
    .map((q) => `${q.title}: ${formatAnswer(q, response.answers?.[q.id])}`)
    .join('\n');

  const text = `New Form Response\nForm: ${form.title}\nSubmission ID: ${response.submissionId}\nSubmitted: ${formatDateTime(response.submittedAt)}\n\n${textRows}`;

  return { subject, html, text };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Build delivery actions for the RESPONDENT to hand off to admin.
 * Does not auto-open popups unless explicitly requested.
 */
export function getDeliveryActions(form, response, questions) {
  const delivery = form.settings?.delivery || {};
  const actions = { whatsappUrl: null, mailtoUrl: null, message: '', emailSubject: '', emailText: '' };

  const message = buildWhatsAppMessage(form, response, questions);
  actions.message = message;

  if (delivery.whatsapp && delivery.whatsappNumber) {
    const phone = String(delivery.whatsappNumber).replace(/\D/g, '');
    if (phone) {
      actions.whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    }
  }

  if (delivery.email && delivery.emailRecipients?.length) {
    const { subject, text } = buildEmailContent(form, response, questions);
    actions.emailSubject = subject;
    actions.emailText = text;
    const to = delivery.emailRecipients.join(',');
    actions.mailtoUrl = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.slice(0, 1800))}`;
  }

  return actions;
}

/** Admin-side: open WhatsApp/email from Responses inbox */
export function openAdminDelivery(form, response, questions, channel = 'whatsapp') {
  const actions = getDeliveryActions(form, response, questions);
  if (channel === 'whatsapp' && actions.whatsappUrl) {
    window.open(actions.whatsappUrl, '_blank');
    return true;
  }
  if (channel === 'email' && actions.mailtoUrl) {
    window.location.href = actions.mailtoUrl;
    return true;
  }
  return false;
}
