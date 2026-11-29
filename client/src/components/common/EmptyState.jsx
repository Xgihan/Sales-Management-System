import { isValidElement } from 'react';
import { Button } from '@mui/material';
import { Inbox as InboxIcon } from 'lucide-react';
import './EmptyState.css';

const EmptyState = ({
  icon: IconProp = InboxIcon,
  title = 'No data found',
  description = 'There are no items to display at the moment.',
  action,
  actionLabel,
  onAction,
}) => {
  const renderIcon = () => {
    if (!IconProp) return <InboxIcon size={32} strokeWidth={1.6} />;
    if (isValidElement(IconProp)) return IconProp;
    const IconComponent = IconProp;
    return <IconComponent size={32} strokeWidth={1.6} />;
  };

  return (
    <div className="empty-state">
      <div className="empty-state-icon">{renderIcon()}</div>
      {title && <h3 className="empty-state-title">{title}</h3>}
      {description && <p className="empty-state-description">{description}</p>}

      {action ? (
        <div className="empty-state-action">{action}</div>
      ) : (
        actionLabel &&
        onAction && (
          <div className="empty-state-action">
            <Button variant="contained" color="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          </div>
        )
      )}
    </div>
  );
};

export default EmptyState;
