// src/components/Select.js
import React from 'react';

/**
 * Select genérico para mantener un estilo consistente.
 * Ahora mismo es un wrapper fino sobre <select>, de forma que
 * no rompe nada y se puede ir usando poco a poco en los formularios.
 */
function Select({ children, className = '', ...props }) {
  const classes = ['select', className].filter(Boolean).join(' ');

  return (
    <select className={classes} {...props}>
      {children}
    </select>
  );
}

export default Select;
