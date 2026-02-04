// --- State ---
let products = [];
let filteredProducts = [];
let currentPage = 1;
let pageSize = 10;
let sortField = '';
let sortOrder = 'asc';

// --- DOM ---
const tableBody = document.querySelector('#productTable tbody');
const pagination = document.getElementById('pagination');
const searchInput = document.getElementById('searchInput');
const pageSizeSelect = document.getElementById('pageSize');
const sortTitle = document.getElementById('sortTitle');
const sortPrice = document.getElementById('sortPrice');
const exportBtn = document.getElementById('exportBtn');
const createBtn = document.getElementById('createBtn');
const detailModal = new bootstrap.Modal(document.getElementById('detailModal'));
const createModal = new bootstrap.Modal(document.getElementById('createModal'));

// --- Fetch Data ---
async function fetchProducts() {
	const res = await fetch('https://api.escuelajs.co/api/v1/products');
	products = await res.json();
	filteredProducts = products.slice();
	renderTable();
	renderPagination();
}

// --- Render Table ---
function renderTable() {
	let data = getCurrentPageData();
	tableBody.innerHTML = data.map(product => `
		<tr data-id="${product.id}" title="${product.description.replace(/"/g, '&quot;')}">
			<td>${product.id}</td>
			<td class="text-primary" style="cursor:pointer">${product.title}</td>
			<td>${product.price.toLocaleString('vi-VN')}₫</td>
			<td>${product.category?.name || ''}</td>
			<td>
				${(product.images || []).map(img => `<img src="${img}" alt="img" style="width:40px;height:40px;object-fit:cover;margin-right:2px;border-radius:4px;">`).join('')}
			</td>
		</tr>
	`).join('');
}

// --- Pagination ---
function renderPagination() {
	const total = filteredProducts.length;
	const totalPages = Math.ceil(total / pageSize);
	let html = '';
	for (let i = 1; i <= totalPages; i++) {
		html += `<li class="page-item${i === currentPage ? ' active' : ''}"><a class="page-link" href="#">${i}</a></li>`;
	}
	pagination.innerHTML = html;
}

function getCurrentPageData() {
	let data = filteredProducts;
	if (sortField) {
		data = data.slice().sort((a, b) => {
			let v1 = a[sortField], v2 = b[sortField];
			if (sortField === 'title') {
				v1 = v1?.toLowerCase(); v2 = v2?.toLowerCase();
			}
			if (v1 < v2) return sortOrder === 'asc' ? -1 : 1;
			if (v1 > v2) return sortOrder === 'asc' ? 1 : -1;
			return 0;
		});
	}
	const start = (currentPage - 1) * pageSize;
	return data.slice(start, start + pageSize);
}

// --- Search ---
searchInput.addEventListener('input', () => {
	const q = searchInput.value.trim().toLowerCase();
	filteredProducts = products.filter(p => p.title.toLowerCase().includes(q));
	currentPage = 1;
	renderTable();
	renderPagination();
});

// --- Page Size ---
pageSizeSelect.addEventListener('change', () => {
	pageSize = +pageSizeSelect.value;
	currentPage = 1;
	renderTable();
	renderPagination();
});

// --- Pagination Click ---
pagination.addEventListener('click', e => {
	if (e.target.tagName === 'A') {
		currentPage = +e.target.textContent;
		renderTable();
		renderPagination();
	}
});

// --- Sort ---
sortTitle.addEventListener('click', () => {
	if (sortField === 'title') sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
	else { sortField = 'title'; sortOrder = 'asc'; }
	renderTable();
});
sortPrice.addEventListener('click', () => {
	if (sortField === 'price') sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
	else { sortField = 'price'; sortOrder = 'asc'; }
	renderTable();
});

// --- Export CSV ---
exportBtn.addEventListener('click', () => {
	const data = getCurrentPageData().map(p => ({
		id: p.id,
		title: p.title,
		price: p.price,
		category: p.category?.name || '',
		images: p.images?.[0] || ''
	}));
	const csv = Papa.unparse(data);
	const blob = new Blob([csv], { type: 'text/csv' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = 'products.csv';
	a.click();
	URL.revokeObjectURL(url);
});

// --- Modal chi tiết (khung) ---
tableBody.addEventListener('click', e => {
	let tr = e.target.closest('tr');
	if (!tr) return;
	const id = tr.getAttribute('data-id');
	showDetailModal(id);
});

function showDetailModal(id) {
	const product = products.find(p => p.id == id);
	if (!product) return;
	// Hiển thị chi tiết, có nút Edit
	document.getElementById('modalContent').innerHTML = `
		<div class="modal-header">
			<h5 class="modal-title">Chi tiết sản phẩm</h5>
			<button type="button" class="btn-close" data-bs-dismiss="modal"></button>
		</div>
		<div class="modal-body" id="detailBody">
			<strong>ID:</strong> ${product.id}<br>
			<strong>Title:</strong> <span id="detailTitle">${product.title}</span><br>
			<strong>Price:</strong> <span id="detailPrice">${product.price.toLocaleString('vi-VN')}₫</span><br>
			<strong>Category:</strong> <span id="detailCategory">${product.category?.name || ''}</span><br>
			<strong>Description:</strong> <span id="detailDesc">${product.description}</span><br>
			${(product.images || []).map(img => `<img src="${img}" style="width:100px;height:100px;object-fit:cover;margin-right:2px;border-radius:4px;">`).join('')}
		</div>
		<div class="modal-footer">
			<button class="btn btn-warning" id="editBtn">Edit</button>
			<button class="btn btn-danger" id="deleteBtn">Xóa</button>
			<button class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
		</div>
	`;
	detailModal.show();
	// Sự kiện Edit
	setTimeout(() => {
		const editBtn = document.getElementById('editBtn');
		if (editBtn) {
			editBtn.onclick = () => showEditForm(product);
		}
		const deleteBtn = document.getElementById('deleteBtn');
		if (deleteBtn) {
			deleteBtn.onclick = async () => {
				if (!confirm('Bạn có chắc muốn xóa sản phẩm này?')) return;
				try {
					const res = await fetch(`https://api.escuelajs.co/api/v1/products/${product.id}`, {
						method: 'DELETE'
					});
					if (!res.ok) throw new Error('Xóa thất bại');
					products = products.filter(p => p.id != product.id);
					filteredProducts = products.slice();
					renderTable();
					renderPagination();
					detailModal.hide();
				} catch (err) {
					alert('Lỗi: ' + err.message);
				}
			};
		}
	}, 100);
}

function showEditForm(product) {
	document.getElementById('modalContent').innerHTML = `
		<form id="editForm">
			<div class="modal-header">
				<h5 class="modal-title">Sửa sản phẩm</h5>
				<button type="button" class="btn-close" data-bs-dismiss="modal"></button>
			</div>
			<div class="modal-body">
				<div class="mb-2">
					<label class="form-label">Title</label>
					<input class="form-control" name="title" value="${product.title}" required>
				</div>
				<div class="mb-2">
					<label class="form-label">Price</label>
					<input class="form-control" name="price" type="number" value="${product.price}" required>
				</div>
				<div class="mb-2">
					<label class="form-label">Description</label>
					<textarea class="form-control" name="description" required>${product.description}</textarea>
				</div>
				<div class="mb-2">
					<label class="form-label">Image URL</label>
					<input class="form-control" name="image" value="${product.images?.[0] || ''}" required>
				</div>
			</div>
			<div class="modal-footer">
				<button type="submit" class="btn btn-primary">Lưu</button>
				<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Hủy</button>
			</div>
		</form>
	`;
	// Xử lý submit
	document.getElementById('editForm').onsubmit = async function(e) {
		e.preventDefault();
		const form = e.target;
		const data = {
			title: form.title.value,
			price: +form.price.value,
			description: form.description.value,
			images: [form.image.value],
			categoryId: product.category?.id || 1
		};
		try {
			const res = await fetch(`https://api.escuelajs.co/api/v1/products/${product.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(data)
			});
			if (!res.ok) throw new Error('Cập nhật thất bại');
			const updated = await res.json();
			// Cập nhật local
			const idx = products.findIndex(p => p.id == product.id);
			if (idx > -1) products[idx] = { ...products[idx], ...updated };
			filteredProducts = products.slice();
			renderTable();
			renderPagination();
			showDetailModal(product.id);
		} catch (err) {
			alert('Lỗi: ' + err.message);
		}
	};
}

// --- Modal tạo mới (khung) ---
createBtn.addEventListener('click', () => {
	document.getElementById('createModalContent').innerHTML = `
		<form id="createForm">
			<div class="modal-header">
				<h5 class="modal-title">Tạo sản phẩm mới</h5>
				<button type="button" class="btn-close" data-bs-dismiss="modal"></button>
			</div>
			<div class="modal-body">
				<div class="mb-2">
					<label class="form-label">Title</label>
					<input class="form-control" name="title" required>
				</div>
				<div class="mb-2">
					<label class="form-label">Price</label>
					<input class="form-control" name="price" type="number" required>
				</div>
				<div class="mb-2">
					<label class="form-label">Description</label>
					<textarea class="form-control" name="description" required></textarea>
				</div>
				<div class="mb-2">
					<label class="form-label">Image URL</label>
					<input class="form-control" name="image" required>
				</div>
				<div class="mb-2">
					<label class="form-label">Category ID</label>
					<input class="form-control" name="categoryId" type="number" value="1" required>
				</div>
			</div>
			<div class="modal-footer">
				<button type="submit" class="btn btn-success">Tạo mới</button>
				<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
			</div>
		</form>
	`;
	createModal.show();
	document.getElementById('createForm').onsubmit = async function(e) {
		e.preventDefault();
		const form = e.target;
		const data = {
			title: form.title.value,
			price: +form.price.value,
			description: form.description.value,
			images: [form.image.value],
			categoryId: +form.categoryId.value
		};
		try {
			const res = await fetch('https://api.escuelajs.co/api/v1/products', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(data)
			});
			if (!res.ok) {
				let msg = 'Tạo mới thất bại';
				try {
					const errData = await res.json();
					if (errData?.message) msg += ': ' + errData.message;
				} catch {}
				throw new Error(msg);
			}
			const created = await res.json();
			products.unshift(created);
			filteredProducts = products.slice();
			renderTable();
			renderPagination();
			createModal.hide();
		} catch (err) {
			alert('Lỗi: ' + err.message + '\nLưu ý: categoryId phải là ID hợp lệ. Bạn có thể lấy danh sách category từ API /categories.');
		}
	};
});

// --- Tooltip mô tả khi hover ---
tableBody.addEventListener('mouseover', e => {
	let tr = e.target.closest('tr');
	if (tr) {
		tr.setAttribute('data-bs-toggle', 'tooltip');
		tr.setAttribute('data-bs-title', tr.title);
		new bootstrap.Tooltip(tr);
	}
});

// --- Init ---
fetchProducts();
