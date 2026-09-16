import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'slate' | 'amber';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = 'blue',
  size = 'md',
  dot = false,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center font-medium rounded-full';

  const variants = {
    blue: 'bg-blue-50 text-blue-700 border border-blue-200/60',
    green: 'bg-emerald-50 text-emerald-700 border border-emerald-200/60',
    yellow: 'bg-amber-50 text-amber-800 border border-amber-200/60',
    amber: 'bg-amber-100 text-amber-900 border border-amber-300',
    red: 'bg-rose-50 text-rose-700 border border-rose-200/60',
    purple: 'bg-indigo-50 text-indigo-700 border border-indigo-200/60',
    slate: 'bg-slate-100 text-slate-700 border border-slate-200',
  };

  const dotColors = {
    blue: 'bg-blue-500',
    green: 'bg-emerald-500',
    yellow: 'bg-amber-500',
    amber: 'bg-amber-500',
    red: 'bg-rose-500',
    purple: 'bg-indigo-500',
    slate: 'bg-slate-400',
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-1.5',
  };

  return (
    <span
      className={twMerge(clsx(baseStyles, variants[variant], sizes[size], className))}
      {...props}
    >
      {dot && (
        <span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', dotColors[variant])} />
      )}
      <span>{children}</span>
    </span>
  );
};
