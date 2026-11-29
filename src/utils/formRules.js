export function isQuestionVisible(question, answers) {
  const c = question.conditions;
  if (!c?.questionId) return true;

  const dep = answers[c.questionId];
  const expected = c.value;
  const op = c.operator || 'equals';

  if (op === 'equals') {
    if (Array.isArray(dep)) return dep.includes(expected);
    return dep === expected;
  }
  if (op === 'notEquals') {
    if (Array.isArray(dep)) return !dep.includes(expected);
    return dep !== expected;
  }
  if (op === 'equalsAny') {
    const values = Array.isArray(expected) ? expected : String(expected).split('|');
    if (Array.isArray(dep)) return dep.some((v) => values.includes(v));
    return values.includes(dep);
  }
  return true;
}

export function stripHiddenAnswers(questions, answers) {
  const next = { ...answers };
  questions.forEach((q) => {
    if (!isQuestionVisible(q, answers)) {
      delete next[q.id];
    }
  });
  return next;
}

export function getFormAvailability(form, responseCount = 0) {
  const settings = form?.settings || {};
  if (settings.isOpen === false) {
    return { ok: false, reason: 'This form is no longer accepting responses.' };
  }
  if (settings.startDate && new Date() < new Date(settings.startDate)) {
    return { ok: false, reason: 'This form is not open yet.' };
  }
  if (settings.endDate && new Date() > new Date(`${settings.endDate}T23:59:59`)) {
    return { ok: false, reason: 'This form has closed.' };
  }
  if (settings.maxResponses && responseCount >= Number(settings.maxResponses)) {
    return { ok: false, reason: 'This form has reached the maximum number of responses.' };
  }
  return { ok: true, reason: '' };
}

export function getDocumentChecklist(questions, answers) {
  const docs = questions.filter((q) => q.type === 'file' && isQuestionVisible(q, answers));
  if (!docs.length) return null;
  const uploaded = docs.filter((q) => answers[q.id]?.name);
  const required = docs.filter((q) => q.required);
  const requiredDone = required.filter((q) => answers[q.id]?.name);
  return {
    total: docs.length,
    uploaded: uploaded.length,
    required: required.length,
    requiredDone: requiredDone.length,
    complete: requiredDone.length === required.length,
    percent: docs.length ? Math.round((uploaded.length / docs.length) * 100) : 100,
  };
}

export function findDuplicateMobile(questions, answers, existingResponses) {
  const mobileQ = questions.find(
    (q) => q.templateKey === 'mobile' || q.validation?.type === 'mobile'
  );
  if (!mobileQ) return null;
  const mobile = String(answers[mobileQ.id] || '').replace(/\D/g, '');
  if (mobile.length !== 10) return null;
  const match = (existingResponses || []).find((r) => {
    const prev = String(r.answers?.[mobileQ.id] || '').replace(/\D/g, '');
    return prev === mobile;
  });
  return match
    ? { mobile, previousId: match.submissionId, submittedAt: match.submittedAt }
    : null;
}

export function computeLeadInsight(questions, answers) {
  const get = (key) => {
    const q = questions.find((x) => x.templateKey === key);
    return q ? answers[q.id] : undefined;
  };
  const income = Number(String(get('monthlyIncome') || '').replace(/[^\d.]/g, '')) || 0;
  const amount = Number(String(get('loanAmount') || '').replace(/[^\d.]/g, '')) || 0;
  const cibil = Number(String(get('cibil') || '').replace(/[^\d.]/g, '')) || 0;
  const emi = Number(String(get('existingEmi') || '').replace(/[^\d.]/g, '')) || 0;

  let score = 50;
  const notes = [];

  if (cibil >= 750) {
    score += 20;
    notes.push('Strong CIBIL');
  } else if (cibil >= 700) {
    score += 10;
    notes.push('Fair CIBIL');
  } else if (cibil > 0 && cibil < 650) {
    score -= 15;
    notes.push('Low CIBIL');
  }

  if (income > 0 && amount > 0) {
    const ratio = amount / (income * 12);
    if (ratio <= 3) {
      score += 15;
      notes.push('Comfortable loan-to-income');
    } else if (ratio <= 5) {
      score += 5;
      notes.push('Moderate loan-to-income');
    } else {
      score -= 10;
      notes.push('High loan-to-income');
    }
  }

  if (emi > 0 && income > 0) {
    const emiRatio = emi / income;
    if (emiRatio > 0.5) {
      score -= 10;
      notes.push('High existing EMI burden');
    }
  }

  score = Math.max(0, Math.min(100, score));
  let band = 'Review';
  if (score >= 75) band = 'Strong';
  else if (score >= 55) band = 'Moderate';
  else if (score < 40) band = 'Weak';

  return { score, band, notes };
}

export function formatINR(value) {
  const num = Number(String(value || '').replace(/[^\d.]/g, ''));
  if (!num && num !== 0) return value || '';
  if (String(value).trim() === '') return '';
  return num.toLocaleString('en-IN');
}
