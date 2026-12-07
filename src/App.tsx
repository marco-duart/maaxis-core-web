import { Route, Routes } from 'react-router';
import { Toaster } from '@/design-system/Toaster';
import { PortalLayout } from '@/layout/PortalLayout';
import { PublicLayout } from '@/layout/PublicLayout';
import { HomePlaceholder } from '@/pages/HomePlaceholder';
import { NotFoundPage } from '@/pages/NotFoundPage';

export default function App() {
  return (
    <>
      <Routes>
        {/* Sem login. As telas de entrar/criar conta, esqueci a senha, verificar e-mail e convite entram no W1. */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        {/* Com login. A guarda de sessão e as telas do portal entram no W2. */}
        <Route element={<PortalLayout />}>
          <Route index element={<HomePlaceholder />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}
