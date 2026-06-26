const STORAGE_KEY = 'recipe_collection_v1';

const state = {
  recipes: [],
  filterText: '',
  selectedTag: '',
  currentDetailId: null,
  pendingImage: ''
};

const elements = {
  recipeList: document.getElementById('recipe-list'),
  tagsFilter: document.getElementById('tags-filter'),
  emptyState: document.getElementById('empty-state'),
  searchInput: document.getElementById('search-input'),
  modal: document.getElementById('modal'),
  modalTitle: document.getElementById('modal-title'),
  modalOverlay: document.getElementById('modal-overlay'),
  form: document.getElementById('recipe-form'),
  recipeId: document.getElementById('recipe-id'),
  name: document.getElementById('name'),
  tags: document.getElementById('tags'),
  ingredients: document.getElementById('ingredients'),
  steps: document.getElementById('steps'),
  imageFile: document.getElementById('image-file'),
  imageUrl: document.getElementById('image-url'),
  imagePreview: document.getElementById('image-preview'),
  btnAdd: document.getElementById('btn-add'),
  btnClose: document.getElementById('btn-close'),
  btnDelete: document.getElementById('btn-delete'),
  btnExport: document.getElementById('btn-export'),
  btnImport: document.getElementById('btn-import'),
  importFile: document.getElementById('import-file')
};

function init() {
  loadRecipes();
  bindEvents();
  render();
}

function loadRecipes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state.recipes = raw ? JSON.parse(raw) : [];
  } catch (e) {
    state.recipes = [];
  }
  if (state.recipes.length === 0) {
    seedRecipes();
  }
}

function saveRecipes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.recipes));
}

function seedRecipes() {
  state.recipes = [
    {
      id: 'sample-1',
      name: '西红柿炒鸡蛋',
      tags: ['家常菜', '素菜', '快手菜'],
      ingredients: '鸡蛋 3个\n西红柿 2个\n盐 少许\n糖 少许\n葱花 适量',
      steps: '1. 西红柿切块，鸡蛋打散加少许盐。\n2. 热锅凉油，倒入蛋液炒散盛出。\n3. 锅中留底油，炒软西红柿出汁。\n4. 倒入鸡蛋，加盐、糖调味，撒葱花出锅。',
      image: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    },
    {
      id: 'sample-2',
      name: '红烧肉',
      tags: ['家常菜', '荤菜', '下饭'],
      ingredients: '五花肉 500g\n生抽 2勺\n老抽 1勺\n冰糖 20g\n料酒 2勺\n姜片 3片\n八角 1个',
      steps: '1. 五花肉切块，冷水下锅加料酒、姜片焯水，捞出洗净。\n2. 锅中少油，放入冰糖小火炒出糖色。\n3. 下五花肉翻炒上色，加入生抽、老抽、八角和没过肉的热水。\n4. 小火炖煮 45 分钟，最后大火收汁即可。',
      image: '',
      createdAt: Date.now() - 100000,
      updatedAt: Date.now() - 100000
    }
  ];
  saveRecipes();
}

function bindEvents() {
  elements.searchInput.addEventListener('input', (e) => {
    state.filterText = e.target.value.trim().toLowerCase();
    render();
  });

  elements.btnAdd.addEventListener('click', () => openModal());
  elements.btnClose.addEventListener('click', closeModal);
  elements.modalOverlay.addEventListener('click', closeModal);
  elements.form.addEventListener('submit', handleSubmit);
  elements.btnDelete.addEventListener('click', handleDelete);
  elements.imageFile.addEventListener('change', handleImageFile);
  elements.imageUrl.addEventListener('input', handleImageUrl);
  elements.btnExport.addEventListener('click', exportRecipes);
  elements.btnImport.addEventListener('click', () => elements.importFile.click());
  elements.importFile.addEventListener('change', handleImport);
}

function parseTags(input) {
  return input
    .split(/[,，\s]+/)
    .map(t => t.trim())
    .filter(t => t.length > 0);
}

function getAllTags() {
  const tags = new Set();
  state.recipes.forEach(r => r.tags.forEach(t => tags.add(t)));
  return Array.from(tags).sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

function filteredRecipes() {
  const text = state.filterText;
  const tag = state.selectedTag;
  return state.recipes.filter(r => {
    const matchText = !text ||
      r.name.toLowerCase().includes(text) ||
      r.ingredients.toLowerCase().includes(text) ||
      r.tags.some(t => t.toLowerCase().includes(text));
    const matchTag = !tag || r.tags.includes(tag);
    return matchText && matchTag;
  });
}

function render() {
  if (state.currentDetailId) {
    renderDetail(state.currentDetailId);
    return;
  }
  renderTags();
  renderList();
}

function renderTags() {
  const tags = getAllTags();
  if (tags.length === 0) {
    elements.tagsFilter.innerHTML = '';
    return;
  }
  elements.tagsFilter.innerHTML = tags.map(tag => {
    const active = tag === state.selectedTag ? 'active' : '';
    return `<span class="tag-chip ${active}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</span>`;
  }).join('');
  elements.tagsFilter.querySelectorAll('.tag-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const tag = chip.dataset.tag;
      state.selectedTag = state.selectedTag === tag ? '' : tag;
      render();
    });
  });
}

function renderList() {
  const recipes = filteredRecipes();
  if (recipes.length === 0) {
    elements.recipeList.style.display = 'none';
    elements.emptyState.style.display = 'block';
    elements.emptyState.innerHTML = state.recipes.length === 0
      ? '<p>还没有菜谱，点击右上角“添加”开始记录。</p>'
      : '<p>没有匹配的菜谱。</p>';
    return;
  }
  elements.recipeList.style.display = 'grid';
  elements.emptyState.style.display = 'none';
  elements.recipeList.innerHTML = recipes.map(r => renderRecipeCard(r)).join('');
  elements.recipeList.querySelectorAll('.recipe-card').forEach(card => {
    card.addEventListener('click', () => {
      state.currentDetailId = card.dataset.id;
      render();
    });
  });
}

function renderRecipeCard(recipe) {
  const imageHtml = recipe.image
    ? `<img class="recipe-card-image" src="${recipe.image}" alt="${escapeHtml(recipe.name)}">`
    : `<div class="recipe-card-image placeholder">暂无图片</div>`;
  const tagsHtml = recipe.tags.map(t => `<span class="recipe-card-tag">${escapeHtml(t)}</span>`).join('');
  return `
    <article class="recipe-card" data-id="${recipe.id}">
      ${imageHtml}
      <div class="recipe-card-body">
        <h3 class="recipe-card-title">${escapeHtml(recipe.name)}</h3>
        <div class="recipe-card-tags">${tagsHtml}</div>
      </div>
    </article>
  `;
}

function renderDetail(id) {
  const recipe = state.recipes.find(r => r.id === id);
  if (!recipe) {
    state.currentDetailId = null;
    render();
    return;
  }
  const imageHtml = recipe.image
    ? `<img class="detail-image" src="${recipe.image}" alt="${escapeHtml(recipe.name)}">`
    : `<div class="detail-image placeholder">暂无图片</div>`;
  const tagsHtml = recipe.tags.map(t => `<span class="recipe-card-tag">${escapeHtml(t)}</span>`).join('');
  elements.recipeList.style.display = 'block';
  elements.emptyState.style.display = 'none';
  elements.tagsFilter.innerHTML = '';
  elements.recipeList.innerHTML = `
    <div class="detail-view">
      <a href="#" class="back-link">返回列表</a>
      ${imageHtml}
      <h2 class="detail-title">${escapeHtml(recipe.name)}</h2>
      <div class="detail-tags">${tagsHtml}</div>
      <h3 class="detail-section-title">食材</h3>
      <p class="detail-content">${escapeHtml(recipe.ingredients)}</p>
      <h3 class="detail-section-title">做法</h3>
      <p class="detail-content">${escapeHtml(recipe.steps)}</p>
      <div class="form-actions" style="justify-content:flex-start;margin-top:20px;">
        <button type="button" id="btn-edit-detail" class="btn-primary">编辑</button>
      </div>
    </div>
  `;
  document.querySelector('.back-link').addEventListener('click', (e) => {
    e.preventDefault();
    state.currentDetailId = null;
    render();
  });
  document.getElementById('btn-edit-detail').addEventListener('click', () => openModal(recipe));
}

function openModal(recipe) {
  state.pendingImage = '';
  elements.modal.classList.add('open');
  elements.modal.setAttribute('aria-hidden', 'false');
  if (recipe) {
    elements.modalTitle.textContent = '编辑菜谱';
    elements.recipeId.value = recipe.id;
    elements.name.value = recipe.name;
    elements.tags.value = recipe.tags.join(', ');
    elements.ingredients.value = recipe.ingredients;
    elements.steps.value = recipe.steps;
    elements.imageUrl.value = recipe.image && !recipe.image.startsWith('data:') ? recipe.image : '';
    state.pendingImage = recipe.image.startsWith('data:') ? recipe.image : '';
    updateImagePreview(recipe.image);
    elements.btnDelete.style.display = 'inline-block';
  } else {
    elements.modalTitle.textContent = '添加菜谱';
    elements.form.reset();
    elements.recipeId.value = '';
    elements.imageUrl.value = '';
    updateImagePreview('');
    elements.btnDelete.style.display = 'none';
  }
  window.scrollTo({ top: 0 });
}

function closeModal() {
  elements.modal.classList.remove('open');
  elements.modal.setAttribute('aria-hidden', 'true');
  state.pendingImage = '';
  elements.form.reset();
  updateImagePreview('');
}

function handleSubmit(e) {
  e.preventDefault();
  const id = elements.recipeId.value;
  const image = state.pendingImage || elements.imageUrl.value.trim();
  const recipeData = {
    name: elements.name.value.trim(),
    tags: parseTags(elements.tags.value),
    ingredients: elements.ingredients.value.trim(),
    steps: elements.steps.value.trim(),
    image: image,
    updatedAt: Date.now()
  };
  if (!recipeData.name) {
    alert('请填写菜名');
    return;
  }
  if (id) {
    const idx = state.recipes.findIndex(r => r.id === id);
    if (idx >= 0) {
      state.recipes[idx] = { ...state.recipes[idx], ...recipeData };
    }
  } else {
    state.recipes.unshift({ id: 'r_' + Date.now(), ...recipeData, createdAt: Date.now() });
  }
  saveRecipes();
  closeModal();
  state.currentDetailId = null;
  render();
}

function handleDelete() {
  const id = elements.recipeId.value;
  if (!id) return;
  if (!confirm('确定要删除这道菜谱吗？')) return;
  state.recipes = state.recipes.filter(r => r.id !== id);
  saveRecipes();
  closeModal();
  state.currentDetailId = null;
  render();
}

function handleImageFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file).then(base64 => {
    state.pendingImage = base64;
    elements.imageUrl.value = '';
    updateImagePreview(base64);
  }).catch(err => {
    console.error(err);
    alert('图片处理失败，请尝试换一张图片或粘贴图片链接。');
  });
}

function handleImageUrl(e) {
  if (e.target.value.trim()) {
    state.pendingImage = '';
    updateImagePreview(e.target.value.trim());
  }
}

function compressImage(file, maxWidth = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.width;
      let h = img.height;
      if (w > maxWidth) {
        h = Math.round(h * maxWidth / w);
        w = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load error'));
    };
    img.src = url;
  });
}

function updateImagePreview(src) {
  if (src) {
    elements.imagePreview.src = src;
    elements.imagePreview.style.display = 'block';
  } else {
    elements.imagePreview.src = '';
    elements.imagePreview.style.display = 'none';
  }
}

function exportRecipes() {
  const data = JSON.stringify(state.recipes, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `菜谱备份_${new Date().toLocaleDateString('zh-CN')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (!Array.isArray(imported)) throw new Error('格式错误');
      const merged = [...state.recipes];
      imported.forEach(item => {
        const idx = merged.findIndex(r => r.id === item.id);
        if (idx >= 0) {
          merged[idx] = { ...merged[idx], ...item, updatedAt: Date.now() };
        } else {
          merged.push({ ...item, id: item.id || 'r_' + Date.now(), createdAt: item.createdAt || Date.now(), updatedAt: Date.now() });
        }
      });
      state.recipes = merged;
      saveRecipes();
      render();
      alert('导入成功');
    } catch (err) {
      alert('导入失败：文件格式不正确。');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

init();
