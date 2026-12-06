import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { guardianRouter } from './app/guardianRoutes';
import { AppToaster } from './common/components/layout/AppToaster';
import './common/styles/index.css';

const root: HTMLElement | null = document.getElementById('root');
if (root === null) {
  throw new Error('#root 요소가 없습니다.');
}
createRoot(root).render(
  <>
    <RouterProvider router={guardianRouter} />
    <AppToaster />
  </>,
);
