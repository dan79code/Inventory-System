/* ============================================================
   PhoneTrack Pro — Shared Application Module  (app.js)
   ============================================================
   Loaded on every page. Auto-injects:

   🌓  Light / dark theme toggle       (button in nav)
   🔔  Toast notifications             window.showToast(msg, type?, ms?)
   ✅  Styled confirmation dialogs     window.showConfirm(msg, opts?)  → Promise<bool>
   ⌨️  Keyboard shortcuts              press  ?  for the cheat-sheet
   🏷️  Nav badge for low-stock alerts  (red dot on "Inventory" link)
   🔄  Smooth page-to-page transitions (fade out → navigate → fade in)
   📊  Live status bar                 (fixed at viewport bottom)
   ============================================================ */
;(function () {
    'use strict';

    /* ── private constants ── */
    const SK  = 'phonetrack_inventory_v1';
    const TK  = 'phonetrack_theme_v1';
    const LOW = 10;

    const DEFAULT_ITEMS = [
        { id: 1, brand: 'Apple', model: 'iPhone 15 Pro', price: 999, quantity: 50, color: 'Natural Titanium', storage: 256, description: '' },
        { id: 2, brand: 'Samsung', model: 'Galaxy S24 Ultra', price: 1199, quantity: 40, color: 'Titanium Gray', storage: 512, description: '' },
        { id: 3, brand: 'Google', model: 'Pixel 8 Pro', price: 899, quantity: 8, color: 'Obsidian', storage: 128, description: '' },
        { id: 4, brand: 'OnePlus', model: '12 Pro', price: 799, quantity: 25, color: 'Flowy Emerald', storage: 256, description: '' },
        { id: 5, brand: 'Xiaomi', model: 'Mi 14 Ultra', price: 749, quantity: 35, color: 'Black', storage: 512, description: '' },
        { id: 6, brand: 'Sony', model: 'Xperia 1 VI', price: 1399, quantity: 5, color: 'Scarlet', storage: 256, description: '' }
    ];

    /* ── tiny helpers ── */
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const inv = () => {
        try {
            const r = localStorage.getItem(SK);
            if (r) { const p = JSON.parse(r); if (Array.isArray(p)) return p; }
        } catch (_) {}
        return DEFAULT_ITEMS.map(item => ({ ...item }));
    };

    /* ════════════════════════════════════════════════════════════
       TOAST NOTIFICATIONS
       ════════════════════════════════════════════════════════════ */
    const toastIcons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

    function showToast(msg, type = 'info', ms = 3500) {
        if (!document.body) return null;
        let box = document.getElementById('pt-toasts');
        if (!box) {
            box = document.createElement('div');
            box.id = 'pt-toasts';
            box.className = 'toast-container';
            document.body.appendChild(box);
        }
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        t.innerHTML =
            `<span class="toast-icon">${toastIcons[type] || toastIcons.info}</span>` +
            `<span class="toast-message">${esc(msg)}</span>` +
            `<button class="toast-close" aria-label="Dismiss">✕</button>`;
        t.querySelector('.toast-close').addEventListener('click', () => killToast(t));
        box.appendChild(t);
        requestAnimationFrame(() => t.classList.add('toast-visible'));
        setTimeout(() => killToast(t), ms);
        return t;
    }

    function killToast(t) {
        if (t._gone) return;
        t._gone = true;
        t.classList.add('toast-removing');
        t.addEventListener('animationend', () => t.remove());
        setTimeout(() => { if (t.parentNode) t.remove(); }, 600);
    }

    /* ════════════════════════════════════════════════════════════
       CONFIRM DIALOG  →  Promise<boolean>
       ════════════════════════════════════════════════════════════ */
    function showConfirm(msg, opts = {}) {
        return new Promise(resolve => {
            const {
                title       = 'Confirm',
                confirmText = 'Confirm',
                cancelText  = 'Cancel',
                type        = opts.danger === false ? 'primary' : 'danger'
            } = opts;

            const ov = document.createElement('div');
            ov.className = 'confirm-overlay';
            ov.innerHTML = `
                <div class="confirm-box" role="dialog" aria-modal="true">
                    <h3>${esc(title)}</h3>
                    <p>${esc(msg)}</p>
                    <div class="confirm-actions">
                        <button type="button" class="confirm-btn-cancel">${esc(cancelText)}</button>
                        <button type="button" class="confirm-btn-ok confirm-${esc(type)}">${esc(confirmText)}</button>
                    </div>
                </div>`;

            let settled = false;
            const escHandler = e => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    done(false);
                }
            };
            const done = v => {
                if (settled) return;
                settled = true;
                document.removeEventListener('keydown', escHandler);
                ov.classList.remove('show');
                setTimeout(() => ov.remove(), 300);
                resolve(v);
            };

            ov.querySelector('.confirm-btn-cancel').addEventListener('click', () => done(false));
            ov.querySelector('.confirm-btn-ok').addEventListener('click', () => done(true));
            ov.addEventListener('click', e => { if (e.target === ov) done(false); });
            document.addEventListener('keydown', escHandler);

            document.body.appendChild(ov);
            requestAnimationFrame(() => ov.classList.add('show'));
            ov.querySelector('.confirm-btn-ok').focus();
        });
    }

    /* ════════════════════════════════════════════════════════════
       THEME TOGGLE
       ════════════════════════════════════════════════════════════ */
    const curTheme = () => {
        try { return localStorage.getItem(TK) || 'dark'; } catch (_) { return 'dark'; }
    };

    const syncChartsTheme = t => {
        if (typeof Chart === 'undefined') return;
        const isLight = t === 'light';
        const textCol = isLight ? '#475569' : '#94a3b8';
        const gridCol = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.08)';
        const tipBg   = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(17,24,39,0.95)';
        const tipTxt  = isLight ? '#0f172a' : '#f1f5f9';
        try {
            Chart.defaults.color = textCol;
            Chart.defaults.plugins.tooltip.backgroundColor = tipBg;
            Chart.defaults.plugins.tooltip.titleColor = tipTxt;
            Chart.defaults.plugins.tooltip.bodyColor = tipTxt;
            Object.values(Chart.instances || {}).forEach(chart => {
                if (!chart || !chart.options) return;
                if (chart.options.scales) {
                    Object.values(chart.options.scales).forEach(s => {
                        if (s && s.grid && s.grid.color !== undefined) s.grid.color = gridCol;
                        if (s && s.ticks) s.ticks.color = textCol;
                    });
                }
                if (chart.options.plugins?.legend?.labels) {
                    chart.options.plugins.legend.labels.color = textCol;
                }
                chart.update('none');
            });
        } catch (_) {}
    };

    const applyTheme = t => {
        if (t === 'light') document.documentElement.setAttribute('data-theme', 'light');
        else               document.documentElement.removeAttribute('data-theme');
        const btn = document.getElementById('ptThemeBtn');
        if (btn) btn.textContent = t === 'light' ? '🌙' : '☀️';
        syncChartsTheme(t);
    };

    function toggleTheme() {
        const next = curTheme() === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(TK, next); } catch (_) {}
        applyTheme(next);
        showToast(`Switched to ${next} mode`, 'info', 2000);
    }

    function initTheme() {
        applyTheme(curTheme());
        const nav = document.querySelector('.nav-inner');
        if (!nav || document.getElementById('ptThemeBtn')) return;
        const btn = document.createElement('button');
        btn.id = 'ptThemeBtn';
        btn.type = 'button';
        btn.className = 'theme-toggle';
        btn.setAttribute('aria-label', 'Toggle theme');
        btn.title = 'Toggle light / dark theme';
        btn.textContent = curTheme() === 'light' ? '🌙' : '☀️';
        btn.addEventListener('click', toggleTheme);
        nav.appendChild(btn);
    }

    /* ════════════════════════════════════════════════════════════
       NAV BADGE  (low-stock count on "Inventory" link)
       ════════════════════════════════════════════════════════════ */
    function initNavBadge() {
        const items = inv();
        const low = items.filter(i => (Number(i.quantity) || 0) < LOW).length;
        document.querySelectorAll('.nav-links a[href="inventory.html"]').forEach(a => {
            const existing = a.querySelector('.nav-badge');
            if (!low) {
                if (existing) existing.remove();
                return;
            }
            const badge = existing || document.createElement('span');
            badge.className = 'nav-badge';
            badge.textContent = low;
            badge.title = `${low} low-stock item${low === 1 ? '' : 's'}`;
            a.style.position = 'relative';
            if (!existing) a.appendChild(badge);
        });
    }

    /* ════════════════════════════════════════════════════════════
       KEYBOARD SHORTCUTS
       ════════════════════════════════════════════════════════════ */
    function navigateTo(href) {
        const current = window.location.pathname.split('/').pop() || 'home.html';
        if (current === href) return;
        document.body.classList.add('page-leaving');
        setTimeout(() => { window.location.href = href; }, 220);
    }

    function hasOpenModal() {
        return Boolean(document.querySelector('.modal-overlay.show, .success-overlay.show, .confirm-overlay.show'));
    }

    function initKeys() {
        document.addEventListener('keydown', e => {
            /* let users type freely in inputs */
            if (e.target.matches('input, textarea, select')) {
                if (e.key === 'Escape') e.target.blur();
                return;
            }

            /* Escape → close shortcuts panel */
            if (e.key === 'Escape') {
                const panel = document.getElementById('ptSCOverlay');
                if (panel && panel.classList.contains('show')) panel.classList.remove('show');
                return;
            }

            if (hasOpenModal()) return;

            /* ? → shortcuts panel */
            if (e.key === '?' || (e.shiftKey && e.key === '/')) {
                e.preventDefault();
                toggleShortcutsPanel();
                return;
            }

            if (e.ctrlKey || e.metaKey || e.altKey) return;

            /* / → focus search bar */
            if (e.key === '/') {
                const sb = document.getElementById('searchBar');
                if (sb) { e.preventDefault(); sb.focus(); }
                return;
            }

            /* n → go to Add Phone */
            if (e.key === 'n' || e.key === 'N') {
                navigateTo('add-phone.html');
                return;
            }

            /* 1–4 → page navigation */
            const navMap = { '1': 'home.html', '2': 'inventory.html', '3': 'add-phone.html', '4': 'reports.html' };
            if (navMap[e.key]) navigateTo(navMap[e.key]);
        });
    }

    function toggleShortcutsPanel() {
        let ov = document.getElementById('ptSCOverlay');
        if (ov) { ov.classList.toggle('show'); return; }

        ov = document.createElement('div');
        ov.id = 'ptSCOverlay';
        ov.className = 'shortcuts-overlay';
        ov.innerHTML = `
            <div class="shortcuts-box" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
                <div class="shortcuts-header">
                    <h3>⌨️ Keyboard Shortcuts</h3>
                    <button type="button" class="shortcuts-close" aria-label="Close">✕</button>
                </div>
                <div class="shortcuts-grid">
                    <div class="shortcut"><kbd>1</kbd> Dashboard</div>
                    <div class="shortcut"><kbd>2</kbd> Inventory</div>
                    <div class="shortcut"><kbd>3</kbd> Add Phone</div>
                    <div class="shortcut"><kbd>4</kbd> Reports</div>
                    <div class="shortcut"><kbd>/</kbd> Focus search</div>
                    <div class="shortcut"><kbd>N</kbd> New phone</div>
                    <div class="shortcut"><kbd>?</kbd> This panel</div>
                    <div class="shortcut"><kbd>Esc</kbd> Close / blur</div>
                </div>
            </div>`;

        ov.querySelector('.shortcuts-close').addEventListener('click', () => ov.classList.remove('show'));
        ov.addEventListener('click', e => { if (e.target === ov) ov.classList.remove('show'); });

        document.body.appendChild(ov);
        requestAnimationFrame(() => ov.classList.add('show'));
    }

    /* ════════════════════════════════════════════════════════════
       SMOOTH PAGE TRANSITIONS
       ════════════════════════════════════════════════════════════ */
    function initTransitions() {
        window.addEventListener('pageshow', () => {
            document.body.classList.remove('page-leaving');
        });

        document.querySelectorAll('a[href]').forEach(a => {
            const href = a.getAttribute('href');
            if (!href || !href.endsWith('.html') || href.startsWith('http') || a.target || a.hasAttribute('download')) return;

            a.addEventListener('click', e => {
                /* don't intercept modified or non-primary clicks */
                if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                document.body.classList.add('page-leaving');
                setTimeout(() => { window.location.href = href; }, 220);
            });
        });
    }

    /* ════════════════════════════════════════════════════════════
       STATUS BAR
       ════════════════════════════════════════════════════════════ */
    function renderStatusBarContent(bar) {
        const items  = inv();
        const total  = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
        const brands = new Set(items.map(i => (i.brand || '').trim()).filter(Boolean)).size;
        const low    = items.filter(i => (Number(i.quantity) || 0) < LOW).length;
        const val    = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);

        bar.innerHTML = `
            <div class="status-bar-left">
                <span class="status-dot"></span>
                <span>${items.length} SKU${items.length === 1 ? '' : 's'} · ${total.toLocaleString()} unit${total === 1 ? '' : 's'} · ${brands} brand${brands === 1 ? '' : 's'}</span>
                ${low > 0
                    ? `<span style="color:var(--accent-4)">⚠ ${low} low stock</span>`
                    : '<span style="color:var(--accent-5)">✓ Stock healthy</span>'}
            </div>
            <div class="status-bar-right">
                <span>Portfolio: $${Math.round(val).toLocaleString()}</span>
                <span class="status-shortcut">Press <kbd>?</kbd> for shortcuts</span>
            </div>`;
    }

    function initStatusBar() {
        let bar = document.getElementById('ptStatusBar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'ptStatusBar';
            bar.className = 'status-bar';
            document.body.appendChild(bar);
        }
        renderStatusBarContent(bar);
    }

    function refreshAppUI() {
        initNavBadge();
        initStatusBar();
    }

    /* ════════════════════════════════════════════════════════════
       EXPORTS  &  BOOT
       ════════════════════════════════════════════════════════════ */
    /* make available to inline page scripts */
    window.showToast    = showToast;
    window.showConfirm  = showConfirm;
    window.refreshAppUI = refreshAppUI;

    function boot() {
        initTheme();
        initNavBadge();
        initKeys();
        initTransitions();
        initStatusBar();
        window.addEventListener('storage', refreshAppUI);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
