import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@editor/App';
import '@editor/styles/index.css';

const rootElement = document.getElementById('pagemeister-app-root');

if (!rootElement) {
    throw new Error('PageMeister app root not found.');
}

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>
);