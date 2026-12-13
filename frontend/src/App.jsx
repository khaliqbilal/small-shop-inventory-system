import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api.js';

const money = (value) => `PKR ${Number(value || 0).toLocaleString('en-PK')}`;
const dateText = (value) => new Date(value).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });

const emptyProduct = {
  name: '', sku: '', category: '', supplier: '', purchasePrice: '', sellingPrice: '',
  quantity: 0, reorderLevel: 5, unit: 'piece',
};

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: 'admin@shop.local', password: 'admin123' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(form) });
      localStorage.setItem('shopToken', data.token);
      localStorage.setItem('shopUser', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <p className="eyebrow">MERN Database Project</p>
        <h1>Small Shop Inventory</h1>
        <p className="muted">Manage products, suppliers, purchases, sales and low stock from one dashboard.</p>
        <form onSubmit={submit} className="form-stack">
          <Field label="Email">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </Field>
          <Field label="Password">
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </Field>
          {error && <p className="alert error">{error}</p>}
          <button className="primary-button" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
        </form>
        <p className="demo-note">Demo login after seed: admin@shop.local / admin123</p>
      </section>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('shopUser');
    return localStorage.getItem('shopToken') && saved ? JSON.parse(saved) : null;
  });
  const [page, setPage] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingProduct, setEditingProduct] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [editingCategory, setEditingCategory] = useState(null);
  const [supplierForm, setSupplierForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [purchaseForm, setPurchaseForm] = useState({ product: '', supplier: '', quantity: 1, costPrice: '', note: '' });
  const [saleForm, setSaleForm] = useState({ product: '', quantity: 1, salePrice: '', customerName: '' });

  const loadProducts = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (categoryFilter) params.set('category', categoryFilter);
    const query = params.toString() ? `?${params.toString()}` : '';
    setProducts(await apiRequest(`/products${query}`));
  }, [search, categoryFilter]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashboardData, categoryData, supplierData, purchaseData, saleData, lowStockData] = await Promise.all([
        apiRequest('/dashboard'),
        apiRequest('/categories'),
        apiRequest('/suppliers'),
        apiRequest('/purchases'),
        apiRequest('/sales'),
        apiRequest('/reports/low-stock'),
      ]);
      setDashboard(dashboardData);
      setCategories(categoryData);
      setSuppliers(supplierData);
      setPurchases(purchaseData);
      setSales(saleData);
      setLowStock(lowStockData);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadProducts]);

  useEffect(() => {
    if (user) loadAll();
  }, [user]); // Initial load only; search has its own effect below.

  useEffect(() => {
    if (!user) return undefined;
    const timer = setTimeout(() => {
      loadProducts().catch((err) => setError(err.message));
    }, 300);
    return () => clearTimeout(timer);
  }, [user, loadProducts]);

  function notify(text) {
    setMessage(text);
    setError('');
    setTimeout(() => setMessage(''), 3500);
  }

  async function runAction(action, successText) {
    try {
      await action();
      notify(successText);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  function logout() {
    localStorage.removeItem('shopToken');
    localStorage.removeItem('shopUser');
    setUser(null);
  }

  if (!user) return <Login onLogin={setUser} />;

  const pages = [
    ['dashboard', 'Dashboard'],
    ['products', 'Products'],
    ['categories', 'Categories'],
    ['suppliers', 'Suppliers'],
    ['purchases', 'Purchases / Stock In'],
    ['sales', 'Sales / Stock Out'],
    ['low-stock', `Low Stock (${lowStock.length})`],
  ];

  async function submitProduct(event) {
    event.preventDefault();
    const path = editingProduct ? `/products/${editingProduct}` : '/products';
    await runAction(
      () => apiRequest(path, { method: editingProduct ? 'PUT' : 'POST', body: JSON.stringify(productForm) }),
      editingProduct ? 'Product updated.' : 'Product added.'
    );
    setProductForm(emptyProduct);
    setEditingProduct(null);
  }

  function editProduct(product) {
    setEditingProduct(product._id);
    setProductForm({
      name: product.name, sku: product.sku, category: product.category?._id || '',
      supplier: product.supplier?._id || '', purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice, quantity: product.quantity,
      reorderLevel: product.reorderLevel, unit: product.unit,
    });
    setPage('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitCategory(event) {
    event.preventDefault();
    const path = editingCategory ? `/categories/${editingCategory}` : '/categories';
    await runAction(
      () => apiRequest(path, { method: editingCategory ? 'PUT' : 'POST', body: JSON.stringify(categoryForm) }),
      editingCategory ? 'Category updated.' : 'Category added.'
    );
    setCategoryForm({ name: '', description: '' });
    setEditingCategory(null);
  }

  async function submitSupplier(event) {
    event.preventDefault();
    const path = editingSupplier ? `/suppliers/${editingSupplier}` : '/suppliers';
    await runAction(
      () => apiRequest(path, { method: editingSupplier ? 'PUT' : 'POST', body: JSON.stringify(supplierForm) }),
      editingSupplier ? 'Supplier updated.' : 'Supplier added.'
    );
    setSupplierForm({ name: '', phone: '', email: '', address: '' });
    setEditingSupplier(null);
  }

  async function submitPurchase(event) {
    event.preventDefault();
    await runAction(
      () => apiRequest('/purchases', { method: 'POST', body: JSON.stringify(purchaseForm) }),
      'Purchase saved and stock increased.'
    );
    setPurchaseForm({ product: '', supplier: '', quantity: 1, costPrice: '', note: '' });
  }

  async function submitSale(event) {
    event.preventDefault();
    await runAction(
      () => apiRequest('/sales', { method: 'POST', body: JSON.stringify(saleForm) }),
      'Sale saved and stock decreased.'
    );
    setSaleForm({ product: '', quantity: 1, salePrice: '', customerName: '' });
  }

  function remove(path, label) {
    if (!window.confirm(`Delete this ${label}?`)) return;
    runAction(() => apiRequest(path, { method: 'DELETE' }), `${label} deleted.`);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow light">Database Project</p>
          <h1>Small Shop Inventory</h1>
          <p className="sidebar-subtitle">MongoDB • Express • React • Node</p>
        </div>
        <nav>
          {pages.map(([key, label]) => (
            <button key={key} className={page === key ? 'nav-button active' : 'nav-button'} onClick={() => setPage(key)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <span>{user.name}</span>
          <small>{user.email}</small>
          <button className="ghost-button" onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="content">
        <header className="page-header">
          <div>
            <h2>{pages.find(([key]) => key === page)?.[1]}</h2>
            <p>Frontend connected to Express API and MongoDB database.</p>
          </div>
          <button className="secondary-button" onClick={loadAll} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh data'}
          </button>
        </header>

        {message && <p className="alert success">{message}</p>}
        {error && <p className="alert error">{error} <button onClick={() => setError('')}>×</button></p>}

        {page === 'dashboard' && dashboard && (
          <>
            <section className="stats-grid">
              <article className="stat-card"><span>Total products</span><strong>{dashboard.productCount}</strong></article>
              <article className="stat-card"><span>Stock value</span><strong>{money(dashboard.stockValue)}</strong></article>
              <article className="stat-card warning"><span>Low-stock products</span><strong>{dashboard.lowStockCount}</strong></article>
              <article className="stat-card"><span>Total sales</span><strong>{money(dashboard.totalSalesAmount)}</strong><small>{dashboard.salesCount} sale records</small></article>
            </section>
            <section className="two-columns">
              <div className="panel">
                <h3>Recent sales</h3>
                {dashboard.recentSales.length === 0 ? <p className="muted">No sales yet.</p> : (
                  <ul className="simple-list">
                    {dashboard.recentSales.map((sale) => (
                      <li key={sale._id}><span>{sale.product?.name || 'Deleted product'} × {sale.quantity}</span><strong>{money(sale.totalAmount)}</strong></li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="panel">
                <h3>Recent purchases</h3>
                {dashboard.recentPurchases.length === 0 ? <p className="muted">No purchases yet.</p> : (
                  <ul className="simple-list">
                    {dashboard.recentPurchases.map((purchase) => (
                      <li key={purchase._id}><span>{purchase.product?.name || 'Deleted product'} × {purchase.quantity}</span><strong>{money(purchase.totalAmount)}</strong></li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}

        {page === 'products' && (
          <>
            <form className="panel form-grid" onSubmit={submitProduct}>
              <h3 className="full-row">{editingProduct ? 'Edit product' : 'Add product'}</h3>
              <Field label="Product name"><input value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} required /></Field>
              <Field label="SKU / code"><input value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} required /></Field>
              <Field label="Category">
                <select value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} required>
                  <option value="">Select category</option>
                  {categories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
              </Field>
              <Field label="Supplier">
                <select value={productForm.supplier} onChange={(e) => setProductForm({ ...productForm, supplier: e.target.value })}>
                  <option value="">No supplier</option>
                  {suppliers.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
              </Field>
              <Field label="Purchase price"><input type="number" min="0" step="0.01" value={productForm.purchasePrice} onChange={(e) => setProductForm({ ...productForm, purchasePrice: e.target.value })} required /></Field>
              <Field label="Selling price"><input type="number" min="0" step="0.01" value={productForm.sellingPrice} onChange={(e) => setProductForm({ ...productForm, sellingPrice: e.target.value })} required /></Field>
              <Field label="Quantity"><input type="number" min="0" step="1" value={productForm.quantity} onChange={(e) => setProductForm({ ...productForm, quantity: e.target.value })} required /></Field>
              <Field label="Reorder level"><input type="number" min="0" step="1" value={productForm.reorderLevel} onChange={(e) => setProductForm({ ...productForm, reorderLevel: e.target.value })} required /></Field>
              <Field label="Unit"><input value={productForm.unit} onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })} placeholder="piece, pack, bottle" /></Field>
              <div className="form-actions full-row">
                <button className="primary-button">{editingProduct ? 'Update product' : 'Add product'}</button>
                {editingProduct && <button type="button" className="secondary-button" onClick={() => { setEditingProduct(null); setProductForm(emptyProduct); }}>Cancel edit</button>}
              </div>
            </form>

            <section className="panel">
              <div className="toolbar">
                <input placeholder="Search by product name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="">All categories</option>
                  {categories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Product</th><th>Category</th><th>Supplier</th><th>Buy</th><th>Sell</th><th>Stock</th><th>Actions</th></tr></thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product._id} className={product.quantity <= product.reorderLevel ? 'low-row' : ''}>
                        <td><strong>{product.name}</strong><small>{product.sku}</small></td>
                        <td>{product.category?.name || '-'}</td>
                        <td>{product.supplier?.name || '-'}</td>
                        <td>{money(product.purchasePrice)}</td>
                        <td>{money(product.sellingPrice)}</td>
                        <td>{product.quantity} {product.unit}{product.quantity <= product.reorderLevel && <span className="badge">Low</span>}</td>
                        <td className="actions"><button onClick={() => editProduct(product)}>Edit</button><button className="danger-link" onClick={() => remove(`/products/${product._id}`, 'product')}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {products.length === 0 && <p className="muted">No products found.</p>}
              </div>
            </section>
          </>
        )}

        {page === 'categories' && (
          <>
            <form className="panel form-grid" onSubmit={submitCategory}>
              <h3 className="full-row">{editingCategory ? 'Edit category' : 'Add category'}</h3>
              <Field label="Name"><input value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} required /></Field>
              <Field label="Description"><input value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} /></Field>
              <div className="form-actions full-row"><button className="primary-button">{editingCategory ? 'Update' : 'Add category'}</button></div>
            </form>
            <section className="panel"><div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
              <tbody>{categories.map((item) => (
                <tr key={item._id}><td><strong>{item.name}</strong></td><td>{item.description || '-'}</td>
                  <td className="actions"><button onClick={() => { setEditingCategory(item._id); setCategoryForm({ name: item.name, description: item.description || '' }); }}>Edit</button>
                  <button className="danger-link" onClick={() => remove(`/categories/${item._id}`, 'category')}>Delete</button></td></tr>
              ))}</tbody>
            </table></div></section>
          </>
        )}

        {page === 'suppliers' && (
          <>
            <form className="panel form-grid" onSubmit={submitSupplier}>
              <h3 className="full-row">{editingSupplier ? 'Edit supplier' : 'Add supplier'}</h3>
              <Field label="Name"><input value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} required /></Field>
              <Field label="Phone"><input value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} /></Field>
              <Field label="Email"><input type="email" value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} /></Field>
              <Field label="Address"><input value={supplierForm.address} onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })} /></Field>
              <div className="form-actions full-row"><button className="primary-button">{editingSupplier ? 'Update' : 'Add supplier'}</button></div>
            </form>
            <section className="panel"><div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Actions</th></tr></thead>
              <tbody>{suppliers.map((item) => (
                <tr key={item._id}><td><strong>{item.name}</strong></td><td>{item.phone || '-'}</td><td>{item.email || '-'}</td><td>{item.address || '-'}</td>
                  <td className="actions"><button onClick={() => { setEditingSupplier(item._id); setSupplierForm({ name: item.name, phone: item.phone || '', email: item.email || '', address: item.address || '' }); }}>Edit</button>
                  <button className="danger-link" onClick={() => remove(`/suppliers/${item._id}`, 'supplier')}>Delete</button></td></tr>
              ))}</tbody>
            </table></div></section>
          </>
        )}

        {page === 'purchases' && (
          <>
            <form className="panel form-grid" onSubmit={submitPurchase}>
              <h3 className="full-row">Record purchase / stock in</h3>
              <Field label="Product">
                <select value={purchaseForm.product} onChange={(e) => {
                  const product = products.find((item) => item._id === e.target.value);
                  setPurchaseForm({ ...purchaseForm, product: e.target.value, costPrice: product?.purchasePrice || '', supplier: product?.supplier?._id || purchaseForm.supplier });
                }} required>
                  <option value="">Select product</option>
                  {products.map((item) => <option key={item._id} value={item._id}>{item.name} — stock {item.quantity}</option>)}
                </select>
              </Field>
              <Field label="Supplier">
                <select value={purchaseForm.supplier} onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier: e.target.value })} required>
                  <option value="">Select supplier</option>
                  {suppliers.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
              </Field>
              <Field label="Quantity"><input type="number" min="1" step="1" value={purchaseForm.quantity} onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })} required /></Field>
              <Field label="Cost price each"><input type="number" min="0" step="0.01" value={purchaseForm.costPrice} onChange={(e) => setPurchaseForm({ ...purchaseForm, costPrice: e.target.value })} required /></Field>
              <Field label="Note"><input value={purchaseForm.note} onChange={(e) => setPurchaseForm({ ...purchaseForm, note: e.target.value })} /></Field>
              <div className="form-actions full-row"><button className="primary-button">Save purchase</button></div>
            </form>
            <section className="panel"><div className="table-wrap"><table>
              <thead><tr><th>Date</th><th>Product</th><th>Supplier</th><th>Quantity</th><th>Cost each</th><th>Total</th></tr></thead>
              <tbody>{purchases.map((item) => (
                <tr key={item._id}><td>{dateText(item.createdAt)}</td><td>{item.product?.name || 'Deleted product'}</td><td>{item.supplier?.name || '-'}</td><td>{item.quantity}</td><td>{money(item.costPrice)}</td><td><strong>{money(item.totalAmount)}</strong></td></tr>
              ))}</tbody>
            </table>{purchases.length === 0 && <p className="muted">No purchases yet.</p>}</div></section>
          </>
        )}

        {page === 'sales' && (
          <>
            <form className="panel form-grid" onSubmit={submitSale}>
              <h3 className="full-row">Record sale / stock out</h3>
              <Field label="Product">
                <select value={saleForm.product} onChange={(e) => {
                  const product = products.find((item) => item._id === e.target.value);
                  setSaleForm({ ...saleForm, product: e.target.value, salePrice: product?.sellingPrice || '' });
                }} required>
                  <option value="">Select product</option>
                  {products.map((item) => <option key={item._id} value={item._id}>{item.name} — stock {item.quantity} — {money(item.sellingPrice)}</option>)}
                </select>
              </Field>
              <Field label="Quantity"><input type="number" min="1" step="1" value={saleForm.quantity} onChange={(e) => setSaleForm({ ...saleForm, quantity: e.target.value })} required /></Field>
              <Field label="Sale price each"><input type="number" min="0" step="0.01" value={saleForm.salePrice} onChange={(e) => setSaleForm({ ...saleForm, salePrice: e.target.value })} placeholder="Leave empty for product price" /></Field>
              <Field label="Customer name"><input value={saleForm.customerName} onChange={(e) => setSaleForm({ ...saleForm, customerName: e.target.value })} placeholder="Walk-in customer" /></Field>
              <div className="form-actions full-row"><button className="primary-button">Save sale</button></div>
            </form>
            <section className="panel"><div className="table-wrap"><table>
              <thead><tr><th>Date</th><th>Product</th><th>Customer</th><th>Quantity</th><th>Price each</th><th>Total</th></tr></thead>
              <tbody>{sales.map((item) => (
                <tr key={item._id}><td>{dateText(item.createdAt)}</td><td>{item.product?.name || 'Deleted product'}</td><td>{item.customerName}</td><td>{item.quantity}</td><td>{money(item.salePrice)}</td><td><strong>{money(item.totalAmount)}</strong></td></tr>
              ))}</tbody>
            </table>{sales.length === 0 && <p className="muted">No sales yet.</p>}</div></section>
          </>
        )}

        {page === 'low-stock' && (
          <section className="panel">
            <h3>Low-stock report</h3>
            <p className="muted">These products have quantity equal to or below their reorder level. Buy more stock from the supplier.</p>
            <div className="table-wrap"><table>
              <thead><tr><th>Product</th><th>Category</th><th>Supplier</th><th>Available</th><th>Reorder level</th><th>Supplier phone</th></tr></thead>
              <tbody>{lowStock.map((item) => (
                <tr key={item._id} className="low-row"><td><strong>{item.name}</strong><small>{item.sku}</small></td><td>{item.category?.name || '-'}</td><td>{item.supplier?.name || '-'}</td><td>{item.quantity} {item.unit}</td><td>{item.reorderLevel}</td><td>{item.supplier?.phone || '-'}</td></tr>
              ))}</tbody>
            </table>{lowStock.length === 0 && <p className="muted">Good news — no product is low in stock.</p>}</div>
          </section>
        )}
      </main>
    </div>
  );
}
