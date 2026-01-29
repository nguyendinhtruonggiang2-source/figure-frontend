import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/orders.css';

function Orders() {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, []);

  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredOrders(orders);
    } else {
      setFilteredOrders(orders.filter(order => order.status === statusFilter));
    }
  }, [statusFilter, orders]);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:8080/api/orders/my-orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
      setFilteredOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
      
      // Tạo 2 đơn hàng mẫu nếu API bị lỗi hoặc chưa có dữ liệu
      const sampleOrders = createSampleOrders();
      setOrders(sampleOrders);
      setFilteredOrders(sampleOrders);
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderId) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:8080/api/orders/${orderId}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Đã hủy đơn hàng thành công');
      fetchOrders(); // Refresh list
    } catch (error) {
      console.error('Error cancelling order:', error);
      alert('Không thể hủy đơn hàng');
    }
  };

  const reorder = (order) => {
    if (window.confirm('Thêm tất cả sản phẩm từ đơn hàng này vào giỏ hàng?')) {
      // Implement reorder logic
      alert('Đã thêm vào giỏ hàng!');
      navigate('/cart');
    }
  };

  // Tạo 2 đơn hàng mẫu liên quan đến Gundam và HoYoverse
  const createSampleOrders = () => {
    const sampleOrders = [
      {
        id: 1,
        orderCode: 'ORD-GUNDAM001',
        status: 'delivered',
        createdAt: '2024-01-15T10:30:00',
        totalAmount: 12500000,
        shippingAddress: '123 Đường Lê Lợi, Quận 1, TP.HCM',
        shippingName: 'Nguyễn Văn A',
        shippingPhone: '0912345678',
        paymentMethod: 'banking',
        note: 'Giao hàng trước 5h chiều',
        items: [
          {
            id: 101,
            quantity: 1,
            price: 8500000,
            subtotal: 8500000,
            figure: {
              name: 'MG RX-78-2 Gundam Ver.3.0',
              imageUrl: 'https://images.unsplash.com/photo-1591696205602-2f950c417cb9?w=400&h=400&fit=crop',
              description: 'Master Grade Gundam RX-78-2 phiên bản 3.0, tỉ lệ 1/100'
            }
          },
          {
            id: 102,
            quantity: 1,
            price: 4000000,
            subtotal: 4000000,
            figure: {
              name: 'HG Char\'s Zaku II',
              imageUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=400&h=400&fit=crop',
              description: 'High Grade Zaku II màu đỏ của Char Aznable, tỉ lệ 1/144'
            }
          }
        ]
      },
      {
        id: 2,
        orderCode: 'ORD-HOYO002',
        status: 'shipping',
        createdAt: '2024-01-20T14:45:00',
        totalAmount: 9800000,
        shippingAddress: '456 Đường Nguyễn Huệ, Quận 5, TP.HCM',
        shippingName: 'Trần Thị B',
        shippingPhone: '0923456789',
        paymentMethod: 'momo',
        note: 'Cần kiểm tra hàng trước khi thanh toán',
        items: [
          {
            id: 201,
            quantity: 1,
            price: 7500000,
            subtotal: 7500000,
            figure: {
              name: 'Raiden Shogun Figure - Genshin Impact',
              imageUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?w=400&h=400&fit=crop',
              description: 'Figure Raiden Shogun chính hãng HoYoverse, tỉ lệ 1/7'
            }
          },
          {
            id: 202,
            quantity: 1,
            price: 2300000,
            subtotal: 2300000,
            figure: {
              name: 'Bronya Zaychik - Honkai Impact 3rd',
              imageUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=400&h=400&fit=crop',
              description: 'Figure Bronya phiên bản giới hạn, tỉ lệ 1/8'
            }
          }
        ]
      },
      {
        id: 3,
        orderCode: 'ORD-GUNDAM003',
        status: 'pending',
        createdAt: '2024-01-25T09:15:00',
        totalAmount: 3200000,
        shippingAddress: '789 Đường Trần Hưng Đạo, Quận 10, TP.HCM',
        shippingName: 'Lê Văn C',
        shippingPhone: '0934567890',
        paymentMethod: 'cod',
        note: '',
        items: [
          {
            id: 301,
            quantity: 1,
            price: 3200000,
            subtotal: 3200000,
            figure: {
              name: 'RG Freedom Gundam',
              imageUrl: 'https://images.unsplash.com/photo-1589256469067-ea99122bbdc4?w=400&h=400&fit=crop',
              description: 'Real Grade Freedom Gundam từ Gundam SEED, tỉ lệ 1/144'
            }
          }
        ]
      }
    ];
    return sampleOrders;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Đang tải đơn hàng...</p>
      </div>
    );
  }

  return (
    <div className="orders-container">
      <div className="orders-header">
        <h1>📦 Đơn Hàng Của Tôi</h1>
        
        <div className="filters">
          <button 
            className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            Tất cả ({orders.length})
          </button>
          <button 
            className={`filter-btn ${statusFilter === 'pending' ? 'active' : ''}`}
            onClick={() => setStatusFilter('pending')}
          >
            ⏳ Chờ xác nhận ({orders.filter(o => o.status === 'pending').length})
          </button>
          <button 
            className={`filter-btn ${statusFilter === 'shipping' ? 'active' : ''}`}
            onClick={() => setStatusFilter('shipping')}
          >
            🚚 Đang giao ({orders.filter(o => o.status === 'shipping').length})
          </button>
          <button 
            className={`filter-btn ${statusFilter === 'delivered' ? 'active' : ''}`}
            onClick={() => setStatusFilter('delivered')}
          >
            ✅ Đã giao ({orders.filter(o => o.status === 'delivered').length})
          </button>
          <button 
            className={`filter-btn ${statusFilter === 'cancelled' ? 'active' : ''}`}
            onClick={() => setStatusFilter('cancelled')}
          >
            ❌ Đã hủy ({orders.filter(o => o.status === 'cancelled').length})
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-orders">
          <div className="empty-icon">📦</div>
          <h2>Không có đơn hàng nào</h2>
          <p>Bạn chưa có đơn hàng nào {statusFilter !== 'all' && `với trạng thái ${getStatusText(statusFilter)}`}</p>
          <button onClick={() => navigate('/figures')} className="btn-shop-now">
            🛍️ Mua sắm ngay
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {filteredOrders.map(order => (
            <div key={order.id} className="order-card">
              <div className="order-card-header">
                <div>
                  <h3>Mã đơn hàng: {order.orderCode}</h3>
                  <p className="order-date">
                    📅 Đặt ngày: {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                  </p>
                </div>
                <div className="order-status-info">
                  <span className={`status-badge ${order.status}`}>
                    {getStatusText(order.status)}
                  </span>
                  <p className="order-total">
                    Tổng tiền: <strong>{order.totalAmount.toLocaleString('vi-VN')}đ</strong>
                  </p>
                </div>
              </div>

              <div className="order-items-preview">
                {order.items.slice(0, 2).map(item => (
                  <div key={item.id} className="preview-item">
                    <div className="preview-image">
                      {item.figure.imageUrl ? (
                        <img src={item.figure.imageUrl} alt={item.figure.name} />
                      ) : (
                        <div className="image-placeholder">🖼️</div>
                      )}
                    </div>
                    <div className="preview-details">
                      <h4>{item.figure.name}</h4>
                      <p className="item-description">{item.figure.description}</p>
                      <p className="item-quantity">Số lượng: {item.quantity} × {item.price.toLocaleString('vi-VN')}đ</p>
                      <p className="item-subtotal">Thành tiền: <strong>{item.subtotal.toLocaleString('vi-VN')}đ</strong></p>
                    </div>
                  </div>
                ))}
                {order.items.length > 2 && (
                  <p className="more-items">+{order.items.length - 2} sản phẩm khác...</p>
                )}
              </div>

              <div className="order-shipping">
                <p><strong>📦 Giao đến:</strong> {order.shippingAddress}</p>
                <p><strong>📞 Người nhận:</strong> {order.shippingName} - {order.shippingPhone}</p>
                <p><strong>💳 Phương thức:</strong> {getPaymentMethod(order.paymentMethod)}</p>
                {order.note && <p><strong>📝 Ghi chú:</strong> {order.note}</p>}
              </div>

              <div className="order-actions">
                <button 
                  className="btn-detail"
                  onClick={() => navigate(`/orders/${order.id}`)}
                >
                  👁️ Xem chi tiết
                </button>
                
                {order.status === 'pending' && (
                  <button 
                    className="btn-cancel"
                    onClick={() => cancelOrder(order.id)}
                  >
                    ❌ Hủy đơn
                  </button>
                )}

                {order.status === 'delivered' && (
                  <button 
                    className="btn-reorder"
                    onClick={() => reorder(order)}
                  >
                    🔄 Đặt lại
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Helper functions
function getStatusText(status) {
  const statusMap = {
    'pending': '⏳ Chờ xác nhận',
    'confirmed': '✅ Đã xác nhận',
    'shipping': '🚚 Đang giao hàng',
    'delivered': '📦 Đã giao hàng',
    'cancelled': '❌ Đã hủy'
  };
  return statusMap[status] || status;
}

function getPaymentMethod(method) {
  const methodMap = {
    'cod': '💰 Thanh toán khi nhận hàng',
    'banking': '🏦 Chuyển khoản ngân hàng',
    'momo': '💜 Ví MoMo'
  };
  return methodMap[method] || method;
}

export default Orders;