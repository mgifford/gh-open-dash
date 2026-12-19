import React from 'react';

function MetricCard({ title, value, subtitle, icon, trend, info }) {
  return (
    <div className="metric-card">
      <div className="metric-card-header">
        {icon && <div className="metric-icon">{icon}</div>}
        <h3 className="metric-title">{title}</h3>
      </div>
      <div className="metric-value">{value}</div>
      {subtitle && <div className="metric-subtitle">{subtitle}</div>}
      {trend && (
        <div className={`metric-trend ${trend.direction}`}>
          {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '→'} {trend.text}
        </div>
      )}
      {info && (
        <details className="metric-details">
          <summary>
            What this means<span className="visually-hidden">: {title}</span>
          </summary>
          <div className="metric-details-content">
            <p>{info.what}</p>
            <dl className="metric-details-list">
              {info.how && (
                <div>
                  <dt>How it is counted</dt>
                  <dd>{info.how}</dd>
                </div>
              )}
              {info.why && (
                <div>
                  <dt>Why it is here</dt>
                  <dd>{info.why}</dd>
                </div>
              )}
              {info.scope && (
                <div>
                  <dt>Scope</dt>
                  <dd>{info.scope}</dd>
                </div>
              )}
            </dl>
            {info.link && (
              <a className="metric-details-link" href={info.link.href}>
                {info.link.label}
              </a>
            )}
          </div>
        </details>
      )}
    </div>
  );
}

export default MetricCard;
