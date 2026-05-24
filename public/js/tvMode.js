/**
 * Android TV / remote-friendly mode for the web UI.
 * Enabled via ?tv=1, Android TV user agent heuristics, or the native wrapper bridge.
 */
(function () {
    class TvModeController {
        constructor() {
            this.app = null;
            this.enabled = this.detect();
            this.observer = null;
            this.refreshTimer = null;
            this.lastPageFocus = null;
            this.activeSlider = null;

            this.customFocusableSelectors = [
                '.nav-link',
                '.now-playing-indicator',
                '.scroll-arrow',
                '.hero-btn',
                '.dashboard-card',
                '.movie-card',
                '.series-card',
                '.channel-item',
                '.group-header',
                '#video-container',
                '.series-back-btn',
                '.season-header',
                '.episode-item',
                '.watch-recommended-card',
                '.watch-season-header',
                '.watch-episode-item',
                '.watch-drawer-episode',
                '.variant-option',
                '.context-item',
                '.captions-option',
                '.overflow-menu-item',
                '.tab'
            ];

            this.genericFocusableSelector = [
                'button:not([disabled])',
                '[href]',
                'input:not([disabled])',
                'select:not([disabled])',
                'textarea:not([disabled])',
                '[tabindex]:not([tabindex="-1"])'
            ].join(', ');

            this.priorityScopes = [
                '#edit-user-modal.active .modal',
                '#modal.active .modal-content',
                '#context-menu.active',
                '#watch-overflow-menu:not(.hidden)',
                '#watch-captions-menu:not(.hidden)',
                '#watch-next-episode:not(.hidden)',
                '#watch-episodes-drawer:not(.hidden)',
                '#player-overflow-menu:not(.hidden)',
                '#player-captions-menu:not(.hidden)'
            ];
        }

        detect() {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tv') === '1') return true;
            if (window.AndroidTvApp) return true;

            const ua = navigator.userAgent || '';
            return /Android TV|GoogleTV|AFT|BRAVIA|SmartTV/i.test(ua);
        }

        init(app) {
            if (!this.enabled || this.app) return;

            this.app = app;
            this.mount();
            requestAnimationFrame(() => this.refresh({ force: true }));
        }

        initStandalone() {
            if (!this.enabled || this.app) return;

            this.mount();
            requestAnimationFrame(() => this.refresh({ force: true }));
        }

        mount() {
            document.body.classList.add('tv-mode');
            document.documentElement.classList.add('tv-mode');
            window.__tvHandleBack = () => this.handleBack();

            document.addEventListener('keydown', (e) => this.onKeydown(e), true);
            document.addEventListener('focusin', (e) => this.onFocusIn(e), true);

            this.applyFocusableElements(document);
            this.startObserver();
        }

        onPageChanged() {
            if (!this.enabled) return;
            this.refresh({ force: true });
        }

        startObserver() {
            if (this.observer) return;

            this.observer = new MutationObserver((mutations) => {
                let shouldRefresh = false;

                for (const mutation of mutations) {
                    if (mutation.type === 'childList') {
                        mutation.addedNodes.forEach((node) => {
                            if (node.nodeType === Node.ELEMENT_NODE) {
                                this.applyFocusableElements(node);
                                shouldRefresh = true;
                            }
                        });
                    }

                    if (mutation.type === 'attributes') {
                        shouldRefresh = true;
                    }
                }

                if (shouldRefresh) {
                    this.refresh();
                }
            });

            this.observer.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
            });
        }

        applyFocusableElements(root) {
            if (!(root instanceof Element) && root !== document) return;

            const scope = root === document ? document : root;
            const selector = this.customFocusableSelectors.join(', ');
            const elements = scope.matches?.(selector) ? [scope] : [];
            elements.push(...scope.querySelectorAll?.(selector) || []);

            elements.forEach((element) => {
                if (this.isNaturallyFocusable(element)) return;
                if (element.dataset.tvFocusable === '1') return;

                element.tabIndex = 0;
                element.dataset.tvFocusable = '1';
                if (!element.getAttribute('role')) {
                    element.setAttribute('role', 'button');
                }
            });
        }

        isNaturallyFocusable(element) {
            const tag = element.tagName;
            return ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(tag) || element.hasAttribute('tabindex');
        }

        getBlockingScope() {
            for (const selector of this.priorityScopes) {
                const element = document.querySelector(selector);
                if (this.isVisible(element)) {
                    return element;
                }
            }

            return null;
        }

        getActivePageScope() {
            const activePage = document.querySelector('.page.active');
            if (this.isVisible(activePage)) {
                return activePage;
            }

            const loginBox = document.querySelector('.login-box');
            if (this.isVisible(loginBox)) {
                return loginBox;
            }

            return document.body;
        }

        getActiveScope() {
            return this.getBlockingScope() || this.getActivePageScope();
        }

        shouldBlockGlobalShortcuts() {
            return !!this.getBlockingScope() || document.activeElement?.closest?.('.navbar');
        }

        isVisible(element) {
            if (!(element instanceof HTMLElement)) return false;
            if (element.hidden) return false;
            if (element.classList.contains('hidden')) return false;
            if (element.getAttribute('aria-hidden') === 'true') return false;

            const style = window.getComputedStyle(element);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            if (style.opacity === '0') return false;

            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        }

        getFocusableElements(scope) {
            if (!scope) return [];

            const elements = [];
            if (scope.matches?.(this.genericFocusableSelector)) {
                elements.push(scope);
            }
            elements.push(...scope.querySelectorAll?.(this.genericFocusableSelector) || []);

            return elements.filter((element) => {
                if (!(element instanceof HTMLElement)) return false;
                if (!this.isVisible(element)) return false;
                if (element.disabled) return false;
                if (element.getAttribute('tabindex') === '-1') return false;
                return true;
            });
        }

        refresh(options = {}) {
            if (!this.enabled) return;

            clearTimeout(this.refreshTimer);
            this.refreshTimer = setTimeout(() => this.ensureScopeFocus(options), 30);
        }

        ensureScopeFocus(options = {}) {
            const scope = this.getActiveScope();
            if (!scope) return;

            const activeElement = document.activeElement;
            if (!options.force && activeElement instanceof HTMLElement && scope.contains(activeElement) && this.isVisible(activeElement)) {
                return;
            }

            const target = this.getPreferredFocusTarget(scope);
            target?.focus?.();
        }

        getFirstVisible(scope, selectors) {
            if (!scope) return null;
            const elements = scope.querySelectorAll(selectors);
            for (const el of elements) {
                if (this.isVisible(el)) {
                    return el;
                }
            }
            return null;
        }

        getPreferredFocusTarget(scope) {
            if (!scope) return null;

            if (scope.matches('.login-box')) {
                return this.getFirstVisible(scope, '#username, #submit-btn, button, input');
            }

            if (scope.matches('#context-menu')) {
                return this.getFirstVisible(scope, '.context-item');
            }

            if (scope.closest?.('#modal') || scope.matches('#modal .modal-content')) {
                return this.getFirstVisible(scope, 'input, button, select, [tabindex="0"]');
            }

            if (scope.closest?.('#edit-user-modal') || scope.matches('#edit-user-modal .modal')) {
                return this.getFirstVisible(scope, 'input, select, button, [tabindex="0"]');
            }

            if (scope.id === 'watch-overflow-menu' || scope.id === 'player-overflow-menu') {
                return this.getFirstVisible(scope, '.overflow-menu-item');
            }

            if (scope.id === 'watch-captions-menu' || scope.id === 'player-captions-menu') {
                return this.getFirstVisible(scope, '.captions-option');
            }

            if (scope.id === 'watch-next-episode') {
                return this.getFirstVisible(scope, 'button');
            }

            if (scope.id === 'watch-episodes-drawer') {
                return this.getFirstVisible(scope, '.watch-drawer-episode, #watch-drawer-close');
            }

            if (scope.id === 'page-live') {
                const liveTarget = this.getLivePlayerTarget();
                if (liveTarget && this.isVisible(liveTarget)) return liveTarget;
                return this.getFirstVisible(scope, '.channel-item, .group-header, #channel-search, #source-select, #video-container');
            }

            if (scope.id === 'page-settings') {
                return this.getFirstVisible(scope, '.tabs .tab.active, .tabs .tab, .tab-content.active button, .tab-content.active input, .tab-content.active select');
            }

            if (scope.id === 'page-watch') {
                const watchTarget = this.getWatchPlayerTarget();
                if (watchTarget && this.isVisible(watchTarget)) return watchTarget;
                return this.getFirstVisible(scope, '.watch-back-btn, .watch-btn, .watch-episode-item, .watch-recommended-card, .watch-video-section, button');
            }

            if (scope.id === 'page-series') {
                return this.getFirstVisible(scope, '.series-back-btn, .hero-btn, .series-card, .episode-item, button');
            }

            if (scope.id === 'page-movies') {
                return this.getFirstVisible(scope, '.hero-btn, .movie-card, button, select, input');
            }

            if (scope.id === 'page-home') {
                return this.getFirstVisible(scope, '.hero-btn, .dashboard-card, button');
            }

            return this.getFocusableElements(scope)[0] || null;
        }

        onKeydown(e) {
            if (!this.enabled) return;

            const target = e.target;
            const scope = this.getActiveScope();
            if (!(target instanceof HTMLElement) || !scope) return;

            const navScope = target.closest('.navbar');
            const effectiveScope = navScope || scope;

            if (e.key === 'Backspace' || e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                this.handleBack();
                return;
            }

            if (this.handleLivePlayerActivation(e, target, effectiveScope)) {
                return;
            }

            if (this.handleWatchPlayerActivation(e, target, effectiveScope)) {
                return;
            }

            if (!effectiveScope.contains(target)) {
                if (e.key.startsWith('Arrow') || e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.ensureScopeFocus({ force: true });
                }
                return;
            }

            if (e.key.startsWith('Arrow')) {
                const handled = this.handleArrowNavigation(e.key, target, effectiveScope);
                if (handled) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                return;
            }

            if (e.key === 'Tab') {
                e.preventDefault();
                this.moveFocus(effectiveScope, e.shiftKey ? -1 : 1);
                return;
            }

            if (e.key === 'Enter' || e.key === ' ') {
                if (target instanceof HTMLInputElement && target.type === 'range') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.toggleSliderActivation(target);
                } else {
                    e.preventDefault();
                    e.stopPropagation();
                    target.click();
                }
                return;
            }
        }

        moveFocus(scope, direction) {
            const focusables = this.getFocusableElements(scope);
            if (focusables.length === 0) return;

            const currentIndex = focusables.indexOf(document.activeElement);
            const nextIndex = currentIndex < 0
                ? 0
                : (currentIndex + direction + focusables.length) % focusables.length;

            focusables[nextIndex]?.focus?.();
        }

        handleArrowNavigation(key, target, scope) {
            // Special handling for range inputs (sliders) like volume or progress bar
            if (target instanceof HTMLInputElement && target.type === 'range') {
                if (this.activeSlider === target) {
                    if (key === 'ArrowLeft' || key === 'ArrowRight') {
                        // When active, let native browser range input handle adjustment
                        return false;
                    }
                    if (key === 'ArrowUp' || key === 'ArrowDown') {
                        // Deactivate slider on vertical arrows
                        this.deactivateSlider();
                    }
                } else {
                    // When not active, let normal geometric navigation move focus away!
                    // Do nothing here, let it fall through to findDirectionalTarget!
                }
            }

            if (scope.id === 'page-live' && target.closest('.navbar')) {
                return this.moveInList(this.getNavElements(), target, key);
            }

            // 1. Live TV Player Focus Confinement
            const livePlayerContainer = target.closest('#video-container');
            if (livePlayerContainer) {
                const liveOverlay = document.getElementById('player-controls-overlay');
                const isOverlayHidden = !liveOverlay || liveOverlay.classList.contains('hidden');
                if (target === livePlayerContainer && isOverlayHidden) {
                    if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'ArrowUp') {
                        window.app?.player?.showControlsOverlay?.();
                        const liveTarget = this.getLiveControlTarget();
                        if (liveTarget) {
                            liveTarget.focus();
                        }
                        return true;
                    }
                }

                const destination = this.findDirectionalTarget(target, livePlayerContainer, key);
                if (destination) {
                    destination.focus();
                    return true;
                }

                // If no control is found in that direction:
                if (key === 'ArrowLeft') {
                    this.storePageFocus(target);

                    const channelSidebar = document.getElementById('channel-sidebar');
                    const homeLayout = document.querySelector('.home-layout');
                    let wasCollapsed = false;

                    if (channelSidebar?.classList.contains('collapsed')) {
                        wasCollapsed = true;
                        channelSidebar.classList.remove('collapsed');
                        homeLayout?.classList.remove('sidebar-collapsed');
                        localStorage.setItem('sidebarCollapsed', 'false');
                    }

                    const focusTarget = () => {
                        const channelTarget = this.getLastLiveListFocus() || document.querySelector('#page-live .channel-item, #page-live .group-header, #page-live #channel-search, #page-live #source-select');
                        if (channelTarget) {
                            channelTarget.focus();
                        }
                    };

                    if (wasCollapsed) {
                        setTimeout(focusTarget, 150);
                    } else {
                        focusTarget();
                    }
                    return true;
                }
                
                // Block other directions from leaving the player
                return true;
            }

            // 1. Live TV Sidebar horizontal arrow handling (Channel -> Favorite Star -> Player, and Left to Nav)
            if (scope.id === 'page-live') {
                if (key === 'ArrowRight') {
                    if (target.matches('.channel-item') && !target.querySelector('.favorite-btn:focus')) {
                        const favBtn = target.querySelector('.favorite-btn');
                        if (favBtn && this.isVisible(favBtn)) {
                            favBtn.focus();
                            return true;
                        }
                    }

                    if (target.matches('.channel-item, .group-header, .favorite-btn') || target.closest('.channel-item, .group-header, .favorite-btn')) {
                        this.lastLiveListFocus = target.closest('.channel-item, .group-header') || target;
                        const liveTarget = this.getLivePlayerTarget();
                        if (liveTarget) {
                            liveTarget.focus();
                            return true;
                        }
                    }
                }

                if (key === 'ArrowLeft') {
                    if (target.matches('.favorite-btn')) {
                        const channelItem = target.closest('.channel-item');
                        if (channelItem) {
                            channelItem.focus();
                            return true;
                        }
                    }

                    if (target.matches('.channel-item, .group-header') || target.closest('.channel-item, .group-header')) {
                        this.storePageFocus(target);
                        const navTarget = this.getCurrentNavElement();
                        navTarget?.focus?.();
                        return true;
                    }
                }
            }

            // 1b. Live TV Sidebar vertical arrow handling (Linear scrolling with lazy-load trigger)
            if (scope.id === 'page-live' && target.closest('#channel-sidebar')) {
                if (key === 'ArrowUp' || key === 'ArrowDown') {
                    const elements = this.getFocusableElements(document.getElementById('channel-sidebar'));
                    // Filter out favorite buttons from vertical navigation list
                    const navElements = elements.filter(el => !el.classList.contains('favorite-btn'));

                    const index = navElements.indexOf(target);
                    if (index !== -1) {
                        let nextIndex = index;
                        if (key === 'ArrowUp') {
                            if (index > 0) {
                                nextIndex = index - 1;
                            } else {
                                return true; // stay at top
                            }
                        } else if (key === 'ArrowDown') {
                            if (index < navElements.length - 1) {
                                nextIndex = index + 1;
                            } else {
                                // Last element - trigger loading next batch if possible
                                if (window.app?.channelList) {
                                    window.app.channelList.renderNextBatch();
                                    const updatedElements = this.getFocusableElements(document.getElementById('channel-sidebar'))
                                        .filter(el => !el.classList.contains('favorite-btn'));
                                    if (updatedElements.length > navElements.length) {
                                        nextIndex = index + 1;
                                        updatedElements[nextIndex]?.focus();
                                        return true;
                                    }
                                }
                                return true; // stay at bottom
                            }
                        }
                        navElements[nextIndex]?.focus();
                        return true;
                    }
                }
            }

            // 2. VOD Player Focus Confinement (Watch Page)
            const watchPlayerContainer = target.closest('.watch-video-section');
            if (watchPlayerContainer) {
                const watchOverlay = document.getElementById('watch-overlay');
                const isOverlayHidden = !watchOverlay || watchOverlay.classList.contains('hidden');
                if (target === watchPlayerContainer && isOverlayHidden) {
                    if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'ArrowUp') {
                        window.app?.pages?.watch?.showOverlay?.();
                        const watchTarget = this.getWatchControlTarget();
                        if (watchTarget) {
                            watchTarget.focus();
                        }
                        return true;
                    }
                }

                const destination = this.findDirectionalTarget(target, watchPlayerContainer, key);
                if (destination) {
                    destination.focus();
                    return true;
                }

                // If no control is found in that direction and we navigate down:
                if (key === 'ArrowDown') {
                    const detailsSection = document.getElementById('watch-details');
                    if (detailsSection) {
                        const firstFocusable = detailsSection.querySelector('#watch-play-btn, #watch-favorite-btn, .watch-season-header, .watch-episode-item, .watch-recommended-card, button, [tabindex="0"]');
                        if (firstFocusable) {
                            // Hide player overlay
                            window.app?.pages?.watch?.hideOverlay?.();
                            // Scroll page down to details
                            document.getElementById('page-watch')?.scrollTo({ top: watchPlayerContainer.offsetHeight, behavior: 'smooth' });
                            // Focus details element
                            firstFocusable.focus();
                            return true;
                        }
                    }
                }

                // If ArrowLeft, let it fall through to focus the sidebar
                if (key === 'ArrowLeft') {
                    this.storePageFocus(target);
                    const navTarget = this.getCurrentNavElement();
                    if (navTarget) {
                        navTarget.focus();
                        return true;
                    }
                }

                // Block other directions from leaving the player
                return true;
            }

            // 3. VOD Details Section Focus Confinement
            const watchDetailsSection = target.closest('#watch-details');
            if (watchDetailsSection) {
                const destination = this.findDirectionalTarget(target, watchDetailsSection, key);
                if (destination) {
                    destination.focus();
                    return true;
                }

                // If at the top of details and navigate up, return to the player controls
                if (key === 'ArrowUp') {
                    const playerContainer = document.querySelector('#page-watch .watch-video-section');
                    if (playerContainer) {
                        // Scroll page to top
                        document.getElementById('page-watch')?.scrollTo({ top: 0, behavior: 'smooth' });
                        // Show player overlay
                        window.app?.pages?.watch?.showOverlay?.();
                        // Focus the play/pause button in bottom controls or the player itself
                        const playPauseBtn = document.getElementById('watch-play-pause') || playerContainer;
                        playPauseBtn?.focus();
                        return true;
                    }
                }

                // If ArrowLeft, let it fall through to focus the sidebar
                if (key === 'ArrowLeft') {
                    this.storePageFocus(target);
                    const navTarget = this.getCurrentNavElement();
                    if (navTarget) {
                        navTarget.focus();
                        return true;
                    }
                }

                return key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
            }

            if (target.closest('.navbar')) {
                if (key === 'ArrowUp' || key === 'ArrowDown') {
                    return this.moveInList(this.getNavElements(), target, key);
                }

                if (key === 'ArrowRight') {
                    const pageTarget = this.getStoredPageFocus() || this.getPreferredFocusTarget(this.getActivePageScope());
                    pageTarget?.focus?.();
                    return true;
                }

                return key === 'ArrowLeft';
            }

            const destination = this.findDirectionalTarget(target, scope, key);
            if (destination) {
                destination.focus();
                return true;
            }

            if (!this.getBlockingScope() && key === 'ArrowLeft' && !target.closest('.navbar')) {
                this.storePageFocus(target);
                const navTarget = this.getCurrentNavElement();
                navTarget?.focus?.();
                return true;
            }

            return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);
        }

        getNavElements() {
            return this.getFocusableElements(document.querySelector('.navbar-menu') || document.querySelector('.navbar'))
                .filter((element) => element.matches('.nav-link, .now-playing-indicator'));
        }

        getCurrentNavElement() {
            return document.querySelector('.nav-link.active') || this.getNavElements()[0] || null;
        }

        getLivePlayerTarget() {
            const controlsOverlay = document.getElementById('player-controls-overlay');
            const playerOverlay = document.getElementById('player-overlay');

            if (controlsOverlay && !controlsOverlay.classList.contains('hidden')) {
                return this.getLiveControlTarget() || document.getElementById('video-container');
            }

            if (playerOverlay && playerOverlay.classList.contains('hidden')) {
                return document.getElementById('video-container');
            }

            return null;
        }

        getLiveControlTarget() {
            return document.querySelector('#btn-play, #player-center-play.show, #btn-fullscreen, #btn-mute, #player-captions-btn, #btn-overflow, #btn-pip');
        }

        getWatchPlayerTarget() {
            const overlay = document.getElementById('watch-overlay');
            const watchSection = document.querySelector('#page-watch .watch-video-section');

            if (overlay && !overlay.classList.contains('hidden')) {
                return this.getWatchControlTarget() || watchSection;
            }

            return watchSection;
        }

        getWatchControlTarget() {
            return document.querySelector('#watch-back-btn, #watch-play-pause, #watch-center-play.show, #watch-fullscreen, #watch-mute, #watch-captions-btn, #watch-overflow, #watch-pip, #watch-skip-back, #watch-skip-fwd');
        }

        getLastLiveListFocus() {
            if (this.lastLiveListFocus instanceof HTMLElement && this.isVisible(this.lastLiveListFocus)) {
                return this.lastLiveListFocus;
            }

            return null;
        }

        handleLivePlayerActivation(e, target, scope) {
            if (scope.id !== 'page-live') return false;
            if (target.id !== 'video-container') return false;

            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                window.app?.player?.showControlsOverlay?.();
                const liveTarget = this.getLiveControlTarget();
                if (liveTarget) {
                    liveTarget.focus();
                }
                return true;
            }

            return false;
        }

        handleWatchPlayerActivation(e, target, scope) {
            if (scope.id !== 'page-watch') return false;
            if (!target.classList.contains('watch-video-section')) return false;

            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                window.app?.pages?.watch?.showOverlay?.();
                const watchTarget = this.getWatchControlTarget();
                if (watchTarget) {
                    watchTarget.focus();
                }
                return true;
            }

            return false;
        }

        storePageFocus(element) {
            if (element instanceof HTMLElement && !element.closest('.navbar')) {
                this.lastPageFocus = element;
                if (element.closest('#page-live .channel-item, #page-live .group-header, #page-live #channel-search, #page-live #source-select')) {
                    this.lastLiveListFocus = element.closest('.channel-item, .group-header, #channel-search, #source-select') || element;
                }
            }
        }

        getStoredPageFocus() {
            if (this.lastPageFocus instanceof HTMLElement && this.isVisible(this.lastPageFocus)) {
                return this.lastPageFocus;
            }

            return null;
        }

        moveInList(elements, target, key) {
            if (!elements.length) return false;

            const index = Math.max(0, elements.indexOf(target.closest('.nav-link, .now-playing-indicator, .context-item, .captions-option, .overflow-menu-item, .variant-option, .tab, .watch-drawer-episode, .watch-episode-item, .channel-item, .group-header, .movie-card, .series-card, .dashboard-card, .hero-btn, button, input, select') || target));
            let nextIndex = index;

            if (key === 'ArrowUp') {
                nextIndex = index <= 0 ? elements.length - 1 : index - 1;
            } else if (key === 'ArrowDown') {
                nextIndex = index >= elements.length - 1 ? 0 : index + 1;
            } else {
                return false;
            }

            elements[nextIndex]?.focus?.();
            return true;
        }

        findDirectionalTarget(target, scope, key) {
            const focusables = this.getFocusableElements(scope).filter((element) => element !== target);
            if (focusables.length === 0) return null;

            const currentRect = target.getBoundingClientRect();
            const currentCenter = this.getRectCenter(currentRect);
            const direction = this.getDirectionVector(key);

            let best = null;
            let bestScore = Number.POSITIVE_INFINITY;

            focusables.forEach((candidate) => {
                const rect = candidate.getBoundingClientRect();
                const center = this.getRectCenter(rect);
                const dx = center.x - currentCenter.x;
                const dy = center.y - currentCenter.y;

                if (!this.isCandidateInDirection(direction, dx, dy)) {
                    return;
                }

                const primaryDistance = direction.axis === 'x' ? Math.abs(dx) : Math.abs(dy);
                const secondaryDistance = direction.axis === 'x' ? Math.abs(dy) : Math.abs(dx);
                const score = (primaryDistance * 1000) + secondaryDistance;

                if (score < bestScore) {
                    bestScore = score;
                    best = candidate;
                }
            });

            return best;
        }

        getRectCenter(rect) {
            return {
                x: rect.left + (rect.width / 2),
                y: rect.top + (rect.height / 2)
            };
        }

        getDirectionVector(key) {
            switch (key) {
                case 'ArrowLeft':
                    return { axis: 'x', sign: -1 };
                case 'ArrowRight':
                    return { axis: 'x', sign: 1 };
                case 'ArrowUp':
                    return { axis: 'y', sign: -1 };
                case 'ArrowDown':
                    return { axis: 'y', sign: 1 };
                default:
                    return { axis: 'x', sign: 1 };
            }
        }

        isCandidateInDirection(direction, dx, dy) {
            if (direction.axis === 'x') {
                return direction.sign < 0 ? dx < -8 : dx > 8;
            }

            return direction.sign < 0 ? dy < -8 : dy > 8;
        }

        toggleSliderActivation(slider) {
            if (this.activeSlider === slider) {
                this.deactivateSlider();
            } else {
                this.activateSlider(slider);
            }
        }

        activateSlider(slider) {
            this.deactivateSlider();
            this.activeSlider = slider;
            slider.classList.add('tv-slider-active');
        }

        deactivateSlider() {
            if (this.activeSlider) {
                this.activeSlider.classList.remove('tv-slider-active');
                this.activeSlider = null;
            }
        }

        onFocusIn(e) {
            if (!this.enabled) return;

            const target = e.target;
            if (!(target instanceof HTMLElement)) return;

            // If focus moves away from active slider, deactivate it
            if (this.activeSlider && this.activeSlider !== target) {
                this.deactivateSlider();
            }

            // Auto-show player overlays if controls receive focus
            if (target.closest('#player-controls-overlay')) {
                window.app?.player?.showControlsOverlay?.();
            } else if (target.closest('#watch-overlay')) {
                window.app?.pages?.watch?.showOverlay?.();
            }

            target.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'nearest'
            });
        }

        handleBack() {
            if (this.app?.handleBackAction?.()) {
                this.refresh({ force: true });
                return true;
            }

            if (!this.app && window.AndroidTvApp?.exitApp) {
                window.AndroidTvApp.exitApp();
                return true;
            }

            return false;
        }
    }

    window.TVMode = new TvModeController();

    document.addEventListener('DOMContentLoaded', () => {
        if (!window.app) {
            window.TVMode.initStandalone();
        }
    });
})();
