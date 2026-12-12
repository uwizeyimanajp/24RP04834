(function () {
  function getRowSearchText(row) {
    const parts = [row.textContent || ''];
    row.querySelectorAll('input:not([type="hidden"]):not([type="password"]), textarea').forEach(el => {
      if (el.value) parts.push(el.value);
    });
    row.querySelectorAll('select').forEach(sel => {
      const opt = sel.options[sel.selectedIndex];
      if (opt) parts.push(opt.textContent || '');
    });
    return parts.join(' ').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function enhanceTable(table) {
    if (table.dataset.tableEnhanced === '1') return;
    table.dataset.tableEnhanced = '1';

    const tbody = table.tBodies[0];
    if (!tbody) return;

    const allRows = Array.from(tbody.rows).filter(r => !r.classList.contains('table-empty-row'));
    const card = table.closest('.portal-card') || table.parentElement;
    const tableWrap = table.closest('.table-responsive') || table;

    let pageSize = parseInt(table.dataset.pageSize || '10', 10);
    if (Number.isNaN(pageSize) || pageSize < 1) pageSize = 10;
    let currentPage = 1;

    // Locate external search input if specified, or create one automatically
    let searchInput = null;
    if (table.dataset.searchInput) {
      searchInput = document.querySelector(table.dataset.searchInput);
    }

    const toolbar = document.createElement('div');
    toolbar.className = 'table-tools-bar';

    if (!searchInput) {
      const searchBox = document.createElement('div');
      searchBox.className = 'table-tools-search';
      searchBox.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
      searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'form-control form-control-sm';
      searchInput.placeholder = table.dataset.searchPlaceholder || 'Auto-search records...';
      searchInput.setAttribute('aria-label', searchInput.placeholder);
      searchBox.appendChild(searchInput);
      toolbar.appendChild(searchBox);
    } else {
      const label = document.createElement('div');
      label.className = 'small text-muted fw-medium';
      label.textContent = 'Live search & pagination';
      toolbar.appendChild(label);
    }

    const sizeWrap = document.createElement('div');
    sizeWrap.className = 'table-tools-size';
    const sizeLabel = document.createElement('span');
    sizeLabel.textContent = 'Show';
    const sizeSelect = document.createElement('select');
    sizeSelect.className = 'form-select form-select-sm';
    sizeSelect.setAttribute('aria-label', 'Rows per page');

    const sizes = Array.from(new Set([5, 10, 25, 50, pageSize])).sort((a, b) => a - b);
    sizes.forEach(s => {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = String(s);
      if (s === pageSize) opt.selected = true;
      sizeSelect.appendChild(opt);
    });
    const entriesLabel = document.createElement('span');
    entriesLabel.textContent = 'rows';
    sizeWrap.appendChild(sizeLabel);
    sizeWrap.appendChild(sizeSelect);
    sizeWrap.appendChild(entriesLabel);
    toolbar.appendChild(sizeWrap);

    if (card && tableWrap.parentElement) {
      tableWrap.parentElement.insertBefore(toolbar, tableWrap);
    }

    // Empty search row
    const colCount = table.tHead && table.tHead.rows[0] ? table.tHead.rows[0].cells.length : 1;
    const emptyRow = document.createElement('tr');
    emptyRow.className = 'table-empty-row';
    emptyRow.style.display = 'none';
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = colCount;
    emptyCell.className = 'text-center text-muted py-4';
    emptyCell.textContent = 'No matching records found.';
    emptyRow.appendChild(emptyCell);
    tbody.appendChild(emptyRow);

    // Pagination footer
    const footer = document.createElement('div');
    footer.className = 'table-pagination-bar';
    const infoEl = document.createElement('div');
    infoEl.className = 'table-pagination-info';
    const controlsEl = document.createElement('div');
    controlsEl.className = 'table-pagination-controls';
    footer.appendChild(infoEl);
    footer.appendChild(controlsEl);
    if (tableWrap.parentElement) {
      tableWrap.parentElement.insertBefore(footer, tableWrap.nextSibling);
    }

    function getFilteredRows() {
      const query = (searchInput ? searchInput.value : '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (!query) return allRows;
      return allRows.filter(row => getRowSearchText(row).includes(query));
    }

    function createPageButton(label, targetPage, disabled, active) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-btn' + (active ? ' active' : '');
      btn.textContent = label;
      btn.disabled = disabled;
      if (!disabled && !active) {
        btn.addEventListener('click', function () {
          currentPage = targetPage;
          render();
        });
      }
      return btn;
    }

    function buildPageList(totalPages, current) {
      if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
      }
      const pages = [1];
      if (current > 3) pages.push('...');
      const start = Math.max(2, current - 1);
      const end = Math.min(totalPages - 1, current + 1);
      for (let p = start; p <= end; p++) pages.push(p);
      if (current < totalPages - 2) pages.push('...');
      pages.push(totalPages);
      return pages;
    }

    function render() {
      const filtered = getFilteredRows();
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      if (currentPage < 1) currentPage = 1;

      const startIdx = (currentPage - 1) * pageSize;
      const endIdx = Math.min(startIdx + pageSize, total);
      const visibleSet = new Set(filtered.slice(startIdx, endIdx));

      allRows.forEach(row => {
        row.style.display = visibleSet.has(row) ? '' : 'none';
      });
      emptyRow.style.display = total === 0 ? '' : 'none';

      infoEl.textContent = total === 0
        ? 'Showing 0 of 0 entries'
        : `Showing ${startIdx + 1}–${endIdx} of ${total} ${total === 1 ? 'entry' : 'entries'}`;

      controlsEl.innerHTML = '';
      controlsEl.appendChild(createPageButton('Prev', currentPage - 1, currentPage <= 1, false));

      buildPageList(totalPages, currentPage).forEach(item => {
        if (item === '...') {
          const span = document.createElement('span');
          span.className = 'page-ellipsis';
          span.textContent = '...';
          controlsEl.appendChild(span);
        } else {
          controlsEl.appendChild(createPageButton(String(item), item, false, item === currentPage));
        }
      });

      controlsEl.appendChild(createPageButton('Next', currentPage + 1, currentPage >= totalPages, false));
    }

    if (searchInput) {
      let timer = null;
      const onSearchChange = function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          currentPage = 1;
          render();
        }, 80);
      };
      searchInput.addEventListener('input', onSearchChange);
      searchInput.addEventListener('search', onSearchChange);
    }

    sizeSelect.addEventListener('change', function () {
      pageSize = parseInt(sizeSelect.value, 10) || 10;
      currentPage = 1;
      render();
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('table.portal-table').forEach(enhanceTable);
  });
})();
