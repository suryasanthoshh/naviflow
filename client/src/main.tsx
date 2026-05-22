import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import App from './App';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          className: '!rounded-2xl !border !border-sage-300/40 !bg-white !text-forest-900 !shadow-lift',
          duration: 3000,
        }}
        closeButton
        richColors={false}
      />
    </BrowserRouter>
  </React.StrictMode>,
);
