function Navbar() {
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
        <a className="nav-link" href="#students">
          Students
        </a>
        <a className="nav-link" href="#registration">
          Registration
        </a>
      </nav>
      <div className="admin-profile">
        <span className="profile-avatar" aria-hidden="true">
          A
        </span>
        <span className="profile-name">Administrator</span>
      </div>
    </header>
  );
}

export default Navbar;
