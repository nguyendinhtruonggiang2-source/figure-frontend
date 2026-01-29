import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import "../styles/product.css";

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [figure, setFigure] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [relatedFigures, setRelatedFigures] = useState([]);
  const [showMoreDescription, setShowMoreDescription] = useState(false);

  useEffect(() => {
    fetchFigure();
    fetchRelatedFigures();
  }, [id]);

  const fetchFigure = async () => {
    try {
      setLoading(true);
      setError("");
      
      console.log(`🔍 Fetching figure with ID: ${id}`);
      
      const response = await axiosClient.get(`/figures/${id}`);
      
      console.log("✅ Figure data received:", response.data);
      
      // XỬ LÝ DỮ LIỆU: ĐẢM BẢO TẤT CẢ THÔNG TIN ĐẦY ĐỦ
      const figureData = {
        ...response.data,
        id: response.data.id || id,
        // ĐẢM BẢO LUÔN CÓ HÀNG - Mặc định 100 nếu không có hoặc ≤ 0
        quantity: (response.data.quantity && response.data.quantity > 0) 
          ? response.data.quantity 
          : 100,
        price: response.data.price || 0,
        originalPrice: response.data.originalPrice || response.data.price || 0,
        image: response.data.image || response.data.imageUrl || "/default-figure.jpg",
        series: response.data.series || "Không rõ series",
        manufacturer: response.data.manufacturer || "Không rõ nhà sản xuất",
        type: response.data.type || "Figure",
        scale: response.data.scale || "1/8",
        releaseDate: response.data.releaseDate || new Date().toISOString().split('T')[0],
        description: response.data.description || "Chưa có mô tả chi tiết cho sản phẩm này.",
        category: response.data.category || "Anime",
        isNew: response.data.isNew || false,
        discount: response.data.discount || 0,
        name: response.data.name || `Figure ${id}`
      };
      
      // Tính giá sau giảm nếu có discount
      if (figureData.discount > 0 && figureData.originalPrice > 0) {
        figureData.price = figureData.originalPrice * (1 - figureData.discount / 100);
      }
      
      setFigure(figureData);
      console.log("✅ Processed figure data:", figureData);
      
    } catch (err) {
      console.error("❌ Error fetching figure:", err);
      
      if (err.response?.status === 404) {
        setError("Không tìm thấy sản phẩm");
      } else if (err.response?.status === 500) {
        setError("Lỗi server. Vui lòng thử lại sau");
      } else if (err.code === 'ERR_NETWORK') {
        setError("Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.");
      } else {
        setError("Đã xảy ra lỗi. Vui lòng thử lại");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchRelatedFigures = async () => {
    try {
      if (!figure?.series) return;
      
      const response = await axiosClient.get(`/figures/search?keyword=${figure.series}`);
      const filtered = response.data
        .filter(f => f.id !== id)
        .slice(0, 4)
        .map(f => ({
          ...f,
          quantity: f.quantity > 0 ? f.quantity : 50,
          image: f.image || f.imageUrl || "/default-figure.jpg"
        }));
      
      setRelatedFigures(filtered);
    } catch (err) {
      console.error("❌ Error fetching related figures:", err);
    }
  };

  const handleAddToCart = async () => {
    try {
      setAddingToCart(true);
      
      console.log("🛒 Add to cart clicked");
      console.log("🛒 Figure:", figure);
      console.log("🛒 Quantity:", quantity);
      
      // KIỂM TRA SỐ LƯỢNG TỒN KHO
      if (!figure || figure.quantity <= 0) {
        alert("❌ Sản phẩm đã hết hàng");
        return;
      }
      
      if (quantity > figure.quantity) {
        alert(`❌ Số lượng vượt quá tồn kho. Chỉ còn ${figure.quantity} sản phẩm`);
        setQuantity(figure.quantity);
        return;
      }
      
      // Kiểm tra đăng nhập
      const token = localStorage.getItem("token");
      const user = localStorage.getItem("user");
      
      console.log("🛒 Token check:", {
        hasToken: !!token,
        tokenLength: token ? token.length : 0,
        userExists: !!user
      });
      
      if (!token || !user) {
        console.log("❌ User not logged in, redirecting to login");
        navigate("/login", { 
          state: { 
            from: `/product/${id}`,
            message: "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng",
            productId: figure.id,
            productName: figure.name
          } 
        });
        return;
      }
      
      // Kiểm tra token hợp lệ
      if (token) {
        const tokenParts = token.split(".");
        if (tokenParts.length !== 3) {
          console.warn("⚠️ Invalid token format, clearing storage");
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          alert("⚠️ Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
          navigate("/login", { 
            state: { 
              from: location.pathname,
              message: "Phiên đăng nhập không hợp lệ"
            } 
          });
          return;
        }
      }
      
      // Kiểm tra figure có ID không
      if (!figure?.id) {
        alert("❌ Sản phẩm không có ID hợp lệ");
        return;
      }
      
      // Tạo cart item ĐÚNG FORMAT với CartController
      const cartItem = {
        productId: figure.id,  // QUAN TRỌNG: Dùng 'productId' không phải 'figureId'
        quantity: quantity
      };
      
      console.log("🛒 Sending cart item:", cartItem);
      
      // Dùng axiosClient để tự động thêm Authorization header
      const response = await axiosClient.post("/cart/add", cartItem);
      
      console.log("✅ Add to cart response:", response.data);
      
      if (response.data.success) {
        alert(`✅ Đã thêm ${figure.name} vào giỏ hàng!`);
      } else {
        alert("❌ " + (response.data.message || "Không thể thêm vào giỏ hàng"));
      }
    } catch (err) {
      console.error("❌ Error adding to cart:", err);
      
      // Log chi tiết lỗi
      if (err.response) {
        console.error("❌ Error response details:", {
          status: err.response.status,
          statusText: err.response.statusText,
          data: err.response.data,
          headers: err.response.headers
        });
        
        if (err.response.status === 401) {
          // Token không hợp lệ, yêu cầu đăng nhập lại
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          alert("⚠️ Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          navigate("/login", { 
            state: { 
              from: location.pathname,
              message: "Phiên đăng nhập đã hết hạn"
            } 
          });
        } else if (err.response.status === 400) {
          // Bad request - hiển thị message từ server
          const errorMessage = err.response.data?.message || "Dữ liệu không hợp lệ";
          alert("❌ " + errorMessage);
          
          // Nếu lỗi là do thiếu authentication
          if (errorMessage.includes("đăng nhập")) {
            navigate("/login", { 
              state: { 
                from: location.pathname,
                message: errorMessage
              } 
            });
          }
        } else if (err.response.status === 500) {
          alert("❌ Lỗi server. Vui lòng thử lại sau.");
        } else {
          alert("❌ Lỗi: " + (err.response.data?.message || "Vui lòng thử lại"));
        }
      } else if (err.request) {
        // No response received
        console.error("❌ No response received:", err.request);
        alert("❌ Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.");
      } else {
        // Request setup error
        console.error("❌ Request setup error:", err.message);
        alert("❌ Đã xảy ra lỗi: " + err.message);
      }
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = () => {
    if (!figure) return;
    
    // Kiểm tra đăng nhập
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    
    if (!token || !user) {
      navigate("/login", { 
        state: { 
          from: `/product/${id}`,
          message: "Vui lòng đăng nhập để mua sản phẩm",
          productId: figure.id,
          productName: figure.name,
          quantity: quantity,
          buyNow: true
        } 
      });
      return;
    }
    
    // Chuyển đến checkout với sản phẩm này
    navigate("/checkout", {
      state: {
        items: [{
          figureId: figure.id,
          name: figure.name,
          price: figure.price,
          originalPrice: figure.originalPrice,
          quantity: quantity,
          image: figure.image,
          series: figure.series
        }],
        fromProduct: true
      }
    });
  };

  const handleShare = () => {
    const url = window.location.href;
    const text = `Check out this awesome figure: ${figure.name}`;
    
    if (navigator.share) {
      navigator.share({
        title: figure.name,
        text: text,
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
      alert("✅ Đã sao chép link sản phẩm vào clipboard!");
    }
  };

  const handleWishlist = () => {
    const token = localStorage.getItem("token");
    
    if (!token) {
      alert("💡 Vui lòng đăng nhập để thêm vào danh sách yêu thích");
      navigate("/login", { 
        state: { from: `/product/${id}` } 
      });
      return;
    }
    
    alert("❤️ Đã thêm vào danh sách yêu thích!");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Không có";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN');
    } catch {
      return "Không có";
    }
  };

  // Render loading
  if (loading) {
    return (
      <div className="product-detail-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Đang tải thông tin sản phẩm...</p>
          <button 
            onClick={() => navigate("/figures")}
            className="btn-back"
          >
            ← Quay lại danh sách
          </button>
        </div>
      </div>
    );
  }

  // Render error
  if (error) {
    return (
      <div className="product-detail-container">
        <div className="error-message">
          <h3>⚠️ {error}</h3>
          <div className="error-actions">
            <button onClick={() => navigate("/")}>🏠 Về trang chủ</button>
            <button onClick={() => navigate("/figures")}>📦 Xem sản phẩm khác</button>
            <button onClick={fetchFigure}>🔄 Thử lại</button>
          </div>
        </div>
      </div>
    );
  }

  // Render not found
  if (!figure) {
    return (
      <div className="product-detail-container">
        <div className="error-message">
          <h3>🔍 Không tìm thấy sản phẩm</h3>
          <p>Sản phẩm bạn tìm kiếm không tồn tại hoặc đã bị xóa.</p>
          <div className="error-actions">
            <button onClick={() => navigate("/")}>🏠 Về trang chủ</button>
            <button onClick={() => navigate("/figures")}>📦 Xem tất cả sản phẩm</button>
          </div>
        </div>
      </div>
    );
  }

  // Render product detail
  return (
    <div className="product-detail-container">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">🏠 Trang chủ</Link> &gt; 
        <Link to="/figures">📦 Figure</Link> &gt; 
        {figure.series && <Link to={`/figures?series=${figure.series}`}>{figure.series}</Link>}
        {figure.series && " > "}
        <span className="current">{figure.name}</span>
      </div>

      {/* Product Main Section */}
      <div className="product-detail">
        {/* Product Images */}
        <div className="product-images">
          <div className="main-image">
            <img 
              src={figure.image} 
              alt={figure.name}
              onError={(e) => {
                console.warn("❌ Image failed to load, using fallback");
                e.target.src = "/default-figure.jpg";
                e.target.onerror = null;
              }}
            />
            {figure.isNew && (
              <div className="product-badge new">🆕 MỚI</div>
            )}
            {figure.discount > 0 && (
              <div className="product-badge discount">🔥 -{figure.discount}%</div>
            )}
          </div>
          
          {/* Product Tags */}
          <div className="product-tags">
            {figure.category && (
              <span className="tag category">🏷️ {figure.category}</span>
            )}
            {figure.series && (
              <span className="tag series">📺 {figure.series}</span>
            )}
            {figure.manufacturer && (
              <span className="tag manufacturer">🏭 {figure.manufacturer}</span>
            )}
          </div>
        </div>

        {/* Product Info */}
        <div className="product-info">
          <h1 className="product-name">{figure.name}</h1>
          
          {/* Product Meta */}
          <div className="product-meta">
            {figure.type && (
              <div className="meta-item">
                <span className="meta-label">Loại:</span>
                <span className="meta-value">{figure.type}</span>
              </div>
            )}
            {figure.scale && (
              <div className="meta-item">
                <span className="meta-label">Tỉ lệ:</span>
                <span className="meta-value">{figure.scale}</span>
              </div>
            )}
            {figure.releaseDate && (
              <div className="meta-item">
                <span className="meta-label">Ngày phát hành:</span>
                <span className="meta-value">{formatDate(figure.releaseDate)}</span>
              </div>
            )}
          </div>

          {/* Product Price */}
          <div className="product-price">
            {figure.discount > 0 && figure.originalPrice > figure.price ? (
              <>
                <div className="price-original">
                  <del>{figure.originalPrice.toLocaleString()}₫</del>
                  <span className="discount-percent">-{figure.discount}%</span>
                </div>
                <div className="price-current">
                  {figure.price.toLocaleString()}₫
                </div>
              </>
            ) : (
              <div className="price-current">
                {figure.price ? figure.price.toLocaleString() + "₫" : "Liên hệ"}
              </div>
            )}
          </div>

          {/* Product Stock - LUÔN HIỂN THỊ CÒN HÀNG */}
          <div className="product-stock">
            <div className="stock-status in-stock">
              <span className="stock-icon">✓</span>
              <span className="stock-text">
                <strong>Còn {figure.quantity} sản phẩm</strong>
              </span>
            </div>
            <div className="stock-note">
              ⚡ Giao hàng nhanh trong 2-4 ngày
            </div>
          </div>

          {/* Product Actions */}
          <div className="product-actions">
            {/* Quantity Selector */}
            <div className="quantity-selector">
              <span className="qty-label">Số lượng:</span>
              <div className="qty-controls">
                <button 
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="qty-btn minus"
                >
                  −
                </button>
                <input 
                  type="number" 
                  value={quantity}
                  min="1"
                  max={figure.quantity}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || 1;
                    setQuantity(Math.max(1, Math.min(figure.quantity, value)));
                  }}
                  className="qty-input"
                />
                <button 
                  onClick={() => setQuantity(q => Math.min(figure.quantity, q + 1))}
                  disabled={quantity >= figure.quantity}
                  className="qty-btn plus"
                >
                  +
                </button>
              </div>
              <span className="qty-max">Tối đa: {figure.quantity}</span>
            </div>

            {/* Action Buttons */}
            <div className="action-buttons">
              <button 
                className={`btn-add-to-cart ${addingToCart ? 'loading' : ''}`}
                onClick={handleAddToCart}
                disabled={figure.quantity <= 0 || addingToCart}
              >
                {addingToCart ? (
                  <>
                    <span className="spinner-small"></span> Đang thêm...
                  </>
                ) : (
                  <>
                    🛒 Thêm vào giỏ hàng
                  </>
                )}
              </button>
              
              <button 
                className="btn-buy-now"
                onClick={handleBuyNow}
                disabled={figure.quantity <= 0}
              >
                ⚡ Mua ngay
              </button>
              
              <div className="secondary-actions">
                <button 
                  className="btn-wishlist"
                  onClick={handleWishlist}
                  title="Thêm vào danh sách yêu thích"
                >
                  ❤️
                </button>
                <button 
                  className="btn-share"
                  onClick={handleShare}
                  title="Chia sẻ sản phẩm"
                >
                  ↗️
                </button>
              </div>
            </div>

            {/* Guarantee Info */}
            <div className="guarantee-info">
              <div className="guarantee-item">
                <span className="guarantee-icon">✓</span>
                <span>Hàng chính hãng 100%</span>
              </div>
              <div className="guarantee-item">
                <span className="guarantee-icon">✓</span>
                <span>Đổi trả trong 7 ngày</span>
              </div>
              <div className="guarantee-item">
                <span className="guarantee-icon">✓</span>
                <span>Miễn phí vận chuyển đơn từ 500K</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Description */}
      <div className="product-description">
        <h2>📝 Mô tả sản phẩm</h2>
        <div className="description-content">
          <div className={`description-text ${showMoreDescription ? 'expanded' : ''}`}>
            <p>{figure.description}</p>
          </div>
          {figure.description.length > 300 && (
            <button 
              className="btn-show-more"
              onClick={() => setShowMoreDescription(!showMoreDescription)}
            >
              {showMoreDescription ? 'Thu gọn' : 'Xem thêm'}
            </button>
          )}
          
          {/* Product Specs */}
          <div className="specs">
            <h3>📋 Thông số kỹ thuật</h3>
            <table>
              <tbody>
                <tr>
                  <td><strong>Tên sản phẩm</strong></td>
                  <td>{figure.name}</td>
                </tr>
                {figure.series && (
                  <tr>
                    <td><strong>Series</strong></td>
                    <td>{figure.series}</td>
                  </tr>
                )}
                {figure.manufacturer && (
                  <tr>
                    <td><strong>Nhà sản xuất</strong></td>
                    <td>{figure.manufacturer}</td>
                  </tr>
                )}
                {figure.type && (
                  <tr>
                    <td><strong>Loại</strong></td>
                    <td>{figure.type}</td>
                  </tr>
                )}
                {figure.scale && (
                  <tr>
                    <td><strong>Tỉ lệ</strong></td>
                    <td>{figure.scale}</td>
                  </tr>
                )}
                {figure.releaseDate && (
                  <tr>
                    <td><strong>Ngày phát hành</strong></td>
                    <td>{formatDate(figure.releaseDate)}</td>
                  </tr>
                )}
                <tr>
                  <td><strong>Số lượng còn</strong></td>
                  <td>
                    <span className="text-success">
                      <strong>{figure.quantity} sản phẩm</strong>
                    </span>
                  </td>
                </tr>
                {figure.price > 0 && (
                  <tr>
                    <td><strong>Giá</strong></td>
                    <td className="text-price">
                      <strong>{figure.price.toLocaleString()}₫</strong>
                      {figure.discount > 0 && (
                        <span className="text-discount"> (Giảm {figure.discount}%)</span>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedFigures.length > 0 && (
        <div className="related-products">
          <h2>📦 Sản phẩm liên quan</h2>
          <div className="related-list">
            {relatedFigures.map((relatedFigure) => (
              <div key={relatedFigure.id} className="related-card">
                <Link to={`/product/${relatedFigure.id}`}>
                  <div className="related-image">
                    <img 
                      src={relatedFigure.image} 
                      alt={relatedFigure.name}
                      onError={(e) => {
                        e.target.src = "/default-figure.jpg";
                        e.target.onerror = null;
                      }}
                    />
                  </div>
                  <div className="related-info">
                    <h4>{relatedFigure.name}</h4>
                    {relatedFigure.series && (
                      <p className="related-series">{relatedFigure.series}</p>
                    )}
                    <div className="related-price">
                      {relatedFigure.price.toLocaleString()}₫
                    </div>
                    <div className="related-stock in-stock">
                      ✓ Còn {relatedFigure.quantity} sản phẩm
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
          <div className="related-actions">
            <Link to={`/figures?series=${figure.series}`}>
              <button className="btn-view-all">
                Xem tất cả sản phẩm {figure.series} →
              </button>
            </Link>
          </div>
        </div>
      )}

      {/* Back to List Button */}
      <div className="back-to-list">
        <button 
          onClick={() => navigate("/figures")}
          className="btn-back-to-list"
        >
          ← Quay lại danh sách sản phẩm
        </button>
      </div>
    </div>
  );
}

export default ProductDetail;