import {
  User,
  LogOut,
  ShieldCheck
} from "lucide-react";

function Header({ currentUser, onLogout }) {
  return (
    <header className="uproute-header">
      <div className="brand-section">
        <img
          src="/imocha-icon.png"
          alt="iMocha Icon"
          className="header-imocha-icon"
        />

        <div>
          <div className="brand-name">
            Mocha-<span>Uploader</span>
          </div>
          <div className="brand-tagline">
            Question bank automation
          </div>
        </div>
      </div>

      <div className="header-right-controls">
        <div className="system-status">
          <span className="status-dot"></span>
          Ready
        </div>

        {currentUser && (
          <div className="user-profile-badge">
            <div className="user-avatar-circle">
              <User size={15} />
            </div>
            <div className="user-info-text">
              <span className="user-email-label">
                {currentUser.email}
              </span>
              <span className="user-role-tag">
                <ShieldCheck size={11} /> iMocha Verified
              </span>
            </div>

            {onLogout && (
              <button
                type="button"
                className="header-logout-btn"
                onClick={onLogout}
                title="Sign out of Mocha-Uploader"
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;