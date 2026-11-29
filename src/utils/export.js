import * as XLSX from 'xlsx';

function pick(response, ...keys) {
  for (const key of keys) {
    const value = response?.[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return '';
}

function cellValue(value) {
  if (value === undefined || value === null || value === '') return '';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') {
    if (value.name) return value.name;
    if (value.url) return value.url;
    return JSON.stringify(value);
  }
  return value;
}

function filterByDate(responses, filter) {
  if (!filter || filter === 'all') return responses;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const kind = typeof filter === 'object' ? filter.filter || 'custom' : filter;

  return responses.filter((r) => {
    const raw = pick(r, 'submittedAt', 'submittedAt', 'createdAt');
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return true;
    if (kind === 'today') return d >= startOfToday;
    if (kind === '7days' || kind === '7days') {
      const start = new Date(startOfToday);
      start.setDate(start.getDate() - 7);
      return d >= start;
    }
    if (kind === '30days' || kind === '30days') {
      const start = new Date(startOfToday);
      start.setDate(start.getDate() - 30);
      return d >= start;
    }
    if (kind === 'custom') {
      const fromVal = typeof filter === 'object' ? filter.from : '';
      const toVal = typeof filter === 'object' ? filter.to : '';
      if (!fromVal || !toVal) return true;
      const from = new Date(fromVal);
      const to = new Date(toVal);
      to.setHours(23, 59, 59, 999);
      return d >= from && d <= to;
    }
    return true;
  });
}

function getAnswerMap(response) {
  return response?.answers || response?.answers || {};
}

export function buildSheetData(form, responses) {
  const questions = (form.sections || [])
    .flatMap((s) => s.questions || [])
    .filter((q) => q.type !== 'title' && q.type !== 'image');

  const used = new Set();
  const columns = [
    { key: '_sid', label: 'Submission ID' },
    { key: '_at', label: 'Submitted At' },
    { key: '_ver', label: 'Form Version' },
    { key: '_pid', label: 'Partner ID' },
    { key: '_pname', label: 'Partner Name' },
    { key: '_score', label: 'Lead Score' },
    { key: '_band', label: 'Lead Band' },
  ];

  questions.forEach((q) => {
    let label = q.title || 'Untitled';
    if (used.has(label)) label = `${label} (${String(q.id).slice(-4)})`;
    used.add(label);
    columns.push({ key: q.id, label });
  });

  const header = columns.map((c) => c.label);
  const body = responses.map((r) => {
    const answers = getAnswerMap(r);
    const insight = r.leadInsight || r.leadInsight || {};
    return columns.map((col) => {
      if (col.key === '_sid') return pick(r, 'submissionId', 'submissionId', 'id');
      if (col.key === '_at') {
        const at = pick(r, 'submittedAt', 'submittedAt');
        return at ? new Date(at).toLocaleString('en-IN') : '';
      }
      if (col.key === '_ver') return pick(r, 'formVersion', 'formVersion', 'version');
      if (col.key === '_pid') return pick(r, 'partnerId', 'partnerId');
      if (col.key === '_pname') return pick(r, 'partnerName', 'partnerName');
      if (col.key === '_score') return insight.score ?? '';
      if (col.key === '_band') return insight.band || insight.band || '';
      return cellValue(answers[col.key]);
    });
  });

  return { header, body, columns };
}

function downloadWorkbook(workbook, filename) {
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function suggestedExcelName(form) {
  return fileName(form, 'xlsx');
}

export function createWorkbookBuffer(form, responses) {
  const { header, body, columns } = buildSheetData(form, responses || []);
  const sheet = XLSX.utils.aoa_to_sheet([header, ...body]);
  sheet['!cols'] = columns.map((col) => ({
    wch: Math.min(36, Math.max(14, col.label.length + 2)),
  }));
  if (header.length) {
    sheet['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: Math.max(body.length, 0), c: header.length - 1 },
      }),
    };
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Responses');
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
}

function fileName(form, ext) {
  const stamp = new Date().toISOString().slice(0, 10);
  const safe = (form.title || 'form').replace(/[^\w\s-]/g, '').trim().slice(0, 40) || 'form';
  return `${safe}-responses-${stamp}.${ext}`;
}

/** One-click Excel download for a form's responses. */
export function downloadResponsesExcel(form, responses, dateFilter = 'all') {
  const filtered = filterByDate(responses || [], dateFilter);
  const { header, body, columns } = buildSheetData(form, filtered);
  const sheet = XLSX.utils.aoa_to_sheet([header, ...body]);
  sheet['!cols'] = columns.map((col) => ({
    wch: Math.min(36, Math.max(14, col.label.length + 2)),
  }));
  if (header.length) {
    sheet['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: Math.max(body.length, 0), c: header.length - 1 },
      }),
    };
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Responses');
  downloadWorkbook(workbook, fileName(form, 'xlsx'));
  return { ok: true, count: body.length };
}

export function exportResponses(form, responses, format = 'xlsx', dateFilter = 'all') {
  const filtered = filterByDate(responses || [], dateFilter);
  const { header, body } = buildSheetData(form, filtered);

  if (body.length === 0 && format !== 'xlsx') {
    return { ok: false, message: 'No responses to export for the selected period.' };
  }

  if (format === 'csv') {
    if (body.length === 0) {
      return { ok: false, message: 'No responses to export for the selected period.' };
    }
    const csvLines = [
      header.map(escapeCsv).join(','),
      ...body.map((row) => row.map((cell) => escapeCsv(cell ?? '')).join(',')),
    ];
    const blob = new Blob([`\uFEFF${csvLines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(form, 'csv');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { ok: true, count: body.length };
  }

  return downloadResponsesExcel(form, responses, dateFilter);
}

function escapeCsv(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}
