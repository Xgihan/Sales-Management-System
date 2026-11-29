import './PageHeader.css';

const PageHeader = ({ title, subtitle, actions, children }) => {
  const actionContent = actions ?? children;

  return (
    <div className="page-header">
      <div className="page-header-text">
        {title && <h2 className="page-header-title">{title}</h2>}
        {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
      </div>

      {actionContent && (
        <div className="page-header-actions">
          {actionContent}
        </div>
      )}
    </div>
  );
};

export default PageHeader;
