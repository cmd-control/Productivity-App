import React, { useState } from 'react';
import { Mail, ArrowRight, Loader2, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import './AuthScreen.css';

export interface AuthScreenProps {
  /**
   * Callback fired when the user submits their email address.
   * Can be connected directly to Supabase (e.g. supabase.auth.signInWithOtp).
   */
  onSendMagicLink?: (email: string) => void | Promise<void>;

  /**
   * Loading state for the action button.
   */
  isLoading?: boolean;

  /**
   * Error message to display on authentication failure.
   */
  errorMessage?: string | null;

  /**
   * Success message to display when the email has been sent.
   */
  successMessage?: string | null;

  /**
   * Optional callback when user clicks to enter another email or reset status.
   */
  onResetStatus?: () => void;

  /**
   * Optional initial email to prefill the field.
   */
  initialEmail?: string;

  /**
   * Optional additional CSS class for custom container integration.
   */
  className?: string;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onSendMagicLink,
  isLoading = false,
  errorMessage = null,
  successMessage = null,
  onResetStatus,
  initialEmail = '',
  className = ''
}) => {
  const [email, setEmail] = useState<string>(initialEmail);
  const [localError, setLocalError] = useState<string | null>(null);

  const activeError = errorMessage || localError;

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (localError) {
      setLocalError(null);
    }
  };

  const validateEmail = (value: string): boolean => {
    const trimmed = value.trim();
    if (!trimmed) {
      setLocalError('Please enter your email address.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setLocalError('Please enter a valid email address.');
      return false;
    }
    return true;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    if (!validateEmail(email)) {
      return;
    }

    setLocalError(null);
    onSendMagicLink?.(email.trim());
  };

  const handleReset = () => {
    setLocalError(null);
    if (onResetStatus) {
      onResetStatus();
    }
  };

  return (
    <div className={`auth-screen-container ${className}`.trim()}>
      <div className="auth-ambient-glow" aria-hidden="true" />

      <main className="auth-main-content">
        {/* Brand Ember Emblem */}
        <div className="auth-brand-badge" aria-hidden="true">
          <Sparkles size={22} />
        </div>

        {/* Heading & Subtitle */}
        <header className="auth-header-section">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">
            Your productivity space, ready when you are.
          </p>
        </header>

        {/* Authentication Card */}
        <section className="auth-card" aria-label="Sign in form">
          {successMessage ? (
            /* Success Message Area (Strictly warm ember/amber - no green accents) */
            <div className="auth-alert-success" role="status">
              <div className="auth-alert-success-header">
                <CheckCircle2 className="auth-alert-icon-success" size={20} />
                <span className="auth-alert-success-title">Check your inbox</span>
              </div>
              <p className="auth-alert-success-body">
                {successMessage}
              </p>
              <button
                type="button"
                className="auth-alert-success-reset"
                onClick={handleReset}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {/* Error Message Area */}
              {activeError && (
                <div className="auth-alert-error" role="alert">
                  <AlertCircle className="auth-alert-icon-error" size={18} />
                  <span>{activeError}</span>
                </div>
              )}

              {/* Email Input */}
              <div className="auth-field-group">
                <label htmlFor="auth-email-input" className="auth-label">
                  Email address
                </label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Mail size={18} />
                  </span>
                  <input
                    id="auth-email-input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="you@example.com"
                    disabled={isLoading}
                    className="auth-input"
                    required
                  />
                </div>
              </div>

              {/* Primary Orange Submit Button */}
              <button
                type="submit"
                disabled={isLoading || !email.trim()}
                className="auth-submit-btn"
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="auth-spinner" size={17} />
                    <span>Sending sign-in link...</span>
                  </>
                ) : (
                  <>
                    <span>Send sign-in link</span>
                    <span className="auth-btn-icon" aria-hidden="true">
                      <ArrowRight className="auth-btn-icon-arrow" size={17} />
                    </span>
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </main>

      {/* Understated Minimal Footer */}
      <footer className="auth-footer">
        <p className="auth-footer-text">Your space. Your progress.</p>
      </footer>
    </div>
  );
};

export default AuthScreen;
