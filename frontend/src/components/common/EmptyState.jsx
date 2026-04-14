import React from 'react';

export default function EmptyState({ message = 'No data found', icon = '📭', action, actionLabel }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-3xl">{icon}</div>
      <div>
        <h3 className="text-lg font-semibold text-slate-800">Nothing here yet</h3>
        <p className="text-slate-500 text-sm mt-1">{message}</p>
      </div>
      {action && (
        <button onClick={action} className="btn-primary">{actionLabel || 'Add new'}</button>
      )}
    </div>
  );
}
