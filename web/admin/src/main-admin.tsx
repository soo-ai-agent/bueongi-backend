import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { adminRouter } from './app/adminRoutes';
import './common/styles/index.css';

const root: HTMLElement | null = document.getElementById('root');
if (root === null) {
  throw new Error('#root 요소가 없습니다.');
}
createRoot(root).render(<RouterProvider router={adminRouter} />);
