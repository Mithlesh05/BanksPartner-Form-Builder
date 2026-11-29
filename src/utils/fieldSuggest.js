import { BANKING_FIELDS, QUESTION_TYPES } from '../data/templates';

const TYPE_RULES = [
  { keys: ['email', 'e-mail', 'mail id', 'mailid'], type: 'short', validation: { type: 'email' }, templateKey: 'email', required: true },
  { keys: ['mobile', 'phone', 'whatsapp', 'contact no', 'contact number', 'cell'], type: 'short', validation: { type: 'mobile', numbersOnly: true, exactLength: 10 }, templateKey: 'mobile', required: true },
  { keys: ['pan'], type: 'short', validation: { type: 'pan' }, templateKey: 'pan', required: true },
  { keys: ['aadhaar', 'aadhar', 'uid'], type: 'short', validation: { type: 'aadhaar', numbersOnly: true, exactLength: 12 }, templateKey: 'aadhaar' },
  { keys: ['pincode', 'pin code', 'zip'], type: 'short', validation: { type: 'pincode', numbersOnly: true, exactLength: 6 }, templateKey: 'pincode', required: true },
  { keys: ['date of birth', 'dob', 'birth date', 'birthday'], type: 'date', templateKey: 'dob', required: true },
  { keys: ['date', 'joining date', 'disbursement date'], type: 'date' },
  { keys: ['time', 'appointment time'], type: 'time' },
  { keys: ['address', 'residential address', 'office address', 'remarks', 'comments', 'description', 'details', 'feedback', 'message', 'note'], type: 'paragraph', templateKey: 'address' },
  { keys: ['loan type', 'product type', 'loan product'], type: 'dropdown', templateKey: 'loanType', required: true, options: ['Personal Loan', 'Home Loan', 'Business Loan', 'Loan Against Property', 'Car Loan', 'Education Loan'] },
  { keys: ['employment', 'occupation', 'work type'], type: 'multiple', templateKey: 'employmentType', required: true, options: ['Salaried', 'Self Employed', 'Business Owner'] },
  { keys: ['state'], type: 'dropdown', templateKey: 'state', required: true, options: ['Andhra Pradesh', 'Delhi', 'Gujarat', 'Karnataka', 'Maharashtra', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other'] },
  { keys: ['gender'], type: 'multiple', options: ['Male', 'Female', 'Other'] },
  { keys: ['marital'], type: 'multiple', options: ['Single', 'Married', 'Other'] },
  { keys: ['loan amount', 'amount', 'income', 'salary', 'salary monthly', 'monthly income', 'turnover', 'emi', 'cibil', 'score'], type: 'short', validation: { numbersOnly: true } },
  { keys: ['upload', 'document', 'photo', 'file', 'attachment', 'kyc', 'salary slip', 'bank statement', 'itr'], type: 'file' },
  { keys: ['city', 'name', 'company', 'business', 'father', 'mother'], type: 'short' },
  { keys: ['yes / no', 'yes/no', 'agree', 'consent', 'declaration'], type: 'multiple', options: ['Yes', 'No'] },
];

function hasKeyword(text, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'i').test(text);
}

export function suggestFromTitle(title) {
  const raw = String(title || '').trim();
  if (raw.length < 3) return null;
  const text = raw.toLowerCase().replace(/\s+/g, ' ');
  if (text === 'untitled question' || text === 'question') return null;

  const bankingHit = BANKING_FIELDS.find((field) => {
    const ft = field.title.toLowerCase();
    return text === ft || (text.length >= 4 && (ft.includes(text) || text.includes(ft)));
  });
  if (bankingHit) {
    const typeLabel = QUESTION_TYPES.find((t) => t.type === bankingHit.type)?.label || bankingHit.type;
    return {
      type: bankingHit.type,
      validation: bankingHit.validation || {},
      options: bankingHit.options ? [...bankingHit.options] : undefined,
      required: bankingHit.required,
      templateKey: bankingHit.key,
      label: `${typeLabel} · ${bankingHit.title}`,
    };
  }

  for (const rule of TYPE_RULES) {
    if (rule.keys.some((key) => hasKeyword(text, key) || (key.includes(' ') && text.includes(key)))) {
      const typeLabel = QUESTION_TYPES.find((t) => t.type === rule.type)?.label || rule.type;
      return {
        type: rule.type,
        validation: rule.validation || {},
        options: rule.options ? [...rule.options] : undefined,
        required: rule.required,
        templateKey: rule.templateKey,
        label: typeLabel,
      };
    }
  }
  return null;
}

export function applySuggestion(question, suggestion) {
  if (!suggestion) return { title: question.title };
  const next = {
    type: suggestion.type,
    validation: suggestion.validation || {},
    templateKey: suggestion.templateKey || '',
    autoDetected: suggestion.label,
    typeLocked: false,
  };
  if (suggestion.required) next.required = true;
  if (suggestion.options) next.options = suggestion.options;
  else if (suggestion.type === 'multiple' || suggestion.type === 'checkboxes' || suggestion.type === 'dropdown') {
    next.options = question.options?.length ? question.options : ['Option 1'];
  }
  return next;
}
