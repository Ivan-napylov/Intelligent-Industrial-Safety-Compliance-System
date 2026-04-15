import React from 'react';
import { IconInbox } from '../Icons';

export default function EmptyState({ message = 'No data found', action, actionLabel }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center">
        <IconInbox className="w-7 h-7 text-slate-400" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-700">Nothing to show</h3>
        <p className="text-slate-400 text-sm mt-1">{message}</p>
      </div>
      {action && (
        <button onClick={action} className="btn-primary">{actionLabel || 'Add new'}</button>
      )}
    </div>
  );
}
