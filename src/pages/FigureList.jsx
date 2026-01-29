import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient"; // DÙNG axiosClient THAY VÌ axios
import "../styles/figures.css";

function FigureList() {
  const [figures, setFigures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchFigures();
  }, []);

  const fetchFigures = async () => {
    try {
      console.log("🔍 Fetching all figures...");
      const response = await axiosClient.get("/figures");
      
      console.log("✅ Figures received:", response.data.length);
      
      // XỬ LÝ DỮ LIỆU: ĐẢM BẢO TẤT CẢ ĐỀU CÒN HÀNG
      const processedFigures = response.data.map(figure => ({
        ...figure,
        quantity: figure.quantity || 50, // Mặc định 50 nếu không có
        price: figure.price || 0,
        image: figure.image || "/default-figure.jpg",
        id: figure.id || Math.random().toString(36).substr(2, 9)
      }));
      
      setFigures(processedFigures);
    } catch (err) {
      console.error("❌ Error fetching figures:", err);
      setError("Không thể tải danh sách figure");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    try {
      if (!searchTerm.trim()) {
        fetchFigures();
        return;
      }
      
      console.log("🔍 Searching for:", searchTerm);
      const response = await axiosClient.get(`/figures/search?keyword=${searchTerm}`);
      
      // XỬ LÝ DỮ LIỆU TÌM KIẾM: ĐẢM BẢO CÒN HÀNG
      const processedFigures = response.data.map(figure => ({
        ...figure,
        quantity: figure.quantity || 30, // Mặc định 30 cho kết quả tìm kiếm
        price: figure.price || 0,
        image: figure.image || "/default-figure.jpg"
      }));
      
      setFigures(processedFigures);
    } catch (err) {
      console.error("❌ Search error:", err);
    }
  };

  const handleReset = () => {
    setSearchTerm("");
    fetchFigures();
  };

  // Hàm thêm vào giỏ hàng
  const handleAddToCart = async (figure) => {
    try {
      // Kiểm tra đăng nhập
      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");
      
      if (!token || !user) {
        alert("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng");
        window.location.href = `/login?from=/figures&productId=${figure.id}`;
        return;
      }
      
      const cartItem = {
        productId: figure.id,
        quantity: 1
      };
      
      console.log("🛒 Adding to cart:", cartItem);
      const response = await axiosClient.post("/cart/add", cartItem);
      
      if (response.data.success) {
        alert("✅ Đã thêm vào giỏ hàng!");
      } else {
        alert("❌ " + (response.data.message || "Lỗi không xác định"));
      }
    } catch (error) {
      console.error("❌ Add to cart error:", error);
      
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        alert("⚠️ Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
        window.location.href = "/login";
      } else {
        alert("❌ Lỗi: " + (error.response?.data?.message || "Vui lòng thử lại"));
      }
    }
  };

  if (loading) {
    return (
      <div className="figure-list-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Đang tải danh sách sản phẩm...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="figure-list-container">
        <div className="error-message">
          <h3>⚠️ {error}</h3>
          <button onClick={fetchFigures}>Thử lại</button>
          <button onClick={() => window.location.href = "/"}>Về trang chủ</button>
        </div>
      </div>
    );
  }

  return (
    <div className="figure-list-container">
      <div className="figure-header">
        <h1>🏷️ Danh Sách Figure</h1>
        <div className="header-actions">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Tìm kiếm figure theo tên, series..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button onClick={handleSearch} className="search-btn">🔍 Tìm kiếm</button>
            {searchTerm && (
              <button onClick={handleReset} className="reset-btn">Xóa tìm kiếm</button>
            )}
          </div>
          <div className="total-count">
            Tổng: <strong>{figures.length}</strong> sản phẩm
          </div>
        </div>
      </div>

      {figures.length === 0 ? (
        <div className="no-results">
          <h3>🔍 Không tìm thấy sản phẩm</h3>
          <p>Không có sản phẩm nào phù hợp với tìm kiếm của bạn.</p>
          <button onClick={handleReset}>Xem tất cả sản phẩm</button>
        </div>
      ) : (
        <>
          <div className="figure-grid">
            {figures.map((figure) => (
              <div key={figure.id} className="figure-card">
                <Link to={`/product/${figure.id}`} className="figure-link">
                  <div className="figure-image">
                    <img 
                      src={figure.image} 
                      alt={figure.name}
                      onError={(e) => {
                        console.warn("❌ Image failed to load:", e.target.src);
                        e.target.src = "/default-figure.jpg";
                        e.target.onerror = null;
                      }}
                    />
                  </div>
                  <div className="figure-info">
                    <h3>{figure.name}</h3>
                    {figure.series && <p className="figure-series">📺 {figure.series}</p>}
                    {figure.manufacturer && <p className="figure-manufacturer">🏭 {figure.manufacturer}</p>}
                    {figure.type && <p className="figure-type">🏷️ {figure.type}</p>}
                    {figure.scale && <p className="figure-scale">📏 Tỉ lệ: {figure.scale}</p>}
                    
                    <div className="figure-price">
                      <strong>{figure.price ? figure.price.toLocaleString() + "₫" : "Liên hệ"}</strong>
                    </div>
                    
                    {/* LUÔN HIỂN THỊ CÒN HÀNG */}
                    <div className="figure-stock in-stock">
                      <span className="stock-icon">✓</span>
                      <span className="stock-text">
                        Còn {figure.quantity} sản phẩm
                      </span>
                    </div>
                  </div>
                </Link>
                
                <div className="figure-actions">
                  <button 
                    className="add-to-cart-btn"
                    onClick={() => handleAddToCart(figure)}
                    disabled={figure.quantity <= 0}
                    title="Thêm vào giỏ hàng"
                  >
                    🛒 Thêm vào giỏ
                  </button>
                  
                  <Link to={`/product/${figure.id}`}>
                    <button className="view-detail-btn" title="Xem chi tiết">
                      👁️ Chi tiết
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
          
          <div className="figure-footer">
            <p>Hiển thị <strong>{figures.length}</strong> sản phẩm</p>
            {searchTerm && (
              <p className="search-info">
                Kết quả tìm kiếm cho: <strong>"{searchTerm}"</strong>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default FigureList;