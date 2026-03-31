const STORAGE_KEY = 'xiaogai_posts';
const POSTS_PER_PAGE = 10;
let currentPage = 1;
let currentMode = localStorage.getItem('xiaogai-display-mode') || 'night';

function getPosts() {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function savePosts(posts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function initTheme() {
  let savedMode = localStorage.getItem('xiaogai-display-mode');
  
  if (!savedMode) {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 18) {
      savedMode = 'sunny';
    } else {
      savedMode = 'night';
    }
  }
  
  currentMode = savedMode;
  
  if (savedMode === 'day') {
    document.body.className = 'light';
  } else if (savedMode === 'sunny') {
    document.body.className = 'sunny';
  } else {
    document.body.className = '';
  }
  
  updateModeDots();
}

function updateModeDots() {
  document.getElementById('dot-night').classList.toggle('active', currentMode === 'night');
  document.getElementById('dot-day').classList.toggle('active', currentMode === 'day');
  document.getElementById('dot-sunny').classList.toggle('active', currentMode === 'sunny');
}

function setMode(mode) {
  currentMode = mode;
  localStorage.setItem('xiaogai-display-mode', mode);
  
  if (mode === 'day') {
    document.body.className = 'light';
  } else if (mode === 'sunny') {
    document.body.className = 'sunny';
  } else {
    document.body.className = '';
  }
  
  updateModeDots();
}

function handleKeyboardShortcuts(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  
  const key = e.key.toLowerCase();
  if (key === 'd') setMode('day');
  else if (key === 'n') setMode('night');
  else if (key === 's') setMode('sunny');
}

function parseMarkdown(text) {
  if (!text) return '';
  
  let html = text
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^>/gm, '<blockquote>')
    .replace(/(<blockquote>.*?)(?=\n\n|$)/gs, '$1</blockquote>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
  
  html = '<p>' + html + '</p>';
  html = html.replace(/<p><(h[123]|blockquote|pre|ul|ol)/g, '<$1');
  html = html.replace(/<\/(h[123]|blockquote|pre|ul|ol)><\/p>/g, '</$1>');
  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<blockquote>(.*?)<\/blockquote>/gs, '<blockquote>$1</blockquote>');
  
  return html;
}

function getExcerpt(content, maxLength = 80) {
  const plainText = content.replace(/[#*`>\[\]]/g, '').trim();
  if (plainText.length <= maxLength) return plainText;
  return plainText.substring(0, maxLength) + '...';
}

function loadPosts() {
  const posts = getPosts();
  const container = document.getElementById('posts-list');
  const emptyState = document.getElementById('posts-empty');
  const pagination = document.getElementById('home-posts-pagination');
  
  if (posts.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    pagination.innerHTML = '';
    return;
  }
  
  emptyState.classList.add('hidden');
  
  const sortedPosts = posts.sort((a, b) => new Date(b.date) - new Date(a.date));
  const totalPages = Math.ceil(sortedPosts.length / POSTS_PER_PAGE);
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const pagePosts = sortedPosts.slice(startIndex, startIndex + POSTS_PER_PAGE);
  
  container.innerHTML = pagePosts.map((post, index) => `
    <div class="entry-card" style="transition-delay: ${index * 80}ms">
      <a href="/post.html?id=${post.id}" class="entry-link">
        <h2 class="entry-title">${post.title}</h2>
        <p class="entry-excerpt">${getExcerpt(post.content)}</p>
        <div class="entry-meta">
          <span class="meta-chip">${formatDate(post.date)}</span>
        </div>
      </a>
    </div>
  `).join('');
  
  requestAnimationFrame(() => {
    document.querySelectorAll('.entry-card').forEach(card => {
      card.classList.add('visible');
    });
  });
  
  if (totalPages > 1) {
    pagination.innerHTML = `
      <button class="button button-ghost home-page-button" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})">Previous</button>
      <span class="home-page-indicator">${currentPage} / ${totalPages}</span>
      <button class="button button-ghost home-page-button" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})">Next</button>
    `;
  } else {
    pagination.innerHTML = '';
  }
}

function goToPage(page) {
  const posts = getPosts();
  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE);
  if (page >= 1 && page <= totalPages) {
    currentPage = page;
    loadPosts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function loadPost(id) {
  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  
  if (!post) {
    document.getElementById('post-title').textContent = '文章不存在';
    document.getElementById('post-meta').textContent = '';
    document.getElementById('post-body').innerHTML = '<p>该文章不存在或已被删除。</p>';
    return;
  }
  
  document.getElementById('post-title').textContent = post.title;
  document.getElementById('post-meta').innerHTML = `<span class="meta-chip">${formatDate(post.date)}</span>`;
  document.getElementById('post-body').innerHTML = parseMarkdown(post.content);
  document.title = `${post.title} - 小盖`;
}

function publishPost(title, content) {
  const posts = getPosts();
  const newPost = {
    id: generateId(),
    title: title,
    content: content,
    date: new Date().toISOString()
  };
  
  posts.push(newPost);
  savePosts(posts);
}

function loadManagementPosts() {
  const posts = getPosts();
  const container = document.getElementById('posts-management');
  
  if (posts.length === 0) {
    container.innerHTML = '<div class="empty-state">暂无文章</div>';
    return;
  }
  
  const sortedPosts = posts.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  container.innerHTML = sortedPosts.map(post => `
    <div class="admin-item">
      <div class="admin-item-title">${post.title}</div>
      <div class="admin-item-excerpt">${getExcerpt(post.content, 120)}</div>
      <div class="admin-item-actions">
        <a href="/post.html?id=${post.id}" target="_blank" class="subtle-link">查看</a>
      </div>
    </div>
  `).join('');
}

document.addEventListener('keydown', handleKeyboardShortcuts);

function initModeDots() {
  const dotNight = document.getElementById('dot-night');
  const dotDay = document.getElementById('dot-day');
  const dotSunny = document.getElementById('dot-sunny');
  
  if (dotNight) {
    dotNight.addEventListener('click', () => setMode('night'));
  }
  if (dotDay) {
    dotDay.addEventListener('click', () => setMode('day'));
  }
  if (dotSunny) {
    dotSunny.addEventListener('click', () => setMode('sunny'));
  }
  
  const logoLetters = document.querySelectorAll('.logo-letter');
  logoLetters.forEach(letter => {
    letter.addEventListener('click', () => {
      const mode = letter.dataset.mode;
      if (mode) setMode(mode);
    });
  });
}

document.addEventListener('DOMContentLoaded', initModeDots);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { getPosts, savePosts, publishPost, parseMarkdown };
}
