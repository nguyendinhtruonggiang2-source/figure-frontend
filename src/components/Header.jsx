import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaSearch, FaShoppingCart, FaUser, FaBars, FaTimes, FaTachometerAlt } from "react-icons/fa";
import axiosClient from "../api/axiosClient";
import "../styles/header.css";

function Header({ isAuthenticated, user, updateAuthStatus, onLogout }) {
  const [keyword, setKeyword] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownActive, setDropdownActive] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Kiểm tra xem user có phải là admin không
  const isAdmin = user?.roles?.includes("ROLE_ADMIN");

  // Fetch cart count khi người dùng đã đăng nhập
  useEffect(() => {
    if (isAuthenticated) {
      fetchCartCount();
    } else {
      setCartCount(0);
    }
  }, [isAuthenticated, location.pathname]);

  // Lấy keyword từ URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlKeyword = params.get("keyword");
    if (urlKeyword) {
      setKeyword(decodeURIComponent(urlKeyword));
    } else {
      setKeyword("");
    }
  }, [location.search]);

  const fetchCartCount = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setCartCount(0);
        return;
      }

      console.log("Fetching cart count...");
      const response = await axiosClient.get("/cart/count");
      
      console.log("Cart count response:", response.data);
      setCartCount(response.data.count || 0);
      
    } catch (error) {
      console.error("Error fetching cart count:", error);
      
      if (error.response?.status === 401) {
        console.log("Token expired, logging out...");
        handleLogout();
      } else if (error.response?.status === 403) {
        console.log("Access forbidden to cart/count API, but keeping user logged in");
        setCartCount(0);
      } else {
        setCartCount(0);
      }
    }
  };

  const search = () => {
    if (keyword.trim()) {
      navigate(`/?keyword=${encodeURIComponent(keyword.trim())}`);
    } else {
      navigate("/");
    }
    setMobileMenuOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      search();
    }
  };

  const handleLogin = () => {
    navigate("/login");
    setMobileMenuOpen(false);
  };

  const handleRegister = () => {
    navigate("/register");
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    // Gọi hàm logout từ App
    if (onLogout) {
      onLogout();
    }
    
    // Cập nhật trạng thái
    setCartCount(0);
    
    // Chuyển hướng về trang chủ
    navigate("/");
    setMobileMenuOpen(false);
    
    console.log("Đã đăng xuất thành công");
  };

  const handleCartClick = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    
    // Kiểm tra token trước khi vào giỏ hàng
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    
    navigate("/cart");
    setMobileMenuOpen(false);
  };

  const handleCategoryClick = (category) => {
    navigate(`/?keyword=${encodeURIComponent(category)}`);
    setMobileMenuOpen(false);
  };

  const handleProfileClick = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    navigate("/profile");
    setMobileMenuOpen(false);
  };

  const handleOrdersClick = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    navigate("/orders");
    setMobileMenuOpen(false);
  };

  const handleAdminClick = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    navigate("/admin");
    setMobileMenuOpen(false);
  };

  const toggleDropdown = (dropdownName) => {
    setDropdownActive(dropdownActive === dropdownName ? null : dropdownName);
  };

  const handleLogoClick = () => {
    navigate("/");
    setMobileMenuOpen(false);
    setDropdownActive(null);
  };

  const handleNavClick = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
    setDropdownActive(null);
  };

  return (
    <header className="header">
      {/* Top Bar */}
      <div className="header-top">
        <div className="logo-container" onClick={handleLogoClick}>
          <div className="logo-icon">🎯</div>
          <div className="logo-text">
            <h1>FIGURE STORE</h1>
            <p>Mô Hình Chính Hãng</p>
          </div>
        </div>

        {/* Search Bar - Desktop */}
        <div className="search-container">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm (Genshin, Gundam, Anime...)"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button className="search-btn" onClick={search}>
              <FaSearch />
            </button>
          </div>
        </div>

        {/* User Actions - Desktop */}
        <div className="user-actions">
          {isAuthenticated ? (
            <div className="user-profile">
              <div className="user-info">
                <FaUser />
                <span className="user-name">{user?.username || user?.name || "Người dùng"}</span>
                {isAdmin && (
                  <span className="admin-badge">ADMIN</span>
                )}
              </div>
              <div className="user-dropdown">
                <button onClick={handleProfileClick}>👤 Tài khoản</button>
                <button onClick={handleOrdersClick}>📦 Đơn hàng</button>
                {isAdmin && (
                  <button onClick={handleAdminClick} className="admin-btn">
                    <FaTachometerAlt /> Admin Panel
                  </button>
                )}
                <button onClick={handleLogout}>🚪 Đăng xuất</button>
              </div>
            </div>
          ) : (
            <div className="auth-buttons">
              <button className="login-btn" onClick={handleLogin}>
                <FaUser /> <span>Đăng nhập</span>
              </button>
              <button className="register-btn" onClick={handleRegister}>
                📝 <span>Đăng ký</span>
              </button>
            </div>
          )}

          <div className="cart-container">
            <button 
              className="cart-btn" 
              onClick={handleCartClick}
              title="Giỏ hàng"
            >
              <FaShoppingCart />
              {isAuthenticated && cartCount > 0 && (
                <span className="cart-badge">{cartCount > 99 ? '99+' : cartCount}</span>
              )}
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button 
            className="mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
          >
            {mobileMenuOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className={`main-nav ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="nav-container">
          <div className="nav-categories">
            <button 
              className={`nav-btn ${location.pathname === "/" ? "active" : ""}`}
              onClick={() => handleNavClick("/")}
            >
              🏠 Trang chủ
            </button>
            <button 
              className={`nav-btn ${location.pathname === "/figures" ? "active" : ""}`}
              onClick={() => handleNavClick("/figures")}
            >
              📦 Tất cả sản phẩm
            </button>
            
            <div className={`dropdown ${dropdownActive === 'mihoyo' ? 'active' : ''}`}>
              <button 
                className="nav-btn dropdown-toggle"
                onClick={() => toggleDropdown('mihoyo')}
              >
                ⚔️ Mihoyo Games
              </button>
              <div className="dropdown-menu">
                <button onClick={() => handleCategoryClick("Genshin Impact")}>Genshin Impact</button>
                <button onClick={() => handleCategoryClick("Honkai: Star Rail")}>Honkai: Star Rail</button>
                <button onClick={() => handleCategoryClick("Honkai Impact 3rd")}>Honkai Impact 3rd</button>
              </div>
            </div>

            <div className={`dropdown ${dropdownActive === 'gundam' ? 'active' : ''}`}>
              <button 
                className="nav-btn dropdown-toggle"
                onClick={() => toggleDropdown('gundam')}
              >
                🤖 Gundam Series
              </button>
              <div className="dropdown-menu">
                <button onClick={() => handleCategoryClick("Mobile Suit Gundam")}>Mobile Suit Gundam</button>
                <button onClick={() => handleCategoryClick("Gundam Wing")}>Gundam Wing</button>
                <button onClick={() => handleCategoryClick("Gundam Seed")}>Gundam Seed</button>
              </div>
            </div>

            <div className={`dropdown ${dropdownActive === 'anime' ? 'active' : ''}`}>
              <button 
                className="nav-btn dropdown-toggle"
                onClick={() => toggleDropdown('anime')}
              >
                🎌 Anime
              </button>
              <div className="dropdown-menu">
                <button onClick={() => handleCategoryClick("One Piece")}>One Piece</button>
                <button onClick={() => handleCategoryClick("Demon Slayer")}>Demon Slayer</button>
                <button onClick={() => handleCategoryClick("Jujutsu Kaisen")}>Jujutsu Kaisen</button>
              </div>
            </div>

            {/* Hiển thị menu người dùng trên mobile */}
            {isAuthenticated ? (
              <div className="mobile-user-menu">
                <div className="user-info-mobile">
                  <FaUser />
                  <span className="user-name">{user?.username || user?.name || "Người dùng"}</span>
                  {isAdmin && (
                    <span className="admin-badge-mobile">ADMIN</span>
                  )}
                </div>
                <button className="nav-btn" onClick={handleProfileClick}>
                  👤 Tài khoản
                </button>
                <button className="nav-btn" onClick={handleOrdersClick}>
                  📦 Đơn hàng
                </button>
                {isAdmin && (
                  <button className="nav-btn admin-nav-btn" onClick={handleAdminClick}>
                    <FaTachometerAlt /> Admin Panel
                  </button>
                )}
                <button className="nav-btn" onClick={handleLogout}>
                  🚪 Đăng xuất
                </button>
              </div>
            ) : (
              <div className="mobile-auth-buttons">
                <button className="nav-btn" onClick={handleLogin}>
                  👤 Đăng nhập
                </button>
                <button className="nav-btn" onClick={handleRegister}>
                  📝 Đăng ký
                </button>
              </div>
            )}
          </div>

          {/* Search Bar - Mobile */}
          <div className="mobile-search">
            <div className="search-bar">
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button className="search-btn" onClick={search}>
                <FaSearch />
              </button>
            </div>

            {/* Mobile Cart Button */}
            <div className="mobile-cart">
              <button className="cart-btn-mobile" onClick={handleCartClick}>
                <FaShoppingCart />
                {isAuthenticated && cartCount > 0 && (
                  <span className="cart-badge-mobile">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
                <span>Giỏ hàng</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Header;