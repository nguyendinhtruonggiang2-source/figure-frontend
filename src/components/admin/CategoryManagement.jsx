import React, { useState, useEffect } from 'react';
import { 
    FaPlus, 
    FaEdit, 
    FaTrash, 
    FaBox, 
    FaSpinner, 
    FaExclamationTriangle, 
    FaCheckCircle, 
    FaTimesCircle,
    FaInfoCircle,
    FaSync
} from 'react-icons/fa';
import axiosClient from '../../api/axiosClient';
import '../../styles/CategoryManagement.css';

const CategoryManagement = () => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: ''
    });
    const [debugInfo, setDebugInfo] = useState({
        token: false,
        user: false,
        userRole: null,
        apiStatus: 'pending'
    });

    useEffect(() => {
        checkAuthStatus();
        fetchCategories();
    }, []);

    const checkAuthStatus = () => {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        let userRole = null;
        
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                userRole = user.role;
            } catch (e) {
                console.error('Error parsing user:', e);
            }
        }
        
        setDebugInfo({
            token: !!token,
            user: !!userStr,
            userRole: userRole,
            apiStatus: 'checking'
        });
    };

    const fetchCategories = async () => {
        setLoading(true);
        setDebugInfo(prev => ({ ...prev, apiStatus: 'loading' }));
        
        try {
            console.log('📡 === FETCH CATEGORIES START ===');
            
            // Debug token
            const token = localStorage.getItem('token');
            console.log('🔐 Token status:', token ? `EXISTS (${token.length} chars)` : 'MISSING');
            
            if (token) {
                try {
                    const parts = token.split('.');
                    if (parts.length === 3) {
                        const payload = JSON.parse(atob(parts[1]));
                        console.log('👤 JWT Payload:', payload);
                        console.log('🎭 Role in JWT:', payload.role);
                        console.log('📋 All roles:', payload.roles);
                    }
                } catch (e) {
                    console.log('⚠️ Cannot decode JWT:', e.message);
                }
            }
            
            // QUAN TRỌNG: Endpoint phải có /api ở đầu
            console.log('🔗 Calling: GET /api/admin/categories');
            
            const response = await axiosClient.get('/admin/categories');
            
            console.log('✅ Fetch successful!');
            console.log('📊 Response type:', Array.isArray(response) ? 'Array' : typeof response);
            console.log('📦 Data count:', response?.length || 0);
            console.log('📝 First item:', response?.[0]);
            
            setCategories(response || []);
            setDebugInfo(prev => ({ ...prev, apiStatus: 'success' }));
            
        } catch (error) {
            console.error('❌ === FETCH CATEGORIES ERROR ===');
            
            if (error.response) {
                // Server responded with error status
                const { status, data, headers } = error.response;
                console.error('📊 Response error:', {
                    status,
                    statusText: error.response.statusText,
                    data,
                    headers: headers
                });
                
                if (status === 401) {
                    console.error('🔒 401 Unauthorized - Invalid or missing token');
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setDebugInfo(prev => ({ ...prev, token: false, user: false }));
                    
                    alert('🔒 Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
                    setTimeout(() => {
                        window.location.href = '/login';
                    }, 1000);
                    
                } else if (status === 403) {
                    console.error('🚫 403 Forbidden - Insufficient permissions');
                    setDebugInfo(prev => ({ ...prev, apiStatus: 'forbidden' }));
                    
                    alert('🚫 Bạn không có quyền truy cập vào trang quản trị. Cần quyền ADMIN.');
                    
                } else if (status === 404) {
                    console.error('🔍 404 Not Found - Endpoint does not exist');
                    setDebugInfo(prev => ({ ...prev, apiStatus: 'not_found' }));
                    
                    alert('🔍 Không tìm thấy API endpoint. Vui lòng kiểm tra backend.');
                    
                } else if (status >= 500) {
                    console.error('🔥 Server Error - Backend issue');
                    setDebugInfo(prev => ({ ...prev, apiStatus: 'server_error' }));
                    
                    alert('🔥 Lỗi server. Vui lòng thử lại sau.');
                }
                
            } else if (error.request) {
                // No response received
                console.error('📡 No response - Network error');
                console.error('Request:', error.request);
                setDebugInfo(prev => ({ ...prev, apiStatus: 'network_error' }));
                
                alert('🌐 Không thể kết nối đến server. Kiểm tra kết nối mạng và backend.');
                
            } else {
                // Request setup error
                console.error('⚙️ Request setup error:', error.message);
                setDebugInfo(prev => ({ ...prev, apiStatus: 'setup_error' }));
                
                alert('⚙️ Lỗi cấu hình request: ' + error.message);
            }
            
        } finally {
            setLoading(false);
            console.log('📡 === FETCH CATEGORIES END ===\n');
        }
    };

    const handleAddCategory = () => {
        // Check if user has token
        const token = localStorage.getItem('token');
        if (!token) {
            alert('🔒 Vui lòng đăng nhập để thêm danh mục');
            window.location.href = '/login';
            return;
        }
        
        setEditingCategory(null);
        setFormData({
            name: '',
            description: ''
        });
        setShowModal(true);
    };

    const handleEditCategory = (category) => {
        setEditingCategory(category);
        setFormData({
            name: category.name,
            description: category.description || ''
        });
        setShowModal(true);
    };

    const handleDeleteCategory = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa danh mục này?')) {
            return;
        }

        try {
            console.log(`🗑️ Deleting category ID: ${id}`);
            // QUAN TRỌNG: Endpoint phải có /api ở đầu
            await axiosClient.delete(`/admin/categories/${id}`);
            
            // Refresh list
            fetchCategories();
            alert('✅ Xóa danh mục thành công');
            
        } catch (error) {
            console.error('❌ Delete category error:', error);
            
            if (error.response) {
                const { status, data } = error.response;
                
                if (status === 409) {
                    alert('⚠️ Không thể xóa danh mục đang chứa sản phẩm');
                } else {
                    alert(data?.message || '❌ Xóa danh mục thất bại');
                }
            } else {
                alert('❌ Lỗi kết nối khi xóa danh mục');
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validate
        if (!formData.name.trim()) {
            alert('⚠️ Vui lòng nhập tên danh mục');
            return;
        }
        
        setSaving(true);
        
        try {
            console.log('📤 === SUBMIT CATEGORY START ===');
            
            const categoryDTO = {
                name: formData.name.trim(),
                description: formData.description.trim() || null,
                productCount: editingCategory?.productCount || 0
            };
            
            // QUAN TRỌNG: Endpoint phải có /api ở đầu
            console.log('🔗 Endpoint:', editingCategory 
                ? `/api/admin/categories/${editingCategory.id}`
                : '/api/admin/categories');
            
            console.log('📦 Data to send:', categoryDTO);
            
            let response;
            if (editingCategory) {
                console.log(`🔄 Updating category ID: ${editingCategory.id}`);
                response = await axiosClient.put(
                    `/admin/categories/${editingCategory.id}`, 
                    categoryDTO
                );
                console.log('✅ Update response:', response);
            } else {
                console.log('🆕 Creating new category');
                response = await axiosClient.post('/admin/categories', categoryDTO);
                console.log('✅ Create response:', response);
            }
            
            console.log('📤 === SUBMIT CATEGORY SUCCESS ===\n');
            
            setShowModal(false);
            alert(`✅ ${editingCategory ? 'Cập nhật' : 'Thêm'} danh mục thành công!`);
            
            // Refresh list
            fetchCategories();
            
        } catch (error) {
            console.error('❌ === SUBMIT CATEGORY ERROR ===');
            
            if (error.response) {
                const { status, data } = error.response;
                console.error('📊 Error details:', { status, data });
                
                if (status === 400) {
                    alert(`❌ Lỗi dữ liệu: ${data.message || 'Dữ liệu không hợp lệ'}`);
                } else if (status === 401) {
                    alert('❌ 401 Unauthorized: Token không hợp lệ');
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setTimeout(() => {
                        window.location.href = '/login';
                    }, 1000);
                } else if (status === 403) {
                    alert('🚫 403 Forbidden: Không có quyền ADMIN');
                } else if (status === 409) {
                    alert('⚠️ Tên danh mục đã tồn tại. Vui lòng chọn tên khác.');
                } else {
                    alert(`❌ Lỗi server: ${data?.message || 'Lỗi không xác định'}`);
                }
            } else if (error.request) {
                alert('🌐 Lỗi kết nối: Không thể kết nối đến server');
            } else {
                alert('❌ Lỗi: ' + error.message);
            }
            
        } finally {
            setSaving(false);
        }
    };

    const handleTestAdminLogin = async () => {
        try {
            const credentials = {
                email: 'admin@figure.com',
                password: 'admin123'
            };
            
            console.log('🔐 Testing admin login...');
            const response = await axiosClient.post('/auth/login', credentials);
            
            // Save token and user info
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));
            
            console.log('✅ Admin login successful:', response.user);
            
            // Update debug info
            checkAuthStatus();
            
            alert(`✅ Đăng nhập ADMIN thành công!\n👤 Email: ${response.user.email}\n🎭 Role: ${response.user.role}`);
            
            // Refresh categories
            fetchCategories();
            
        } catch (error) {
            console.error('❌ Admin login failed:', error);
            
            if (error.response?.status === 401) {
                alert('❌ Sai email hoặc mật khẩu');
            } else {
                alert('❌ Đăng nhập thất bại: ' + (error.response?.data?.message || error.message));
            }
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        checkAuthStatus();
        alert('👋 Đã đăng xuất');
        fetchCategories(); // Will trigger 401 and redirect
    };

    const handleRefresh = () => {
        fetchCategories();
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'success': return <FaCheckCircle className="status-icon success" />;
            case 'loading': return <FaSpinner className="status-icon loading" />;
            case 'error': return <FaTimesCircle className="status-icon error" />;
            default: return <FaInfoCircle className="status-icon" />;
        }
    };

    return (
        <div className="category-management">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>
                        <FaBox style={{ marginRight: '10px' }} />
                        Quản lý danh mục
                    </h1>
                    <div className="subtitle">
                        Tổng danh mục: <span className="count-badge">{categories.length}</span>
                    </div>
                </div>
                <div className="header-actions">
                    <button className="btn-secondary" onClick={handleRefresh} disabled={loading}>
                        <FaSync /> {loading ? 'Đang tải...' : 'Làm mới'}
                    </button>
                    <button className="btn-test" onClick={handleTestAdminLogin}>
                        <FaExclamationTriangle /> Test Admin
                    </button>
                    {debugInfo.token && (
                        <button className="btn-logout" onClick={handleLogout}>
                            Đăng xuất
                        </button>
                    )}
                    <button className="btn-primary" onClick={handleAddCategory}>
                        <FaPlus /> Thêm danh mục
                    </button>
                </div>
            </div>

            {/* Debug Panel */}
            <div className="debug-panel">
                <h4><FaInfoCircle /> Trạng thái hệ thống</h4>
                <div className="status-grid">
                    <div className="status-item">
                        <span className="status-label">Token:</span>
                        <span className={`status-value ${debugInfo.token ? 'success' : 'error'}`}>
                            {debugInfo.token ? '✅ Có' : '❌ Không'}
                        </span>
                    </div>
                    <div className="status-item">
                        <span className="status-label">User:</span>
                        <span className={`status-value ${debugInfo.user ? 'success' : 'error'}`}>
                            {debugInfo.user ? '✅ Có' : '❌ Không'}
                        </span>
                    </div>
                    <div className="status-item">
                        <span className="status-label">Role:</span>
                        <span className={`status-value ${debugInfo.userRole === 'ADMIN' ? 'success' : 'warning'}`}>
                            {debugInfo.userRole || 'Chưa đăng nhập'}
                        </span>
                    </div>
                    <div className="status-item">
                        <span className="status-label">API:</span>
                        <span className={`status-value ${debugInfo.apiStatus === 'success' ? 'success' : 'warning'}`}>
                            {getStatusIcon(debugInfo.apiStatus)}
                            {debugInfo.apiStatus === 'success' ? 'Hoạt động' : 
                             debugInfo.apiStatus === 'loading' ? 'Đang tải' :
                             debugInfo.apiStatus === 'forbidden' ? 'Không có quyền' :
                             debugInfo.apiStatus === 'not_found' ? 'Không tìm thấy' :
                             debugInfo.apiStatus === 'network_error' ? 'Lỗi mạng' :
                             'Đang kiểm tra'}
                        </span>
                    </div>
                </div>
                <div className="debug-info">
                    <code>Endpoint: /api/admin/categories</code>
                    <code>Method: GET/POST/PUT/DELETE</code>
                </div>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="loading-state">
                    <FaSpinner className="spinner" />
                    <p>Đang tải danh sách danh mục...</p>
                </div>
            )}

            {/* Empty State */}
            {!loading && categories.length === 0 && (
                <div className="empty-state">
                    <FaBox className="empty-icon" />
                    <h3>Chưa có danh mục nào</h3>
                    <p>Bắt đầu bằng cách thêm danh mục đầu tiên</p>
                    <button className="btn-primary" onClick={handleAddCategory}>
                        <FaPlus /> Thêm danh mục đầu tiên
                    </button>
                </div>
            )}

            {/* Categories Grid */}
            {!loading && categories.length > 0 && (
                <div className="categories-grid">
                    {categories.map(category => (
                        <div key={category.id} className="category-card">
                            <div className="category-header">
                                <div className="category-title">
                                    <h3>{category.name}</h3>
                                    {category.productCount > 0 && (
                                        <span className="product-badge">
                                            {category.productCount} sản phẩm
                                        </span>
                                    )}
                                </div>
                                <div className="category-actions">
                                    <button 
                                        className="btn-icon edit"
                                        onClick={() => handleEditCategory(category)}
                                        title="Chỉnh sửa"
                                    >
                                        <FaEdit />
                                    </button>
                                    <button 
                                        className="btn-icon delete"
                                        onClick={() => handleDeleteCategory(category.id)}
                                        disabled={category.productCount > 0}
                                        title={category.productCount > 0 ? 
                                            "Không thể xóa danh mục có sản phẩm" : 
                                            "Xóa danh mục"}
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            </div>
                            <div className="category-body">
                                <p className="category-description">
                                    {category.description || 'Chưa có mô tả'}
                                </p>
                                <div className="category-footer">
                                    <span className="category-id">ID: {category.id}</span>
                                    <span className={`category-status ${category.productCount > 0 ? 'active' : 'inactive'}`}>
                                        {category.productCount > 0 ? 'Đang sử dụng' : 'Chưa có sản phẩm'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-header">
                            <h2>
                                {editingCategory ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
                            </h2>
                            <button 
                                className="close-btn" 
                                onClick={() => setShowModal(false)}
                                disabled={saving}
                            >
                                ×
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>
                                    Tên danh mục *
                                    <span className="required-star">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="Nhập tên danh mục"
                                    required
                                    disabled={saving}
                                    maxLength={100}
                                />
                                <small className="form-hint">Tối đa 100 ký tự</small>
                            </div>
                            
                            <div className="form-group">
                                <label>Mô tả</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                                    placeholder="Nhập mô tả cho danh mục (không bắt buộc)"
                                    rows="4"
                                    disabled={saving}
                                    maxLength={500}
                                />
                                <small className="form-hint">Tối đa 500 ký tự</small>
                            </div>
                            
                            <div className="form-info">
                                <p><FaInfoCircle /> Tên danh mục là bắt buộc và phải là duy nhất.</p>
                                <p><FaInfoCircle /> Danh mục đã có sản phẩm không thể xóa.</p>
                            </div>
                            
                            <div className="modal-actions">
                                <button 
                                    type="button" 
                                    className="btn-cancel"
                                    onClick={() => setShowModal(false)}
                                    disabled={saving}
                                >
                                    Hủy
                                </button>
                                <button 
                                    type="submit" 
                                    className="btn-submit"
                                    disabled={saving || !formData.name.trim()}
                                >
                                    {saving ? (
                                        <>
                                            <FaSpinner className="spinner" />
                                            Đang lưu...
                                        </>
                                    ) : editingCategory ? (
                                        'Cập nhật danh mục'
                                    ) : (
                                        'Thêm danh mục'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CategoryManagement;