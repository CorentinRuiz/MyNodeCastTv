/**
 * Content variant grouping helpers.
 * Groups entries like "FR - Naruto" and "Naruto (JP)" without mutating source items.
 */

const ContentVariants = {
    metadataRules: [
        { label: '4K', pattern: /\b(?:4K|UHD|2160P)\b/i },
        { label: 'FHD', pattern: /\b(?:FHD|1080P)\b/i },
        { label: 'HD', pattern: /\b(?:HD|720P)\b/i },
        { label: 'HDR', pattern: /\b(?:HDR|HDR10|DV|DOLBY VISION)\b/i },
        { label: 'HEVC', pattern: /\b(?:HEVC|X265|H265|10BIT)\b/i },
        { label: 'NF', pattern: /\b(?:NF|NETFLIX)\b/i },
        { label: 'AMZN', pattern: /\b(?:AMZN|AMAZON|PRIME)\b/i },
        { label: 'DSNP', pattern: /\b(?:DSNP|DISNEY|DISNEYPLUS|DISNEY\+)\b/i },
        { label: 'ATVP', pattern: /\b(?:ATVP|APPLETV|APPLE\s*TV)\b/i },
        { label: 'HMAX', pattern: /\b(?:HMAX|MAX|HBO)\b/i },
        { label: 'US', pattern: /\bUS\b/i },
        { label: 'UK', pattern: /\bUK\b/i },
        { label: 'CA', pattern: /\bCA\b/i }
    ],

    languageRules: [
        { label: 'VOSTFR', pattern: /\b(?:VOSTFR|VOST-FR|SUBFRENCH|SUB-FR)\b/i },
        { label: 'VFQ', pattern: /\bVFQ\b/i },
        { label: 'VFF', pattern: /\bVFF\b/i },
        { label: 'VF', pattern: /\b(?:VF|VFI|TRUEFRENCH|TRUE-FRENCH|FRENCH)\b/i },
        { label: 'VO', pattern: /\b(?:VO|VOST|ORIGINAL)\b/i },
        { label: 'FR', pattern: /\b(?:FR|FRA|FRE)\b/i },
        { label: 'EN', pattern: /\b(?:EN|ENG|ENGLISH)\b/i },
        { label: 'JP', pattern: /\b(?:JP|JPN|JAP|JAPANESE|JAPONAIS)\b/i },
        { label: 'ES', pattern: /\b(?:ES|ESP|SPANISH|ESPANOL|LATINO)\b/i },
        { label: 'DE', pattern: /\b(?:DE|GER|GERMAN)\b/i },
        { label: 'IT', pattern: /\b(?:IT|ITA|ITALIAN)\b/i },
        { label: 'MULTI', pattern: /\b(?:MULTI|MULTILANG|MULTILINGUAL|DUAL(?:\s*AUDIO)?)\b/i }
    ],

    variantTokenPattern: '(?:VOSTFR|VOST-FR|SUBFRENCH|SUB-FR|VFQ|VFF|VFI|VF|TRUEFRENCH|TRUE-FRENCH|FRENCH|VO|VOST|ORIGINAL|FR|FRA|FRE|EN|ENG|ENGLISH|JP|JPN|JAP|JAPANESE|JAPONAIS|ES|ESP|SPANISH|ESPANOL|LATINO|DE|GER|GERMAN|IT|ITA|ITALIAN|MULTI|MULTILANG|MULTILINGUAL|DUAL(?:\\s*AUDIO)?|4K|UHD|2160P|FHD|1080P|HD|720P|HDR|HDR10|DV|DOLBY\\s*VISION|HEVC|X265|H265|10BIT|NF|NETFLIX|AMZN|AMAZON|PRIME|DSNP|DISNEY|DISNEYPLUS|DISNEY\\+|ATVP|APPLETV|APPLE\\s*TV|HMAX|MAX|HBO|US|UK|CA)',
    leadingMetadataTokenPattern: '(?:4K|UHD|2160P|FHD|1080P|HD|720P|HDR|HDR10|DV|DOLBY\\s*VISION|HEVC|X265|H265|10BIT|NF|NETFLIX|AMZN|AMAZON|PRIME|DSNP|DISNEY|DISNEYPLUS|DISNEY\\+|ATVP|APPLETV|APPLE\\s*TV|HMAX|MAX|HBO)',

    buildGroups(items, options = {}) {
        const idField = options.idField || 'stream_id';
        const groups = new Map();

        items.forEach(item => {
            const parsed = this.parseName(item.name || '');
            let key = parsed.key || this.normalizeKey(item.name || String(item[idField] || 'Unknown'));
            
            const itemYear = item.year || parsed.year;
            if (itemYear) {
                key += `_${itemYear}`;
            }

            if (!groups.has(key)) {
                groups.set(key, {
                    ...item,
                    isVariantGroup: true,
                    groupKey: key,
                    displayName: parsed.title || item.name || 'Unknown',
                    variants: []
                });
            }

            const group = groups.get(key);
            const variant = {
                ...item,
                variantLabel: parsed.label,
                variantTitle: parsed.title || item.name || 'Unknown'
            };

            group.variants.push(variant);

            if (!group.stream_icon && item.stream_icon) group.stream_icon = item.stream_icon;
            if (!group.cover && (item.cover || item.stream_icon)) group.cover = item.cover || item.stream_icon;
            if (!group.rating && item.rating) group.rating = item.rating;
            if (!group.year && item.year) group.year = item.year;
            if (!group.releaseDate && item.releaseDate) group.releaseDate = item.releaseDate;
        });

        return Array.from(groups.values()).map(group => {
            group.variants.sort((a, b) => this.getVariantSortLabel(a).localeCompare(this.getVariantSortLabel(b)));

            const preferred = group.variants.find(v => v.variantLabel === 'FR')
                || group.variants.find(v => v.variantLabel === 'VF')
                || group.variants[0];

            Object.assign(group, {
                ...preferred,
                isVariantGroup: true,
                groupKey: group.groupKey,
                displayName: group.displayName,
                variants: group.variants
            });

            return group;
        });
    },

    parseName(name) {
        let cleaned = String(name || '').trim();
        const labels = [];
        
        const yearMatch = cleaned.match(/\b(19\d{2}|20\d{2})\b/);
        const year = yearMatch ? yearMatch[1] : null;

        this.languageRules.forEach(rule => {
            if (rule.pattern.test(cleaned)) {
                labels.push(rule.label);
            }
        });
        this.metadataRules.forEach(rule => {
            if (rule.pattern.test(cleaned)) {
                labels.push(rule.label);
            }
        });

        cleaned = this.stripVariantTags(cleaned);
        cleaned = this.stripYear(cleaned);
        cleaned = this.stripVariantTags(cleaned)
            .replace(/\s{2,}/g, ' ')
            .replace(/\s+([)\]])/g, '$1')
            .replace(/([(])\s+/g, '$1')
            .replace(/^[\s._|:-]+|[\s._|:-]+$/g, '')
            .trim();

        return {
            title: cleaned || String(name || '').trim(),
            key: this.normalizeKey(cleaned || name),
            label: labels.length ? [...new Set(labels)].join(' / ') : 'Default',
            year: year
        };
    },

    stripVariantTags(value) {
        const token = this.variantTokenPattern;
        const metadataToken = this.leadingMetadataTokenPattern;
        let text = String(value || '');
        const bracketTag = new RegExp(`\\s*[\\[({]\\s*${token}(?:\\s*[+/,|.-]\\s*${token})*\\s*[\\])}]\\s*`, 'gi');
        const leadingTag = new RegExp(`^\\s*${token}(?:\\s*[-+/,|._]\\s*${token})*\\s*(?:[-|:._]+\\s*)+`, 'i');
        const leadingBareTag = new RegExp(`^\\s*${token}(?:\\s*[-+/,|._]\\s*${token})+\\s+`, 'i');
        const leadingMetadataBareTag = new RegExp(`^\\s*${metadataToken}\\s+`, 'i');
        const trailingTag = new RegExp(`(?:\\s*(?:[-|:._]+)\\s*${token}(?:\\s*[+/,]\\s*${token})*\\s*)$`, 'i');
        const trailingBareTag = new RegExp(`\\s+${token}(?:\\s*[+/,]\\s*${token})*\\s*$`, 'i');

        let previous;
        do {
            previous = text;
            text = text
                .replace(bracketTag, ' ')
                .replace(leadingTag, '')
                .replace(leadingBareTag, '')
                .replace(leadingMetadataBareTag, '')
                .replace(trailingTag, '')
                .replace(trailingBareTag, '');
        } while (text !== previous);

        return text;
    },

    stripYear(value) {
        return String(value || '')
            .replace(/\s*(?:\((?:19|20)\d{2}\)|\[(?:19|20)\d{2}\])\s*$/g, '')
            .replace(/\s+(?:19|20)\d{2}\s*$/g, '');
    },

    normalizeKey(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/['']/g, '')
            .replace(/&/g, ' and ')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    },

    matchesSearch(group, searchTerm) {
        if (!searchTerm) return true;
        const normalizedSearch = this.normalizeKey(searchTerm);
        if (this.normalizeKey(group.displayName || group.name).includes(normalizedSearch)) return true;
        return group.variants?.some(v => this.normalizeKey(v.name).includes(normalizedSearch));
    },

    hasFavorite(group, favoriteIds, idField) {
        return group.variants?.some(v => favoriteIds.has(`${v.sourceId}:${v[idField]}`));
    },

    getVariantSortLabel(variant) {
        return `${variant.variantLabel || 'Default'} ${variant.name || ''}`;
    },

    renderVariantLabel(variant) {
        const label = variant.variantLabel || 'Default';
        return label === 'Default' ? 'Version originale' : label;
    },

    showPicker(group, title, onSelect) {
        const modal = document.getElementById('modal');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        const modalFooter = document.getElementById('modal-footer');
        const closeBtn = modal?.querySelector('.modal-close');

        if (!modal || !modalTitle || !modalBody || !modalFooter) {
            onSelect(group.variants?.[0] || group);
            return;
        }

        modalTitle.textContent = title;
        modalBody.innerHTML = '';
        modalFooter.innerHTML = '<button class="btn btn-secondary" id="variant-cancel">Cancel</button>';

        const list = document.createElement('div');
        list.className = 'variant-list';

        (group.variants || [group]).forEach(variant => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'variant-option';
            button.innerHTML = `
                <span class="variant-language">${this.renderVariantLabel(variant)}</span>
                <span class="variant-name"></span>
            `;
            button.querySelector('.variant-name').textContent = variant.name || group.displayName || 'Unknown';
            button.addEventListener('click', () => {
                modal.classList.remove('active');
                onSelect(variant);
            });
            list.appendChild(button);
        });

        modalBody.appendChild(list);
        modal.classList.add('active');

        const closeModal = () => modal.classList.remove('active');
        if (closeBtn) closeBtn.onclick = closeModal;
        document.getElementById('variant-cancel').onclick = closeModal;
    }
};

window.ContentVariants = ContentVariants;
