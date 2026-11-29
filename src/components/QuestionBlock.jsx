import { useEffect, useRef, useState } from 'react';
import {
  AlignLeft,
  Calendar,
  CheckSquare,
  ChevronDown,
  CircleDot,
  Clock,
  Copy,
  GripVertical,
  Landmark,
  List,
  TextCursorInput,
  Trash2,
  Upload,
} from 'lucide-react';
import Toggle from './Toggle';
import { QUESTION_TYPES, BANKING_FIELDS } from '../data/templates';
import { applySuggestion, suggestFromTitle } from '../utils/fieldSuggest';
import './QuestionBlock.css';

const TYPE_ICONS = {
  short: TextCursorInput,
  paragraph: AlignLeft,
  multiple: CircleDot,
  checkboxes: CheckSquare,
  dropdown: List,
  file: Upload,
  date: Calendar,
  time: Clock,
};

function normalizeTypeChange(question, type) {
  const next = { ...question, type };
  if (type === 'multiple' || type === 'checkboxes' || type === 'dropdown') {
    next.options = question.options?.length ? question.options : ['Option 1'];
  }
  if (type === 'title') {
    next.required = false;
    next.conditions = null;
  }
  return next;
}

export default function QuestionBlock({
  question,
  selected,
  onSelect,
  onChange,
  onDuplicate,
  onDelete,
  dragHandleProps,
  allQuestions = [],
}) {
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const typeRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (typeRef.current && !typeRef.current.contains(e.target)) {
        setShowTypeMenu(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    if (!selected) setShowTypeMenu(false);
  }, [selected]);

  const typeLabel =
    QUESTION_TYPES.find((t) => t.type === question.type)?.label ||
    (question.type === 'title' ? 'Title and description' : 'Short Answer');

  const TypeIcon = TYPE_ICONS[question.type] || TextCursorInput;

  const isChoice =
    question.type === 'multiple' ||
    question.type === 'checkboxes' ||
    question.type === 'dropdown';

  const updateOption = (index, value) => {
    const options = [...(question.options || [])];
    options[index] = value;
    onChange({ options });
  };

  const addOption = () => {
    const options = [...(question.options || []), `Option ${(question.options?.length || 0) + 1}`];
    onChange({ options });
  };

  const removeOption = (index) => {
    const options = (question.options || []).filter((_, i) => i !== index);
    onChange({ options: options.length ? options : ['Option 1'] });
  };

  const applyBankingField = (field) => {
    onChange({
      title: field.title,
      type: field.type,
      required: field.required,
      validation: field.validation || {},
      options: field.options ? [...field.options] : question.options,
      templateKey: field.key,
      typeLocked: false,
      autoDetected: field.title,
    });
    setShowTypeMenu(false);
  };

  const handleTitleChange = (title) => {
    if (question.typeLocked) {
      onChange({ title });
      return;
    }
    const suggestion = suggestFromTitle(title);
    if (!suggestion) {
      onChange({ title, autoDetected: '' });
      return;
    }
    onChange({ title, ...applySuggestion(question, suggestion) });
  };

  const conditionableQuestions = allQuestions.filter(
    (q) =>
      q.id !== question.id &&
      (q.type === 'multiple' || q.type === 'dropdown' || q.type === 'checkboxes')
  );

  const depQuestion = conditionableQuestions.find(
    (q) => q.id === question.conditions?.questionId
  );

  return (
    <div
      className={`question-block ${selected ? 'selected' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <div className="question-accent" />
      <div
        className="question-drag"
        title="Drag to reorder"
        {...dragHandleProps}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={16} />
      </div>

      {question.type === 'title' ? (
        <div className="question-body">
          <input
            className="input-title"
            style={{ fontSize: 20 }}
            value={question.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Title"
          />
          <textarea
            className="input-desc"
            value={question.description || ''}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Description (optional)"
            rows={2}
          />
        </div>
      ) : (
        <div className="question-body">
          <div className="question-top-row">
            <input
              className="question-title-input"
              value={question.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Question"
            />
            {selected && (
              <div className="type-picker" ref={typeRef}>
                <button
                  type="button"
                  className={`type-btn ${showTypeMenu ? 'open' : ''}`}
                  onClick={() => setShowTypeMenu((v) => !v)}
                >
                  <TypeIcon size={16} strokeWidth={1.75} />
                  <span>{typeLabel}</span>
                  <ChevronDown size={15} />
                </button>
                {showTypeMenu && (
                  <div className="type-menu">
                    <div className="type-menu-col">
                      <div className="type-menu-section">Question type</div>
                      {QUESTION_TYPES.map((t) => {
                        const Icon = TYPE_ICONS[t.type] || TextCursorInput;
                        return (
                          <button
                            key={t.type}
                            type="button"
                            className={`type-item ${question.type === t.type ? 'active' : ''}`}
                            onClick={() => {
                              onChange({
                                ...normalizeTypeChange(question, t.type),
                                typeLocked: true,
                                autoDetected: '',
                              });
                              setShowTypeMenu(false);
                            }}
                          >
                            <Icon size={16} strokeWidth={1.75} />
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="type-menu-col banking">
                      <div className="type-menu-section banking-head">
                        <Landmark size={13} />
                        Banking fields
                      </div>
                      <div className="banking-scroll">
                        {BANKING_FIELDS.map((f) => (
                          <button
                            key={f.key}
                            type="button"
                            className="type-item"
                            onClick={() => applyBankingField(f)}
                          >
                            {f.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {selected && (
            <input
              className="input-underline question-desc-input"
              value={question.description || ''}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder="Description (optional)"
            />
          )}

          <div className="question-preview-input">
            {question.type === 'short' && <div className="fake-input">Short answer text</div>}
            {question.type === 'paragraph' && (
              <div className="fake-input tall">Long answer text</div>
            )}
            {question.type === 'date' && <div className="fake-input">Month, day, year</div>}
            {question.type === 'time' && <div className="fake-input">Time</div>}
            {question.type === 'file' && (
              <div className="fake-file">
                <Upload size={14} /> Add file (PDF, JPG, JPEG, PNG)
              </div>
            )}
            {isChoice && (
              <div className="options-editor">
                {(question.options || []).map((opt, i) => (
                  <div key={i} className="option-row">
                    <span className={`option-marker marker-${question.type}`}>
                      {question.type === 'multiple' && '○'}
                      {question.type === 'checkboxes' && '☐'}
                      {question.type === 'dropdown' && `${i + 1}.`}
                    </span>
                    {selected ? (
                      <input
                        className="option-input"
                        value={opt}
                        onChange={(e) => updateOption(i, e.target.value)}
                      />
                    ) : (
                      <span className="option-text">{opt}</span>
                    )}
                    {selected && (question.options?.length || 0) > 1 && (
                      <button
                        type="button"
                        className="btn-ghost option-remove"
                        onClick={() => removeOption(i)}
                        aria-label="Remove option"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                {selected && (
                  <div className="option-actions">
                    <button type="button" className="btn btn-text" onClick={addOption}>
                      + Add Option
                    </button>
                    {question.type !== 'dropdown' && (
                      <button
                        type="button"
                        className="btn btn-text"
                        onClick={() => onChange({ allowOther: !question.allowOther })}
                      >
                        {question.allowOther ? 'Remove "Other"' : 'Add "Other"'}
                      </button>
                    )}
                  </div>
                )}
                {question.allowOther && (
                  <div className="option-row">
                    <span className={`option-marker marker-${question.type}`}>
                      {question.type === 'checkboxes' ? '☐' : '○'}
                    </span>
                    <span className="option-text muted">Other...</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {selected && (
            <>
              <div className="question-footer">
                <button
                  type="button"
                  className="btn-ghost icon-btn"
                  onClick={onDuplicate}
                  title="Duplicate"
                >
                  <Copy size={17} />
                </button>
                <button
                  type="button"
                  className="btn-ghost icon-btn danger"
                  onClick={onDelete}
                  title="Delete"
                >
                  <Trash2 size={17} />
                </button>
                <div className="footer-divider" />
                <span className="required-label">Required</span>
                <Toggle
                  on={!!question.required}
                  onChange={(v) => onChange({ required: v })}
                  label="Required"
                />
              </div>

              {conditionableQuestions.length > 0 && (
                <div className="condition-box">
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={!!question.conditions}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const first = conditionableQuestions[0];
                          onChange({
                            conditions: {
                              questionId: first.id,
                              operator: 'equals',
                              value: first.options?.[0] || '',
                            },
                          });
                        } else {
                          onChange({ conditions: null });
                        }
                      }}
                    />
                    Show this question based on an answer
                  </label>
                  {question.conditions && (
                    <div className="condition-row">
                      <span>If</span>
                      <select
                        className="select"
                        value={question.conditions.questionId}
                        onChange={(e) => {
                          const q = conditionableQuestions.find((x) => x.id === e.target.value);
                          onChange({
                            conditions: {
                              ...question.conditions,
                              questionId: e.target.value,
                              value: q?.options?.[0] || '',
                            },
                          });
                        }}
                      >
                        {conditionableQuestions.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.title}
                          </option>
                        ))}
                      </select>
                      <select
                        className="select"
                        value={question.conditions.operator || 'equals'}
                        onChange={(e) =>
                          onChange({
                            conditions: { ...question.conditions, operator: e.target.value },
                          })
                        }
                      >
                        <option value="equals">equals</option>
                        <option value="notEquals">does not equal</option>
                        <option value="equalsAny">equals any of</option>
                      </select>
                      {question.conditions.operator === 'equalsAny' ? (
                        <input
                          className="input"
                          style={{ minWidth: 160 }}
                          placeholder="A|B|C"
                          value={
                            Array.isArray(question.conditions.value)
                              ? question.conditions.value.join('|')
                              : question.conditions.value || ''
                          }
                          onChange={(e) =>
                            onChange({
                              conditions: { ...question.conditions, value: e.target.value },
                            })
                          }
                        />
                      ) : (
                        <select
                          className="select"
                          value={question.conditions.value}
                          onChange={(e) =>
                            onChange({
                              conditions: { ...question.conditions, value: e.target.value },
                            })
                          }
                        >
                          {(depQuestion?.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
