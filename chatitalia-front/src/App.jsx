import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '@clerk/react'
import './App.css'
import LessonTimePage from './pages/LessonTimePage'
import YourTimePage from './pages/YourTimePage'
import UploadPdfPage from './pages/UploadPdfPage'
import VerbsPage from './pages/VerbsPage'
import VerbCardPage from './pages/VerbCardPage'
import PlansPage from './pages/PlansPage'
import EnablePremiumPage from './pages/EnablePremiumPage'
import WhatsAppPage from './pages/WhatsAppPage'
import CancelSubscriptionPage from './pages/CancelSubscriptionPage'
import LoginPage from './pages/LoginPage'
import SignUpPage from './pages/SignUpPage'
import LandingPage from './pages/LandingPage'
import SalesPage from './pages/SalesPage'
import StartPage from './pages/StartPage'
import AboutPage from './pages/AboutPage'
import TermsPage from './pages/TermsPage'
import PrivacyPage from './pages/PrivacyPage'
import DonItaliano from './components/DonItaliano'
import OnboardingPage from './pages/OnboardingPage'
import PremiumRequired from './components/PremiumRequired'
import LoadingSpinner from './components/LoadingSpinner'
import Navbar from './components/Navbar'
import CookieConsent from './components/CookieConsent'
import ErrorBoundary from './components/ErrorBoundary'
import { useEffect } from 'react'
import { useUserStore } from './stores/userStore'
import { getUser } from './infra/httpClient'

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
          <Routes location={location}>
            <Route
              path="/"
              element={
                <ErrorBoundary name="LandingPage">
                  <LandingPage />
                </ErrorBoundary>
              }
            />
            <Route
              path="/don-no-whatsapp"
              element={
                <ErrorBoundary name="SalesPage">
                  <SalesPage />
                </ErrorBoundary>
              }
            />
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
            <Route path="/quem-somos" element={<AboutPage />} />
            <Route path="/termos" element={<TermsPage />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
            <Route path="/verbs/card" element={<VerbCardPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/your-time" element={<YourTimePage />} />
              <Route path="/lesson-time" element={<LessonTimePage />} />
              <Route path="/upload" element={<UploadPdfPage />} />
              <Route path="/verbs" element={<VerbsPage />} />
              <Route path="/plans" element={<PlansPage />} />
              <Route path="/enable-premium" element={<EnablePremiumPage />} />
              <Route path="/whatsapp" element={<WhatsAppPage />} />
              <Route path="/cancel-subscription" element={<CancelSubscriptionPage />} />
            </Route>
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

const OPEN_WITHOUT_PREMIUM = ['/plans', '/enable-premium', '/upload']

function ProtectedRoute() {
  const { isLoaded, isSignedIn, userId } = useAuth()
  const user = useUserStore((state) => state.user)
  const setUser = useUserStore((state) => state.setUser)
  const { pathname } = useLocation()

  useEffect(() => {
    if (!isSignedIn || !userId) return
    getUser(userId)
      .then((found) => setUser(found ?? { userId }))
      .catch((err) => console.warn('Não foi possível carregar o usuário:', err?.message))
  }, [isSignedIn, userId, setUser])

  if (!isLoaded) return <LoadingSpinner />
  if (!isSignedIn) return <Navigate to="/sign-in" replace />

  if (user.userId !== userId) return <LoadingSpinner />

  let content = <Outlet />
  if (!user.phone) content = <OnboardingPage userId={userId} />
  else if (!user.premium && !OPEN_WITHOUT_PREMIUM.includes(pathname.replace(/\/+$/, ''))) content = <PremiumRequired />

  return (
    <div className="clarity-masked" data-clarity-mask="True">
      {content}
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
  const isLanding =
    ['/', '/don-no-whatsapp'].includes(location.pathname) || location.pathname.startsWith('/comece')

  return (
    <DonItaliano>
      {isSignedIn && !isLanding && (
        <div className="clarity-masked" data-clarity-mask="True">
          <Navbar />
        </div>
      )}
      <AppRoutes />
      <CookieConsent />
    </DonItaliano>
  )
}

export default App
