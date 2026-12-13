import { STATUSES } from '../constants.js';

const DAY = 24 * 60 * 60 * 1000;

// Dates are stored as UTC midnight, so format in UTC to avoid shifting a day.
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** True when an open application has a deadline today or within 3 days. */
function isDueSoon({ deadline, status }) {
  if (!deadline || status === 'Offer' || status === 'Rejected') return false;
  const today = Date.parse(new Date().toLocaleDateString('en-CA'));
  const daysLeft = (Date.parse(deadline) - today) / DAY;
  return daysLeft >= 0 && daysLeft <= 3;
}

export default function ApplicationCard({ application, onEdit, onDelete, onStatusChange }) {
  const { company, role, status, appliedOn, deadline, link, notes } = application;

  return (
    <li className={`card item ${status.toLowerCase()}`}>
      <div className="item-head">
        <div>
          <h3>{company}</h3>
          <p>{role}</p>
        </div>
        <select
          aria-label={`Status for ${company}`}
          value={status}
          onChange={(e) => onStatusChange(application, e.target.value)}
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <p className="muted">
        {appliedOn && <>Applied {formatDate(appliedOn)}</>}
        {deadline && <> · Deadline {formatDate(deadline)}</>}
        {isDueSoon(application) && <span className="badge">Due soon</span>}
      </p>
      {notes && <p className="notes">{notes}</p>}

      <div className="item-actions">
        {link && (
          <a href={link} target="_blank" rel="noreferrer">
            Job post
          </a>
        )}
        <button onClick={() => onEdit(application)}>Edit</button>
        <button className="danger" onClick={() => onDelete(application)}>
          Delete
        </button>
      </div>
    </li>
  );
}
