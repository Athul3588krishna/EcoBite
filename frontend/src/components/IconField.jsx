const IconField = ({ label, icon: Icon, as = 'input', textareaTop = false, style = {}, ...props }) => {
  const Tag = as;
  const iconStyle = {
    position: 'absolute',
    left: '1rem',
    top: textareaTop ? '12px' : '50%',
    transform: textareaTop ? 'none' : 'translateY(-50%)',
    color: 'var(--text-muted)'
  };

  return (
    <div className="form-group">
      {label && <label className="form-label">{label}</label>}
      <div style={{ position: 'relative' }}>
        {Icon && <Icon size={16} style={iconStyle} />}
        <Tag
          className="form-control"
          style={{
            paddingLeft: Icon ? '2.5rem' : undefined,
            resize: as === 'textarea' ? 'none' : undefined,
            ...style
          }}
          {...props}
        />
      </div>
    </div>
  );
};

export default IconField;
