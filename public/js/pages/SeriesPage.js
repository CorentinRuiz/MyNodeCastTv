/**
 * Series Page Controller
 * Handles TV series browsing and playback
 */

class SeriesPage {
    constructor(app) {
        this.app = app;
        this.container = document.getElementById('series-grid');
        this.sourceSelect = document.getElementById('series-source-select');
        this.categorySelect = document.getElementById('series-category-select');
        this.searchInput = document.getElementById('series-search');
        this.hero = document.getElementById('series-hero');
        this.overview = document.querySelector('#page-series .browse-overview');
        this.heroTitle = document.getElementById('series-hero-title');
        this.heroMeta = document.getElementById('series-hero-meta');
        this.heroDescription = document.getElementById('series-hero-description');
        this.heroOpenBtn = document.getElementById('series-hero-open');
        this.heroFavoriteBtn = document.getElementById('series-hero-favorite');
        this.resultsCount = document.getElementById('series-results-count');
        this.activeSourceLabel = document.getElementById('series-active-source');
        this.activeCategoryLabel = document.getElementById('series-active-category');
        this.detailsPanel = document.getElementById('series-details');
        this.seasonsContainer = document.getElementById('series-seasons');

        this.seriesList = [];
        this.categories = [];
        this.sources = [];
        this.currentBatch = 0;
        this.batchSize = 24;
        this.filteredSeries = [];
        this.isLoading = false;
        this.observer = null;
        this.hiddenCategoryIds = new Set();
        this.currentSeries = null;
        this.favoriteIds = new Set(); // Track favorite series IDs
        this.showFavoritesOnly = false;
        this.featuredSeries = null;

        this.init();
    }

    init() {
        // Source change handler
        this.sourceSelect?.addEventListener('change', async () => {
            await this.loadCategories();
            await this.loadSeries();
        });

        // Category change handler
        this.categorySelect?.addEventListener('change', () => {
            this.loadSeries();
        });

        // Search with debounce
        let searchTimeout;
        this.searchInput?.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => this.filterAndRender(), 300);
        });

        // Back button
        document.querySelector('.series-back-btn')?.addEventListener('click', () => {
            this.hideDetails();
        });

        // Set up IntersectionObserver for lazy loading
        this.observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !this.isLoading) {
                this.renderNextBatch();
            }
        }, { rootMargin: '200px' });

        // Favorites filter toggle
        const favBtn = document.getElementById('series-favorites-btn');
        favBtn?.addEventListener('click', () => {
            this.showFavoritesOnly = !this.showFavoritesOnly;
            favBtn.classList.toggle('active', this.showFavoritesOnly);
            this.filterAndRender();
        });

        this.heroOpenBtn?.addEventListener('click', () => {
            if (this.featuredSeries) {
                this.selectAndShowSeries(this.featuredSeries);
            }
        });

        this.heroFavoriteBtn?.addEventListener('click', () => {
            if (this.featuredSeries) {
                this.toggleFavorite(this.featuredSeries);
            }
        });
    }

    async show() {
        // Hide details panel when showing page
        this.hideDetails();

        // Load sources if not loaded
        // Load sources if not loaded
        if (this.sources.length === 0) {
            await this.loadSources();
        }

        // Load favorites
        await this.loadFavorites();

        // Load series if empty
        if (this.seriesList.length === 0) {
            await this.loadCategories();
            await this.loadSeries();
        }
    }

    hide() {
        // Page is hidden
    }

    async loadFavorites() {
        try {
            const favs = await API.favorites.getAll(null, 'series');
            this.favoriteIds = new Set(favs.map(f => `${f.source_id}:${f.item_id}`));
        } catch (err) {
            console.error('Error loading favorites:', err);
        }
    }

    async loadSources() {
        try {
            const allSources = await API.sources.getAll();
            this.sources = allSources.filter(s => s.type === 'xtream' && s.enabled);

            this.sourceSelect.innerHTML = '<option value="">All Sources</option>';
            this.sources.forEach(s => {
                const option = document.createElement('option');
                option.value = s.id;
                option.textContent = s.name;
                this.sourceSelect.appendChild(option);
            });
        } catch (err) {
            console.error('Error loading sources:', err);
        }
    }

    async loadCategories() {
        try {
            this.categories = [];
            this.hiddenCategoryIds = new Set();
            this.categorySelect.innerHTML = '<option value="">All Categories</option>';

            const sourceId = this.sourceSelect.value;
            const sourcesToLoad = sourceId
                ? this.sources.filter(s => s.id === parseInt(sourceId))
                : this.sources;

            // Fetch hidden items for each source
            for (const source of sourcesToLoad) {
                try {
                    const hiddenItems = await API.channels.getHidden(source.id);
                    hiddenItems.forEach(h => {
                        if (h.item_type === 'series_category') {
                            this.hiddenCategoryIds.add(`${source.id}:${h.item_id}`);
                        }
                    });
                } catch (err) {
                    console.warn(`Failed to load hidden items from source ${source.id}`);
                }
            }

            for (const source of sourcesToLoad) {
                try {
                    const cats = await API.proxy.xtream.seriesCategories(source.id);
                    if (cats && Array.isArray(cats)) {
                        cats.forEach(c => {
                            // Skip hidden categories
                            if (!this.hiddenCategoryIds.has(`${source.id}:${c.category_id}`)) {
                                this.categories.push({ ...c, sourceId: source.id });
                            }
                        });
                    }
                } catch (err) {
                    console.warn(`Failed to load series categories from source ${source.id}:`, err.message);
                }
            }

            // Populate dropdown
            this.categories.forEach(c => {
                const option = document.createElement('option');
                option.value = `${c.sourceId}:${c.category_id}`;
                option.textContent = c.category_name;
                this.categorySelect.appendChild(option);
            });
        } catch (err) {
            console.error('Error loading categories:', err);
        }
    }

    async loadSeries() {
        this.isLoading = true;
        this.container.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';

        try {
            this.seriesList = [];

            const sourceId = this.sourceSelect.value;
            const categoryValue = this.categorySelect.value;

            const sourcesToLoad = sourceId
                ? this.sources.filter(s => s.id === parseInt(sourceId))
                : this.sources;

            for (const source of sourcesToLoad) {
                try {
                    // Parse category if selected
                    let catId = null;
                    if (categoryValue) {
                        const [catSourceId, categoryId] = categoryValue.split(':');
                        if (parseInt(catSourceId) === source.id) {
                            catId = categoryId;
                        } else if (sourceId) {
                            continue;
                        }
                    }

                    const series = await API.proxy.xtream.series(source.id, catId);
                    console.log(`[Series] Source ${source.id}, Category ${catId || 'ALL'}: Got ${series?.length || 0} series`);
                    if (series && Array.isArray(series)) {
                        series.forEach(s => {
                            // Skip series from hidden categories
                            if (this.hiddenCategoryIds.has(`${source.id}:${s.category_id}`)) {
                                return;
                            }
                            this.seriesList.push({
                                ...s,
                                sourceId: source.id,
                                id: `${source.id}:${s.series_id}`
                            });
                        });
                    }
                } catch (err) {
                    console.warn(`Failed to load series from source ${source.id}:`, err.message);
                }
            }

            console.log(`[Series] Total loaded: ${this.seriesList.length} series`);
            this.filterAndRender();
        } catch (err) {
            console.error('Error loading series:', err);
            this.container.innerHTML = '<div class="empty-state"><p>Error loading series</p></div>';
        } finally {
            this.isLoading = false;
        }
    }

    filterAndRender() {
        const searchTerm = this.searchInput?.value || '';
        const groupedSeries = ContentVariants.buildGroups(this.seriesList, { idField: 'series_id' });

        this.filteredSeries = groupedSeries.filter(s => {
            // Filter by favorites if enabled
            if (this.showFavoritesOnly) {
                if (!ContentVariants.hasFavorite(s, this.favoriteIds, 'series_id')) return false;
            }
            if (!ContentVariants.matchesSearch(s, searchTerm)) {
                return false;
            }
            return true;
        });

        console.log(`[Series] Displaying ${this.filteredSeries.length} groups from ${this.seriesList.length} series`);

        this.currentBatch = 0;
        this.container.innerHTML = '';
        this.updateBrowseSummary();
        this.updateHero();

        if (this.filteredSeries.length === 0) {
            this.container.innerHTML = '<div class="empty-state"><p>No series found</p></div>';
            return;
        }

        // Create loader element
        const loader = document.createElement('div');
        loader.className = 'series-loader';
        loader.innerHTML = '<div class="loading-spinner"></div>';
        this.container.appendChild(loader);

        // Render initial batches
        for (let i = 0; i < 5; i++) {
            this.renderNextBatch();
        }

        // Start observing loader
        this.observer.observe(loader);
        window.TVMode?.refresh?.();
    }

    renderNextBatch() {
        const start = this.currentBatch * this.batchSize;
        const end = start + this.batchSize;
        const batch = this.filteredSeries.slice(start, end);

        if (batch.length === 0) {
            const loader = this.container.querySelector('.series-loader');
            if (loader) loader.style.display = 'none';
            return;
        }

        const fragment = document.createDocumentFragment();

        batch.forEach(series => {
            const card = document.createElement('div');
            card.className = 'series-card';
            card.dataset.seriesId = series.series_id;
            card.dataset.sourceId = series.sourceId;

            const poster = series.cover || '/img/placeholder.png';
            const year = series.year || series.releaseDate?.substring(0, 4) || '';
            const rating = series.rating ? `${Icons.star} ${series.rating}` : '';
            const displayName = series.displayName || series.name;
            const variantCount = series.variants?.length || 1;

            const isFav = ContentVariants.hasFavorite(series, this.favoriteIds, 'series_id');

            card.innerHTML = `
                <div class="series-poster">
                    <img src="${poster}" alt="${displayName}" 
                         onerror="this.onerror=null;this.src='/img/placeholder.png'" loading="lazy">
                    ${variantCount > 1 ? `<div class="variant-count-badge">${variantCount} versions</div>` : ''}
                    <div class="series-play-overlay">
                        <span class="play-icon">${Icons.play}</span>
                    </div>
                    <button class="favorite-btn ${isFav ? 'active' : ''}" title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}">
                        <span class="fav-icon">${isFav ? Icons.favorite : Icons.favoriteOutline}</span>
                    </button>
                </div>
                <div class="series-card-info">
                    <div class="series-title">${displayName}</div>
                    <div class="series-meta">
                        ${year ? `<span>${year}</span>` : ''}
                        ${rating ? `<span>${rating}</span>` : ''}
                    </div>
                </div>
            `;

            card.addEventListener('click', (e) => {
                if (e.target.closest('.favorite-btn')) {
                    const btn = e.target.closest('.favorite-btn');
                    this.toggleFavorite(series, btn);
                    e.stopPropagation();
                } else {
                    this.selectAndShowSeries(series);
                }
            });
            fragment.appendChild(card);
        });

        // Insert before loader
        const loader = this.container.querySelector('.series-loader');
        if (loader) {
            this.container.insertBefore(fragment, loader);
        } else {
            this.container.appendChild(fragment);
        }

        this.currentBatch++;

        // Hide loader if done
        if (end >= this.filteredSeries.length && loader) {
            loader.style.display = 'none';
        }
    }

    selectAndShowSeries(series) {
        if (!series.variants || series.variants.length <= 1) {
            this.showSeriesDetails(series);
            return;
        }

        ContentVariants.showPicker(series, 'Choose series version', selected => this.showSeriesDetails(selected));
    }

    async showSeriesDetails(series) {
        this.currentSeries = series;

        // Show details panel
        this.hero?.classList.add('hidden');
        this.overview?.classList.add('hidden');
        this.container.classList.add('hidden');
        this.detailsPanel.classList.remove('hidden');

        // Set header info
        document.getElementById('series-poster').src = series.cover || '/img/placeholder.png';
        document.getElementById('series-title').textContent = series.name;
        document.getElementById('series-plot').textContent = series.plot || '';
        this.detailsPanel.style.setProperty('--series-details-backdrop', this.getBackdrop(series) ? `url("${this.getBackdrop(series)}")` : 'none');

        // Show loading
        this.seasonsContainer.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';

        try {
            // Fetch series info (seasons/episodes)
            const info = await API.proxy.xtream.seriesInfo(series.sourceId, series.series_id);

            if (!info || !info.episodes) {
                this.seasonsContainer.innerHTML = '<p class="hint">No episodes found</p>';
                return;
            }

            // Store series info for WatchPage
            this.currentSeriesInfo = info;

            // Render seasons and episodes
            let html = '';
            const seasons = Object.keys(info.episodes).sort((a, b) => parseInt(a) - parseInt(b));

            seasons.forEach(seasonNum => {
                const episodes = info.episodes[seasonNum];
                html += `
                <div class="season-group">
                    <div class="season-header">
                        <span class="season-expander">${Icons.chevronDown}</span>
                        <span class="season-name">Season ${seasonNum} (${episodes.length} episodes)</span>
                    </div>
                    <div class="episode-list">
                        ${episodes.map(ep => `
                            <div class="episode-item" data-episode-id="${ep.id}" data-source-id="${series.sourceId}" data-container="${ep.container_extension || 'mp4'}">
                                <span class="episode-number">E${ep.episode_num}</span>
                                <span class="episode-title">${ep.title || `Episode ${ep.episode_num}`}</span>
                                <span class="episode-duration">${ep.duration || ''}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>`;
            });

            this.seasonsContainer.innerHTML = html;

            // Add click handlers
            this.seasonsContainer.querySelectorAll('.season-header').forEach(header => {
                header.addEventListener('click', () => {
                    header.closest('.season-group').classList.toggle('collapsed');
                });
            });

            this.seasonsContainer.querySelectorAll('.episode-item').forEach(ep => {
                ep.addEventListener('click', () => this.playEpisode(ep));
            });

        } catch (err) {
            console.error('Error loading series info:', err);
            this.seasonsContainer.innerHTML = '<p class="hint" style="color: var(--color-error);">Error loading episodes</p>';
        }
    }

    hideDetails() {
        this.detailsPanel.classList.add('hidden');
        this.hero?.classList.remove('hidden');
        this.overview?.classList.remove('hidden');
        this.container.classList.remove('hidden');
        this.currentSeries = null;
    }

    handleBackAction() {
        if (this.currentSeries && !this.detailsPanel.classList.contains('hidden')) {
            this.hideDetails();
            return true;
        }

        return false;
    }

    async playEpisode(episodeEl) {
        const episodeId = episodeEl.dataset.episodeId;
        const sourceId = parseInt(episodeEl.dataset.sourceId);
        const container = episodeEl.dataset.container || 'mp4';

        // Get season and episode number from the episode element context
        const seasonGroup = episodeEl.closest('.season-group');
        const seasonHeader = seasonGroup?.querySelector('.season-name')?.textContent || '';
        const seasonMatch = seasonHeader.match(/Season (\d+)/);
        const seasonNum = seasonMatch ? seasonMatch[1] : '1';
        const episodeNum = episodeEl.querySelector('.episode-number')?.textContent?.replace('E', '') || '1';

        try {
            // Get stream URL for episode (use 'series' type)
            const result = await API.proxy.xtream.getStreamUrl(sourceId, episodeId, 'series', container);

            if (result && result.url) {
                // Play in dedicated Watch page
                if (this.app.pages.watch) {
                    const episodeTitle = episodeEl.querySelector('.episode-title')?.textContent || `Episode ${episodeNum}`;

                    this.app.pages.watch.play({
                        type: 'series',
                        id: episodeId,
                        title: this.currentSeries?.name || 'Series',
                        subtitle: `S${seasonNum} E${episodeNum} - ${episodeTitle}`,
                        poster: this.currentSeries?.cover,
                        description: this.currentSeries?.plot || '',
                        year: this.currentSeries?.year,
                        rating: this.currentSeries?.rating,
                        sourceId: sourceId,
                        seriesId: this.currentSeries?.series_id,
                        seriesInfo: this.currentSeriesInfo,
                        currentSeason: seasonNum,
                        currentEpisode: episodeNum,
                        containerExtension: container
                    }, result.url);
                }
            }
        } catch (err) {
            console.error('Error playing episode:', err);
        }
    }

    async toggleFavorite(series, btn) {
        const variants = series.variants || [series];
        const isFav = ContentVariants.hasFavorite(series, this.favoriteIds, 'series_id');
        const iconSpan = btn?.querySelector('.fav-icon');

        try {
            // Optimistic update
            if (isFav) {
                variants.forEach(variant => this.favoriteIds.delete(`${variant.sourceId}:${variant.series_id}`));
                if (btn) {
                    btn.classList.remove('active');
                    btn.title = 'Add to Favorites';
                }
                if (iconSpan) iconSpan.innerHTML = Icons.favoriteOutline;
                await Promise.all(variants.map(variant => API.favorites.remove(variant.sourceId, variant.series_id, 'series').catch(() => null)));
            } else {
                const preferred = series.variants?.[0] || series;
                this.favoriteIds.add(`${preferred.sourceId}:${preferred.series_id}`);
                if (btn) {
                    btn.classList.add('active');
                    btn.title = 'Remove from Favorites';
                }
                if (iconSpan) iconSpan.innerHTML = Icons.favorite;
                await API.favorites.add(preferred.sourceId, preferred.series_id, 'series');
            }
            if (this.showFavoritesOnly) {
                this.filterAndRender();
                return;
            }
            this.syncFavoriteButtons(series);
        } catch (err) {
            console.error('Error toggling favorite:', err);
            // Revert on error
            if (isFav) {
                variants.forEach(variant => this.favoriteIds.add(`${variant.sourceId}:${variant.series_id}`));
                if (btn) btn.classList.add('active');
                if (iconSpan) iconSpan.innerHTML = Icons.favorite;
            } else {
                variants.forEach(variant => this.favoriteIds.delete(`${variant.sourceId}:${variant.series_id}`));
                if (btn) btn.classList.remove('active');
                if (iconSpan) iconSpan.innerHTML = Icons.favoriteOutline;
            }
            this.syncFavoriteButtons(series);
        }
    }

    updateBrowseSummary() {
        if (this.resultsCount) {
            this.resultsCount.textContent = String(this.filteredSeries.length);
        }
        if (this.activeSourceLabel) {
            this.activeSourceLabel.textContent = this.sourceSelect?.selectedOptions[0]?.textContent || 'All Sources';
        }
        if (this.activeCategoryLabel) {
            this.activeCategoryLabel.textContent = this.categorySelect?.selectedOptions[0]?.textContent || 'All Categories';
        }
    }

    updateHero() {
        this.featuredSeries = this.getFeaturedSeries();

        if (!this.featuredSeries) {
            this.hero?.style.setProperty('--browse-hero-image', 'none');
            if (this.heroTitle) this.heroTitle.textContent = 'No series available';
            if (this.heroMeta) this.heroMeta.innerHTML = '';
            if (this.heroDescription) this.heroDescription.textContent = 'Try another source, category, or search term.';
            if (this.heroOpenBtn) this.heroOpenBtn.disabled = true;
            if (this.heroFavoriteBtn) {
                this.heroFavoriteBtn.disabled = true;
                this.heroFavoriteBtn.textContent = 'Favorite';
                this.heroFavoriteBtn.classList.remove('active');
            }
            return;
        }

        const series = this.featuredSeries;
        const backdrop = this.getBackdrop(series);
        const year = series.year || series.releaseDate?.substring(0, 4);
        const variantCount = series.variants?.length || 1;
        const isFav = ContentVariants.hasFavorite(series, this.favoriteIds, 'series_id');

        this.hero?.style.setProperty('--browse-hero-image', backdrop ? `url("${backdrop}")` : 'none');
        if (this.heroTitle) this.heroTitle.textContent = series.displayName || series.name || 'Featured series';
        if (this.heroMeta) {
            this.heroMeta.innerHTML = [
                year ? `<span>${year}</span>` : '',
                series.rating ? `<span>${Icons.star} ${series.rating}</span>` : '',
                variantCount > 1 ? `<span>${variantCount} versions</span>` : '',
                this.sourceSelect?.selectedOptions[0]?.textContent && this.sourceSelect.value ? `<span>${this.sourceSelect.selectedOptions[0].textContent}</span>` : ''
            ].filter(Boolean).join('');
        }
        if (this.heroDescription) {
            this.heroDescription.textContent = series.plot || 'A featured pick from your series library.';
        }
        if (this.heroOpenBtn) this.heroOpenBtn.disabled = false;
        if (this.heroFavoriteBtn) {
            this.heroFavoriteBtn.disabled = false;
            this.heroFavoriteBtn.textContent = isFav ? 'Remove favorite' : 'Favorite';
            this.heroFavoriteBtn.classList.toggle('active', isFav);
        }
    }

    getFeaturedSeries() {
        if (this.filteredSeries.length === 0) {
            return null;
        }

        const scoredSeries = [...this.filteredSeries].sort((a, b) => {
            const ratingA = parseFloat(a.rating) || 0;
            const ratingB = parseFloat(b.rating) || 0;
            const yearA = parseInt(a.year || a.releaseDate?.substring(0, 4), 10) || 0;
            const yearB = parseInt(b.year || b.releaseDate?.substring(0, 4), 10) || 0;
            return (ratingB - ratingA) || (yearB - yearA);
        });

        return scoredSeries[0];
    }

    getBackdrop(series) {
        const candidates = [series.backdrop_path, series.backdrop, series.cover_big, series.cover];
        const backdrop = candidates.find(Boolean);

        if (Array.isArray(backdrop)) {
            return backdrop[0] || '';
        }

        if (typeof backdrop === 'string' && backdrop.startsWith('[')) {
            try {
                const parsed = JSON.parse(backdrop);
                return Array.isArray(parsed) ? parsed[0] || '' : backdrop;
            } catch (err) {
                return backdrop;
            }
        }

        return backdrop || '';
    }

    syncFavoriteButtons(series) {
        this.updateHero();

        if (!series) {
            return;
        }

        const isFav = ContentVariants.hasFavorite(series, this.favoriteIds, 'series_id');
        this.container.querySelectorAll(`[data-series-id="${series.series_id}"] .favorite-btn`).forEach((button) => {
            button.classList.toggle('active', isFav);
            button.title = isFav ? 'Remove from Favorites' : 'Add to Favorites';
            const icon = button.querySelector('.fav-icon');
            if (icon) {
                icon.innerHTML = isFav ? Icons.favorite : Icons.favoriteOutline;
            }
        });
    }
}

window.SeriesPage = SeriesPage;
