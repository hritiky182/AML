import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AegisProvider } from '@/store/AegisContext';
import { ToastProvider } from '@/components/ui/Toast';
import { AppRouter } from './router';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AegisProvider>
          <AppRouter />
        </AegisProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
