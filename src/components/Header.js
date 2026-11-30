import React, { useState, useContext } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "../styles/header.css";
import { ThemeContext } from "../context/ThemeContext";
import { clearSession, getRole, isLoggedIn as checkLoggedIn } from "../services/auth";




function Header() {


  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isLoggedIn = checkLoggedIn();

  const { theme, toggleTheme } = useContext(ThemeContext);


  const [animateLogo, setAnimateLogo] = useState(false);
  const userRole = isLoggedIn ? getRole() : null;
  const canSeeCustomerPages = userRole === "CUSTOMER" || userRole === "ADMIN";

  const closeMenu = () => setMenuOpen(false);

  const downloadApp = () => {
  const ua = navigator.userAgent;

  if (/Android/i.test(ua)) {
    window.location.href = "/downloads/yrdtaxi-android.apk";
  } else if (/Windows/i.test(ua)) {
    window.location.href = "/downloads/yrdtaxi-windows.exe";
  } else {
    alert("YRD TAXI App is available only for Android and Windows.");
  }
};

  const handleLogoClick = () => {
  setAnimateLogo(true);

  setTimeout(() => {
    setAnimateLogo(false);
  }, 700);
};
  

  const handleTariffClick = (e) => {
    e.preventDefault();
    closeMenu();

    if (location.pathname === "/") {
      document.getElementById("tariff")?.scrollIntoView({
        behavior: "smooth",
      });
    } else {
      navigate("/#tariff");

      setTimeout(() => {
        document.getElementById("tariff")?.scrollIntoView({
          behavior: "smooth",
        });
      }, 300);
    }
  };

  const handleLogout = () => {
    clearSession();
    closeMenu();
    navigate("/login", { replace: true });
  };

  return (
    <div className="header">
      <div className="navbar">
        <Link to="/" className="nav-logo" onClick={closeMenu}>
          
        <div className="nav-logo-icon">

<img
  src="/logo.png"
  alt="YRD TAXI"
  onClick={handleLogoClick}
  className={`company-logo ${animateLogo ? "bounce-logo" : ""}`}
/>

</div>

<div className="nav-logo-text">

<strong>YRD TAXI</strong>

<span>TrustedRide"</span>

</div>

        </Link>

        <ul className={menuOpen ? "nav-menu active" : "nav-menu"}>
          <li>
            <Link to="/" onClick={closeMenu}>Home</Link>
          </li>

          <li>
            <Link to="/about" onClick={closeMenu}>About</Link>
          </li>

          <li>
            <a href="/#tariff" onClick={handleTariffClick}>Tariff</a>
          </li>

          {userRole === "CUSTOMER" && (
            <>
              
           
              

              <li>
                <Link to="/rating" onClick={closeMenu}>
                  Rating
                </Link>
              </li>
            </>
          )}
         
         {userRole === "DRIVER" && (
  <>
    <li>
      <Link to="/driver/dashboard" onClick={closeMenu}>
        DriverDashboard
      </Link>
    </li>

    <li>
      <Link to="/driver/earnings" onClick={closeMenu}>
        Driver Earnings
      </Link>
    </li>

    <li>
      <Link to="/profile" onClick={closeMenu}>
        Driver Profile
      </Link>
    </li>
  </>
)}
        

          {userRole === "ADMIN" && (
            <>
              <li>
                <Link to="/admin/dashboard" onClick={closeMenu}>
                  Admin
                </Link>
              </li>

              <li>
                <Link to="/admin/drivers" onClick={closeMenu}>
                  Drivers
                </Link>
              </li>

              <li>
              <Link to="/admin/bookings" onClick={closeMenu}>
                 Bookings
                </Link>
               </li> 
                 
                  <li>
                  <Link to="/admin/revenue" onClick={closeMenu}>
                   Revenue
                   </Link>
                   </li>  
              
               


                    <li>
                    <Link to="/admin/routes" onClick={closeMenu}>
                     Routes
                    </Link>
                    </li> 
                   
                    <li>
                    <Link to="/admin/customers" onClick={closeMenu}>
                    Customers
                     </Link>
                     </li>

                     <li>
                     <Link to="/admin/payments" onClick={closeMenu}>
                      Payments
                      </Link>
                     </li>
            </>
          )}

        
           
           {!isLoggedIn ? (
  <>
    <li>
      <Link to="/login" onClick={closeMenu}>Login</Link>
    </li>

    <li>
      <Link to="/register" onClick={closeMenu}>Register</Link>
    </li>
  </>
) : (
  <li>
    <button className="nav-logout-btn" onClick={handleLogout}>
      Logout
    </button>
  </li>
)}



          
        </ul>

        <div className="nav-actions">
          
      
      

          <div className="nav-contact">
            <a href="tel:+917871477770" className="nav-phone">
              📞 +91 78714 77770
            </a>
            
             
          </div>

          <button
           className="theme-btn"
            onClick={toggleTheme}
           >
            {theme === "light" ? "🌙 Dark" : "☀ Light"}
           </button>

                  </div>
          
                   <button
                   className="menu-toggle"
                   onClick={() => setMenuOpen(true)}
                   aria-label="Open Menu"
                   >
                    ☰
                   </button>

                    
        
      </div>
         {menuOpen && (
  <>
    <div
      className="sidebar-overlay"
      onClick={closeMenu}
    />

    <div className="sidebar-menu">

      <div className="sidebar-header">
        <h2>🚖 YRD TAXI</h2>

        <button
          className="sidebar-close"
          onClick={closeMenu}
        >
          ✕
        </button>
      </div>

      <Link to="/" onClick={closeMenu}>🏠 Home</Link>
      <Link to="/about" onClick={closeMenu}>ℹ About</Link>

      <a href="/#tariff" onClick={handleTariffClick}>
        🚖 Tariff
      </a>

      {canSeeCustomerPages && (
        <>
          <Link to="/booking-history" onClick={closeMenu}>
            📖 Booking History
          </Link>

          <Link to="/invoice" onClick={closeMenu}>
            🧾 Invoice
          </Link>
        </>
      )}

      {isLoggedIn && (
        <Link to="/profile" onClick={closeMenu}>
          👤 Profile
        </Link>
      )}

      <Link to="/contact" onClick={closeMenu}>
        📞 Contact
      </Link>

      {!isLoggedIn ? (
        <>
          <Link to="/register" onClick={closeMenu}>
            📝 Register
          </Link>

          <Link to="/login" onClick={closeMenu}>
            🔐 Login
          </Link>
        </>
      ) : (
        <button
          className="sidebar-logout"
          onClick={handleLogout}
        >
          🚪 Logout
        </button>
      )}

      <hr />

      <a href="tel:+917871477770">
        📞 +91 78714 77770
      </a>

      <button
        className="download-btn"
        onClick={downloadApp}
      >
        📱 Download App
      </button>

    </div>
  </>
)}

    </div>
  );
}

export default Header;
