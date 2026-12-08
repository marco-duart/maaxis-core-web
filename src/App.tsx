import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import { CallbackPage } from "@/auth/CallbackPage";
import { RequireAuth } from "@/auth/RequireAuth";
import { SignedOutPage } from "@/auth/SignedOutPage";
import { Spinner } from "@/design-system/Spinner";
import { Toaster } from "@/design-system/Toaster";
import { ForgotPasswordPage } from "@/features/account/ForgotPasswordPage";
import { ResetPasswordPage } from "@/features/account/ResetPasswordPage";
import { VerifyEmailPage } from "@/features/account/VerifyEmailPage";
import { InteractionPage } from "@/features/interaction/InteractionPage";
import { InvitationPreviewPage } from "@/features/invitations/InvitationPreviewPage";
import { PayLayout } from "@/layout/PayLayout";
import { PublicLayout } from "@/layout/PublicLayout";
import { NotFoundPage } from "@/pages/NotFoundPage";

// As telas de login (acima) vêm no primeiro carregamento, que é o que a pessoa espera com o celular na mão.
// O portal é baixado só depois de entrar, em pedaços por tela.
const PortalLayout = lazy(() =>
  import("@/layout/PortalLayout").then((m) => ({ default: m.PortalLayout })),
);
const HomePage = lazy(() =>
  import("@/features/home/HomePage").then((m) => ({ default: m.HomePage })),
);
const ProfilePage = lazy(() =>
  import("@/features/profile/ProfilePage").then((m) => ({
    default: m.ProfilePage,
  })),
);
const SecurityPage = lazy(() =>
  import("@/features/security/SecurityPage").then((m) => ({
    default: m.SecurityPage,
  })),
);
const PrivacyPage = lazy(() =>
  import("@/features/privacy/PrivacyPage").then((m) => ({
    default: m.PrivacyPage,
  })),
);
const NewOrgPage = lazy(() =>
  import("@/features/org/NewOrgPage").then((m) => ({ default: m.NewOrgPage })),
);
const OrgLayout = lazy(() =>
  import("@/features/org/OrgLayout").then((m) => ({ default: m.OrgLayout })),
);
const OrgDataPage = lazy(() =>
  import("@/features/org/OrgDataPage").then((m) => ({
    default: m.OrgDataPage,
  })),
);
const TeamPage = lazy(() =>
  import("@/features/team/TeamPage").then((m) => ({ default: m.TeamPage })),
);
const AppsPage = lazy(() =>
  import("@/features/apps/AppsPage").then((m) => ({ default: m.AppsPage })),
);
const PlanPage = lazy(() =>
  import("@/features/plan/PlanPage").then((m) => ({ default: m.PlanPage })),
);
const RecebimentosPage = lazy(() =>
  import("@/features/payments/RecebimentosPage").then((m) => ({
    default: m.RecebimentosPage,
  })),
);
const SupportPage = lazy(() =>
  import("@/features/support/SupportPage").then((m) => ({
    default: m.SupportPage,
  })),
);
// Página pública de pagamento: lazy também (quem paga só baixa o que precisa) e fora do layout do portal.
const PayPage = lazy(() =>
  import("@/features/payments/public/PayPage").then((m) => ({
    default: m.PayPage,
  })),
);
const RequirePlatform = lazy(() =>
  import("@/features/platform/RequirePlatform").then((m) => ({
    default: m.RequirePlatform,
  })),
);
const SupportDeskPage = lazy(() =>
  import("@/features/platform/SupportDeskPage").then((m) => ({
    default: m.SupportDeskPage,
  })),
);

export default function App() {
  return (
    <>
      <Suspense fallback={<Spinner label="Carregando…" />}>
        <Routes>
          {/* Sem login: entrar/criar conta (aberta pelo Core), retorno do login, esqueci/redefinir senha, e-mail e convite. */}
          <Route element={<PublicLayout />}>
            <Route path="/interaction/:uid" element={<InteractionPage />} />
            <Route path="/auth/callback" element={<CallbackPage />} />
            <Route path="/entrar" element={<SignedOutPage />} />
            <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
            <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
            <Route path="/verificar-email" element={<VerifyEmailPage />} />
            <Route path="/convite/:token" element={<InvitationPreviewPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          {/* Pagamento por link: sem login, sem menu, sem rastreadores. */}
          <Route element={<PayLayout />}>
            <Route path="/pagar/:token" element={<PayPage />} />
          </Route>
          {/* Com login: sem sessão, a guarda leva para a tela de entrada do Core. */}
          <Route element={<RequireAuth />}>
            <Route element={<PortalLayout />}>
              <Route index element={<HomePage />} />
              <Route path="/perfil" element={<ProfilePage />} />
              <Route path="/seguranca" element={<SecurityPage />} />
              <Route path="/privacidade" element={<PrivacyPage />} />
              <Route element={<RequirePlatform />}>
                <Route path="/equipe-maaxis" element={<SupportDeskPage />} />
              </Route>
              <Route path="/empresas/nova" element={<NewOrgPage />} />
              <Route path="/empresas/:id" element={<OrgLayout />}>
                <Route index element={<OrgDataPage />} />
                <Route path="equipe" element={<TeamPage />} />
                <Route path="aplicativos" element={<AppsPage />} />
                <Route path="recebimentos" element={<RecebimentosPage />} />
                <Route path="plano" element={<PlanPage />} />
                <Route path="suporte" element={<SupportPage />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
