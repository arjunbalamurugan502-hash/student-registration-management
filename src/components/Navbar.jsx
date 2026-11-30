function Navbar({ isAdmin, onLogout }) {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Campus home">
        <span className="brand-mark" aria-hidden="true">
          C
        </span>
        <span className="brand-name">
          campus<span>.</span>
        </span>
      </a>
      <nav className="main-nav" aria-label="Main navigation">
        <a className="nav-link active" href="#top">
          Overview
        </a>
        {isAdmin && (
          <a className="nav-link" href="#students">
            Students
          </a>
        )}
        <a className="nav-link" href="#registration">
          Registration
        </a>
      </nav>
      <div className="admin-profile">
        {isAdmin ? (
          <>
            <span className="profile-avatar" aria-hidden="true">
              A
            </span>
            <span className="profile-name">Administrator</span>
            <button className="logout-button" type="button" onClick={onLogout}>
              Sign out
            </button>
          </>
        ) : (
          <a className="admin-login-link" href="#students">
            Admin sign in
          </a>
        )}
      </div>
    </header>
  );
}

export default Navbar;
