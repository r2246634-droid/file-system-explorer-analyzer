(() => {
  const { FileNode } = window;
  const { FileSystemTree } = window;
  const { calculateSizesPostOrder, searchBFS, searchDFS, calculateStats } = window.FileSystemAlgorithms;
  const $ = (selector) => document.querySelector(selector);
  const COLORS = ['#9a7bff', '#58a7ff', '#45d2a3', '#ffad63', '#ef79a5', '#55c9d5', '#d2a6ff'];
  const EXTENSIONS = ['.js', '.ts', '.py', '.json', '.pdf', '.mp4', '.png', '.jpg', '.md', '.txt'];
  const TYPES = {
    '.js': 'JavaScript', '.ts': 'TypeScript', '.py': 'Python', '.json': 'JSON',
    '.pdf': 'PDF belge', '.mp4': 'Video', '.png': 'Görsel', '.jpg': 'Görsel',
    '.md': 'Markdown', '.txt': 'Metin'
  };
  let tree;
  let selectedFolder;
  let selectedItemId = null;
  let datasetKind = 'sample';
  let traversalKind = 'dfs';
  let traversalTimer = null;
  let toastTimer = null;
  let modalAction = null;
  let expandedFolders = new Set();

  function makeFolder(parent, name) {
    return tree.addNode(parent, new FileNode({ name, type: 'folder' }));
  }

  function makeFile(parent, name, size) {
    return tree.addNode(parent, new FileNode({ name, size, type: 'file' }));
  }

  function buildSampleTree() {
    tree = new FileSystemTree();
    const projects = makeFolder(tree.root, 'Projeler');
    const ai = makeFolder(projects, 'YapayZeka');
    const lessons = makeFolder(projects, 'Dersler');
    const media = makeFolder(projects, 'Medya');
    const source = makeFolder(ai, 'src');
    const models = makeFolder(ai, 'modeller');
    const assets = makeFolder(lessons, 'assets');
    makeFile(source, 'model.py', 24800);
    makeFile(source, 'train.js', 14200);
    makeFile(source, 'pipeline.json', 5200);
    makeFile(source, 'README.md', 4100);
    makeFile(models, 'vision-v3.onnx', 82700000);
    makeFile(models, 'labels.json', 17400);
    makeFile(lessons, 'algoritmalar.pdf', 4620000);
    makeFile(lessons, 'notlar.md', 46800);
    makeFile(assets, 'diagram.png', 1830000);
    makeFile(assets, 'cover.jpg', 924000);
    makeFile(media, 'demo.mp4', 148000000);
    makeFile(media, 'voiceover.mp4', 31900000);
    makeFile(projects, 'package.json', 7600);
    makeFile(projects, 'index.js', 16800);
    return { selected: projects, expanded: [tree.root, projects, ai, lessons] };
  }

  function buildGeneratedTree(totalItems) {
    tree = new FileSystemTree();
    const groupCount = Math.min(100, Math.max(1, Math.floor(totalItems / 10)));
    const groups = [];
    for (let i = 0; i < groupCount; i += 1) {
      groups.push(makeFolder(tree.root, `Grup-${String(i + 1).padStart(2, '0')}`));
    }
    const fileCount = Math.max(0, totalItems - groupCount);
    for (let i = 0; i < fileCount; i += 1) {
      const extension = EXTENSIONS[i % EXTENSIONS.length];
      const size = ((i * 7919) % 98000000) + 4096;
      makeFile(groups[i % groupCount], `kayit-${String(i + 1).padStart(5, '0')}${extension}`, size);
    }
    calculateSizesPostOrder(tree.root);
    return { selected: tree.root, expanded: [tree.root] };
  }

  function setDataset(kind) {
    datasetKind = kind;
    const state = kind === 'sample'
      ? buildSampleTree()
      : buildGeneratedTree(Number(kind));
    selectedFolder = state.selected;
    selectedItemId = null;
    expandedFolders = new Set(state.expanded.map((node) => node.id));
    $('#dataset').value = kind;
    renderAll();
    showToast(kind === 'sample' ? 'Örnek proje ağacı yüklendi.' : `${kind} kayıtlı veri seti yüklendi.`);
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / (1024 ** index);
    return `${value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${units[index]}`;
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', year: '2-digit' }).format(date);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function getFolderFileCounts(rootNode) {
    const counts = new Map();
    if (!rootNode) return counts;
    const stack = [[rootNode, false]];
    while (stack.length) {
      const [node, visited] = stack.pop();
      if (node.type !== 'folder') continue;
      if (!visited) {
        stack.push([node, true]);
        for (const child of node.children) stack.push([child, false]);
      } else {
        counts.set(node.id, node.children.reduce((sum, child) => (
          sum + (child.type === 'file' ? 1 : counts.get(child.id) || 0)
        ), 0));
      }
    }
    return counts;
  }

  function renderTreeNode(folder, counts) {
    const isOpen = expandedFolders.has(folder.id);
    const isSelected = selectedFolder && selectedFolder.id === folder.id;
    const children = folder.children.filter((child) => child.type === 'folder');
    const row = `<div class="tree-row${isSelected ? ' selected' : ''}" data-folder-row="${folder.id}" role="treeitem" aria-expanded="${isOpen}">
      <button class="tree-expander" data-toggle-folder="${folder.id}" aria-label="${isOpen ? 'Daralt' : 'Genişlet'}">${children.length ? (isOpen ? '▾' : '▸') : ''}</button>
      <span class="tree-folder-icon">▰</span><span class="tree-name">${escapeHtml(folder.name)}</span>
      <span class="tree-badges"><span class="tree-count">${counts.get(folder.id) || 0}</span><span class="tree-size">${formatBytes(folder.size)}</span></span>
    </div>`;
    if (!isOpen || children.length === 0) return row;
    return `${row}<div class="tree-children" role="group">${children.map((child) => renderTreeNode(child, counts)).join('')}</div>`;
  }

  function renderTree() {
    $('#tree-view').innerHTML = renderTreeNode(tree.root, getFolderFileCounts(tree.root));
  }

  function renderBreadcrumbs() {
    const ancestors = [];
    let node = selectedFolder;
    while (node) {
      ancestors.push(node);
      node = node.parent;
    }
    ancestors.reverse();
    $('#breadcrumbs').innerHTML = ancestors.map((item, index) => (
      `${index ? '<span class="crumb-separator">›</span>' : ''}<button class="${index === ancestors.length - 1 ? 'current' : ''}" data-breadcrumb="${item.id}">${escapeHtml(item.name)}</button>`
    )).join('');
    $('#current-folder-name').textContent = selectedFolder.name;
  }

  function fileIcon(node) {
    if (node.type === 'folder') return ['▰', 'folder'];
    if (['.png', '.jpg', '.jpeg', '.gif', '.svg'].includes(node.extension)) return ['▧', 'image'];
    if (['.mp4', '.mov', '.avi'].includes(node.extension)) return ['▷', 'video'];
    if (['.pdf', '.doc', '.docx', '.txt', '.md'].includes(node.extension)) return ['▤', 'document'];
    return ['⌘', ''];
  }

  function renderContents() {
    const rows = [...selectedFolder.children].sort((a, b) => (
      a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1
    ));
    const body = $('#file-list');
    $('#folder-meta').textContent = `${rows.length} öğe · ${formatBytes(selectedFolder.size)}`;
    $('#empty-state').hidden = rows.length > 0;
    body.innerHTML = rows.map((node) => {
      const [icon, iconClass] = fileIcon(node);
      const share = selectedFolder.size ? node.size / selectedFolder.size * 100 : 0;
      const type = node.type === 'folder' ? 'Klasör' : (TYPES[node.extension] || node.extension || 'Dosya');
      return `<tr data-item-id="${node.id}" class="${node.id === selectedItemId ? 'row-selected' : ''}" title="${escapeHtml(node.getPath())}">
        <td><div class="file-name-cell"><span class="file-icon ${iconClass}">${icon}</span><span class="file-name-text">${escapeHtml(node.name)}</span></div></td>
        <td><span class="file-ext">${escapeHtml(type)}</span></td>
        <td class="size-cell">${formatBytes(node.size)}</td>
        <td><div class="share-cell"><span class="share-track"><span class="share-fill" style="display:block;width:${Math.min(share, 100)}%"></span></span><span class="share-pct">${share < 0.1 && share > 0 ? '<0.1' : share.toFixed(share < 10 ? 1 : 0)}%</span></div></td>
        <td class="date-cell">${formatDate(node.updatedAt)}</td>
      </tr>`;
    }).join('');
    $('#selection-bar').hidden = !selectedItemId;
    if (selectedItemId) {
      const selected = tree.getNode(selectedItemId);
      $('#selection-label').textContent = selected ? `1 öğe seçildi · ${selected.name}` : '';
    }
  }

  function renderDistribution() {
    const groups = new Map();
    for (const child of selectedFolder.children) {
      const label = child.type === 'folder' ? child.name : (child.extension || 'Uzantısız dosya');
      groups.set(label, (groups.get(label) || 0) + child.size);
    }
    const entries = [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
    const total = selectedFolder.size;
    $('#selected-size').textContent = formatBytes(total);
    if (!entries.length || total === 0) {
      $('#distribution-bars').innerHTML = '<div class="dist-label">Gösterilecek kullanım yok</div>';
      $('#distribution-legend').innerHTML = '';
      return;
    }
    $('#distribution-bars').innerHTML = entries.map(([label, size], index) => {
      const percent = size / total * 100;
      const color = COLORS[index % COLORS.length];
      return `<div class="dist-row"><span class="dist-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span><span class="dist-track"><span class="dist-fill" style="display:block;width:${percent}%;background:${color}"></span></span><span class="dist-size">${formatBytes(size)}</span></div>`;
    }).join('');
    $('#distribution-legend').innerHTML = entries.slice(0, 4).map(([label], index) => (
      `<span class="legend-entry"><i style="background:${COLORS[index % COLORS.length]}"></i>${escapeHtml(label)}</span>`
    )).join('');
  }

  function renderSummary() {
    const stats = calculateStats(tree.root);
    $('#total-size').textContent = formatBytes(tree.root.size);
    $('#file-count').textContent = stats.fileCount.toLocaleString('tr-TR');
    $('#folder-count').textContent = stats.folderCount.toLocaleString('tr-TR');
    $('#tree-depth').textContent = stats.maxDepth.toLocaleString('tr-TR');
    $('#node-count').textContent = (tree.nodes.size - 1).toLocaleString('tr-TR');
  }

  function renderTraversal() {
    const visited = [];
    const search = traversalKind === 'dfs' ? searchDFS : searchBFS;
    search(selectedFolder, {}, (node) => visited.push(node));
    const visible = visited.slice(0, 12);
    $('#traversal-status').textContent = `${traversalKind.toUpperCase()} · ${visited.length.toLocaleString('tr-TR')} düğüm`;
    $('#traversal-list').innerHTML = visible.map((node, index) => (
      `<div class="visit-row${index === 0 ? ' active' : ''}" data-visit-index="${index}"><span class="visit-number">${String(index + 1).padStart(2, '0')}</span><span class="visit-marker"></span><span class="visit-path">${escapeHtml(node.name)}</span></div>`
    )).join('');
    $('#play-traversal').disabled = visible.length < 2;
  }

  function renderAll() {
    renderSummary();
    renderTree();
    renderBreadcrumbs();
    renderContents();
    renderDistribution();
    renderTraversal();
    $('#last-updated').textContent = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  }

  function showToast(message, isError) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.toggle('error', Boolean(isError));
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function navigateTo(folder) {
    if (!folder || folder.type !== 'folder') return;
    selectedFolder = folder;
    selectedItemId = null;
    let current = folder;
    while (current) {
      expandedFolders.add(current.id);
      current = current.parent;
    }
    renderAll();
  }

  function parseQuery(value) {
    const query = value.trim();
    if (!query) return {};
    if (query.startsWith('.')) return { extension: query.toLowerCase() };
    const size = query.match(/^>\s*(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i);
    if (size) {
      const factor = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3 }[(size[2] || 'b').toLowerCase()];
      return { minSize: Number(size[1]) * factor };
    }
    return { name: query };
  }

  function runSearch() {
    const query = $('#global-search').value.trim();
    const resultsPanel = $('#search-results');
    if (!query) {
      resultsPanel.hidden = true;
      return;
    }
    const search = $('#search-mode').value === 'bfs' ? searchBFS : searchDFS;
    const results = search(tree.root, parseQuery(query));
    const matches = results.slice(0, 12);
    resultsPanel.innerHTML = matches.length
      ? `${matches.map((node) => `<button class="search-result" data-search-result="${node.id}"><strong>${escapeHtml(node.name)} <span class="file-ext">${node.type === 'folder' ? 'Klasör' : escapeHtml(node.extension || '')}</span></strong><small>${escapeHtml(node.getPath())}</small></button>`).join('')}${results.length > matches.length ? `<div class="search-empty">+${(results.length - matches.length).toLocaleString('tr-TR')} eşleşme daha</div>` : ''}`
      : '<div class="search-empty">Eşleşme bulunamadı</div>';
    resultsPanel.hidden = false;
  }

  function formField(label, name, value, type) {
    const safeValue = value === undefined ? '' : escapeHtml(value);
    return `<label class="form-field"><span>${label}</span><input name="${name}" type="${type || 'text'}" value="${safeValue}" required></label>`;
  }

  function openModal(action) {
    modalAction = action;
    const fields = $('#modal-fields');
    const title = $('#modal-title');
    const node = selectedItemId ? tree.getNode(selectedItemId) : null;
    if (action === 'new-folder') {
      title.textContent = 'Yeni klasör oluştur';
      fields.innerHTML = formField('Klasör adı', 'name');
    } else if (action === 'new-file') {
      title.textContent = 'Yeni dosya ekle';
      fields.innerHTML = `${formField('Dosya adı', 'name')}
        <label class="form-field"><span>Uzantı</span><select name="extension">${EXTENSIONS.map((ext) => `<option value="${ext}">${ext}</option>`).join('')}<option value="">Uzantısız</option></select></label>
        <label class="form-field"><span>Boyut (byte)</span><input name="size" type="number" min="0" step="1" value="1024" required><small class="form-hint">Dosya boyutu bayt cinsinden girilir.</small></label>`;
    } else if (action === 'rename' && node) {
      title.textContent = 'Yeniden adlandır';
      fields.innerHTML = formField('Yeni ad', 'name', node.name);
    } else if (action === 'move' && node) {
      title.textContent = 'Öğeyi taşı';
      const destinations = [...tree.nodes.values()].filter((item) => item.type === 'folder' && !node.contains(item));
      fields.innerHTML = `<label class="form-field"><span>Hedef klasör</span><select name="destination">${destinations.map((folder) => `<option value="${folder.id}">${escapeHtml(folder.getPath())}</option>`).join('')}</select><small class="form-hint">Bir klasör kendi alt klasörüne taşınamaz.</small></label>`;
    }
    $('#modal-backdrop').hidden = false;
    const input = fields.querySelector('input, select');
    if (input) input.focus();
  }

  function closeModal() {
    $('#modal-backdrop').hidden = true;
    $('#modal-form').reset();
    modalAction = null;
  }

  function handleModalSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      if (modalAction === 'new-folder') {
        makeFolder(selectedFolder, data.get('name'));
      } else if (modalAction === 'new-file') {
        const name = data.get('name').trim();
        const extension = data.get('extension');
        const finalName = extension && !name.toLowerCase().endsWith(extension) ? `${name}${extension}` : name;
        const size = Number(data.get('size'));
        if (!Number.isFinite(size) || size < 0) throw new RangeError('Boyut sıfır veya daha büyük olmalıdır.');
        tree.addNode(selectedFolder, new FileNode({ name: finalName, size }));
      } else if (modalAction === 'rename') {
        tree.renameNode(selectedItemId, data.get('name'));
      } else if (modalAction === 'move') {
        tree.moveNode(selectedItemId, data.get('destination'));
      }
      closeModal();
      renderAll();
      showToast('İşlem başarıyla tamamlandı.');
    } catch (error) {
      showToast(error.message || 'İşlem tamamlanamadı.', true);
    }
  }

  function animateTraversal() {
    const rows = [...$('#traversal-list').children];
    if (rows.length < 2) return;
    clearInterval(traversalTimer);
    let index = 0;
    $('#play-traversal').textContent = 'Ⅱ';
    traversalTimer = setInterval(() => {
      rows.forEach((row) => row.classList.remove('active'));
      rows[index].classList.add('active');
      index += 1;
      if (index >= rows.length) {
        clearInterval(traversalTimer);
        traversalTimer = null;
        $('#play-traversal').textContent = '▶';
      }
    }, 260);
  }

  function elapsed(operation) {
    const start = performance.now();
    operation();
    return performance.now() - start;
  }

  function measureAverage(operation) {
    const samples = [];
    for (let i = 0; i < 5; i += 1) samples.push(elapsed(operation));
    return samples.reduce((sum, sample) => sum + sample, 0) / samples.length;
  }

  function benchmarkTree(total) {
    buildGeneratedTree(total);
    return { tree, firstGroup: tree.root.children[0] };
  }

  function formatMilliseconds(value) {
    return value < 0.001 ? '<0.001' : value.toFixed(3);
  }

  function runBenchmark() {
    const button = $('#run-benchmark');
    button.disabled = true;
    button.textContent = 'Ölçülüyor…';
    setTimeout(() => {
      const savedTree = tree;
      try {
        const small = benchmarkTree(100);
        const large = benchmarkTree(10000);
        const workloads = [small, large];
        const results = [
          (context) => measureAverage(() => searchDFS(context.tree.root, { name: 'kayit-00099' })),
          (context) => measureAverage(() => searchBFS(context.tree.root, { extension: '.json' })),
          (context) => measureAverage(() => calculateSizesPostOrder(context.tree.root)),
          (context) => measureAverage(() => {
            const file = new FileNode({ id: `bench-${Math.random()}`, name: 'bench.tmp', size: 512 });
            context.tree.addNode(context.firstGroup, file);
            context.tree.moveNode(file.id, context.tree.root.id);
            context.tree.removeNode(file.id);
          })
        ];
        const measured = results.map((operation) => workloads.map(operation));
        $('#benchmark-results').innerHTML = measured.map((times, index) => (
          `<tr><td>${['DFS arama', 'BFS arama', 'Post-order boyut', 'Ekleme / taşıma'][index]}</td><td>${formatMilliseconds(times[0])}</td><td>${formatMilliseconds(times[1])}</td></tr>`
        )).join('');
        showToast('Benchmark tamamlandı · 5 ölçümün ortalaması.');
      } catch (error) {
        showToast(error.message || 'Benchmark tamamlanamadı.', true);
      } finally {
        tree = savedTree;
        button.disabled = false;
        button.innerHTML = 'Çalıştır <span>↗</span>';
      }
    }, 20);
  }

  function onTreeClick(event) {
    const toggle = event.target.closest('[data-toggle-folder]');
    if (toggle) {
      const id = toggle.dataset.toggleFolder;
      if (expandedFolders.has(id)) expandedFolders.delete(id);
      else expandedFolders.add(id);
      renderTree();
      return;
    }
    const row = event.target.closest('[data-folder-row]');
    if (row) navigateTo(tree.getNode(row.dataset.folderRow));
  }

  function onFileListClick(event) {
    const row = event.target.closest('[data-item-id]');
    if (!row) return;
    selectedItemId = row.dataset.itemId;
    renderContents();
    if (event.detail > 1) {
      const node = tree.getNode(selectedItemId);
      if (node && node.type === 'folder') navigateTo(node);
    }
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.global-search')) $('#search-results').hidden = true;
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = action.dataset.action;
    if (name === 'new-folder' || name === 'new-file') openModal(name);
    else if (!selectedItemId) showToast('Önce bir öğe seçin.', true);
    else if (name === 'rename' || name === 'move') openModal(name);
    else if (name === 'delete') {
      const node = tree.getNode(selectedItemId);
      if (node && window.confirm(`“${node.name}” ve altındaki tüm öğeler silinsin mi?`)) {
        tree.removeNode(selectedItemId);
        selectedItemId = null;
        renderAll();
        showToast('Öğe ve alt içeriği silindi.');
      }
    }
  });

  $('#tree-view').addEventListener('click', onTreeClick);
  $('#file-list').addEventListener('click', onFileListClick);
  $('#breadcrumbs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-breadcrumb]');
    if (button) navigateTo(tree.getNode(button.dataset.breadcrumb));
  });
  $('#global-search').addEventListener('input', runSearch);
  $('#search-mode').addEventListener('change', runSearch);
  $('#search-results').addEventListener('click', (event) => {
    const result = event.target.closest('[data-search-result]');
    if (!result) return;
    const node = tree.getNode(result.dataset.searchResult);
    navigateTo(node.type === 'folder' ? node : node.parent);
    if (node.type === 'file') {
      selectedItemId = node.id;
      renderContents();
    }
    $('#search-results').hidden = true;
    $('#global-search').value = '';
  });
  $('#dataset').addEventListener('change', (event) => setDataset(event.target.value));
  $('#expand-all').addEventListener('click', () => {
    const folders = [];
    const stack = [tree.root];
    while (stack.length) {
      const node = stack.pop();
      if (node.type === 'folder') {
        folders.push(node.id);
        for (const child of node.children) if (child.type === 'folder') stack.push(child);
      }
    }
    expandedFolders = new Set(folders);
    renderTree();
  });
  document.querySelectorAll('[data-traversal]').forEach((button) => {
    button.addEventListener('click', () => {
      traversalKind = button.dataset.traversal;
      document.querySelectorAll('[data-traversal]').forEach((item) => item.classList.toggle('active', item === button));
      renderTraversal();
    });
  });
  $('#play-traversal').addEventListener('click', animateTraversal);
  $('#run-benchmark').addEventListener('click', runBenchmark);
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-cancel').addEventListener('click', closeModal);
  $('#modal-backdrop').addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closeModal();
  });
  $('#modal-form').addEventListener('submit', handleModalSubmit);
  $('#theme-toggle').addEventListener('click', () => document.body.classList.toggle('light-theme'));

  setDataset(datasetKind);
})();
