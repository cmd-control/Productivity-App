import React, { useState, useRef, useEffect } from 'react';
import { Lock, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import './AuthScreen.css';

const PIN_LENGTH = 4;

export interface AuthScreenProps {
  /**
   * Callback fired when the user submits a 4-digit PIN.
   * Returns true if authentication succeeded, false otherwise.
   */
  onSubmitPin?: (pin: string) => boolean | Promise<boolean>;

  /**
   * Error message to display on authentication failure.
   */
  errorMessage?: string | null;

  /**
   * Optional callback to clear any external error state when the user edits the PIN.
   */
  onClearError?: () => void;

  /**
   * Optional additional CSS class for custom container integration.
   */
  className?: string;

  /**
   * True while the unlock transition animation is playing.
   */
  isUnlocking?: boolean;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onSubmitPin,
  errorMessage = null,
  onClearError,
  className = '',
  isUnlocking = false
}) => {
  const [digits, setDigits] = useState<string[]>(Array(PIN_LENGTH).fill(''));
  const [localError, setLocalError] = useState<string | null>(null);
  const [showPin, setShowPin] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const activeError = errorMessage || localError;
  const pinValue = digits.join('');
  const isComplete = pinValue.length === PIN_LENGTH;

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const triggerShake = () => {
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 380);
  };

  const submitPin = async (pin: string) => {
    if (pin.length < PIN_LENGTH) {
      setLocalError('Please enter the 4-digit PIN.');
      triggerShake();
      return;
    }

    setLocalError(null);
    const isValid = await onSubmitPin?.(pin);

    if (isValid === false) {
      setDigits(Array(PIN_LENGTH).fill(''));
      triggerShake();
      window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 0);
    }
  };

  const clearErrors = () => {
    if (localError) setLocalError(null);
    if (errorMessage) onClearError?.();
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '');
    clearErrors();

    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle multi-digit input (e.g. autofill or fast typing)
    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < PIN_LENGTH; i++) {
        next[index + i] = cleaned[i];
      }
      setDigits(next);
      const nextFocusIndex = Math.min(index + cleaned.length, PIN_LENGTH - 1);
      inputRefs.current[nextFocusIndex]?.focus();

      const combined = next.join('');
      if (combined.length === PIN_LENGTH) {
        void submitPin(combined);
      }
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (index < PIN_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    const combined = next.join('');
    if (combined.length === PIN_LENGTH) {
      void submitPin(combined);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      clearErrors();
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < PIN_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, PIN_LENGTH);
    if (!pasted) return;

    clearErrors();
    const next = Array(PIN_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);

    const focusIndex = Math.min(pasted.length, PIN_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();

    if (pasted.length === PIN_LENGTH) {
      void submitPin(pasted);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitPin(pinValue);
  };

  return (
    <div
      className={`auth-screen-container ${
        isUnlocking ? 'auth-screen-container--unlocking' : ''
      } ${className}`.trim()}
    >
      <div className="auth-ambient-glow" aria-hidden="true" />

      <main className="auth-main-content">
        {/* Brand Wordmark */}
        <div className="auth-brand-wordmark" aria-label="Kaizen">
          <span className="auth-brand-name">Kaizen</span>
        </div>

        {/* Heading & Subtitle */}
        <header className="auth-header-section">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">
            Enter your 4-digit PIN to unlock your workspace.
          </p>
        </header>

        {/* Authentication Card */}
        <section className="auth-card" aria-label="PIN authentication form">
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Error Message Area */}
            {activeError && (
              <div className="auth-alert-error" role="alert">
                <AlertCircle className="auth-alert-icon-error" size={18} />
                <span>{activeError}</span>
              </div>
            )}

            {/* 4-Digit PIN Input */}
            <div className="auth-field-group">
              <div className="auth-label">
                <span className="auth-label-title">
                  <Lock size={14} aria-hidden="true" />
                  <span>Passcode</span>
                </span>
                <button
                  type="button"
                  className="auth-pin-toggle"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? <EyeOff size={15} /> : <Eye size={15} />}
                  <span>{showPin ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              <div
                className={`auth-pin-grid ${isShaking ? 'auth-pin-grid--shake' : ''}`}
                role="group"
                aria-label="4-digit PIN"
              >
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    autoComplete="one-time-code"
                    aria-label={`PIN digit ${index + 1}`}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    className={`auth-pin-input ${digit ? 'auth-pin-input--filled' : ''} ${
                      activeError ? 'auth-pin-input--error' : ''
                    }`.trim()}
                  />
                ))}
              </div>
            </div>

            {/* Primary Orange Submit Button */}
            <button
              type="submit"
              disabled={!isComplete || isUnlocking}
              className="auth-submit-btn"
            >
              <span>Unlock</span>
              <span className="auth-btn-icon" aria-hidden="true">
                <ArrowRight className="auth-btn-icon-arrow" size={17} />
              </span>
            </button>
          </form>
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
