// src/components/Badge.js
import React from 'react';

function Badge({ children, variant = 'neutral', className = '', ...props }) {
  const classes = [
    'badge-pill',
    `badge-pill-${variant}`,
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} {...props}>
      {children}
    </span>
  );
}

export default Badge;
