import React, { createContext, useContext } from 'react';
import { useWebSocket as useWebSocketHook } from '../hooks/useWebSocket';

const WebSocketContext = createContext({ isConnected: false, lastViolation: null });

export function WebSocketProvider({ children }) {
  const ws = useWebSocketHook();
  return (
    <WebSocketContext.Provider value={ws}>
      {children}
    </WebSocketContext.Provider>
  );
}

export const useWebSocketContext = () => useContext(WebSocketContext);
