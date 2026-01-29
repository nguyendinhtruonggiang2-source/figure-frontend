import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import "../styles/cart.css";
import { FaTrash, FaPlus, FaMinus, FaShoppingBag, FaExclamationTriangle, FaInfoCircle } from "react-icons/fa";

function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [removing, setRemoving] = useState(null);
  const navigate = useNavigate();

  // Hàm tạo placeholder image URL
  const getPlaceholderImage = (figureName, index) => {
    const placeholderImages = [
      "https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=300&h=400&q=80",
      "https://images.unsplash.com/photo-1633158829558-8e42d36db7e0?auto=format&fit=crop&w=300&h=400&q=80",
      "https://images.unsplash.com/photo-1593081891731-fda0877988da?auto=format&fit=crop&w=300&h=400&q=80",
      "https://images.unsplash.com/photo-1546436836-07bfe9ee8b2c?auto=format&fit=crop&w=300&h=400&q=80"
    ];
    return placeholderImages[index % placeholderImages.length];
  };

  const fetchCartItems = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      
      const token = localStorage.getItem("token");
      console.log("🛒 Fetching cart items...");
      
      if (!token) {
        setCartItems([]);
        setError("Vui lòng đăng nhập để xem giỏ hàng");
        setLoading(false);
        return;
      }

      const response = await axiosClient.get("/cart");
      
      console.log("🛒 Cart API Response:", response.data);
      
      if (Array.isArray(response.data)) {
        const items = response.data.map((item, index) => {
          const figure = item.figure || {};
          
          console.log(`🛒 Processing item ${index}:`, {
            itemId: item.id,
            figureId: figure.id,
            figureName: figure.name,
            figureImage: figure.imageUrl || figure.image,
            hasImage: !!(figure.imageUrl || figure.image)
          });
          
          // Tạo placeholder image nếu không có ảnh
          let imageUrl = figure.imageUrl || figure.image;
          if (!imageUrl) {
            imageUrl = getPlaceholderImage(figure.name, index);
          }
          
          return {
            id: item.id,
            quantity: item.quantity || 1,
            price: item.price || figure.price || 1000000,
            figure: {
              id: figure.id || 0,
              name: figure.name || `Sản phẩm ${index + 1}`,
              imageUrl: imageUrl,
              series: figure.series || "Genshin Impact",
              manufacturer: figure.manufacturer || "Mihoyo",
              price: figure.price || item.price || 1000000,
              quantity: figure.quantity || 50
            }
          };
        });
        
        console.log("🛒 Final processed items:", items);
        setCartItems(items);
        
      } else if (response.data && response.data.success === false) {
        setError(response.data.message || "Không thể tải giỏ hàng");
        setCartItems([]);
      } else {
        console.warn("⚠️ Unexpected cart response:", response.data);
        setCartItems([]);
      }
      
    } catch (error) {
      console.error("❌ Fetch cart error:", error);
      
      if (error.response) {
        console.error("Response status:", error.response.status);
        console.error("Response data:", error.response.data);
        
        if (error.response.status === 401 || error.response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setError("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
          setTimeout(() => navigate("/login"), 2000);
        } else if (error.response.status === 404) {
          setCartItems([]);
          setError("Giỏ hàng trống");
        } else if (error.response.status === 400) {
          setError(error.response.data?.message || "Yêu cầu không hợp lệ");
        } else {
          setError("Không thể tải giỏ hàng: " + (error.response.data?.message || "Vui lòng thử lại."));
        }
      } else if (error.request) {
        setError("Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.");
      } else {
        setError("Đã xảy ra lỗi: " + error.message);
      }
      
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    console.log("🛒 Cart component mounted");
    fetchCartItems();
  }, [fetchCartItems]);

  const updateQuantity = async (cartItemId, figureId, newQuantity) => {
    try {
      if (updating) return;
      
      setUpdating(true);
      console.log(`🛒 Updating quantity - CartItem ID: ${cartItemId}, Figure ID: ${figureId}, Quantity: ${newQuantity}`);
      
      if (newQuantity < 1) {
        await removeItem(cartItemId, figureId);
        return;
      }

      const response = await axiosClient.put("/cart/update", null, {
        params: {
          figureId: figureId,
          quantity: newQuantity
        }
      });

      console.log("🛒 Update response:", response.data);

      // Update local state
      setCartItems(prev =>
        prev.map(item =>
          item.id === cartItemId 
            ? { ...item, quantity: newQuantity } 
            : item
        )
      );
      
    } catch (error) {
      console.error("❌ Update quantity error:", error);
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        navigate("/login");
      } else {
        const errorMsg = error.response?.data?.message || "Không thể cập nhật số lượng";
        alert(errorMsg);
        // Refresh cart data
        fetchCartItems();
      }
    } finally {
      setUpdating(false);
    }
  };

  const removeItem = async (cartItemId, figureId) => {
    try {
      if (removing === cartItemId) return;
      
      setRemoving(cartItemId);
      console.log(`🛒 Removing item - CartItem ID: ${cartItemId}, Figure ID: ${figureId}`);
      
      const response = await axiosClient.delete(`/cart/remove/${figureId}`);
      console.log("🛒 Remove response:", response.data);

      // Update local state
      setCartItems(prev => prev.filter(item => item.id !== cartItemId));
      
      if (response.data.success) {
        console.log("✅ Item removed successfully");
      }
      
    } catch (error) {
      console.error("❌ Remove item error:", error);
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        navigate("/login");
      } else {
        const errorMsg = error.response?.data?.message || "Không thể xóa sản phẩm";
        alert(errorMsg);
      }
    } finally {
      setRemoving(null);
    }
  };

  const clearCart = async () => {
    try {
      if (cartItems.length === 0) return;
      
      if (!window.confirm("Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng?")) {
        return;
      }

      console.log("🛒 Clearing entire cart...");
      
      const response = await axiosClient.delete("/cart/clear");
      console.log("🛒 Clear cart response:", response.data);

      if (response.data.success) {
        setCartItems([]);
        alert("Đã xóa toàn bộ giỏ hàng!");
      }
      
    } catch (error) {
      console.error("❌ Clear cart error:", error);
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        navigate("/login");
      } else {
        alert("Không thể xóa giỏ hàng: " + (error.response?.data?.message || "Vui lòng thử lại"));
      }
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      const price = item.price || 0;
      const quantity = item.quantity || 1;
      return total + (price * quantity);
    }, 0);
  };

  const calculateShipping = () => {
    const total = calculateTotal();
    return total > 500000 ? 0 : 30000;
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      alert("Giỏ hàng trống!");
      return;
    }

    // Validate cart trước khi checkout
    const validateCart = async () => {
      try {
        const response = await axiosClient.get("/cart/validate");
        console.log("🛒 Cart validation:", response.data);
        
        if (response.data.valid) {
          navigate("/checkout");
        } else {
          alert("Giỏ hàng không hợp lệ: " + (response.data.message || "Vui lòng kiểm tra lại"));
          // Refresh cart để cập nhật trạng thái
          fetchCartItems();
        }
      } catch (error) {
        console.error("❌ Cart validation error:", error);
        alert("Không thể kiểm tra giỏ hàng. Vui lòng thử lại.");
      }
    };

    validateCart();
  };

  const handleViewProduct = (figure) => {
    if (figure && figure.id) {
      navigate(`/product/${figure.id}`);
    }
  };

  // Test button để thêm sản phẩm test vào cart
  const addTestProduct = async () => {
    try {
      const testData = {
        figureId: 1,
        quantity: 1
      };
      
      const response = await axiosClient.post("/cart/add", testData);
      console.log("🛒 Test add response:", response.data);
      
      if (response.data.success) {
        alert("Đã thêm sản phẩm test vào giỏ hàng!");
        fetchCartItems();
      }
    } catch (error) {
      console.error("❌ Test add error:", error);
      alert("Không thể thêm sản phẩm test");
    }
  };

  if (loading) {
    return (
      <div className="cart-loading">
        <div className="spinner"></div>
        <p>Đang tải giỏ hàng...</p>
      </div>
    );
  }

  if (error && cartItems.length === 0) {
    return (
      <div className="cart-error">
        <div className="error-icon">⚠️</div>
        <h2>{error}</h2>
        <div className="error-actions">
          <button onClick={() => navigate("/login")} className="btn-login">
            Đăng nhập
          </button>
          <button onClick={() => navigate("/figures")} className="btn-continue">
            Tiếp tục mua sắm
          </button>
          <button onClick={addTestProduct} className="btn-test">
            + Thêm sản phẩm test
          </button>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0 && !error) {
    return (
      <div className="cart-empty">
        <div className="empty-icon">🛒</div>
        <h2>Giỏ hàng trống</h2>
        <p>Chưa có sản phẩm nào trong giỏ hàng của bạn</p>
        <div className="empty-actions">
          <button onClick={() => navigate("/figures")} className="btn-shop">
            <FaShoppingBag /> Mua sắm ngay
          </button>
          <button onClick={addTestProduct} className="btn-test">
            + Thêm sản phẩm test
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-container">
      <div className="cart-header">
        <h1>🛒 Giỏ Hàng Của Bạn ({cartItems.length} sản phẩm)</h1>
        <div className="cart-header-actions">
          <button 
            onClick={() => console.log("Current cart items:", cartItems)}
            className="btn-debug"
            title="Debug cart data"
          >
            <FaInfoCircle /> Debug
          </button>
          <button 
            onClick={clearCart} 
            className="btn-clear-cart"
            disabled={cartItems.length === 0}
          >
            <FaTrash /> Xóa tất cả
          </button>
        </div>
      </div>
      
      <div className="cart-content">
        <div className="cart-items">
          {cartItems.map((item, index) => {
            const figure = item.figure || {};
            const cartItemId = item.id;
            const figureId = figure.id;
            const figureName = figure.name;
            const figureImage = figure.imageUrl;
            const figureSeries = figure.series;
            const figureManufacturer = figure.manufacturer;
            const figureQuantity = figure.quantity || 50;
            const itemPrice = item.price || 0;
            const itemQuantity = item.quantity || 1;
            const isRemoving = removing === cartItemId;
            const isLowStock = figureQuantity < itemQuantity;
            const itemTotal = itemPrice * itemQuantity;

            return (
              <div key={cartItemId} className={`cart-item ${isLowStock ? 'low-stock' : ''}`}>
                <div className="item-image" onClick={() => handleViewProduct(figure)}>
                  <img 
                    src={figureImage} 
                    alt={figureName}
                    onError={(e) => {
                      console.log(`❌ Image failed to load: ${figureImage}`);
                      e.target.src = getPlaceholderImage(figureName, index);
                      e.target.onerror = null;
                    }}
                  />
                  <div className="item-index">#{index + 1}</div>
                </div>
                
                <div className="item-details">
                  <h3 onClick={() => handleViewProduct(figure)}>
                    {figureName}
                    {isLowStock && <span className="low-stock-badge">⚠️</span>}
                  </h3>
                  <p className="item-series">{figureSeries}</p>
                  <p className="item-manufacturer">{figureManufacturer}</p>
                  <p className="item-price">{itemPrice.toLocaleString()}₫</p>
                  <div className="item-stock-info">
                    <span className={`item-stock ${isLowStock ? 'warning' : ''}`}>
                      {isLowStock ? <FaExclamationTriangle /> : '✓'} 
                      {` Còn ${figureQuantity} sản phẩm`}
                    </span>
                  </div>
                </div>

                <div className="item-quantity">
                  <button 
                    onClick={() => updateQuantity(cartItemId, figureId, itemQuantity - 1)}
                    className="quantity-btn"
                    disabled={updating || itemQuantity <= 1}
                  >
                    <FaMinus />
                  </button>
                  <span className="quantity">{itemQuantity}</span>
                  <button 
                    onClick={() => updateQuantity(cartItemId, figureId, itemQuantity + 1)}
                    className="quantity-btn"
                    disabled={updating || (figureQuantity > 0 && itemQuantity >= figureQuantity)}
                  >
                    <FaPlus />
                  </button>
                </div>

                <div className="item-total">
                  <span className="total-label">Thành tiền:</span>
                  <span className="total-amount">{itemTotal.toLocaleString()}₫</span>
                </div>

                <button 
                  onClick={() => removeItem(cartItemId, figureId)}
                  className="remove-btn"
                  disabled={isRemoving}
                  title="Xóa sản phẩm"
                >
                  {isRemoving ? <div className="removing-spinner"></div> : <FaTrash />}
                </button>
              </div>
            );
          })}
        </div>

        <div className="cart-summary">
          <h2>Tổng Thanh Toán</h2>
          
          <div className="summary-details">
            <div className="summary-row">
              <span>Số lượng sản phẩm:</span>
              <span>{cartItems.length}</span>
            </div>
            
            <div className="summary-row">
              <span>Tạm tính:</span>
              <span>{calculateTotal().toLocaleString()}₫</span>
            </div>
            
            <div className="summary-row">
              <span>Phí vận chuyển:</span>
              <span className={calculateShipping() === 0 ? 'free-shipping' : ''}>
                {calculateShipping() === 0 ? "Miễn phí" : `${calculateShipping().toLocaleString()}₫`}
              </span>
            </div>
            
            <div className="summary-row total">
              <span>Tổng cộng:</span>
              <span className="total-amount">{(calculateTotal() + calculateShipping()).toLocaleString()}₫</span>
            </div>
          </div>

          <div className="cart-actions">
            <button onClick={() => navigate("/figures")} className="btn-continue">
              ← Tiếp tục mua sắm
            </button>
            <button 
              onClick={handleCheckout} 
              className="btn-checkout"
              disabled={cartItems.length === 0}
            >
              Thanh toán →
            </button>
          </div>

          <div className="cart-promo">
            <p>🎁 Miễn phí vận chuyển cho đơn hàng trên 500,000₫</p>
            <p>⏰ Giao hàng dự kiến: 2-5 ngày làm việc</p>
            <p>🔒 Thanh toán an toàn với SSL</p>
            <p>🔄 Đổi trả trong vòng 30 ngày</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cart;