import { useState } from 'react';
import { X } from 'lucide-react';
import { exportResponses } from '../utils/export';
import { useForms } from '../context/FormContext';
import './ExportModal.css';

export default function ExportModal({ form, onClose }) {
  const { getResponses, showToast } = useForms();
  const [format, setFormat] = useState('xlsx');
  const [dateFilter, setDateFilter] = useState('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const handleExport = () => {
    const responses = getResponses(form.id);
    const filterArg =
      dateFilter === 'custom'
        ? { filter: 'custom', from: customFrom, to: customTo }
        : dateFilter;

    const result = exportResponses(form, responses, format, filterArg);
    if (!result.ok) {
      showToast(result.message);
      return;
    }
    showToast(`Exported ${result.count || 0} response(s)`);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Export Responses</h2>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <label className="export-label">Format</label>
          <div className="export-format">
            <label className={`format-chip ${format === 'xlsx' ? 'active' : ''}`}>
              <input
                type="radio"
                name="format"
                checked={format === 'xlsx'}
                onChange={() => setFormat('xlsx')}
              />
              Excel (.xlsx)
            </label>
            <label className={`format-chip ${format === 'csv' ? 'active' : ''}`}>
              <input
                type="radio"
                name="format"
                checked={format === 'csv'}
                onChange={() => setFormat('csv')}
              />
              CSV
            </label>
          </div>

          <label className="export-label">Date filter</label>
          <select
            className="select"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="custom">Custom Date Range</option>
            <option value="all">All Time</option>
          </select>

          {dateFilter === 'custom' && (
            <div className="export-custom">
              <input
                type="date"
                className="input"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
              <span>to</span>
              <input
                type="date"
                className="input"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExport}>
            Export
          </button>
        </div>
      </div>
    </div>
  );
}
