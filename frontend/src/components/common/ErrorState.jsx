import React from 'react';

export default function ErrorState({ message = 'An error occurred', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-3xl">⚠️</div>
      <div>
        <h3 className="text-lg font-semibold text-slate-800">Something went wrong</h3>
        <p className="text-slate-500 text-sm mt-1">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-primary">Try again</button>
      )}
    </div>
  );
}
