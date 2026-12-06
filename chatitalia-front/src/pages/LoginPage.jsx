import { useEffect } from 'react'
import { SignIn } from '@clerk/react'
import { useSearchParams } from 'react-router-dom'
import { COMPANY } from '../data/company'
import { trackStep } from '../services/analytics'

const AFTER_LOGIN = '/rotina'
const CLERK_APPEARANCE = { layout: { socialButtonsPlacement: 'bottom' } }

function LoginPage() {
  // `?redirect=/plans`: pra onde ir depois de entrar. Só caminhos internos
  // do site (começando com "/"), nunca outro domínio. Sem redirect, cai
  // direto na área de lições.
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect')
  const redirectUrl = redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : undefined

  useEffect(() => {
    trackStep('signin_view')
  }, [])

  return (
    <main className="auth-page">
      <div className="auth-page-brand">
        <span className="auth-page-back">{COMPANY.brand}</span>
        <p>Continue sua pratica de italiano.</p>
      </div>
      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl={redirectUrl ? `/sign-up?redirect=${redirectUrl}` : '/sign-up'}
        forceRedirectUrl={redirectUrl || AFTER_LOGIN}
        appearance={CLERK_APPEARANCE}
      />
    </main>
  )
}

export default LoginPage
