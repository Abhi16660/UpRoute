import { useState } from "react";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  Check,
  Copy,
  X,
  HelpCircle
} from "lucide-react";

export default function Login({ onLoginSuccess }) {
  // Form values
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [capsLockActive, setCapsLockActive] = useState(false);

  // Flow step: 1 = Email, 2 = Password
  const [step, setStep] = useState(1);

  // UI state
  const [error, setError] = useState("");
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Validate that email is strictly @imocha.io or @imocha.co
  const validateEmailDomain = (emailVal) => {
    if (!emailVal || !emailVal.trim()) {
      return { isValid: false, message: "Email address is required" };
    }

    const trimmed = emailVal.trim().toLowerCase();
    const basicEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!basicEmailRegex.test(trimmed)) {
      return { isValid: false, message: "Please enter a valid email format" };
    }

    const hasValidDomain = trimmed.endsWith("@imocha.io") || trimmed.endsWith("@imocha.co");
    if (!hasValidDomain) {
      return {
        isValid: false,
        message: "Access restricted: Only @imocha.io and @imocha.co domains are allowed"
      };
    }

    return { isValid: true, message: "Valid iMocha corporate ID" };
  };

  const emailStatus = validateEmailDomain(email);

  // Capslock detection
  const handleKeyUp = (e) => {
    if (e.getModifierState && e.getModifierState("CapsLock")) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  // Proceed from Email Step to Password Step
  const handleContinue = (e) => {
    if (e) e.preventDefault();
    setTouchedEmail(true);
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    if (!emailStatus.isValid) {
      setError(emailStatus.message);
      return;
    }

    setStep(2);
  };

  // Final Sign In submission
  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (step === 1) {
      handleContinue(e);
      return;
    }

    setTouchedPassword(true);

    if (!password.trim()) {
      setError("Please enter your password");
      return;
    }

    if (password.length < 4) {
      setError("Password must be at least 4 characters long");
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      setIsSuccess(true);

      const userSession = {
        email: email.trim().toLowerCase(),
        name: email.split("@")[0].replace(".", " ").toUpperCase(),
        domain: email.trim().toLowerCase().endsWith("@imocha.io") ? "@imocha.io" : "@imocha.co",
        loginTime: new Date().toISOString()
      };

      if (rememberMe) {
        localStorage.setItem("uproute_auth_user", JSON.stringify(userSession));
      } else {
        sessionStorage.setItem("uproute_auth_user", JSON.stringify(userSession));
      }

      setTimeout(() => {
        if (onLoginSuccess) {
          onLoginSuccess(userSession);
        }
      }, 500);
    }, 700);
  };

  const handleCopySupportEmail = () => {
    navigator.clipboard.writeText("support@imocha.io");
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="imocha-login-page">
      <div className="imocha-login-wrapper">
        {/* iMocha Brand Logo using the user-provided official logo image */}
        <div className="imocha-brand-header">
          <img
            src="/imocha-logo.png"
            alt="iMocha"
            className="imocha-logo-img"
          />
        </div>

        {/* Hero Title */}
        <div className="imocha-heading-section">
          <h1>Good to see you!</h1>
          <h2>Log in and make Uploading easy</h2>
        </div>

        {/* Alert / Error Banner */}
        {error && (
          <div className="imocha-alert-box" role="alert">
            <AlertCircle size={17} className="alert-icon" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} noValidate className="imocha-form">
          {step === 1 ? (
            /* ================= STEP 1: EMAIL ADDRESS ================= */
            <div className="form-field-group">
              <div className="field-label-row">
                <label htmlFor="imocha-email-input">Email Address</label>
              </div>

              <div
                className={`imocha-input-box ${
                  touchedEmail && !emailStatus.isValid && email ? "input-has-error" : ""
                } ${touchedEmail && emailStatus.isValid ? "input-is-valid" : ""}`}
              >
                <input
                  id="imocha-email-input"
                  type="email"
                  placeholder="Enter Email Address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  onBlur={() => setTouchedEmail(true)}
                  autoFocus
                  autoComplete="username"
                  required
                />
                {emailStatus.isValid && (
                  <CheckCircle2 size={18} className="valid-green-check" />
                )}
              </div>

              {touchedEmail && !emailStatus.isValid && email && (
                <p className="imocha-field-error">{emailStatus.message}</p>
              )}

              {/* Continue Button */}
              <button
                type="submit"
                className="imocha-primary-btn"
                disabled={isLoading}
              >
                <span>Continue</span>
              </button>
            </div>
          ) : (
            /* ================= STEP 2: PASSWORD ================= */
            <div className="form-field-group">
              <div className="email-display-card">
                <div className="email-user-info">
                  <span className="email-user-title">Logging in as</span>
                  <strong className="email-user-address">{email}</strong>
                </div>
                <button
                  type="button"
                  className="change-email-btn"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft size={13} /> Change
                </button>
              </div>

              <div className="field-label-row">
                <label htmlFor="imocha-password-input">Password</label>
                <button
                  type="button"
                  className="forgot-link"
                  onClick={() => setShowForgotModal(true)}
                >
                  Forgot password?
                </button>
              </div>

              <div
                className={`imocha-input-box ${
                  touchedPassword && !password && error ? "input-has-error" : ""
                }`}
              >
                <Lock size={17} className="lock-icon" />
                <input
                  id="imocha-password-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  onKeyUp={handleKeyUp}
                  onBlur={() => setTouchedPassword(true)}
                  autoFocus
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="eye-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {capsLockActive && (
                <div className="caps-alert">
                  <AlertCircle size={12} /> Caps Lock is ON
                </div>
              )}

              {/* Remember Me */}
              <label className="remember-me-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="custom-check" />
                <span>Keep me logged in on this device</span>
              </label>

              {/* Submit / Log In Button */}
              <button
                type="submit"
                className={`imocha-primary-btn ${isSuccess ? "btn-is-success" : ""}`}
                disabled={isLoading || isSuccess}
              >
                {isLoading ? (
                  <span className="btn-spinner-wrap">
                    <span className="imocha-spinner" />
                    Signing in...
                  </span>
                ) : isSuccess ? (
                  <span className="btn-spinner-wrap">
                    <CheckCircle2 size={18} />
                    Verified! Redirecting...
                  </span>
                ) : (
                  <span>Log in</span>
                )}
              </button>

              <button
                type="button"
                className="back-to-email-btn"
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={15} /> Back to email
              </button>
            </div>
          )}
        </form>

        {/* Footer Security Badge */}
        <div className="imocha-footer-note">
          <ShieldCheck size={14} className="shield-icon" />
          <span>Single Sign-On protected by iMocha Enterprise Security</span>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="imocha-modal-backdrop" onClick={() => setShowForgotModal(false)}>
          <div
            className="imocha-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <div className="modal-header-title">
                <HelpCircle size={20} className="modal-help-icon" />
                <h3>Reset Your Password</h3>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForgotModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <p>
                UpRoute uses your organizational iMocha credentials. To reset your account password:
              </p>

              <ol className="modal-steps-list">
                <li>
                  <strong>iMocha Central Portal:</strong> Visit{" "}
                  <code>https://app.imocha.io</code> and click <em>"Forgot Password"</em>.
                </li>
                <li>
                  <strong>Contact Workspace Administrator:</strong> Your account admin can issue a password reset link.
                </li>
                <li>
                  <strong>iMocha Support:</strong> Email support directly for assisted verification.
                </li>
              </ol>

              <div className="modal-support-box">
                <span>Support: <strong>support@imocha.io</strong></span>
                <button
                  type="button"
                  className="modal-copy-btn"
                  onClick={handleCopySupportEmail}
                >
                  {copiedEmail ? (
                    <>
                      <Check size={13} /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={13} /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="modal-btn-confirm"
                onClick={() => setShowForgotModal(false)}
              >
                Back to Login
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
