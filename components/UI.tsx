import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

// A playful card container with hard shadow and border
export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: string }> = ({ children, className = "", title }) => (
  <div className={`bg-white dark:bg-slate-800 border-2 border-cartoon-dark dark:border-slate-600 rounded-2xl shadow-pop dark:shadow-pop-dark p-4 mb-4 transition-colors duration-300 ${className}`}>
    {title && <h3 className="text-lg font-bold text-cartoon-dark dark:text-white mb-3 border-b-2 border-dashed border-gray-200 dark:border-slate-700 pb-2">{title}</h3>}
    {children}
  </div>
);

// A primary action button
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'danger' | 'ghost' }> = ({ 
  children, 
  variant = 'primary', 
  className = "", 
  ...props 
}) => {
  const baseStyle = "font-bold py-3 px-6 rounded-xl border-2 border-cartoon-dark dark:border-slate-600 shadow-pop active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none";
  
  let colorStyle = "bg-cartoon-primary text-cartoon-dark"; // primary
  if (variant === 'secondary') colorStyle = "bg-cartoon-secondary text-white";
  if (variant === 'accent') colorStyle = "bg-cartoon-accent text-white";
  if (variant === 'outline') colorStyle = "bg-white dark:bg-slate-800 text-cartoon-dark dark:text-white";
  if (variant === 'danger') colorStyle = "bg-rose-100 dark:bg-rose-900/30 text-rose-600 border-rose-600";
  if (variant === 'ghost') colorStyle = "bg-transparent border-0 shadow-none hover:bg-gray-100 dark:hover:bg-slate-700 text-cartoon-dark dark:text-white px-2 py-1";

  return (
    <button className={`${baseStyle} ${colorStyle} ${className}`} {...props}>
      {children}
    </button>
  );
};

// Styled Input
export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label?: string, rightElement?: React.ReactNode }> = ({ label, className = "", rightElement, ...props }) => (
  <div className="mb-3 w-full">
    {label && <label className="block text-sm font-bold text-cartoon-dark dark:text-slate-200 mb-1 ml-1">{label}</label>}
    <div className="relative">
      <input 
        className={`w-full bg-slate-50 dark:bg-slate-700 border-2 border-cartoon-dark dark:border-slate-600 rounded-xl px-4 py-2.5 font-bold text-cartoon-dark dark:text-white focus:outline-none focus:ring-2 focus:ring-cartoon-primary/50 shadow-sm transition-all ${className}`}
        {...props} 
      />
      {rightElement && (
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
          {rightElement}
        </div>
      )}
    </div>
  </div>
);

// Custom Styled Select (Replaces Native)
export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string, containerClassName?: string, placeholder?: string, emptyText?: string }> = ({ 
  label, children, value, onChange, className = "", containerClassName = "", placeholder = "Select...", emptyText = "No options", ...props 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse children options
  const options = React.Children.toArray(children).map((child: any) => {
    if (child.type === 'option') {
      return {
        value: child.props.value,
        label: child.props.children
      };
    }
    return null;
  }).filter(Boolean) as { value: string | number, label: React.ReactNode }[];

  const selected = options.find(o => String(o.value) === String(value));

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelect = (val: string | number) => {
    setIsOpen(false);
    if (onChange) {
      // Mock a change event for compatibility
      const syntheticEvent = {
        target: { value: val, name: props.name },
        currentTarget: { value: val, name: props.name },
        preventDefault: () => {},
        stopPropagation: () => {}
      } as unknown as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
  };

  return (
    <div className={`mb-3 w-full ${containerClassName}`} ref={containerRef}>
      {label && <label className="block text-sm font-bold text-cartoon-dark dark:text-slate-200 mb-1 ml-1">{label}</label>}
      <div className="relative">
        <button
          type="button"
          onClick={() => !props.disabled && setIsOpen(!isOpen)}
          className={`w-full bg-white dark:bg-slate-700 border-2 border-cartoon-dark dark:border-slate-600 rounded-xl pl-4 pr-10 py-2.5 font-bold text-cartoon-dark dark:text-white text-left focus:outline-none focus:ring-2 focus:ring-cartoon-primary/50 shadow-pop-sm transition-all active:translate-y-[1px] active:shadow-none flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        >
          <span className="truncate block w-full">{selected ? selected.label : placeholder}</span>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-cartoon-dark dark:text-white">
             <ChevronDown size={20} strokeWidth={3} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-700 border-2 border-cartoon-dark dark:border-slate-600 rounded-xl shadow-pop z-50 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-100 flex flex-col">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelect(opt.value)}
                className={`px-4 py-3 text-left font-bold text-sm flex justify-between items-center transition-colors hover:bg-cartoon-bg dark:hover:bg-slate-600 border-b border-gray-100 dark:border-slate-600 last:border-0 ${String(value) === String(opt.value) ? 'bg-cartoon-primary/10 dark:bg-cartoon-primary/20 text-cartoon-primary' : 'text-gray-600 dark:text-gray-300'}`}
              >
                <span className="truncate">{opt.label}</span>
                {String(value) === String(opt.value) && <Check size={16} strokeWidth={3}/>}
              </button>
            ))}
            {options.length === 0 && (
              <div className="px-4 py-3 text-sm text-gray-400 font-bold text-center">{emptyText}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Toggle Switch
export const Switch: React.FC<{ checked: boolean; onChange: (checked: boolean) => void; label?: string }> = ({ checked, onChange, label }) => (
  <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => onChange(!checked)}>
    <div className={`w-12 h-6 rounded-full border-2 border-cartoon-dark dark:border-slate-500 relative transition-colors ${checked ? 'bg-cartoon-primary' : 'bg-gray-200 dark:bg-slate-600'}`}>
      <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full border border-gray-300 dark:border-slate-400 shadow-sm transition-transform ${checked ? 'translate-x-6' : 'translate-x-0'}`}></div>
    </div>
    {label && <span className="text-sm font-bold text-cartoon-dark dark:text-slate-200">{label}</span>}
  </div>
);

export const Badge: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = "bg-gray-200" }) => (
  <span className={`${color} text-cartoon-dark text-xs font-bold px-2 py-1 rounded-lg border border-cartoon-dark`}>
    {children}
  </span>
);

export const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title?: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-800 rounded-3xl border-2 border-cartoon-dark dark:border-slate-600 shadow-pop dark:shadow-pop-dark w-full max-w-sm max-h-[90vh] overflow-y-auto p-6 relative animate-in zoom-in-95 duration-200">
        <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        {title && <h3 className="text-xl font-black text-cartoon-dark dark:text-white mb-4">{title}</h3>}
        {children}
      </div>
    </div>
  );
};