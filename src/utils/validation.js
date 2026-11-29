const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const AADHAAR_REGEX = /^[0-9]{12}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
const PINCODE_REGEX = /^[0-9]{6}$/;

export function validateField(question, value) {
  const label = question.title || 'This field';
  const validation = question.validation || {};

  if (question.required) {
    if (question.type === 'checkboxes') {
      if (!Array.isArray(value) || value.length === 0) {
        return `${label} is required`;
      }
    } else if (question.type === 'file') {
      if (!value || !value.name) {
        return `${label} is required`;
      }
    } else if (value === undefined || value === null || String(value).trim() === '') {
      return `${label} is required`;
    }
  }

  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }

  const str = String(value).trim();

  if (validation.type === 'mobile' || question.templateKey === 'mobile') {
    if (!MOBILE_REGEX.test(str)) {
      return 'Enter a valid 10-digit mobile number';
    }
  }

  if (validation.type === 'email' || question.templateKey === 'email' || question.type === 'email') {
    if (!EMAIL_REGEX.test(str)) {
      return 'Enter a valid email address';
    }
  }

  if (validation.type === 'pan' || question.templateKey === 'pan') {
    if (!PAN_REGEX.test(str.toUpperCase())) {
      return 'Enter a valid PAN (e.g. ABCDE1234F)';
    }
  }

  if (validation.type === 'aadhaar' || question.templateKey === 'aadhaar') {
    if (!AADHAAR_REGEX.test(str.replace(/\s/g, ''))) {
      return 'Enter a valid 12-digit Aadhaar number';
    }
  }

  if (validation.type === 'pincode' || question.templateKey === 'pincode') {
    if (!PINCODE_REGEX.test(str)) {
      return 'Enter a valid 6-digit pincode';
    }
  }

  if (validation.numbersOnly && !/^[0-9]+$/.test(str.replace(/[,.\s₹]/g, ''))) {
    return 'Numbers only';
  }

  if (validation.exactLength && str.length !== validation.exactLength) {
    return `Must be exactly ${validation.exactLength} characters`;
  }

  if (validation.minLength && str.length < validation.minLength) {
    return `Minimum ${validation.minLength} characters required`;
  }

  return null;
}

export function getInputMode(question) {
  const v = question.validation?.type || question.templateKey;
  if (v === 'mobile' || v === 'pincode' || v === 'aadhaar' || question.templateKey === 'loanAmount' || question.templateKey === 'monthlyIncome' || question.templateKey === 'existingEmi' || question.templateKey === 'cibil') {
    return 'numeric';
  }
  if (v === 'email' || question.templateKey === 'email') return 'email';
  return 'text';
}
