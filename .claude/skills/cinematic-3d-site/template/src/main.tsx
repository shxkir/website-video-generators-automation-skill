import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './styles/index.css';

const root = document.getElementById('root')!;
const tree = <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>;

/* The build prerenders every route, so there is markup to hydrate. The dev
   server's root holds only a comment, which `firstElementChild` ignores. */
if (root.firstElementChild) hydrateRoot(root, tree);
else createRoot(root).render(tree);
