import { isValidElement } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import './StatCard.css';

/**
 * @component StatCard
 * Renders a labeled KPI with an optional icon and trend; used by DashboardPage.
 * The icon may be a component or React element, and trend may be a number or
 * an object containing value, direction, and label.
 */
const StatCard = ({ icon: IconProp, value, label, trend, color = 'primary' }) => {
  // Supports both icon components and pre-rendered React elements.
  const renderIcon = () => {
    if (!IconProp) return null;
    if (isValidElement(IconProp)) return IconProp;
    const IconComponent = IconProp;
    return <IconComponent size={22} strokeWidth={2} />;
  };

  // Normalize supported trend inputs into the values displayed by the card.
  const getTrendInfo = () => {
    if (trend === undefined || trend === null) return null;

    if (typeof trend === 'number') {
      const isPositive = trend >= 0;
      return {
        isPositive,
        displayValue: `${Math.abs(trend)}%`,
        label: '',
      };
    }

    if (typeof trend === 'object') {
      const numericValue = Number(trend.value ?? 0);
      const isPositive = trend.direction
        ? trend.direction === 'up'
        : numericValue >= 0;
      return {
        isPositive,
        displayValue: `${Math.abs(numericValue)}%`,
        label: trend.label || '',
      };
    }

    return null;
  };

  const trendInfo = getTrendInfo();

  return (
    <div className="stat-card">
      <div className="stat-card-body">
        <div className="stat-card-content">
          <span className="stat-card-label">{label}</span>
          <div className="stat-card-value">{value}</div>

          {trendInfo && (
            <div
              className={`stat-card-trend ${
                trendInfo.isPositive ? 'stat-card-trend--up' : 'stat-card-trend--down'
              }`}
            >
              {trendInfo.isPositive ? (
                <TrendingUp size={15} strokeWidth={2.2} />
              ) : (
                <TrendingDown size={15} strokeWidth={2.2} />
              )}
              <span>{trendInfo.displayValue}</span>
              {trendInfo.label && (
                <span className="stat-card-trend-label">{trendInfo.label}</span>
              )}
            </div>
          )}
        </div>

        {IconProp && (
          <div className={`stat-card-icon stat-card-icon--${color}`}>
            {renderIcon()}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
