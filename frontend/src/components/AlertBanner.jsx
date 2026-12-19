const AlertBanner = ({ message, type = 'danger', icon = null, style = {} }) => {
  if (!message) return null;

  const badgeClass = type === 'success' ? 'badge-success' : type === 'warning' ? 'badge-warning' : 'badge-danger';

  return (
    <div
      className={`badge ${badgeClass} animate-fade-in`}
      style={{
        width: '100%',
        padding: '0.8rem 1rem',
        marginBottom: '1.5rem',
        textTransform: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.4rem',
        textAlign: 'center',
        ...style
      }}
    >
      {icon}
      <span>{message}</span>
    </div>
  );
};

export default AlertBanner;
