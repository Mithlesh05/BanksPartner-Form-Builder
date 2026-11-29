import { generateId } from '../utils/id';

export const QUESTION_TYPES = [
  { type: 'short', label: 'Short Answer', group: 'basic' },
  { type: 'paragraph', label: 'Paragraph', group: 'basic' },
  { type: 'multiple', label: 'Multiple Choice', group: 'basic' },
  { type: 'checkboxes', label: 'Checkboxes', group: 'basic' },
  { type: 'dropdown', label: 'Dropdown', group: 'basic' },
  { type: 'file', label: 'File Upload', group: 'basic' },
  { type: 'date', label: 'Date', group: 'basic' },
  { type: 'time', label: 'Time', group: 'basic' },
];

export const BANKING_FIELDS = [
  { key: 'customerName', title: 'Customer Full Name', type: 'short', required: true },
  { key: 'mobile', title: 'Mobile Number', type: 'short', required: true, validation: { type: 'mobile', numbersOnly: true, exactLength: 10 } },
  { key: 'email', title: 'Email Address', type: 'short', required: true, validation: { type: 'email' } },
  { key: 'pan', title: 'PAN Number', type: 'short', required: true, validation: { type: 'pan' } },
  { key: 'aadhaar', title: 'Aadhaar Number', type: 'short', required: false, validation: { type: 'aadhaar', numbersOnly: true, exactLength: 12 } },
  { key: 'dob', title: 'Date of Birth', type: 'date', required: true },
  { key: 'address', title: 'Address', type: 'paragraph', required: true },
  { key: 'city', title: 'City', type: 'short', required: true },
  { key: 'state', title: 'State', type: 'dropdown', required: true, options: ['Andhra Pradesh', 'Delhi', 'Gujarat', 'Karnataka', 'Maharashtra', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other'] },
  { key: 'pincode', title: 'Pincode', type: 'short', required: true, validation: { type: 'pincode', numbersOnly: true, exactLength: 6 } },
  { key: 'loanType', title: 'Loan Type', type: 'dropdown', required: true, options: ['Personal Loan', 'Home Loan', 'Business Loan', 'Loan Against Property', 'Car Loan', 'Education Loan'] },
  { key: 'loanAmount', title: 'Loan Amount', type: 'short', required: true, validation: { numbersOnly: true } },
  { key: 'monthlyIncome', title: 'Monthly Income', type: 'short', required: true, validation: { numbersOnly: true } },
  { key: 'employmentType', title: 'Employment Type', type: 'multiple', required: true, options: ['Salaried', 'Self Employed', 'Business Owner'] },
  { key: 'companyName', title: 'Company Name', type: 'short', required: false },
  { key: 'businessName', title: 'Business Name', type: 'short', required: false },
  { key: 'existingEmi', title: 'Existing EMI', type: 'short', required: false, validation: { numbersOnly: true } },
  { key: 'cibil', title: 'CIBIL Score', type: 'short', required: false, validation: { numbersOnly: true } },
];

function q(partial) {
  return {
    id: generateId('q'),
    title: 'Untitled Question',
    description: '',
    type: 'short',
    required: false,
    options: ['Option 1'],
    allowOther: false,
    validation: {},
    conditions: null,
    ...partial,
  };
}

function fromBanking(key, overrides = {}) {
  const field = BANKING_FIELDS.find((f) => f.key === key);
  if (!field) return q(overrides);
  return q({
    title: field.title,
    type: field.type,
    required: field.required,
    validation: field.validation || {},
    options: field.options ? [...field.options] : ['Option 1'],
    templateKey: field.key,
    ...overrides,
  });
}

export function createBlankForm(overrides = {}) {
  return {
    id: generateId('form'),
    title: 'Untitled Form',
    description: '',
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    logo: '/logo.jpg',
    sections: [
      {
        id: generateId('sec'),
        title: 'Untitled Section',
        description: '',
        questions: [
          q({ title: 'Untitled Question', type: 'short' }),
        ],
      },
    ],
    settings: defaultSettings(),
    ...overrides,
  };
}

export function defaultSettings() {
  return {
    confirmationMessage: 'Thank you. Your response has been recorded successfully.',
    showProgressBar: true,
    shuffleQuestions: false,
    allowAnotherResponse: true,
    isOpen: true,
    startDate: '',
    endDate: '',
    maxResponses: '',
    restrictAccess: false,
    accessCode: '',
    allowMultipleResponses: true,
    showLeadInsight: true,
    requireConsent: false,
    consentText:
      'I confirm that the information provided is true and I authorize contact regarding this loan enquiry.',
    warnDuplicateMobile: true,
    theme: {
      preset: 'partner',
      primary: '#123B68',
      accent: '#D71920',
      background: '#F4F6F9',
      header: 'gradient',
      font: 'sans',
      headerImage: '',
    },
    delivery: {
      whatsapp: false,
      email: false,
      excel: true,
      whatsappNumber: '',
      emailRecipients: [],
    },
  };
}

export const FORM_TEMPLATES = [
  {
    id: 'blank',
    title: 'Blank Form',
    description: 'Start from scratch',
    icon: 'plus',
    create: () => createBlankForm({ title: 'Untitled Form', description: '' }),
  },
  {
    id: 'loan-lead',
    title: 'Loan Lead Form',
    description: 'Capture basic loan leads',
    icon: 'file',
    create: () =>
      createBlankForm({
        title: 'Loan Lead Form',
        description: 'Please enter the customer\'s correct information.',
        sections: [
          {
            id: generateId('sec'),
            title: 'Lead Details',
            description: '',
            questions: [
              fromBanking('customerName'),
              fromBanking('mobile'),
              fromBanking('email'),
              fromBanking('loanType'),
              fromBanking('loanAmount'),
              fromBanking('city'),
            ],
          },
        ],
      }),
  },
  {
    id: 'personal-loan',
    title: 'Personal Loan Form',
    description: 'Personal loan application',
    icon: 'file',
    create: () =>
      createBlankForm({
        title: 'Personal Loan Lead Form',
        description: 'Please enter the customer\'s correct information.',
        sections: [
          {
            id: generateId('sec'),
            title: 'Personal Information',
            description: '',
            questions: [
              fromBanking('customerName'),
              fromBanking('mobile'),
              fromBanking('email'),
              fromBanking('pan'),
              fromBanking('dob'),
              fromBanking('address'),
              fromBanking('city'),
              fromBanking('state'),
              fromBanking('pincode'),
            ],
          },
          {
            id: generateId('sec'),
            title: 'Loan Details',
            description: '',
            questions: [
              fromBanking('loanAmount'),
              fromBanking('existingEmi'),
              fromBanking('cibil'),
            ],
          },
          {
            id: generateId('sec'),
            title: 'Employment Information',
            description: '',
            questions: [
              fromBanking('employmentType', {
                conditions: null,
              }),
              fromBanking('companyName', {
                conditions: {
                  questionId: null, // set after create
                  operator: 'equals',
                  value: 'Salaried',
                },
              }),
              fromBanking('monthlyIncome'),
              fromBanking('businessName', {
                conditions: {
                  questionId: null,
                  operator: 'equals',
                  value: 'Self Employed',
                },
              }),
            ],
          },
          {
            id: generateId('sec'),
            title: 'Document Upload',
            description: '',
            questions: [
              q({ title: 'Salary Slip / ITR', type: 'file', required: false }),
              q({ title: 'PAN Card Upload', type: 'file', required: false }),
              q({ title: 'Aadhaar Upload', type: 'file', required: false }),
            ],
          },
        ],
      }),
  },
  {
    id: 'home-loan',
    title: 'Home Loan Form',
    description: 'Home loan enquiry',
    icon: 'file',
    create: () =>
      createBlankForm({
        title: 'Home Loan Form',
        description: 'Share property and applicant details.',
        sections: [
          {
            id: generateId('sec'),
            title: 'Applicant Details',
            description: '',
            questions: [
              fromBanking('customerName'),
              fromBanking('mobile'),
              fromBanking('email'),
              fromBanking('pan'),
              fromBanking('monthlyIncome'),
              fromBanking('employmentType'),
              fromBanking('loanAmount', { title: 'Required Loan Amount' }),
              q({
                title: 'Property City',
                type: 'short',
                required: true,
              }),
              q({
                title: 'Property Type',
                type: 'multiple',
                required: true,
                options: ['Ready to Move', 'Under Construction', 'Plot'],
              }),
            ],
          },
        ],
      }),
  },
  {
    id: 'business-loan',
    title: 'Business Loan Form',
    description: 'Business loan leads',
    icon: 'file',
    create: () =>
      createBlankForm({
        title: 'Business Loan Form',
        description: 'Enter business and loan requirements.',
        sections: [
          {
            id: generateId('sec'),
            title: 'Business Details',
            description: '',
            questions: [
              fromBanking('customerName', { title: 'Owner / Applicant Name' }),
              fromBanking('mobile'),
              fromBanking('email'),
              fromBanking('businessName', { required: true }),
              fromBanking('pan', { title: 'Business / Personal PAN' }),
              fromBanking('loanAmount'),
              fromBanking('monthlyIncome', { title: 'Monthly Turnover' }),
              fromBanking('city'),
              q({ title: 'Years in Business', type: 'short', required: false }),
            ],
          },
        ],
      }),
  },
  {
    id: 'document-collection',
    title: 'Document Collection Form',
    description: 'Collect KYC documents',
    icon: 'file',
    create: () =>
      createBlankForm({
        title: 'Document Collection Form',
        description: 'Please upload clear photos or PDFs of the required documents.',
        sections: [
          {
            id: generateId('sec'),
            title: 'Documents',
            description: '',
            questions: [
              fromBanking('customerName'),
              fromBanking('mobile'),
              q({ title: 'PAN Card', type: 'file', required: true }),
              q({ title: 'Aadhaar Card', type: 'file', required: true }),
              q({ title: 'Address Proof', type: 'file', required: false }),
              q({ title: 'Income Proof', type: 'file', required: false }),
              q({ title: 'Bank Statement', type: 'file', required: false }),
            ],
          },
        ],
      }),
  },
  {
    id: 'partner-registration',
    title: 'Partner Registration Form',
    description: 'Onboard DSA / referral partners',
    icon: 'file',
    create: () =>
      createBlankForm({
        title: 'Partner Registration Form',
        description: 'Register as a Banking, Loan, DSA, or Referral Partner.',
        sections: [
          {
            id: generateId('sec'),
            title: 'Partner Details',
            description: '',
            questions: [
              q({ title: 'Partner / Firm Name', type: 'short', required: true }),
              fromBanking('customerName', { title: 'Contact Person Name' }),
              fromBanking('mobile'),
              fromBanking('email'),
              fromBanking('city'),
              fromBanking('state'),
              q({
                title: 'Partner Type',
                type: 'multiple',
                required: true,
                options: ['DSA', 'Referral Partner', 'Banking Partner', 'Loan Partner'],
              }),
              q({ title: 'GST Number (if any)', type: 'short', required: false }),
              q({ title: 'Experience in Lending (Years)', type: 'short', required: false }),
            ],
          },
        ],
      }),
  },
];

/** Wire conditional questionIds for personal loan template after creation */
export function finalizeTemplate(form, templateId) {
  if (templateId !== 'personal-loan') return form;

  const employmentSection = form.sections.find((s) => s.title === 'Employment Information');
  if (!employmentSection) return form;

  const employmentQ = employmentSection.questions.find((q) => q.templateKey === 'employmentType');
  if (!employmentQ) return form;

  employmentSection.questions = employmentSection.questions.map((question) => {
    if (question.templateKey === 'companyName') {
      return {
        ...question,
        conditions: { questionId: employmentQ.id, operator: 'equals', value: 'Salaried' },
      };
    }
    if (question.templateKey === 'businessName') {
      return {
        ...question,
        conditions: {
          questionId: employmentQ.id,
          operator: 'equalsAny',
          value: 'Self Employed|Business Owner',
        },
      };
    }
    return question;
  });

  return form;
}

export function createQuestion(type = 'short') {
  const base = q({ type });
  if (type === 'multiple' || type === 'checkboxes' || type === 'dropdown') {
    base.options = ['Option 1'];
  }
  if (type === 'title') {
    base.title = 'Untitled Title';
    base.description = 'Description (optional)';
  }
  return base;
}

export function createBankingQuestion(key) {
  return fromBanking(key);
}

export function createSection() {
  return {
    id: generateId('sec'),
    title: 'Untitled Section',
    description: '',
    questions: [createQuestion('short')],
  };
}

export function getAllQuestions(form) {
  return (form?.sections || []).flatMap((s) => s.questions || []);
}
