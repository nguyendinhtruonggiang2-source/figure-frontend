import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/checkout.css';

function Checkout() {
  const [cartItems, setCartItems] = useState([]);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    district: '',
    ward: '',
    paymentMethod: 'cod',
    note: ''
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCartItems();
    loadUserInfo();
  }, []);

  const fetchCartItems = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await axios.get('http://localhost:8080/api/cart', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCartItems(response.data.items || []);
    } catch (error) {
      console.error('Error fetching cart:', error);
      alert('Không thể tải giỏ hàng');
    } finally {
      setLoading(false);
    }
  };

  const loadUserInfo = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setFormData(prev => ({
      ...prev,
      fullName: user.name || '',
      email: user.email || '',
      phone: user.phone || ''
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.price * item.quantity);
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (cartItems.length === 0) {
      alert('Giỏ hàng trống!');
      return;
    }

    if (!formData.fullName || !formData.phone || !formData.address) {
      alert('Vui lòng điền đầy đủ thông tin giao hàng');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const orderData = {
        shippingInfo: {
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email,
          address: `${formData.address}, ${formData.ward}, ${formData.district}, ${formData.city}`,
          note: formData.note
        },
        paymentMethod: formData.paymentMethod,
        items: cartItems.map(item => ({
          figureId: item.figure.id,
          quantity: item.quantity,
          price: item.price
        }))
      };

      const response = await axios.post('http://localhost:8080/api/orders', orderData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert('Đặt hàng thành công! Mã đơn hàng: ' + response.data.orderCode);
      navigate('/orders');
    } catch (error) {
      console.error('Order error:', error);
      alert('Đặt hàng thất bại: ' + (error.response?.data?.message || 'Vui lòng thử lại'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Đang tải thông tin...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="empty-checkout">
        <div className="empty-icon">🛒</div>
        <h2>Giỏ hàng trống</h2>
        <p>Vui lòng thêm sản phẩm vào giỏ hàng trước khi thanh toán</p>
        <button onClick={() => navigate('/figures')} className="btn-continue-shopping">
          Tiếp tục mua sắm
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <h1>📋 Thanh Toán</h1>
      
      <div className="checkout-content">
        <div className="checkout-left">
          <div className="shipping-form">
            <h2>🏠 Thông tin giao hàng</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Họ và tên *</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    required
                    placeholder="Nhập họ và tên"
                  />
                </div>

                <div className="form-group">
                  <label>Số điện thoại *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    placeholder="Nhập số điện thoại"
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Nhập email"
                  />
                </div>

                <div className="form-group">
                  <label>Địa chỉ *</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    required
                    placeholder="Số nhà, tên đường"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Tỉnh/Thành phố</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Hà Nội, TP.HCM..."
                    />
                  </div>

                  <div className="form-group">
                    <label>Quận/Huyện</label>
                    <input
                      type="text"
                      name="district"
                      value={formData.district}
                      onChange={handleInputChange}
                      placeholder="Quận/Huyện"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Phường/Xã</label>
                  <input
                    type="text"
                    name="ward"
                    value={formData.ward}
                    onChange={handleInputChange}
                    placeholder="Phường/Xã"
                  />
                </div>

                <div className="form-group">
                  <label>Ghi chú</label>
                  <textarea
                    name="note"
                    value={formData.note}
                    onChange={handleInputChange}
                    placeholder="Ghi chú về đơn hàng..."
                    rows="3"
                  />
                </div>
              </div>

              <h2>💳 Phương thức thanh toán</h2>
              <div className="payment-methods">
                <label className="payment-option">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={formData.paymentMethod === 'cod'}
                    onChange={handleInputChange}
                  />
                  <span>💰 Thanh toán khi nhận hàng (COD)</span>
                </label>

                <label className="payment-option">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="banking"
                    checked={formData.paymentMethod === 'banking'}
                    onChange={handleInputChange}
                  />
                  <span>🏦 Chuyển khoản ngân hàng</span>
                </label>

                <label className="payment-option">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="momo"
                    checked={formData.paymentMethod === 'momo'}
                    onChange={handleInputChange}
                  />
                  <span>💜 Ví MoMo</span>
                </label>
              </div>

              <button type="submit" className="btn-submit-order" disabled={submitting}>
                {submitting ? 'Đang xử lý...' : '🛒 Đặt hàng'}
              </button>
            </form>
          </div>
        </div>

        <div className="checkout-right">
          <div className="order-summary">
            <h2>📦 Đơn hàng của bạn</h2>
            
            <div className="order-items">
              {cartItems.map(item => (
                <div key={item.id} className="order-item">
                  <div className="item-info">
                    <img 
                      src={item.figure.imageUrl || '/placeholder.png'} 
                      alt={item.figure.name}
                    />
                    <div>
                      <h4>{item.figure.name}</h4>
                      <p>Số lượng: {item.quantity}</p>
                    </div>
                  </div>
                  <div className="item-price">
                    {item.price.toLocaleString()}đ
                  </div>
                </div>
              ))}
            </div>

            <div className="order-totals">
              <div className="total-row">
                <span>Tạm tính:</span>
                <span>{calculateTotal().toLocaleString()}đ</span>
              </div>
              <div className="total-row">
                <span>Phí vận chuyển:</span>
                <span>30,000đ</span>
              </div>
              <div className="total-row total">
                <span>Tổng cộng:</span>
                <span>{(calculateTotal() + 30000).toLocaleString()}đ</span>
              </div>
            </div>

            <div className="order-note">
              <p>📦 Miễn phí vận chuyển cho đơn hàng trên 500,000đ</p>
              <p>⏰ Giao hàng dự kiến: 2-5 ngày làm việc</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;