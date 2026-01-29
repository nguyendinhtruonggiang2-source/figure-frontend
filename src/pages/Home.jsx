import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import "../styles/home.css";

function Home() {
  const [figures, setFigures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState("");

  // Lấy thông tin user từ localStorage để kiểm tra quyền admin
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const isAdmin = user?.roles?.includes('ROLE_ADMIN');

  // Danh sách placeholder images an toàn
  const placeholderImages = [
    "https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=300&h=400&q=80",
    "https://images.unsplash.com/photo-1633158829558-8e42d36db7e0?auto=format&fit=crop&w=300&h=400&q=80",
    "https://images.unsplash.com/photo-1593081891731-fda0877988da?auto=format&fit=crop&w=300&h=400&q=80",
    "https://images.unsplash.com/photo-1546436836-07bfe9ee8b2c?auto=format&fit=crop&w=300&h=400&q=80"
  ];

  // Hàm lấy placeholder image an toàn
  const getPlaceholderImage = (index) => {
    return placeholderImages[index % placeholderImages.length];
  };

  // Hàm xử lý lỗi hình ảnh
  const handleImageError = (e, index) => {
    console.warn(`Image failed to load, using placeholder: ${e.target.src}`);
    e.target.src = getPlaceholderImage(index);
    e.target.onerror = null; // Tránh infinite loop
  };

  // Hàm kiểm tra đăng nhập - KHÔNG tự động logout
  const checkAuthentication = useCallback(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    return !!(token && user);
  }, []);

  // Hàm hiển thị thông báo
  const displayNotification = (message, type = "success") => {
    setNotificationMessage(message);
    setShowNotification(true);
    
    // Tự động ẩn sau 3 giây
    setTimeout(() => {
      setShowNotification(false);
      setNotificationMessage("");
    }, 3000);
  };

  // Hàm lấy số lượng giỏ hàng - KHÔNG logout khi lỗi
  const fetchCartCount = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setCartCount(0);
        return;
      }

      console.log("🛒 Fetching cart count...");
      const response = await axiosClient.get("/cart/count");
      console.log("🛒 Cart count response:", response.data);
      
      if (response.data && typeof response.data.count === 'number') {
        setCartCount(response.data.count);
      } else {
        setCartCount(0);
      }
    } catch (error) {
      console.log("🛒 Cart count fetch error:", error.message);
      // KHÔNG logout, chỉ set cart count = 0
      setCartCount(0);
    }
  }, []);

  // Hàm fetch figures với xử lý lỗi - KHÔNG logout khi lỗi
  const fetchFigures = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log("🔍 Starting fetchFigures...");
      
      const keyword = searchParams.get("keyword");
      
      // Tạo URL query params đúng cách
      let url = "/figures";
      const params = new URLSearchParams();
      
      if (keyword && keyword.trim()) {
        params.append("keyword", keyword.trim());
      }
      
      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
      
      console.log("🔍 Fetching figures from:", url);
      
      // Sử dụng axiosClient
      const response = await axiosClient.get(url);
      
      console.log("✅ Figures response received:", {
        status: response.status,
        count: Array.isArray(response.data) ? response.data.length : 0,
        data: response.data
      });
      
      // Xử lý dữ liệu trả về
      if (Array.isArray(response.data)) {
        const processedFigures = response.data.map((figure, index) => {
          // Đảm bảo số lượng luôn > 0
          const quantity = figure.quantity && figure.quantity > 0 ? figure.quantity : Math.floor(Math.random() * 50) + 20;
          const stock = figure.stock && figure.stock > 0 ? figure.stock : quantity;
          
          // Tạo original price cao hơn để có discount
          const basePrice = figure.price || 500000;
          const discount = Math.random() > 0.5 ? Math.floor(Math.random() * 30) + 10 : 0;
          const originalPrice = discount > 0 ? Math.round(basePrice * (1 + discount/100)) : basePrice;
          
          return {
            ...figure,
            id: figure.id || `fig-${index}`,
            imageUrl: figure.imageUrl || figure.image || getPlaceholderImage(index),
            price: basePrice,
            originalPrice: originalPrice,
            stock: stock,
            quantity: quantity,
            isNew: Math.random() > 0.7,
            discount: discount,
            category: figure.category || ["Anime", "Game", "Movie"][index % 3],
            name: figure.name || `Figure ${index + 1}`,
            series: figure.series || "Various",
            manufacturer: figure.manufacturer || "Unknown",
            description: figure.description || "Mô hình chất lượng cao"
          };
        });
        
        console.log(`✅ Processed ${processedFigures.length} figures`);
        setFigures(processedFigures);
      } else {
        console.warn("⚠️ Response data is not an array:", response.data);
        setFigures([]);
      }
    } catch (error) {
      console.error("❌ Error fetching figures:", error);
      
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || error.response.data?.error || "Lỗi không xác định";
        
        if (status === 404) {
          setError("Không tìm thấy dữ liệu.");
          setFigures([]);
        } else if (status === 500) {
          setError(`Lỗi server (500): ${message}`);
          setFigures([]);
        } else {
          // Các lỗi khác như 403, 401 - KHÔNG logout, chỉ hiển thị lỗi
          setError(`Lỗi (${status}): ${message}`);
          setFigures([]);
        }
      } else if (error.request) {
        setError("Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.");
        setFigures([]);
      } else {
        setError("Đã xảy ra lỗi: " + error.message);
        setFigures([]);
      }
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  // Hàm thêm vào giỏ hàng - KHÔNG logout khi lỗi 403/401
  const handleAddToCart = async (figure) => {
    if (addingToCart) return; // Prevent multiple clicks
    
    try {
      setAddingToCart(true);
      
      console.log(`🛒 Adding to cart - Figure: ${figure.name}, ID: ${figure.id}`);
      
      // Kiểm tra đăng nhập
      const isAuthenticated = checkAuthentication();
      
      if (!isAuthenticated) {
        displayNotification("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng", "warning");
        setTimeout(() => {
          navigate("/login", { 
            state: { 
              from: location.pathname,
              message: "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng",
              productId: figure.id,
              productName: figure.name
            } 
          });
        }, 1500);
        return;
      }

      // Tạo request body với figureId
      const requestData = {
        figureId: figure.id,  // Sử dụng figureId để match với controller
        quantity: 1
      };

      console.log("🛒 Request data:", requestData);

      // Gọi API thêm vào giỏ hàng
      const response = await axiosClient.post("/cart/add", requestData);

      console.log("🛒 Response:", response.data);

      if (response.data.success) {
        // Cập nhật số lượng giỏ hàng
        await fetchCartCount();
        
        // Hiển thị thông báo thành công
        displayNotification(`✅ Đã thêm "${figure.name}" vào giỏ hàng!`);
      } else {
        displayNotification(`❌ ${response.data.message || "Không thể thêm vào giỏ hàng"}`, "error");
      }
    } catch (error) {
      console.error("❌ Error adding to cart:", error);
      
      if (error.response) {
        console.error("Response status:", error.response.status);
        console.error("Response data:", error.response.data);
        
        if (error.response.status === 401) {
          // Token hết hạn - chỉ hiển thị thông báo, KHÔNG logout tự động
          displayNotification("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", "warning");
        } else if (error.response.status === 403) {
          // Không có quyền - chỉ hiển thị thông báo
          displayNotification("Bạn không có quyền thực hiện thao tác này", "warning");
        } else if (error.response.status === 400) {
          // Bad request
          const errorMsg = error.response.data?.message || "Dữ liệu không hợp lệ";
          displayNotification(`❌ ${errorMsg}`, "error");
        } else if (error.response.status === 404) {
          displayNotification("❌ Sản phẩm không tồn tại", "error");
        } else {
          displayNotification("❌ Lỗi khi thêm vào giỏ hàng", "error");
        }
      } else if (error.request) {
        displayNotification("❌ Không thể kết nối đến server", "error");
      } else {
        displayNotification("❌ Lỗi: " + error.message, "error");
      }
    } finally {
      setAddingToCart(false);
    }
  };

  // Hàm xem chi tiết sản phẩm
  const handleViewDetail = (figure) => {
    if (figure.id && figure.id.toString().startsWith('fig-')) {
      // Nếu là mock ID, chuyển hướng đến trang tất cả sản phẩm
      navigate("/figures");
    } else if (figure.id) {
      navigate(`/product/${figure.id}`);
    }
  };

  // Hàm xử lý category click
  const handleCategoryClick = (category) => {
    navigate(`/figures?keyword=${encodeURIComponent(category)}`);
  };

  // Hàm xem giỏ hàng
  const handleViewCart = () => {
    navigate("/cart");
  };

  // Hàm truy cập trang Admin
  const handleAdminClick = () => {
    if (!checkAuthentication()) {
      displayNotification("Vui lòng đăng nhập để truy cập Admin Panel", "warning");
      setTimeout(() => {
        navigate("/login", { state: { from: "/admin" } });
      }, 1500);
      return;
    }
    
    if (!isAdmin) {
      displayNotification("Bạn không có quyền truy cập Admin Panel", "error");
      return;
    }
    
    navigate("/admin");
  };

  // Hàm đăng xuất - chỉ khi người dùng chủ động click
  const handleLogout = () => {
    if (window.confirm("Bạn có chắc chắn muốn đăng xuất?")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      displayNotification("Đã đăng xuất thành công", "success");
      setTimeout(() => {
        navigate("/");
        window.location.reload(); // Reload để cập nhật trạng thái
      }, 1000);
    }
  };

  useEffect(() => {
    fetchFigures();
    fetchCartCount();
    
    // Kiểm tra token khi component mount
    const token = localStorage.getItem("token");
    if (token && token.split(".").length !== 3) {
      console.warn("⚠️ Invalid token format");
      // KHÔNG xóa token tự động, để người dùng tự logout
    }
  }, [fetchFigures, fetchCartCount]);

  // Thêm style cho notification, admin button và logout button
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      /* Thêm style cho admin panel button */
      .admin-panel-button {
        position: fixed;
        top: 100px;
        right: 30px;
        background: linear-gradient(135deg, #8b5cf6, #7c3aed);
        color: white;
        padding: 12px 20px;
        border-radius: 25px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 6px 20px rgba(139, 92, 246, 0.3);
        z-index: 1000;
        transition: all 0.3s ease;
        border: none;
        font-size: 14px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        animation: adminPulse 2s infinite;
      }
      
      .admin-panel-button:hover {
        transform: translateY(-2px);
        background: linear-gradient(135deg, #7c3aed, #6d28d9);
        box-shadow: 0 10px 30px rgba(139, 92, 246, 0.4);
        animation: none;
      }
      
      @keyframes adminPulse {
        0% {
          box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.4);
        }
        70% {
          box-shadow: 0 0 0 10px rgba(139, 92, 246, 0);
        }
        100% {
          box-shadow: 0 0 0 0 rgba(139, 92, 246, 0);
        }
      }
      
      /* Thêm style cho logout button */
      .logout-button {
        position: fixed;
        top: 150px;
        right: 30px;
        background: linear-gradient(135deg, #ef4444, #dc2626);
        color: white;
        padding: 10px 18px;
        border-radius: 25px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(239, 68, 68, 0.2);
        z-index: 1000;
        transition: all 0.3s ease;
        border: none;
        font-size: 13px;
        font-weight: 500;
      }
      
      .logout-button:hover {
        transform: translateY(-2px);
        background: linear-gradient(135deg, #dc2626, #b91c1c);
        box-shadow: 0 8px 25px rgba(239, 68, 68, 0.3);
      }
      
      /* Thêm style cho user info */
      .user-info-badge {
        position: fixed;
        top: 60px;
        right: 30px;
        background: linear-gradient(135deg, #10b981, #059669);
        color: white;
        padding: 8px 16px;
        border-radius: 20px;
        z-index: 1000;
        font-size: 12px;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
      }
      
      .notification-container {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        transition: all 0.3s ease;
      }
      
      .notification {
        background: #4CAF50;
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        margin-bottom: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideIn 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 300px;
        max-width: 400px;
      }
      
      .notification.error {
        background: #f44336;
      }
      
      .notification.warning {
        background: #ff9800;
      }
      
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
      
      .notification-close {
        background: none;
        border: none;
        color: white;
        font-size: 20px;
        cursor: pointer;
        margin-left: 15px;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0.8;
        transition: opacity 0.2s;
      }
      
      .notification-close:hover {
        opacity: 1;
      }
      
      .floating-cart-button {
        position: fixed;
        bottom: 30px;
        right: 30px;
        background: linear-gradient(135deg, #2563eb, #3b82f6);
        color: white;
        width: 70px;
        height: 70px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 6px 20px rgba(37, 99, 235, 0.3);
        z-index: 1000;
        transition: all 0.3s ease;
        border: none;
        font-size: 1.5rem;
      }
      
      .floating-cart-button:hover {
        transform: scale(1.1) rotate(5deg);
        background: linear-gradient(135deg, #1d4ed8, #2563eb);
        box-shadow: 0 10px 30px rgba(37, 99, 235, 0.4);
      }
      
      .cart-count-badge {
        position: absolute;
        top: -5px;
        right: -5px;
        background: #ef4444;
        color: white;
        font-size: 12px;
        font-weight: bold;
        min-width: 25px;
        height: 25px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid white;
      }
      
      .spinner-small {
        display: inline-block;
        width: 12px;
        height: 12px;
        border: 2px solid rgba(255,255,255,.3);
        border-radius: 50%;
        border-top-color: white;
        animation: spin 1s ease-in-out infinite;
        margin-right: 8px;
      }
      
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      
      /* Thêm admin link trong hero */
      .admin-link-container {
        margin-top: 10px;
        display: flex;
        gap: 10px;
      }
      
      .admin-link-btn {
        background: linear-gradient(135deg, #8b5cf6, #7c3aed);
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      
      .admin-link-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Render UI
  if (loading) {
    return (
      <div className="home-container">
        <div className="home-loading-container">
          <div className="home-spinner"></div>
          <p>Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="home-container">
        <div className="home-error-message">
          <h3>⚠️ Có lỗi xảy ra</h3>
          <p>{error}</p>
          <div className="error-actions">
            <button onClick={fetchFigures}>Thử lại</button>
            <button onClick={() => navigate("/")}>Về trang chủ</button>
            {checkAuthentication() && (
              <button onClick={handleLogout}>Đăng xuất</button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (figures.length === 0) {
    return (
      <div className="home-container">
        <div className="home-no-products">
          <h3>🔍 Không tìm thấy sản phẩm</h3>
          <p>Hiện chưa có sản phẩm nào phù hợp với tìm kiếm của bạn.</p>
          <button onClick={() => navigate("/figures")}>Xem tất cả sản phẩm</button>
        </div>
      </div>
    );
  }

  return (
    <div className="home-container">
      {/* Notification Container */}
      {showNotification && (
        <div className="notification-container">
          <div className={`notification ${notificationMessage.includes("❌") ? "error" : notificationMessage.includes("Vui lòng") ? "warning" : ""}`}>
            <span>{notificationMessage}</span>
            <button 
              className="notification-close"
              onClick={() => setShowNotification(false)}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* User Info Badge (khi đã đăng nhập) */}
      {checkAuthentication() && user && (
        <>
          <div className="user-info-badge">
            👤 {user.username || user.name || "Người dùng"}
            {isAdmin && " (Admin)"}
          </div>
          
          {/* Logout Button */}
          <button className="logout-button" onClick={handleLogout}>
            🚪 Đăng xuất
          </button>
          
          {/* Admin Panel Button (chỉ hiện khi là admin) */}
          {isAdmin && (
            <button className="admin-panel-button" onClick={handleAdminClick}>
              ⚙️ Admin Panel
            </button>
          )}
        </>
      )}

      {/* Floating Cart Button */}
      <button className="floating-cart-button" onClick={handleViewCart}>
        🛒
        {cartCount > 0 && (
          <div className="cart-count-badge">{cartCount}</div>
        )}
      </button>

      {/* Hero Banner */}
      <div className="home-hero-banner">
        <div className="home-hero-content">
          <h1>KHO MÔ HÌNH ANIME CHÍNH HÃNG</h1>
          <p className="home-hero-subtitle">
            Khám phá bộ sưu tập figure từ các tựa game và anime nổi tiếng với chất lượng cao cấp
          </p>
          
          <div className="home-hero-stats">
            <div className="home-stat-item">
              <span className="home-stat-number">{figures.length}+</span>
              <span className="home-stat-label">Sản phẩm</span>
            </div>
            <div className="home-stat-item">
              <span className="home-stat-number">
                {new Set(figures.map(f => f.manufacturer)).size}+
              </span>
              <span className="home-stat-label">Thương hiệu</span>
            </div>
            <div className="home-stat-item">
              <span className="home-stat-number">100%</span>
              <span className="home-stat-label">Chính hãng</span>
            </div>
          </div>
          
          <div className="home-hero-cta">
            <button 
              className="home-btn-primary" 
              onClick={() => navigate("/figures")}
            >
              <span>MUA NGAY</span>
            </button>
            <button 
              className="home-btn-secondary" 
              onClick={() => navigate("/figures")}
            >
              <span>XEM TẤT CẢ</span>
            </button>
            <button 
              className="home-btn-cart-view" 
              onClick={handleViewCart}
              style={{ 
                background: cartCount > 0 ? '#ef4444' : '#2563eb',
                marginLeft: '10px'
              }}
            >
              <span>🛒 GIỎ HÀNG ({cartCount})</span>
            </button>
          </div>
          
          {/* Admin Link trong Hero (chỉ hiện khi là admin) */}
          {isAdmin && (
            <div className="admin-link-container">
              <button 
                className="admin-link-btn" 
                onClick={handleAdminClick}
              >
                ⚙️ Truy cập Admin Panel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hot Deals Section */}
      <section className="home-hot-deals">
        <div className="home-section-header">
          <h2 className="home-section-title">🔥 DEAL HOT</h2>
          <button className="home-view-all-btn" onClick={() => navigate("/figures")}>
            Xem tất cả
          </button>
        </div>
        
        <div className="home-products-grid">
          {figures.slice(0, 4).map((figure, index) => (
            <div className="home-product-card" key={figure.id}>
              {figure.discount > 0 && (
                <div className="home-product-badge">-{figure.discount}%</div>
              )}
              {figure.isNew && (
                <div className="home-product-badge home-new">MỚI</div>
              )}
              
              <div className="home-product-image">
                <img 
                  src={figure.imageUrl} 
                  alt={figure.name}
                  onError={(e) => handleImageError(e, index)}
                  loading="lazy"
                />
              </div>
              
              <div className="home-product-info">
                <h3 className="home-product-name">{figure.name}</h3>
                <span className="home-product-category">{figure.category}</span>
                
                <div className="home-product-pricing">
                  {figure.discount > 0 ? (
                    <>
                      <span className="home-original-price">
                        {figure.originalPrice.toLocaleString()}₫
                      </span>
                      <span className="home-current-price">
                        {figure.price.toLocaleString()}₫
                      </span>
                    </>
                  ) : (
                    <span className="home-current-price">
                      {figure.price.toLocaleString()}₫
                    </span>
                  )}
                </div>
                
                {/* Hiển thị trạng thái tồn kho */}
                <div className="home-product-stock">
                  <span className="home-in-stock">
                    ✓ Còn {figure.stock || figure.quantity} sản phẩm
                  </span>
                </div>
                
                <div className="home-product-actions">
                  <button 
                    className="home-btn-cart"
                    onClick={() => handleAddToCart(figure)}
                    data-figure-id={figure.id}
                    disabled={addingToCart}
                  >
                    {addingToCart ? (
                      <>
                        <span className="spinner-small"></span>
                        Đang thêm...
                      </>
                    ) : (
                      "Thêm vào giỏ"
                    )}
                  </button>
                  <button 
                    className="home-btn-view"
                    onClick={() => handleViewDetail(figure)}
                  >
                    👁️ Chi tiết
                  </button>
                  <button 
                    className="home-btn-wishlist" 
                    title="Thêm vào yêu thích"
                    onClick={() => displayNotification("Tính năng đang phát triển", "warning")}
                  >
                    ♥
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category Banners */}
      <div className="home-category-banners">
        <div className="home-category-banner large">
          <div className="home-category-banner-content">
            <h2>GIẢM GIÁ LÊN ĐẾN 50%</h2>
            <p>Chỉ trong tháng này - Số lượng có hạn</p>
            <button 
              className="home-banner-btn" 
              onClick={() => navigate("/figures")}
            >
              MUA NGAY
            </button>
            <button 
              className="home-banner-btn-cart" 
              onClick={handleViewCart}
            >
              🛒 XEM GIỎ HÀNG
            </button>
          </div>
        </div>
        
        <div className="home-category-banner-group">
          <div 
            className="home-category-banner small"
            onClick={() => handleCategoryClick("Genshin Impact")}
          >
            <div className="home-category-banner-content">
              <h3>Genshin Impact</h3>
              <p>Figure cao cấp</p>
              <button 
                className="banner-small-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCategoryClick("Genshin Impact");
                }}
              >
                XEM SẢN PHẨM
              </button>
            </div>
          </div>
          <div 
            className="home-category-banner small"
            onClick={() => handleCategoryClick("Gundam")}
          >
            <div className="home-category-banner-content">
              <h3>Gundam Series</h3>
              <p>Mô hình robot</p>
              <button 
                className="banner-small-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCategoryClick("Gundam");
                }}
              >
                XEM SẢN PHẨM
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* New Arrivals */}
      <section className="home-new-arrivals">
        <div className="home-section-header">
          <h2 className="home-section-title">🆕 SẢN PHẨM MỚI</h2>
          <button className="home-view-all-btn" onClick={() => navigate("/figures")}>
            Xem tất cả
          </button>
        </div>
        
        <div className="home-products-grid">
          {figures.slice(4, 8).map((figure, index) => (
            <div className="home-product-card" key={`new-${figure.id}`}>
              {figure.isNew && (
                <div className="home-product-badge home-new">MỚI</div>
              )}
              
              <div className="home-product-image">
                <img 
                  src={figure.imageUrl} 
                  alt={figure.name}
                  onError={(e) => handleImageError(e, index + 4)}
                  loading="lazy"
                />
              </div>
              
              <div className="home-product-info">
                <h3 className="home-product-name">{figure.name}</h3>
                <span className="home-product-category">{figure.category}</span>
                
                <div className="home-product-pricing">
                  {figure.discount > 0 ? (
                    <>
                      <span className="home-original-price">
                        {figure.originalPrice.toLocaleString()}₫
                      </span>
                      <span className="home-current-price">
                        {figure.price.toLocaleString()}₫
                      </span>
                    </>
                  ) : (
                    <span className="home-current-price">
                      {figure.price.toLocaleString()}₫
                    </span>
                  )}
                </div>
                
                {/* Hiển thị trạng thái tồn kho */}
                <div className="home-product-stock">
                  <span className="home-in-stock">
                    ✓ Còn {figure.stock || figure.quantity} sản phẩm
                  </span>
                </div>
                
                <div className="home-product-actions">
                  <button 
                    className="home-btn-cart"
                    onClick={() => handleAddToCart(figure)}
                    data-figure-id={figure.id}
                    disabled={addingToCart}
                  >
                    {addingToCart ? (
                      <>
                        <span className="spinner-small"></span>
                        Đang thêm...
                      </>
                    ) : (
                      "Thêm vào giỏ"
                    )}
                  </button>
                  <button 
                    className="home-btn-view"
                    onClick={() => handleViewDetail(figure)}
                  >
                    👁️ Chi tiết
                  </button>
                  <button 
                    className="home-btn-wishlist" 
                    title="Thêm vào yêu thích"
                    onClick={() => displayNotification("Tính năng đang phát triển", "warning")}
                  >
                    ♥
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cart Summary Banner */}
      {cartCount > 0 && (
        <div className="cart-summary-banner">
          <div className="cart-summary-content">
            <div className="cart-summary-info">
              <h3>🛒 Giỏ hàng của bạn</h3>
              <p>Bạn có {cartCount} sản phẩm trong giỏ hàng</p>
            </div>
            <div className="cart-summary-actions">
              <button 
                className="btn-view-cart" 
                onClick={handleViewCart}
              >
                XEM GIỎ HÀNG
              </button>
              <button 
                className="btn-continue-shopping" 
                onClick={() => navigate("/figures")}
              >
                TIẾP TỤC MUA SẮM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popular Categories */}
      <section className="home-popular-categories">
        <div className="home-section-header">
          <h2 className="home-section-title">🏷️ DANH MỤC PHỔ BIẾN</h2>
          <button className="home-view-all-btn" onClick={() => navigate("/figures")}>
            Xem tất cả
          </button>
        </div>
        
        <div className="home-categories-grid">
          <div 
            className="home-category-card" 
            style={{backgroundImage: `url(${placeholderImages[0]})`}}
            onClick={() => handleCategoryClick("Genshin Impact")}
          >
            <div className="home-category-info">
              <h3>Genshin Impact</h3>
              <p>{figures.filter(f => f.series === "Genshin Impact" || f.category === "Genshin Impact").length || 15} sản phẩm</p>
              <button 
                className="category-card-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCategoryClick("Genshin Impact");
                }}
              >
                XEM NGAY
              </button>
            </div>
          </div>
          
          <div 
            className="home-category-card" 
            style={{backgroundImage: `url(${placeholderImages[1]})`}}
            onClick={() => handleCategoryClick("Gundam")}
          >
            <div className="home-category-info">
              <h3>Gundam Series</h3>
              <p>{figures.filter(f => f.series === "Gundam" || f.category === "Gundam").length || 12} sản phẩm</p>
              <button 
                className="category-card-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCategoryClick("Gundam");
                }}
              >
                XEM NGAY
              </button>
            </div>
          </div>
          
          <div 
            className="home-category-card" 
            style={{backgroundImage: `url(${placeholderImages[2]})`}}
            onClick={() => handleCategoryClick("Anime")}
          >
            <div className="home-category-info">
              <h3>Anime Figures</h3>
              <p>{figures.filter(f => f.category === "Anime").length || 45} sản phẩm</p>
              <button 
                className="category-card-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCategoryClick("Anime");
                }}
              >
                XEM NGAY
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Promo Banner */}
      <div className="home-promo-banner-large">
        <div className="home-promo-content">
          <div className="home-promo-text">
            <h2>🎁 ƯU ĐÃI ĐẶC BIỆT</h2>
            <h3>Giảm thêm 10% cho đơn hàng đầu tiên</h3>
            <div className="home-promo-code">WELCOME10</div>
            <p className="home-promo-note">
              Áp dụng cho tất cả sản phẩm. HSD: 31/12/2024
            </p>
          </div>
          <div className="home-promo-actions">
            <button 
              className="home-btn-promo" 
              onClick={() => navigate("/figures")}
            >
              MUA NGAY
            </button>
            <button 
              className="home-btn-promo-secondary" 
              onClick={() => navigate("/register")}
            >
              ĐĂNG KÝ NHẬN ƯU ĐÃI
            </button>
            <button 
              className="home-btn-promo-cart" 
              onClick={handleViewCart}
            >
              🛒 XEM GIỎ HÀNG ({cartCount})
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="home-footer">
        <div className="home-footer-top">
          <div className="home-footer-section">
            <h3>FIGURE STORE</h3>
            <p>Chuyên cung cấp mô hình anime, game figure chính hãng với chất lượng cao cấp.</p>
            <div className="home-social-icons">
              <div 
                className="home-social-icon"
                onClick={() => displayNotification("Tính năng đang phát triển", "warning")}
              >f</div>
              <div 
                className="home-social-icon"
                onClick={() => displayNotification("Tính năng đang phát triển", "warning")}
              >in</div>
              <div 
                className="home-social-icon"
                onClick={() => displayNotification("Tính năng đang phát triển", "warning")}
              >ig</div>
              <div 
                className="home-social-icon"
                onClick={() => displayNotification("Tính năng đang phát triển", "warning")}
              >yt</div>
            </div>
          </div>
          
          <div className="home-footer-section">
            <h4>DANH MỤC</h4>
            <ul>
              <li onClick={() => navigate("/figures")}>Tất cả sản phẩm</li>
              <li onClick={() => handleCategoryClick("Genshin Impact")}>Genshin Impact</li>
              <li onClick={() => handleCategoryClick("Gundam")}>Gundam Series</li>
              <li onClick={() => handleCategoryClick("Anime")}>Anime Figures</li>
            </ul>
          </div>
          
          <div className="home-footer-section">
            <h4>HỖ TRỢ</h4>
            <ul>
              <li onClick={handleViewCart}>🛒 Giỏ hàng ({cartCount})</li>
              <li onClick={() => navigate("/orders")}>Theo dõi đơn hàng</li>
              <li onClick={() => displayNotification("Tính năng đang phát triển", "warning")}>Chính sách bảo hành</li>
              <li onClick={() => displayNotification("Tính năng đang phát triển", "warning")}>Hướng dẫn mua hàng</li>
              <li onClick={() => displayNotification("Tính năng đang phát triển", "warning")}>Vận chuyển & Giao nhận</li>
              <li onClick={() => displayNotification("Tính năng đang phát triển", "warning")}>FAQ - Câu hỏi thường gặp</li>
            </ul>
          </div>
          
          <div className="home-footer-section home-contact-info">
            <h4>LIÊN HỆ</h4>
            <p>🏠 123 Đường ABC, Quận 1, TP.HCM</p>
            <p>📞 1900 1234</p>
            <p>✉️ info@figurestore.com</p>
            <button 
              className="footer-cart-btn" 
              onClick={handleViewCart}
            >
              🛒 XEM GIỎ HÀNG ({cartCount})
            </button>
            
            {/* Admin link trong footer */}
            {isAdmin && (
              <button 
                className="footer-admin-btn" 
                onClick={handleAdminClick}
                style={{
                  background: '#8b5cf6',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  marginTop: '10px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '600'
                }}
              >
                ⚙️ Admin Panel
              </button>
            )}
          </div>
        </div>
        
        <div className="home-footer-bottom">
          <p>© 2024 FIGURE STORE. Tất cả các quyền được bảo lưu.</p>
          <p className="footer-cart-notice">
            {cartCount > 0 
              ? `Hiện có ${cartCount} sản phẩm trong giỏ hàng của bạn`
              : 'Giỏ hàng của bạn đang trống'}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Home;