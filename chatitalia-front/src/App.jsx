import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '@clerk/react'
import './App.css'
import LandingPage from './pages/LandingPage'
import DonItaliano from './components/DonItaliano'
import PushInvite from './components/PushInvite'
import RoutinePlayer from './components/RoutinePlayer'
import LoadingSpinner from './components/LoadingSpinner'
import Navbar from './components/Navbar'
import CookieConsent from './components/CookieConsent'
import ErrorBoundary from './components/ErrorBoundary'
import { lazy, Suspense, useEffect } from 'react'
import { useUserStore } from './stores/userStore'
import { getUser } from './infra/httpClient'

const LessonTimePage = lazy(() => import('./pages/LessonTimePage'))
const YourTimePage = lazy(() => import('./pages/YourTimePage'))
const UploadPdfPage = lazy(() => import('./pages/UploadPdfPage'))
const VerbsPage = lazy(() => import('./pages/VerbsPage'))
const VerbCardPage = lazy(() => import('./pages/VerbCardPage'))
const PlansPage = lazy(() => import('./pages/PlansPage'))
const EnablePremiumPage = lazy(() => import('./pages/EnablePremiumPage'))
const RoutinePage = lazy(() => import('./pages/RoutinePage'))
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'))
const CancelSubscriptionPage = lazy(() => import('./pages/CancelSubscriptionPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignUpPage = lazy(() => import('./pages/SignUpPage'))
const SalesPage = lazy(() => import('./pages/SalesPage'))
const StartPage = lazy(() => import('./pages/StartPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))

function AppRoutes() {
  const location = useLocation()

  return (
    <div className="app-shell">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          className="route-page"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <Suspense fallback={<LoadingSpinner />}>
          <Routes location={location}>
            <Route
              path="/"
              element={
                <ErrorBoundary name="LandingPage">
                  <LandingPage />
                </ErrorBoundary>
              }
            />
            {/* Página de venda do Don no WhatsApp (com o teste de 1 dia). */}
            <Route
              path="/don-no-whatsapp"
              element={
                <ErrorBoundary name="SalesPage">
                  <SalesPage />
                </ErrorBoundary>
              }
            />
            {/* Porta de entrada: cadastro rápido + celular do WhatsApp. */}
            <Route
              path="/comece/*"
              element={
                <ErrorBoundary name="StartPage">
                  <StartPage />
                </ErrorBoundary>
              }
            />
            <Route path="/sign-in/*" element={<LoginPage />} />
            <Route path="/sign-up/*" element={<SignUpPage />} />
            {/* Páginas institucionais: públicas, linkadas no rodapé. */}
            <Route path="/quem-somos" element={<AboutPage />} />
            <Route path="/termos" element={<TermsPage />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
            {/* Cartão do verbo: público, pra abrir sem conta e pra gerar a imagem do WhatsApp. */}
            <Route path="/verbs/card" element={<VerbCardPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/your-time" element={<YourTimePage />} />
              <Route path="/lesson-time" element={<LessonTimePage />} />
              <Route path="/upload" element={<UploadPdfPage />} />
              <Route path="/verbs" element={<VerbsPage />} />
              <Route path="/plans" element={<PlansPage />} />
              <Route path="/enable-premium" element={<EnablePremiumPage />} />
              <Route path="/rotina" element={<RoutinePage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/whatsapp" element={<Navigate to="/rotina?aba=configuracao" replace />} />
              <Route path="/cancel-subscription" element={<CancelSubscriptionPage />} />
            </Route>
          </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function ProtectedRoute() {
  const { isLoaded, isSignedIn, userId } = useAuth()
  const userStore = useUserStore()

  useEffect(() => {
    async function setUser() {
      try {
        const user = await getUser(userId)
        if (user) userStore.setUser(user)
      } catch (err) {
        console.warn('Não foi possível carregar o usuário:', err?.message)
      }
    }
    if (isSignedIn && userId) {
      setUser()
    }
  }, [isSignedIn, userId])

  if (!isLoaded) return <LoadingSpinner />
  if (!Boolean(isSignedIn)) return <Navigate to="/sign-in" replace />

  // Área logada: o Clarity grava cliques e rolagem, mas esconde os textos
  // (conversas com o Don, nome do aluno, lições).
  return (
    <div className="clarity-masked" data-clarity-mask="True">
      <Outlet />
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

function AppContent() {
  const { isSignedIn } = useAuth()
  const location = useLocation()
  // Páginas de venda: têm o próprio cabeçalho, sem a navbar do app.
  const isLanding =
    ['/', '/don-no-whatsapp'].includes(location.pathname) || location.pathname.startsWith('/comece')
  const showAppChrome = isSignedIn && !isLanding && location.pathname !== '/onboarding'

  return (
    <DonItaliano>
      <PushInvite>
        {showAppChrome && (
          <div className="clarity-masked" data-clarity-mask="True">
            <Navbar />
          </div>
        )}
        <AppRoutes />
        {showAppChrome && (
          <div className="clarity-masked" data-clarity-mask="True">
            <RoutinePlayer />
          </div>
        )}
        <CookieConsent />
      </PushInvite>
    </DonItaliano>
  )
}

export default App
