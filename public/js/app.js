// 全局状态
let currentPage = 1;
let currentCategory = 'all';
let currentSearch = '';
let currentPostId = null;

// DOM 元素
const postList = document.getElementById('postList');
const pagination = document.getElementById('pagination');
const postModal = document.getElementById('postModal');
const detailModal = document.getElementById('detailModal');
const postForm = document.getElementById('postForm');
const replyForm = document.getElementById('replyForm');
const searchInput = document.getElementById('searchInput');
const categorySelect = document.getElementById('categorySelect');
const newPostBtn = document.getElementById('newPostBtn');
const searchBtn = document.getElementById('searchBtn');

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  loadPosts();
  setupEventListeners();
  setupLightbox();
});

// 设置事件监听
function setupEventListeners() {
  // 发帖按钮
  newPostBtn.addEventListener('click', () => {
    postModal.style.display = 'block';
  });

  // 关闭模态框
  document.querySelectorAll('.close').forEach(closeBtn => {
    closeBtn.addEventListener('click', () => {
      postModal.style.display = 'none';
      detailModal.style.display = 'none';
    });
  });

  // 点击模态框外部关闭
  window.addEventListener('click', (e) => {
    if (e.target === postModal) postModal.style.display = 'none';
    if (e.target === detailModal) detailModal.style.display = 'none';
  });

  // 搜索
  searchBtn.addEventListener('click', () => {
    currentSearch = searchInput.value.trim();
    currentPage = 1;
    loadPosts();
  });

  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      currentSearch = searchInput.value.trim();
      currentPage = 1;
      loadPosts();
    }
  });

  // 分类筛选
  categorySelect.addEventListener('change', () => {
    currentCategory = categorySelect.value;
    currentPage = 1;
    loadPosts();
  });

  // 发帖表单提交
  postForm.addEventListener('submit', handlePostSubmit);

  // 回复表单提交
  replyForm.addEventListener('submit', handleReplySubmit);

  // 图片预览
  document.getElementById('postImage').addEventListener('change', (e) => {
    previewImage(e.target, 'imagePreview');
  });

  document.getElementById('replyImage').addEventListener('change', (e) => {
    previewImage(e.target, 'replyImagePreview');
  });
}

// 图片预览
function previewImage(input, previewId) {
  const preview = document.getElementById(previewId);
  preview.innerHTML = '';

  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => {
      preview.innerHTML = `<img src="${e.target.result}" alt="预览">`;
    };
    reader.readAsDataURL(input.files[0]);
  }
}

// 加载帖子列表
async function loadPosts() {
  postList.innerHTML = '<div class="loading">加载中...</div>';

  try {
    let url = `/api/posts?page=${currentPage}`;
    if (currentCategory !== 'all') url += `&category=${encodeURIComponent(currentCategory)}`;
    if (currentSearch) url += `&search=${encodeURIComponent(currentSearch)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.posts.length === 0) {
      postList.innerHTML = '<div class="no-posts">暂无帖子，快来发表第一篇吧！</div>';
      pagination.innerHTML = '';
      return;
    }

    renderPosts(data.posts);
    renderPagination(data.page, data.totalPages);
  } catch (err) {
    postList.innerHTML = '<div class="no-posts">加载失败，请稍后重试</div>';
    console.error('加载帖子失败:', err);
  }
}

// 渲染帖子列表
function renderPosts(posts) {
  postList.innerHTML = posts.map(post => `
    <div class="post-card ${post.pinned ? 'pinned' : ''}" onclick="viewPost('${post.id}')">
      <div class="post-header">
        <span class="post-title">${escapeHtml(post.title)}</span>
        <span class="post-category">${escapeHtml(post.category)}</span>
      </div>
      <div class="post-preview">${escapeHtml(post.content)}</div>
      ${post.image_url ? `<img src="${post.image_url}" alt="帖子图片" class="post-image">` : ''}
      <div class="post-footer">
        <div class="post-meta">
          <span class="post-author">${escapeHtml(post.author)}</span>
          <span>${formatDate(post.created_at)}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// 渲染分页
function renderPagination(current, total) {
  if (total <= 1) {
    pagination.innerHTML = '';
    return;
  }

  let html = '';

  // 上一页
  if (current > 1) {
    html += `<button onclick="goToPage(${current - 1})">上一页</button>`;
  }

  // 页码
  for (let i = 1; i <= total; i++) {
    if (i === current) {
      html += `<button class="active">${i}</button>`;
    } else if (i === 1 || i === total || (i >= current - 2 && i <= current + 2)) {
      html += `<button onclick="goToPage(${i})">${i}</button>`;
    } else if (i === current - 3 || i === current + 3) {
      html += `<button disabled>...</button>`;
    }
  }

  // 下一页
  if (current < total) {
    html += `<button onclick="goToPage(${current + 1})">下一页</button>`;
  }

  pagination.innerHTML = html;
}

// 跳转页面
function goToPage(page) {
  currentPage = page;
  loadPosts();
}

// 查看帖子详情
async function viewPost(postId) {
  currentPostId = postId;

  try {
    const response = await fetch(`/api/posts/${postId}`);
    const data = await response.json();

    renderPostDetail(data.post);
    renderReplies(data.replies);

    document.getElementById('detailTitle').textContent = data.post.title;
    detailModal.style.display = 'block';
  } catch (err) {
    alert('加载帖子详情失败');
    console.error('加载帖子详情失败:', err);
  }
}

// 渲染帖子详情
function renderPostDetail(post) {
  const detailContent = document.getElementById('detailContent');
  detailContent.innerHTML = `
    <div class="detail-post">
      <h3>${escapeHtml(post.title)}</h3>
      <div class="post-meta">
        <span class="post-author">${escapeHtml(post.author)}</span>
        <span class="post-category">${escapeHtml(post.category)}</span>
        <span>${formatDate(post.created_at)}</span>
      </div>
      <div class="post-body">${escapeHtml(post.content)}</div>
      ${post.image_url ? `<img src="${post.image_url}" alt="帖子图片" class="post-image-full">` : ''}
      <div class="detail-actions">
        <button class="btn-danger" onclick="deletePost('${post.id}')">删除帖子</button>
      </div>
    </div>
  `;
}

// 渲染回复列表
function renderReplies(replies) {
  const replyList = document.getElementById('replyList');

  if (replies.length === 0) {
    replyList.innerHTML = '<p style="color: #888;">暂无回复，快来抢沙发！</p>';
    return;
  }

  replyList.innerHTML = replies.map(reply => `
    <div class="reply-item">
      <div class="reply-header">
        <span class="reply-author">${escapeHtml(reply.author)}</span>
        <span class="reply-time">${formatDate(reply.created_at)}</span>
      </div>
      <div class="reply-body">${escapeHtml(reply.content)}</div>
      ${reply.image_url ? `<img src="${reply.image_url}" alt="回复图片" class="reply-image">` : ''}
    </div>
  `).join('');
}

// 处理发帖
async function handlePostSubmit(e) {
  e.preventDefault();

  const formData = new FormData();
  formData.append('title', document.getElementById('postTitle').value);
  formData.append('content', document.getElementById('postContent').value);
  formData.append('author', document.getElementById('postAuthor').value);
  formData.append('category', document.getElementById('postCategory').value);

  const imageFile = document.getElementById('postImage').files[0];
  if (imageFile) {
    formData.append('image', imageFile);
  }

  try {
    const response = await fetch('/api/posts', {
      method: 'POST',
      body: formData
    });

    if (response.ok) {
      postModal.style.display = 'none';
      postForm.reset();
      document.getElementById('imagePreview').innerHTML = '';
      loadPosts();
    } else {
      const err = await response.json();
      alert(err.error || '发帖失败');
    }
  } catch (err) {
    alert('发帖失败，请稍后重试');
    console.error('发帖失败:', err);
  }
}

// 处理回复
async function handleReplySubmit(e) {
  e.preventDefault();

  const formData = new FormData();
  formData.append('content', document.getElementById('replyContent').value);
  formData.append('author', document.getElementById('replyAuthor').value);

  const imageFile = document.getElementById('replyImage').files[0];
  if (imageFile) {
    formData.append('image', imageFile);
  }

  try {
    const response = await fetch(`/api/posts/${currentPostId}/replies`, {
      method: 'POST',
      body: formData
    });

    if (response.ok) {
      replyForm.reset();
      document.getElementById('replyImagePreview').innerHTML = '';
      viewPost(currentPostId); // 刷新详情
    } else {
      const err = await response.json();
      alert(err.error || '回复失败');
    }
  } catch (err) {
    alert('回复失败，请稍后重试');
    console.error('回复失败:', err);
  }
}

// 删除帖子
async function deletePost(postId) {
  if (!confirm('确定要删除这个帖子吗？')) return;

  try {
    const response = await fetch(`/api/posts/${postId}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      detailModal.style.display = 'none';
      loadPosts();
    } else {
      alert('删除失败');
    }
  } catch (err) {
    alert('删除失败，请稍后重试');
    console.error('删除失败:', err);
  }
}

// 图片放大查看
function setupLightbox() {
  const lightbox = document.getElementById('imageLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.querySelector('.lightbox-close');

  // 点击任意图片打开放大
  document.addEventListener('click', (e) => {
    if (e.target.matches('.post-image, .post-image-full, .reply-image')) {
      lightboxImg.src = e.target.src;
      lightbox.style.display = 'flex';
    }
  });

  // 关闭放大图
  lightboxClose.addEventListener('click', () => {
    lightbox.style.display = 'none';
  });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      lightbox.style.display = 'none';
    }
  });
}

// 工具函数
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`;

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}
