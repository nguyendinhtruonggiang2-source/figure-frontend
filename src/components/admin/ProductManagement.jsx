import React, { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaEye, FaImage, FaSearch } from 'react-icons/fa';
import axiosClient from '../../api/axiosClient';
import '../../styles/ProductManagement.css';

const ProductManagement = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        series: '',
        manufacturer: '',
        type: '',
        price: '',
        quantity: '',
        scale: '',
        releaseDate: '',
        description: '',
        image: '',
        categoryId: ''
    });

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            console.log('📡 Fetching products...');
            // SỬA: KHÔNG có /api prefix
            const response = await axiosClient.get('/admin/products');
            setProducts(response.data || []);
        } catch (error) {
            console.error('Error fetching products:', error);
            alert('Lỗi khi tải danh sách sản phẩm');
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            console.log('📡 Fetching categories...');
            // SỬA: KHÔNG có /api prefix
            const response = await axiosClient.get('/admin/categories');
            setCategories(response.data || []);
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleCategoryFilter = (e) => {
        setSelectedCategory(e.target.value);
    };

    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            product.series?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = !selectedCategory || product.category?.id == selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const handleAddProduct = () => {
        setEditingProduct(null);
        setFormData({
            name: '',
            series: '',
            manufacturer: '',
            type: '',
            price: '',
            quantity: '',
            scale: '',
            releaseDate: '',
            description: '',
            image: '',
            categoryId: ''
        });
        setShowModal(true);
    };

    const handleEditProduct = (product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name || '',
            series: product.series || '',
            manufacturer: product.manufacturer || '',
            type: product.type || '',
            price: product.price || '',
            quantity: product.quantity || '',
            scale: product.scale || '',
            releaseDate: product.releaseDate || '',
            description: product.description || '',
            image: product.image || '',
            categoryId: product.category?.id || ''
        });
        setShowModal(true);
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
            return;
        }

        try {
            console.log(`🗑️ Deleting product ID: ${id}`);
            // SỬA: KHÔNG có /api prefix
            await axiosClient.delete(`/admin/products/${id}`);
            fetchProducts();
            alert('Xóa sản phẩm thành công');
        } catch (error) {
            console.error('Error deleting product:', error);
            alert(error.response?.data?.message || 'Xóa sản phẩm thất bại');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            const productData = {
                name: formData.name,
                series: formData.series,
                manufacturer: formData.manufacturer,
                type: formData.type,
                price: parseFloat(formData.price),
                quantity: parseInt(formData.quantity),
                scale: formData.scale,
                releaseDate: formData.releaseDate || null,
                description: formData.description,
                image: formData.image,
                categoryId: formData.categoryId || null
            };

            console.log('📤 Sending product data:', productData);

            if (editingProduct) {
                console.log(`🔄 Updating product ID: ${editingProduct.id}`);
                // SỬA: KHÔNG có /api prefix
                await axiosClient.put(`/admin/products/${editingProduct.id}`, productData);
                alert('Cập nhật sản phẩm thành công');
            } else {
                console.log('🆕 Creating new product');
                // SỬA: KHÔNG có /api prefix
                await axiosClient.post('/admin/products', productData);
                alert('Thêm sản phẩm thành công');
            }

            setShowModal(false);
            fetchProducts();
        } catch (error) {
            console.error('Error saving product:', error);
            alert(error.response?.data?.message || 'Lỗi khi lưu sản phẩm');
        }
    };

    const formatCurrency = (price) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(price || 0);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('vi-VN');
        } catch {
            return dateString;
        }
    };

    const formatDateTime = (dateTimeString) => {
        if (!dateTimeString) return 'N/A';
        try {
            const date = new Date(dateTimeString);
            return date.toLocaleString('vi-VN');
        } catch {
            return dateTimeString;
        }
    };

    return (
        <div className="product-management">
            <div className="page-header">
                <h1>Quản lý sản phẩm (Figure)</h1>
                <button className="add-btn" onClick={handleAddProduct}>
                    <FaPlus /> Thêm sản phẩm
                </button>
            </div>

            <div className="stats-container">
                <div className="stat-card">
                    <h3>Tổng sản phẩm</h3>
                    <p className="stat-number">{products.length}</p>
                </div>
                <div className="stat-card">
                    <h3>Sản phẩm có sẵn</h3>
                    <p className="stat-number">
                        {products.filter(p => p.quantity > 0).length}
                    </p>
                </div>
                <div className="stat-card">
                    <h3>Danh mục</h3>
                    <p className="stat-number">{categories.length}</p>
                </div>
            </div>

            <div className="filters">
                <div className="search-box">
                    <FaSearch />
                    <input
                        type="text"
                        placeholder="Tìm kiếm sản phẩm theo tên hoặc series..."
                        value={searchTerm}
                        onChange={handleSearch}
                    />
                </div>
                <select value={selectedCategory} onChange={handleCategoryFilter}>
                    <option value="">Tất cả danh mục</option>
                    {categories.map(category => (
                        <option key={category.id} value={category.id}>
                            {category.name} ({category.productCount || 0})
                        </option>
                    ))}
                </select>
            </div>

            {loading ? (
                <div className="loading">Đang tải...</div>
            ) : filteredProducts.length === 0 ? (
                <div className="no-data">
                    <p>Không tìm thấy sản phẩm nào</p>
                </div>
            ) : (
                <div className="products-grid">
                    {filteredProducts.map(product => (
                        <div key={product.id} className="product-card">
                            <div className="product-image">
                                {product.image ? (
                                    <img src={product.image} alt={product.name} />
                                ) : (
                                    <FaImage className="placeholder-image" />
                                )}
                                {product.quantity === 0 && (
                                    <div className="out-of-stock-badge">HẾT HÀNG</div>
                                )}
                            </div>
                            <div className="product-info">
                                <h3 className="product-name">{product.name}</h3>
                                <p className="product-series">{product.series || 'Chưa có series'}</p>
                                <p className="product-category">
                                    {product.category?.name || 'Chưa phân loại'}
                                </p>
                                <div className="product-price">{formatCurrency(product.price)}</div>
                                <div className="product-details">
                                    <span className="detail-item">
                                        <strong>Loại:</strong> {product.type || 'N/A'}
                                    </span>
                                    <span className="detail-item">
                                        <strong>Scale:</strong> {product.scale || 'N/A'}
                                    </span>
                                    <span className="detail-item">
                                        <strong>Phát hành:</strong> {formatDate(product.releaseDate)}
                                    </span>
                                </div>
                                <div className="product-stock">
                                    <span className="stock-label">Kho:</span>
                                    <span className={`stock-count ${product.quantity > 0 ? 'in-stock' : 'out-of-stock'}`}>
                                        {product.quantity} cái
                                    </span>
                                </div>
                                <div className="product-meta">
                                    <small>Tạo: {formatDateTime(product.createdAt)}</small>
                                    <small>Cập nhật: {formatDateTime(product.updatedAt)}</small>
                                </div>
                            </div>
                            <div className="product-actions">
                                <button className="action-btn view-btn" title="Xem chi tiết">
                                    <FaEye />
                                </button>
                                <button 
                                    className="action-btn edit-btn" 
                                    onClick={() => handleEditProduct(product)}
                                    title="Chỉnh sửa"
                                >
                                    <FaEdit />
                                </button>
                                <button 
                                    className="action-btn delete-btn" 
                                    onClick={() => handleDeleteProduct(product.id)}
                                    title="Xóa"
                                >
                                    <FaTrash />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal thêm/sửa sản phẩm */}
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-header">
                            <h2>{editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
                            <button className="close-btn" onClick={() => setShowModal(false)}>
                                ×
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Tên sản phẩm *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Series</label>
                                    <input
                                        type="text"
                                        value={formData.series}
                                        onChange={(e) => setFormData({...formData, series: e.target.value})}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Nhà sản xuất</label>
                                    <input
                                        type="text"
                                        value={formData.manufacturer}
                                        onChange={(e) => setFormData({...formData, manufacturer: e.target.value})}
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Loại</label>
                                    <input
                                        type="text"
                                        value={formData.type}
                                        onChange={(e) => setFormData({...formData, type: e.target.value})}
                                        placeholder="VD: Action Figure, PVC Figure..."
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Scale</label>
                                    <input
                                        type="text"
                                        value={formData.scale}
                                        onChange={(e) => setFormData({...formData, scale: e.target.value})}
                                        placeholder="VD: 1/7, 1/8..."
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Giá (VND) *</label>
                                    <input
                                        type="number"
                                        value={formData.price}
                                        onChange={(e) => setFormData({...formData, price: e.target.value})}
                                        min="0"
                                        step="1000"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Số lượng *</label>
                                    <input
                                        type="number"
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                                        min="0"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Ngày phát hành</label>
                                    <input
                                        type="date"
                                        value={formData.releaseDate}
                                        onChange={(e) => setFormData({...formData, releaseDate: e.target.value})}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Danh mục</label>
                                    <select
                                        value={formData.categoryId}
                                        onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                                        required
                                    >
                                        <option value="">Chọn danh mục</option>
                                        {categories.map(category => (
                                            <option key={category.id} value={category.id}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Hình ảnh URL</label>
                                <input
                                    type="text"
                                    value={formData.image}
                                    onChange={(e) => setFormData({...formData, image: e.target.value})}
                                    placeholder="https://example.com/image.jpg"
                                />
                            </div>
                            <div className="form-group">
                                <label>Mô tả</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                                    rows="4"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>
                                    Hủy
                                </button>
                                <button type="submit" className="save-btn">
                                    {editingProduct ? 'Cập nhật' : 'Thêm mới'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductManagement;