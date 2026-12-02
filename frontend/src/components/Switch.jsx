import React from 'react';

/**
 * Accessible Switch primitive modeled after shadcn/ui Base Switch
 * using data-slot, data-checked, and data-unchecked attributes.
 */
export default function Switch({
  checked = false,
  onCheckedChange,
  disabled = false,
  className = '',
  size = 'default',
  id,
  'aria-label': ariaLabel,
  title,
}) {
  const stateAttr = checked ? { 'data-checked': '' } : { 'data-unchecked': '' };

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      data-slot="switch"
      data-size={size}
      {...stateAttr}
      onClick={() => {
        if (!disabled && onCheckedChange) {
          onCheckedChange(!checked);
        }
      }}
      className={`ui-switch ${className}`.trim()}
    >
      <span
        data-slot="switch-thumb"
        {...stateAttr}
        className="ui-switch-thumb"
      />
    </button>
  );
}
