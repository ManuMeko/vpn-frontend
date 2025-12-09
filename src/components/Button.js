// src/components/Button.js
import React from 'react';
import { FiLoader } from 'react-icons/fi';

function Button({
  children,
  variant = 'primary', // primary | secondary | ghost | danger
  size = 'md',          // sm | md
  fullWidth = true,
  loading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) {
  const classes = [
    'btn-base',               // Estilos base premium del botón
    `btn-${variant}`,         // Variant styling
    `btn-size-${size}`,       // Tamaños
    fullWidth ? 'btn-full' : '',
    loading ? 'btn-loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const isDisabled = disabled || loading;

  return (
    <button
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      aria-disabled={isDisabled || undefined}
      {...props}
    >
      {/* Spinner si loading */}
      {loading && <FiLoader className="btn-spinner" />}

      {/* Icono izquierdo */}
      {!loading && leftIcon && (
        <span className="btn-icon-left">
          {leftIcon}
        </span>
      )}

      {/* Texto */}
      <span className="btn-label">
        {children}
      </span>

      {/* Icono derecho */}
      {!loading && rightIcon && (
        <span className="btn-icon-right">
          {rightIcon}
        </span>
      )}
    </button>
  );
}

export default Button;
