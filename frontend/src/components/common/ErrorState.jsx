import React from 'react';
import { IconAlert } from '../Icons';

export default function ErrorState({ message = 'An error occurred', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
      <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center">
        <IconAlert className="w-7 h-7 text-red-500" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-700">Something went wrong</h3>
        <p className="text-slate-400 text-sm mt-1">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary">Try again</button>
      )}
    </div>
  );
}
