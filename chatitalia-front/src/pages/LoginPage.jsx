import { SignIn } from '@clerk/react'
import { useSearchParams } from 'react-router-dom'
import { COMPANY } from '../data/company'

const AFTER_LOGIN = '/lesson-time'

function LoginPage() {
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect')
  const redirectUrl = redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : undefined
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
      />
    </main>
  )
}

export default LoginPage