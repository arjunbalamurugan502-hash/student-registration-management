function Navbar({ isAdmin, onLogout }) {
  return (
    <>
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Campus home">
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span className="brand-name">
            campus<span>.</span>
          </span>
        </a>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <a className="sidebar-link active" href="#top">
            <span aria-hidden="true">⌂</span> Overview
          </a>
          {isAdmin && (
            <a className="sidebar-link" href="#students">
              <span aria-hidden="true">♙</span> Students
            </a>
          )}
          <a className="sidebar-link" href="#registration">
            <span aria-hidden="true">＋</span> Registration
          </a>
          {!isAdmin && (
            <a className="sidebar-link" href="#students">
              <span aria-hidden="true">↪</span> Administrator sign in
            </a>
          )}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-status-dot" aria-hidden="true" />
          Student records stay private
        </div>
      </aside>

      <header className="topbar">
        <div className="header-context">
          <span className="header-context-label">CAMPUS PORTAL</span>
          <span className="header-context-divider">/</span>
          <span>{isAdmin ? "Administrator workspace" : "Student registration"}</span>
        </div>
        <div className="admin-profile">
          <span className="profile-avatar" aria-hidden="true">
            {isAdmin ? "A" : "S"}
          </span>
          <span className="profile-name">
            {isAdmin ? "Administrator" : "Student portal"}
          </span>
          {isAdmin && (
            <button className="logout-button" type="button" onClick={onLogout}>
              Sign out
            </button>
          )}
        </div>
      </header>
    </>
  );
}

export default Navbar;
