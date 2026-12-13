import ApplicationCard from './ApplicationCard.jsx';

export default function ApplicationList({ applications, filtered, ...actions }) {
  if (applications.length === 0) {
    return (
      <p className="empty">
        {filtered ? 'No applications match your filters.' : 'No applications yet. Add your first one.'}
      </p>
    );
  }

  return (
    <ul className="list">
      {applications.map((app) => (
        <ApplicationCard key={app._id} application={app} {...actions} />
      ))}
    </ul>
  );
}
