// Global App State
let allReleases = [];
let activeFilter = 'all';
let searchQuery = '';
let selectedUpdateForTweet = null;

// DOM Elements
const searchInput = document.getElementById('search-input');
const typeFiltersContainer = document.getElementById('type-filters-container');
const refreshBtn = document.getElementById('refresh-btn');
const refreshSpinner = document.getElementById('refresh-spinner');
const refreshBtnText = document.getElementById('refresh-btn-text');
const resultsCountElem = document.getElementById('results-count');
const feedLoader = document.getElementById('feed-loader');
const releaseNotesFeed = document.getElementById('release-notes-feed');
const emptyState = document.getElementById('empty-state');
const resetFiltersBtn = document.getElementById('reset-filters-btn');
const toastContainer = document.getElementById('toast-container');
const exportCsvBtn = document.getElementById('export-csv-btn');
const themeToggle = document.getElementById('theme-toggle');
const themeSun = document.getElementById('theme-sun');
const themeMoon = document.getElementById('theme-moon');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
const modalTweetBtn = document.getElementById('modal-tweet-btn');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const charProgress = document.getElementById('char-progress');
const modalUpdateBadge = document.getElementById('modal-update-badge');
const modalUpdateDate = document.getElementById('modal-update-date');
const modalUpdateText = document.getElementById('modal-update-text');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchReleases();
});

// Setup Event Listeners
function setupEventListeners() {
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderReleases();
    });

    // Category filter pills
    typeFiltersContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        // Toggle active class
        document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        activeFilter = pill.dataset.filter;
        renderReleases();
    });

    // Refresh Feed
    refreshBtn.addEventListener('click', () => {
        fetchReleases(true);
    });

    // Reset filters empty state button
    resetFiltersBtn.addEventListener('click', resetFilters);

    // Modal close actions
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    // Close modal on click outside card
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Textarea character count and validation
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Post to X/Twitter
    modalTweetBtn.addEventListener('click', executeTweet);

    // Export to CSV
    exportCsvBtn.addEventListener('click', exportToCSV);

    // Toggle Theme
    themeToggle.addEventListener('click', toggleTheme);
}

// Fetch release notes from backend API
async function fetchReleases(forceRefresh = false) {
    toggleLoading(true);
    
    let url = '/api/releases';
    if (forceRefresh) {
        url += '?refresh=true';
    }

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to fetch release notes.');
        }

        allReleases = data.releases || [];
        
        if (data.source === 'cache_fallback') {
            showToast(data.error, 'error');
        } else if (forceRefresh && (data.source === 'live' || data.source === 'cache')) {
            showToast('Feed refreshed successfully!', 'success');
        }

        renderReleases();
    } catch (error) {
        console.error('Fetch error:', error);
        showToast(error.message, 'error');
        
        // Show empty feed if we have no data at all
        if (allReleases.length === 0) {
            resultsCountElem.textContent = 'Error loading feed';
            releaseNotesFeed.innerHTML = '';
            releaseNotesFeed.style.display = 'none';
            emptyState.style.display = 'flex';
        }
    } finally {
        toggleLoading(false);
    }
}

// Toggle page loading UI state
function toggleLoading(isLoading) {
    if (isLoading) {
        refreshSpinner.classList.add('spinning');
        refreshBtn.disabled = true;
        refreshBtnText.textContent = 'Loading...';
        feedLoader.style.display = 'flex';
        releaseNotesFeed.style.display = 'none';
        emptyState.style.display = 'none';
    } else {
        refreshSpinner.classList.remove('spinning');
        refreshBtn.disabled = false;
        refreshBtnText.textContent = 'Refresh Feed';
        feedLoader.style.display = 'none';
        releaseNotesFeed.style.display = 'block';
    }
}

// Filter and search entries, then render to UI
function renderReleases() {
    let filteredCount = 0;
    releaseNotesFeed.innerHTML = '';

    allReleases.forEach(entry => {
        // Filter items within this entry/date
        const matchingItems = entry.items.filter(item => {
            const matchesType = activeFilter === 'all' || item.type.toLowerCase() === activeFilter;
            
            const rawText = stripHtml(item.body).toLowerCase();
            const matchesSearch = !searchQuery || 
                                  rawText.includes(searchQuery) || 
                                  item.type.toLowerCase().includes(searchQuery) ||
                                  entry.date.toLowerCase().includes(searchQuery);
            
            return matchesType && matchesSearch;
        });

        if (matchingItems.length > 0) {
            filteredCount += matchingItems.length;

            // Create date group element
            const dateGroupDiv = document.createElement('div');
            dateGroupDiv.className = 'date-group';

            const dateHeader = document.createElement('div');
            dateHeader.className = 'date-header';
            dateHeader.innerHTML = `
                <h2>${entry.date}</h2>
                <div class="date-line"></div>
            `;
            dateGroupDiv.appendChild(dateHeader);

            // Render each matching item as a card
            matchingItems.forEach(item => {
                const typeClass = item.type.toLowerCase();
                const cleanBody = item.body;
                
                const card = document.createElement('article');
                card.className = 'update-card';
                card.style.setProperty('--type-color', `var(--color-${typeClass}, var(--color-general))`);
                card.style.setProperty('--type-bg', `var(--color-${typeClass}-bg, var(--color-general-bg))`);

                card.innerHTML = `
                    <div class="card-top">
                        <span class="card-badge">${item.type}</span>
                        <div class="card-actions">
                            <button class="action-icon-btn copy-btn" title="Copy update content">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                </svg>
                            </button>
                            <button class="action-icon-btn share-btn" title="Tweet about this update">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <circle cx="18" cy="5" r="3"></circle>
                                    <circle cx="6" cy="12" r="3"></circle>
                                    <circle cx="18" cy="19" r="3"></circle>
                                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        ${cleanBody}
                    </div>
                    <div class="card-footer">
                        <button class="btn btn-primary btn-card-tweet">
                            Tweet this update
                        </button>
                    </div>
                `;

                // Wire up actions
                const textContent = stripHtml(item.body);
                
                // Copy action
                card.querySelector('.copy-btn').addEventListener('click', () => {
                    copyToClipboard(textContent);
                });

                // Open share/tweet modal on icon share and bottom button
                const openTweetHandler = () => {
                    openTweetModal({
                        date: entry.date,
                        link: entry.link,
                        type: item.type,
                        body: textContent
                    });
                };
                card.querySelector('.share-btn').addEventListener('click', openTweetHandler);
                card.querySelector('.btn-card-tweet').addEventListener('click', openTweetHandler);

                dateGroupDiv.appendChild(card);
            });

            releaseNotesFeed.appendChild(dateGroupDiv);
        }
    });

    // Update results summary meta
    if (filteredCount > 0) {
        resultsCountElem.textContent = `Showing ${filteredCount} update${filteredCount > 1 ? 's' : ''}`;
        emptyState.style.display = 'none';
        releaseNotesFeed.style.display = 'block';
    } else {
        resultsCountElem.textContent = '0 updates found';
        releaseNotesFeed.style.display = 'none';
        emptyState.style.display = 'flex';
    }
}

// Reset filters to default state
function resetFilters() {
    searchInput.value = '';
    searchQuery = '';
    
    document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
    document.getElementById('filter-all').classList.add('active');
    activeFilter = 'all';
    
    renderReleases();
}

// Open tweet composer modal with generated draft
function openTweetModal(update) {
    selectedUpdateForTweet = update;
    
    // Populate modal preview details
    modalUpdateBadge.textContent = update.type;
    modalUpdateBadge.className = `preview-badge ${update.type.toLowerCase()}`;
    modalUpdateDate.textContent = update.date;
    modalUpdateText.textContent = update.body.length > 200 ? update.body.substring(0, 197) + '...' : update.body;

    // Generate pre-populated X/Twitter post
    // Formulate a beautiful clean draft: max characters 280
    const cleanBodyText = update.body.replace(/\s+/g, ' ').trim();
    
    // We aim for approx 150 chars of body text, so with links and tags it fits inside 280
    let textSnippet = cleanBodyText;
    if (cleanBodyText.length > 150) {
        textSnippet = cleanBodyText.substring(0, 147) + '...';
    }

    const docLink = update.link || 'https://cloud.google.com/bigquery/docs/release-notes';
    const draftText = `📢 BigQuery Update (${update.date}):\n\n"${textSnippet}"\n\nRead details: ${docLink}\n#GoogleCloud #BigQuery`;
    
    tweetTextarea.value = draftText;
    updateCharCounter();
    
    // Show Modal with slide/fade animation
    tweetModal.style.display = 'flex';
    tweetTextarea.focus();
}

// Close tweet composer modal
function closeTweetModal() {
    tweetModal.style.display = 'none';
    selectedUpdateForTweet = null;
}

// Update character counter and bar UI
function updateCharCounter() {
    const textLength = tweetTextarea.value.length;
    charCounter.textContent = `${textLength} / 280`;

    // Calculate progress percentage
    const percent = Math.min((textLength / 280) * 100, 100);
    charProgress.style.width = `${percent}%`;

    // Apply color indications
    charProgress.className = 'char-progress-fill';
    if (textLength >= 270) {
        charProgress.classList.add('error');
        charCounter.style.color = 'var(--color-breaking)';
    } else if (textLength >= 240) {
        charProgress.classList.add('warning');
        charCounter.style.color = 'var(--color-issue)';
    } else {
        charCounter.style.color = 'var(--text-muted)';
    }

    // Disable button if text is empty or exceeds 280 limit
    modalTweetBtn.disabled = textLength === 0 || textLength > 280;
}

// Launch Twitter/X Web Intent Composer
function executeTweet() {
    if (!tweetTextarea.value.trim()) return;
    
    const tweetText = tweetTextarea.value.trim();
    const xIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    
    window.open(xIntentUrl, '_blank');
    closeTweetModal();
    showToast('Post sent to X draft!', 'success');
}

// Copy plain text content to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copied content to clipboard!', 'success');
    }).catch(err => {
        console.error('Clipboard copy error:', err);
        showToast('Failed to copy to clipboard.', 'error');
    });
}

// Helper to strip HTML tags from a text string
function stripHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || doc.body.innerText || '';
}

// Toast Notifications helper
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--color-feature)">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
        `;
    } else if (type === 'error') {
        iconSvg = `
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--color-breaking)">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
        `;
    } else {
        iconSvg = `
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--color-announcement)">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
        `;
    }

    toast.innerHTML = `
        ${iconSvg}
        <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    // Auto dismiss after 4 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s forwards';
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 4000);
}

// Initialize theme on page load
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        themeSun.style.display = 'inline-block';
        themeMoon.style.display = 'none';
    } else {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        themeSun.style.display = 'none';
        themeMoon.style.display = 'inline-block';
    }
}

// Toggle light/dark theme by overriding CSS variables
function toggleTheme() {
    const isLight = document.body.classList.contains('light-theme');
    if (isLight) {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        themeSun.style.display = 'none';
        themeMoon.style.display = 'inline-block';
        localStorage.setItem('theme', 'dark');
        showToast('Swapped to Dark Mode', 'success');
    } else {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        themeSun.style.display = 'inline-block';
        themeMoon.style.display = 'none';
        localStorage.setItem('theme', 'light');
        showToast('Swapped to Light Mode', 'success');
    }
}

// Gather filtered release notes and export to CSV
function exportToCSV() {
    const filteredData = [];
    
    allReleases.forEach(entry => {
        entry.items.forEach(item => {
            const matchesType = activeFilter === 'all' || item.type.toLowerCase() === activeFilter;
            const rawText = stripHtml(item.body).toLowerCase();
            const matchesSearch = !searchQuery || 
                                  rawText.includes(searchQuery) || 
                                  item.type.toLowerCase().includes(searchQuery) ||
                                  entry.date.toLowerCase().includes(searchQuery);
            
            if (matchesType && matchesSearch) {
                filteredData.push({
                    date: entry.date,
                    type: item.type,
                    description: stripHtml(item.body).replace(/\s+/g, ' ').trim(),
                    link: entry.link
                });
            }
        });
    });

    if (filteredData.length === 0) {
        showToast('No updates to export.', 'error');
        return;
    }

    // Build CSV content
    const headers = ['Date', 'Type', 'Description', 'Reference Link'];
    const csvRows = [headers.join(',')];

    filteredData.forEach(row => {
        const values = [
            `"${row.date.replace(/"/g, '""')}"`,
            `"${row.type.replace(/"/g, '""')}"`,
            `"${row.description.replace(/"/g, '""')}"`,
            `"${row.link.replace(/"/g, '""')}"`
        ];
        csvRows.push(values.join(','));
    });

    const csvString = csvRows.join('\n');
    
    // Create and trigger download
    try {
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `bigquery_releases_${activeFilter}_export.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(`Exported ${filteredData.length} items to CSV!`, 'success');
    } catch (error) {
        console.error('CSV export error:', error);
        showToast('Failed to export to CSV.', 'error');
    }
}
