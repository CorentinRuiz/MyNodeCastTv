/**
 * Movies Page Controller
 * Handles VOD movie browsing and playback
 */

class MoviesPage {
    constructor(app) {
        this.app = app;
        this.page = document.getElementById('page-movies');
        this.container = document.getElementById('movies-grid');
        this.sourceSelect = document.getElementById('movies-source-select');
        this.categorySelect = document.getElementById('movies-category-select');
        this.searchInput = document.getElementById('movies-search');
        this.hero = document.getElementById('movies-hero');
        this.heroTitle = document.getElementById('movies-hero-title');
        this.heroMeta = document.getElementById('movies-hero-meta');
        this.heroDescription = document.getElementById('movies-hero-description');
        this.heroPlayBtn = document.getElementById('movies-hero-play');
        this.heroFavoriteBtn = document.getElementById('movies-hero-favorite');
        this.resultsCount = document.getElementById('movies-results-count');
        this.activeSourceLabel = document.getElementById('movies-active-source');
        this.activeCategoryLabel = document.getElementById('movies-active-category');

        this.movies = [];
        this.categories = [];
        this.sources = [];
        this.currentBatch = 0;
        this.batchSize = 24;
        this.filteredMovies = [];
        this.isLoading = false;
        this.observer = null;
        this.favoriteIds = new Set(); // Track favorite movie IDs
        this.showFavoritesOnly = false;
        this.featuredMovie = null;

        this.init();
    }

    init() {
        // Source change handler
        this.sourceSelect?.addEventListener('change', async () => {
            await this.loadCategories();
            await this.loadMovies();
        });

        // Category change handler
        this.categorySelect?.addEventListener('change', () => {
            this.loadMovies();
        });

        // Search with debounce
        let searchTimeout;
        this.searchInput?.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => this.filterAndRender(), 300);
        });

        // Set up IntersectionObserver for lazy loading
        this.observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !this.isLoading) {
                this.renderNextBatch();
            }
        }, { rootMargin: '200px' });

        // Favorites filter toggle
        const favBtn = document.getElementById('movies-favorites-btn');
        favBtn?.addEventListener('click', () => {
            this.showFavoritesOnly = !this.showFavoritesOnly;
            favBtn.classList.toggle('active', this.showFavoritesOnly);
            this.filterAndRender();
        });

        this.heroPlayBtn?.addEventListener('click', () => {
            if (this.featuredMovie) {
                this.selectAndPlayMovie(this.featuredMovie);
            }
        });

        this.heroFavoriteBtn?.addEventListener('click', () => {
            if (this.featuredMovie) {
                this.toggleFavorite(this.featuredMovie);
            }
        });
    }

    async show() {
        // Load sources if not loaded
        if (this.sources.length === 0) {
            await this.loadSources();
        }

        // Load favorites
        await this.loadFavorites();

        // Load movies if empty
        if (this.movies.length === 0) {
            await this.loadCategories();
            await this.loadMovies();
        }
    }

    hide() {
        // Page is hidden
    }

    async loadFavorites() {
        try {
            const favs = await API.favorites.getAll(null, 'movie');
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
            this.hiddenCategoryIds = new Set(); // Track hidden categories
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
                        if (h.item_type === 'vod_category') {
                            this.hiddenCategoryIds.add(`${source.id}:${h.item_id}`);
                        }
                    });
                } catch (err) {
                    console.warn(`Failed to load hidden items from source ${source.id}`);
                }
            }

            for (const source of sourcesToLoad) {
                try {
                    const cats = await API.proxy.xtream.vodCategories(source.id);
                    if (cats && Array.isArray(cats)) {
                        cats.forEach(c => {
                            // Skip hidden categories
                            if (!this.hiddenCategoryIds.has(`${source.id}:${c.category_id}`)) {
                                this.categories.push({ ...c, sourceId: source.id });
                            }
                        });
                    }
                } catch (err) {
                    console.warn(`Failed to load categories from source ${source.id}:`, err.message);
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

    async loadMovies() {
        this.isLoading = true;
        this.container.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';

        try {
            this.movies = [];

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
                            continue; // Skip this source if category is from different source
                        }
                    }

                    const movies = await API.proxy.xtream.vodStreams(source.id, catId);
                    console.log(`[Movies] Source ${source.id}, Category ${catId || 'ALL'}: Got ${movies?.length || 0} movies`);
                    if (movies && Array.isArray(movies)) {
                        movies.forEach(m => {
                            // Skip movies from hidden categories
                            if (this.hiddenCategoryIds && this.hiddenCategoryIds.has(`${source.id}:${m.category_id}`)) {
                                return;
                            }
                            this.movies.push({
                                ...m,
                                sourceId: source.id,
                                id: `${source.id}:${m.stream_id}`
                            });
                        });
                    }
                } catch (err) {
                    console.warn(`Failed to load movies from source ${source.id}:`, err.message);
                }
            }

            console.log(`[Movies] Total loaded: ${this.movies.length} movies`);
            this.filterAndRender();
        } catch (err) {
            console.error('Error loading movies:', err);
            this.container.innerHTML = '<div class="empty-state"><p>Error loading movies</p></div>';
        } finally {
            this.isLoading = false;
        }
    }

    filterAndRender() {
        const searchTerm = this.searchInput?.value || '';
        const groupedMovies = ContentVariants.buildGroups(this.movies, { idField: 'stream_id' });

        this.filteredMovies = groupedMovies.filter(m => {
            // Filter by favorites if enabled
            if (this.showFavoritesOnly) {
                if (!ContentVariants.hasFavorite(m, this.favoriteIds, 'stream_id')) return false;
            }
            if (!ContentVariants.matchesSearch(m, searchTerm)) {
                return false;
            }
            return true;
        });

        console.log(`[Movies] Displaying ${this.filteredMovies.length} groups from ${this.movies.length} movies`);

        this.currentBatch = 0;
        this.container.innerHTML = '';
        this.updateBrowseSummary();
        this.updateHero();

        if (this.filteredMovies.length === 0) {
            this.container.innerHTML = '<div class="empty-state"><p>No movies found</p></div>';
            return;
        }

        // Create loader element
        const loader = document.createElement('div');
        loader.className = 'movies-loader';
        loader.innerHTML = '<div class="loading-spinner"></div>';
        this.container.appendChild(loader);

        // Render initial batches (more to fill viewport)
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
        const batch = this.filteredMovies.slice(start, end);

        console.log(`[Movies] Rendering batch ${this.currentBatch}: ${batch.length} cards (${start}-${end})`);

        if (batch.length === 0) {
            const loader = this.container.querySelector('.movies-loader');
            if (loader) loader.style.display = 'none';
            return;
        }

        const fragment = document.createDocumentFragment();

        batch.forEach(movie => {
            const card = document.createElement('div');
            card.className = 'movie-card';
            card.dataset.movieId = movie.stream_id;
            card.dataset.sourceId = movie.sourceId;

            const poster = movie.stream_icon || movie.cover || '/img/placeholder.png';
            const year = movie.year || movie.releaseDate?.substring(0, 4) || '';
            const rating = movie.rating ? `${Icons.star} ${movie.rating}` : '';
            const displayName = movie.displayName || movie.name;
            const variantCount = movie.variants?.length || 1;

            const isFav = ContentVariants.hasFavorite(movie, this.favoriteIds, 'stream_id');

            card.innerHTML = `
                <div class="movie-poster">
                    <img src="${poster}" alt="${displayName}" 
                         onerror="this.onerror=null;this.src='/img/placeholder.png'" loading="lazy">
                    ${variantCount > 1 ? `<div class="variant-count-badge">${variantCount} versions</div>` : ''}
                    <div class="movie-play-overlay">
                        <span class="play-icon">${Icons.play}</span>
                    </div>
                    <button class="favorite-btn ${isFav ? 'active' : ''}" title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}">
                        <span class="fav-icon">${isFav ? Icons.favorite : Icons.favoriteOutline}</span>
                    </button>
                </div>
                <div class="movie-info">
                    <div class="movie-title">${displayName}</div>
                    <div class="movie-meta">
                        ${year ? `<span>${year}</span>` : ''}
                        ${rating ? `<span>${rating}</span>` : ''}
                    </div>
                </div>
            `;

            // Card click plays movie, but not if clicking favorite button
            card.addEventListener('click', (e) => {
                if (e.target.closest('.favorite-btn')) {
                    const btn = e.target.closest('.favorite-btn');
                    this.toggleFavorite(movie, btn);
                    e.stopPropagation();
                } else {
                    this.selectAndPlayMovie(movie);
                }
            });
            fragment.appendChild(card);
        });

        // Insert before loader
        const loader = this.container.querySelector('.movies-loader');
        if (loader) {
            this.container.insertBefore(fragment, loader);
        } else {
            this.container.appendChild(fragment);
        }

        this.currentBatch++;

        // Hide loader if done
        if (end >= this.filteredMovies.length && loader) {
            loader.style.display = 'none';
        }
    }

    selectAndPlayMovie(movie) {
        if (!movie.variants || movie.variants.length <= 1) {
            this.playMovie(movie);
            return;
        }

        ContentVariants.showPicker(movie, 'Choose movie version', selected => this.playMovie(selected));
    }

    async playMovie(movie) {
        try {
            // Get stream URL for movie using the actual container extension from API
            // Xtream API returns container_extension (e.g., 'mp4', 'mkv', 'avi')
            const container = movie.container_extension || 'mp4';
            const result = await API.proxy.xtream.getStreamUrl(movie.sourceId, movie.stream_id, 'movie', container);

            if (result && result.url) {
                // Play in dedicated Watch page
                if (this.app.pages.watch) {
                    this.app.pages.watch.play({
                        type: 'movie',
                        id: movie.stream_id,
                        title: movie.name,
                        poster: movie.stream_icon || movie.cover,
                        description: movie.plot || '',
                        year: movie.year || movie.releaseDate?.substring(0, 4),
                        rating: movie.rating,
                        sourceId: movie.sourceId,
                        categoryId: movie.category_id,
                        containerExtension: container
                    }, result.url);
                }
            }
        } catch (err) {
            console.error('Error playing movie:', err);
        }
    }
    async toggleFavorite(movie, btn) {
        const variants = movie.variants || [movie];
        const isFav = ContentVariants.hasFavorite(movie, this.favoriteIds, 'stream_id');
        const iconSpan = btn?.querySelector('.fav-icon');

        try {
            // Optimistic update
            if (isFav) {
                variants.forEach(variant => this.favoriteIds.delete(`${variant.sourceId}:${variant.stream_id}`));
                if (btn) {
                    btn.classList.remove('active');
                    btn.title = 'Add to Favorites';
                }
                if (iconSpan) iconSpan.innerHTML = Icons.favoriteOutline;
                await Promise.all(variants.map(variant => API.favorites.remove(variant.sourceId, variant.stream_id, 'movie').catch(() => null)));
            } else {
                const preferred = movie.variants?.[0] || movie;
                this.favoriteIds.add(`${preferred.sourceId}:${preferred.stream_id}`);
                if (btn) {
                    btn.classList.add('active');
                    btn.title = 'Remove from Favorites';
                }
                if (iconSpan) iconSpan.innerHTML = Icons.favorite;
                await API.favorites.add(preferred.sourceId, preferred.stream_id, 'movie');
            }
            if (this.showFavoritesOnly) {
                this.filterAndRender();
                return;
            }
            this.syncFavoriteButtons(movie);
        } catch (err) {
            console.error('Error toggling favorite:', err);
            // Revert on error
            if (isFav) {
                variants.forEach(variant => this.favoriteIds.add(`${variant.sourceId}:${variant.stream_id}`));
                if (btn) btn.classList.add('active');
                if (iconSpan) iconSpan.innerHTML = Icons.favorite;
            } else {
                variants.forEach(variant => this.favoriteIds.delete(`${variant.sourceId}:${variant.stream_id}`));
                if (btn) btn.classList.remove('active');
                if (iconSpan) iconSpan.innerHTML = Icons.favoriteOutline;
            }
            this.syncFavoriteButtons(movie);
        }
    }

    updateBrowseSummary() {
        if (this.resultsCount) {
            this.resultsCount.textContent = String(this.filteredMovies.length);
        }
        if (this.activeSourceLabel) {
            this.activeSourceLabel.textContent = this.sourceSelect?.selectedOptions[0]?.textContent || 'All Sources';
        }
        if (this.activeCategoryLabel) {
            this.activeCategoryLabel.textContent = this.categorySelect?.selectedOptions[0]?.textContent || 'All Categories';
        }
    }

    updateHero() {
        this.featuredMovie = this.getFeaturedMovie();

        if (!this.featuredMovie) {
            this.hero?.style.setProperty('--browse-hero-image', 'none');
            if (this.heroTitle) this.heroTitle.textContent = 'No movies available';
            if (this.heroMeta) this.heroMeta.innerHTML = '';
            if (this.heroDescription) this.heroDescription.textContent = 'Try another source, category, or search term.';
            if (this.heroPlayBtn) this.heroPlayBtn.disabled = true;
            if (this.heroFavoriteBtn) {
                this.heroFavoriteBtn.disabled = true;
                this.heroFavoriteBtn.textContent = 'Favorite';
                this.heroFavoriteBtn.classList.remove('active');
            }
            return;
        }

        const movie = this.featuredMovie;
        const backdrop = this.getBackdrop(movie);
        const year = movie.year || movie.releaseDate?.substring(0, 4);
        const variantCount = movie.variants?.length || 1;
        const isFav = ContentVariants.hasFavorite(movie, this.favoriteIds, 'stream_id');

        this.hero?.style.setProperty('--browse-hero-image', backdrop ? `url("${backdrop}")` : 'none');
        if (this.heroTitle) this.heroTitle.textContent = movie.displayName || movie.name || 'Featured movie';
        if (this.heroMeta) {
            this.heroMeta.innerHTML = [
                year ? `<span>${year}</span>` : '',
                movie.rating ? `<span>${Icons.star} ${movie.rating}</span>` : '',
                variantCount > 1 ? `<span>${variantCount} versions</span>` : '',
                this.sourceSelect?.selectedOptions[0]?.textContent && this.sourceSelect.value ? `<span>${this.sourceSelect.selectedOptions[0].textContent}</span>` : ''
            ].filter(Boolean).join('');
        }
        if (this.heroDescription) {
            this.heroDescription.textContent = movie.plot || 'A featured pick from your movie library.';
        }
        if (this.heroPlayBtn) this.heroPlayBtn.disabled = false;
        if (this.heroFavoriteBtn) {
            this.heroFavoriteBtn.disabled = false;
            this.heroFavoriteBtn.textContent = isFav ? 'Remove favorite' : 'Favorite';
            this.heroFavoriteBtn.classList.toggle('active', isFav);
        }
    }

    getFeaturedMovie() {
        if (this.filteredMovies.length === 0) {
            return null;
        }

        const scoredMovies = [...this.filteredMovies].sort((a, b) => {
            const ratingA = parseFloat(a.rating) || 0;
            const ratingB = parseFloat(b.rating) || 0;
            const yearA = parseInt(a.year || a.releaseDate?.substring(0, 4), 10) || 0;
            const yearB = parseInt(b.year || b.releaseDate?.substring(0, 4), 10) || 0;
            return (ratingB - ratingA) || (yearB - yearA);
        });

        return scoredMovies[0];
    }

    getBackdrop(movie) {
        const candidates = [movie.backdrop_path, movie.backdrop, movie.cover_big, movie.stream_icon, movie.cover];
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

    syncFavoriteButtons(movie) {
        this.updateHero();

        if (!movie) {
            return;
        }

        const isFav = ContentVariants.hasFavorite(movie, this.favoriteIds, 'stream_id');
        this.container.querySelectorAll(`[data-movie-id="${movie.stream_id}"] .favorite-btn`).forEach((button) => {
            button.classList.toggle('active', isFav);
            button.title = isFav ? 'Remove from Favorites' : 'Add to Favorites';
            const icon = button.querySelector('.fav-icon');
            if (icon) {
                icon.innerHTML = isFav ? Icons.favorite : Icons.favoriteOutline;
            }
        });
    }
}

window.MoviesPage = MoviesPage;
