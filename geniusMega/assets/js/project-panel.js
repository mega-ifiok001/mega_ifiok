
const PortfolioApp = (() => {
   // ── Config ─────────────────────────────────────────────
   const API_BASE = 'https://mega-ifiok-server.onrender.com/api/portfolio';
   const DEBOUNCE_MS = 350;

   // ── State ──────────────────────────────────────────────
   let allPortfolios   = [];
   let activeFilter    = 'all';
   let searchQuery     = '';
   let searchDebouncer = null;

   // ── DOM refs ───────────────────────────────────────────
   const grid        = document.getElementById('portfolioGrid');
   const emptyState  = document.getElementById('portEmpty');
   const errorState  = document.getElementById('portError');
   const statTotal   = document.getElementById('statTotal');
   const statFeat    = document.getElementById('statFeatured');
   const statCats    = document.getElementById('statCategories');
   const statsRow    = document.getElementById('portStats');

   // ── SVG Arrow (reused) ─────────────────────────────────
   const arrowSVG = `
      <svg width="42" height="13" viewBox="0 0 42 13" fill="none"
         xmlns="http://www.w3.org/2000/svg">
         <path d="M35.4889 1L41 6.33338L35.4889 11.6667"
            stroke="currentColor" stroke-width="1.5"
            stroke-linecap="round" stroke-linejoin="round"/>
         <path d="M0.999998 6.33179H41"
            stroke="currentColor" stroke-width="1.5"
            stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;

   // ── Skeleton HTML ──────────────────────────────────────
   function skeletonCard() {
      return `
         <div class="port-skeleton">
            <div class="skeleton-box skeleton-img"></div>
            <div class="skeleton-box skeleton-badge"></div>
            <div class="skeleton-box skeleton-title"></div>
            <div class="skeleton-box skeleton-text"></div>
            <div class="skeleton-box skeleton-text-sm"></div>
         </div>`;
   }

   function showSkeletons() {
      hide(emptyState);
      hide(errorState);

      // 3 skeletons per column
      const col1HTML = skeletonCard() + skeletonCard() + skeletonCard();
      const col2HTML = skeletonCard() + skeletonCard();

      grid.innerHTML = `
         <div class="col-xl-6">
            <div class="tp-portfolio-item-wrapper">${col1HTML}</div>
         </div>
         <div class="col-xl-6">
            <div class="tp-portfolio-item-wrapper">${col2HTML}</div>
         </div>`;
   }

   // ── Build one card ─────────────────────────────────────
   function buildCard(portfolio, index) {
      const {
         _id,
         title,
         description,
         category,
         projectUrl,
         tags = [],
         featured,
         image,
      } = portfolio;

      const imgHTML = image?.url
         ? `<img
               data-speed="0.85"
               src="${escHtml(image.url)}"
               alt="${escHtml(title)}"
               loading="lazy"
               onerror="this.parentElement.innerHTML='<div class=\'port-img-placeholder\'>🖼️</div>'"
            />`
         : `<div class="port-img-placeholder">🖼️</div>`;

      const tagsHTML = tags.length
         ? `<div class="port-tags">
               ${tags.map(t => `<span class="port-tag">${escHtml(t)}</span>`).join('')}
            </div>`
         : '';

      const badgeClass  = featured ? 'port-category-badge featured' : 'port-category-badge';
      const badgeLabel  = featured ? `⭐ ${escHtml(category)}` : escHtml(category);
      const countLabel  = String(index + 1).padStart(2, '0');

      const viewProject = projectUrl
         ? `<span class="tp-portfolio-meta-link">
               <a href="${escHtml(projectUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white">
                  View Project
               </a>
            </span>`
         : '';

      return `
         <div class="tp-portfolio-item port-card-enter" data-id="${_id}">
            <div class="tp-portfolio-thumb img-1 w-img fix">
               <div class="tp-portfolio-thumb-img">
                  ${imgHTML}
               </div>
            </div>
            <div class="tp-portfolio-content">
               <span class="${badgeClass}">${badgeLabel}</span>
               <h3 class="tp-portfolio-title">${escHtml(title)}</h3>
               <p class="port-description">${escHtml(description)}</p>
               ${tagsHTML}
               <div class="tp-portfolio-meta d-flex align-items-center">
                  <span class="tp-portfolio-meta-count">${countLabel}</span>
                  <span class="tp-portfolio-meta-arrow">${arrowSVG}</span>
                  <div class="tp-portfolio-meta-hover">
                     <span>${escHtml(category)}</span>
                     ${viewProject}
                  </div>
               </div>
            </div>
         </div>`;
   }

   // ── Render list into two columns ───────────────────────
   function render(list) {
      hide(emptyState);
      hide(errorState);

      if (!list.length) {
         grid.innerHTML = '';
         show(emptyState);
         return;
      }

      // Split into two columns (alternating)
      const col1Items = list.filter((_, i) => i % 2 === 0);
      const col2Items = list.filter((_, i) => i % 2 !== 0);

      const col1HTML = col1Items.map((p, i) => buildCard(p, i * 2)).join('');
      const col2HTML = col2Items.map((p, i) => buildCard(p, i * 2 + 1)).join('');

      grid.innerHTML = `
         <div class="col-xl-6 grid-item">
            <div class="tp-portfolio-item-wrapper">
               ${col1HTML}
            </div>
         </div>
         <div class="col-xl-6 grid-item">
            <div class="tp-portfolio-item-wrapper">
               ${col2HTML}
            </div>
         </div>`;

      // Staggered entrance animation
      animateCards();
   }

   // ── Entrance animation with IntersectionObserver ───────
   function animateCards() {
      const cards = grid.querySelectorAll('.port-card-enter');

      if ('IntersectionObserver' in window) {
         const observer = new IntersectionObserver(
            (entries) => {
               entries.forEach((entry, i) => {
                  if (entry.isIntersecting) {
                     setTimeout(() => {
                        entry.target.classList.add('visible');
                     }, i * 80); // stagger
                     observer.unobserve(entry.target);
                  }
               });
            },
            { threshold: 0.1 }
         );
         cards.forEach(card => observer.observe(card));
      } else {
         // Fallback: just show them
         cards.forEach(card => card.classList.add('visible'));
      }
   }

   // ── Update stats bar ───────────────────────────────────
   function updateStats(data) {
      const categories = new Set(data.map(p => p.category));
      const featured   = data.filter(p => p.featured).length;

      animateCount(statTotal,  data.length);
      animateCount(statFeat,   featured);
      animateCount(statCats,   categories.size);

      statsRow.classList.add('visible');
   }

   // ── Number count-up animation ──────────────────────────
   function animateCount(el, target) {
      if (!el) return;
      const duration = 800;
      const start    = performance.now();
      const from     = parseInt(el.textContent) || 0;

      const step = (now) => {
         const progress = Math.min((now - start) / duration, 1);
         const eased    = 1 - Math.pow(1 - progress, 3); // ease-out-cubic
         el.textContent = Math.round(from + (target - from) * eased);
         if (progress < 1) requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
   }

   // ── Filter logic ───────────────────────────────────────
   function applyFilters() {
      let filtered = [...allPortfolios];

      if (activeFilter !== 'all') {
         filtered = filtered.filter(
            p => p.category === activeFilter
         );
      }

      if (searchQuery.trim()) {
         const q = searchQuery.toLowerCase();
         filtered = filtered.filter(p =>
            p.title.toLowerCase().includes(q)       ||
            p.description.toLowerCase().includes(q) ||
            (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
         );
      }

      render(filtered);
   }

   // ── Fetch from API ─────────────────────────────────────
   async function load() {
      showSkeletons();

      try {
         const res  = await fetch(API_BASE);

         if (!res.ok) throw new Error(`Server responded with ${res.status}`);

         const json = await res.json();
         allPortfolios = json.data || [];

         updateStats(allPortfolios);
         applyFilters();

      } catch (err) {
         console.error('[Portfolio] Load error:', err);
         grid.innerHTML = '';
         show(errorState);
      }
   }

   // ── Filter button clicks ───────────────────────────────
   function initFilters() {
      document.querySelectorAll('.port-filter-btn').forEach(btn => {
         btn.addEventListener('click', () => {
            document.querySelectorAll('.port-filter-btn')
               .forEach(b => b.classList.remove('active'));

            btn.classList.add('active');
            activeFilter = btn.dataset.filter;
            applyFilters();
         });
      });
   }

   // ── Search input (debounced) ───────────────────────────
   function initSearch() {
      const input = document.getElementById('portSearch');
      if (!input) return;

      input.addEventListener('input', () => {
         clearTimeout(searchDebouncer);
         searchDebouncer = setTimeout(() => {
            searchQuery = input.value;
            applyFilters();
         }, DEBOUNCE_MS);
      });

      // Clear on Escape
      input.addEventListener('keydown', e => {
         if (e.key === 'Escape') {
            input.value  = '';
            searchQuery   = '';
            applyFilters();
         }
      });
   }

   // ── Helpers ────────────────────────────────────────────
   function show(el) { if (el) el.style.display = 'block'; }
   function hide(el) { if (el) el.style.display = 'none';  }

   function escHtml(str) {
      return String(str ?? '')
         .replace(/&/g,  '&amp;')
         .replace(/</g,  '&lt;')
         .replace(/>/g,  '&gt;')
         .replace(/"/g,  '&quot;')
         .replace(/'/g,  '&#039;');
   }

   // ── Init ───────────────────────────────────────────────
   function init() {
      initFilters();
      initSearch();
      load();
   }

   // Boot when DOM is ready
   if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
   } else {
      init();
   }

   // Public API
   return { load, applyFilters };
})();
