import { Route, Routes } from 'react-router';
import { ForgotPasswordPage } from '@/features/account/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/account/ResetPasswordPage';
import { VerifyEmailPage } from '@/features/account/VerifyEmailPage';
import { InteractionPage } from '@/features/interaction/InteractionPage';
import { InvitationPreviewPage } from '@/features/invitations/InvitationPreviewPage';
import { Toaster } from '@/design-system/Toaster';
import { PortalLayout } from '@/layout/PortalLayout';
import { PublicLayout } from '@/layout/PublicLayout';
import { HomePlaceholder } from '@/pages/HomePlaceholder';
import { NotFoundPage } from '@/pages/NotFoundPage';

export default function App() {
  return (
    <>
      <Routes>
        {/* Sem login: entrar/criar conta (aberta pelo Core), esqueci/redefinir a senha, verificar e-mail e prévia do convite. */}
        <Route element={<PublicLayout />}>
          <Route path="/interaction/:uid" element={<InteractionPage />} />
          <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
          <Route path="/verificar-email" element={<VerifyEmailPage />} />
          <Route path="/convite/:token" element={<InvitationPreviewPage />} />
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
