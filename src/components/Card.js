// src/components/Card.js
import React from 'react';

function Card({
  title,
  subtitle,
  icon,
  children,
  footer,
  className = '',
  ...props
}) {
  return (
    <div className={`card card-elevated ${className}`} {...props}>
      {(title || subtitle || icon) && (
        <div className="card-header">
          <div className="card-title-group">
            {icon && <div className="card-icon">{icon}</div>}
            <div>
              {title && <h2 className="card-title">{title}</h2>}
              {subtitle && (
                <p className="card-subtitle">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="card-body">{children}</div>

      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
}

export default Card;
