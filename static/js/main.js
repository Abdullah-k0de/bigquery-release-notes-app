// State management
let releasesData = [];
let currentCategory = 'all';
let searchQuery = '';
let selectedUpdateText = '';
let selectedUpdateDate = '';
let selectedUpdateCategory = '';

// DOM Elements
const notesTimeline = document.getElementById('notes-timeline');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const searchInput = document.getElementById('search-input');
const categoryFilters = document.getElementById('category-filters');
const retryBtn = document.getElementById('retry-btn');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCount = document.getElementById('char-count');
const tweetPreviewText = document.getElementById('tweet-preview-text');
const closeModalBtn = document.getElementById('close-modal');
const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
const publishTweetBtn = document.getElementById('publish-tweet-btn');

// Toast Container
const toastContainer = document.getElementById('toast-container');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Event Listeners setup
function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', () => {
        fetchReleases(true); // Force refresh
    });

    // Retry button on error
    retryBtn.addEventListener('click', () => {
        fetchReleases(true);
    });

    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        filterAndRenderReleases();
    });

    // Category filters
    categoryFilters.addEventListener('click', (e) => {
        const filterTag = e.target.closest('.filter-tag');
        if (!filterTag) return;

        // Update active class
        document.querySelectorAll('.filter-tag').forEach(tag => tag.classList.remove('active'));
        filterTag.classList.add('active');

        currentCategory = filterTag.dataset.category;
        filterAndRenderReleases();
    });

    // Modal listeners
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    // Close modal if clicked outside
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Character counter and preview sync
    tweetTextarea.addEventListener('input', (e) => {
        updateTweetLengthUI(e.target.value);
    });

    // Publish tweet
    publishTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (text.length > 280) {
            showToast('Tweet exceeds 280 characters!', 'error');
            return;
        }
        if (text.length === 0) {
            showToast('Tweet cannot be empty!', 'error');
            return;
        }
        
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
        showToast('Redirected to Twitter/X!', 'success');
    });
}

// Fetch Release Notes
async function fetchReleases(force = false) {
    showLoading(true);
    showError(false);
    
    try {
        const url = force ? '/api/releases?force=true' : '/api/releases';
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const json = await response.json();
        
        if (json.status === 'error') {
            throw new Error(json.message);
        }
        
        releasesData = json.data;
        filterAndRenderReleases();
        
        if (force) {
            showToast('Release notes successfully updated!', 'success');
        }
    } catch (err) {
        console.error('Fetch error:', err);
        errorMessage.textContent = err.message || 'Could not connect to the server.';
        showError(true);
        showToast('Failed to load releases', 'error');
    } finally {
        showLoading(false);
    }
}

// Filter and Render logic
function filterAndRenderReleases() {
    notesTimeline.innerHTML = '';
    let totalVisible = 0;
    
    releasesData.forEach(day => {
        // Filter sub-items of the day
        const filteredItems = day.items.filter(item => {
            const matchesCategory = currentCategory === 'all' || item.category === currentCategory;
            const matchesSearch = searchQuery === '' || 
                                  item.text.toLowerCase().includes(searchQuery) ||
                                  item.category.toLowerCase().includes(searchQuery);
            return matchesCategory && matchesSearch;
        });
        
        if (filteredItems.length > 0) {
            totalVisible += filteredItems.length;
            
            // Create day block
            const dayBlock = document.createElement('div');
            dayBlock.className = 'day-block';
            
            // Day Header
            const dayHeader = document.createElement('div');
            dayHeader.className = 'day-header';
            
            const dateTitle = document.createElement('h2');
            dateTitle.className = 'day-date';
            dateTitle.textContent = day.date;
            
            const dayLine = document.createElement('div');
            dayLine.className = 'day-line';
            
            dayHeader.appendChild(dateTitle);
            
            if (day.link) {
                const dayLink = document.createElement('a');
                dayLink.className = 'day-link';
                dayLink.href = day.link;
                dayLink.target = '_blank';
                dayLink.rel = 'noopener noreferrer';
                dayLink.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i> Open';
                dayHeader.appendChild(dayLink);
            }
            
            dayHeader.appendChild(dayLine);
            dayBlock.appendChild(dayHeader);
            
            // Render each card inside the day block
            filteredItems.forEach(item => {
                const card = document.createElement('div');
                card.className = `note-card category-${item.category.toLowerCase()}`;
                
                // Card Header
                const cardHeader = document.createElement('div');
                cardHeader.className = 'card-header';
                
                const badge = document.createElement('span');
                badge.className = `badge badge-${item.category.toLowerCase() || 'default'}`;
                badge.textContent = item.category;
                
                const cardActions = document.createElement('div');
                cardActions.className = 'card-actions';
                
                // Copy Action Button
                const copyBtn = document.createElement('button');
                copyBtn.className = 'action-btn share-copy';
                copyBtn.title = 'Copy text';
                copyBtn.ariaLabel = 'Copy update text';
                copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
                copyBtn.addEventListener('click', () => {
                    copyToClipboard(item.text);
                });
                
                // Tweet Action Button
                const tweetBtn = document.createElement('button');
                tweetBtn.className = 'action-btn share-tweet';
                tweetBtn.title = 'Tweet this update';
                tweetBtn.ariaLabel = 'Tweet this update';
                tweetBtn.innerHTML = '<i class="fa-brands fa-x-twitter"></i>';
                tweetBtn.addEventListener('click', () => {
                    openTweetModal(item.text, day.date, item.category);
                });
                
                cardActions.appendChild(copyBtn);
                cardActions.appendChild(tweetBtn);
                
                cardHeader.appendChild(badge);
                cardHeader.appendChild(cardActions);
                
                // Card Body
                const cardBody = document.createElement('div');
                cardBody.className = 'card-body';
                cardBody.innerHTML = item.html;
                
                card.appendChild(cardHeader);
                card.appendChild(cardBody);
                dayBlock.appendChild(card);
            });
            
            notesTimeline.appendChild(dayBlock);
        }
    });
    
    // Show/hide empty state
    if (totalVisible === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

// UI State Toggles
function showLoading(isLoading) {
    if (isLoading) {
        loadingState.classList.remove('hidden');
        refreshIcon.classList.add('spin-animation');
        refreshBtn.disabled = true;
    } else {
        loadingState.classList.add('hidden');
        refreshIcon.classList.remove('spin-animation');
        refreshBtn.disabled = false;
    }
}

function showError(isError) {
    if (isError) {
        errorState.classList.remove('hidden');
        notesTimeline.classList.add('hidden');
    } else {
        errorState.classList.add('hidden');
        notesTimeline.classList.remove('hidden');
    }
}

// Tweet Modal logic
function openTweetModal(text, date, category) {
    selectedUpdateText = text;
    selectedUpdateDate = date;
    selectedUpdateCategory = category;

    // Create a beautiful default tweet text
    // Format: BQ Update ([Date] - [Category]): [Text] #BigQuery #GCP
    const header = `BigQuery Update (${date}):\n`;
    const footer = `\n\n#BigQuery #GCP`;
    
    // Calculate max length for body
    const reservedLength = header.length + footer.length;
    const maxBodyLength = 280 - reservedLength;
    
    let bodyText = text;
    if (bodyText.length > maxBodyLength) {
        bodyText = bodyText.substring(0, maxBodyLength - 3) + '...';
    }
    
    const defaultTweet = `${header}${bodyText}${footer}`;
    
    tweetTextarea.value = defaultTweet;
    updateTweetLengthUI(defaultTweet);
    
    tweetModal.classList.add('active');
    tweetModal.setAttribute('aria-hidden', 'false');
    tweetTextarea.focus();
}

function closeTweetModal() {
    tweetModal.classList.remove('active');
    tweetModal.setAttribute('aria-hidden', 'true');
}

function updateTweetLengthUI(text) {
    const len = text.length;
    charCount.textContent = len;
    tweetPreviewText.textContent = text;
    
    // Color indicators for limits
    charCount.classList.remove('warning', 'error');
    publishTweetBtn.disabled = false;
    
    if (len > 280) {
        charCount.classList.add('error');
        publishTweetBtn.disabled = true;
    } else if (len > 250) {
        charCount.classList.add('warning');
    }
}

// Utilities: Copy to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Text copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Failed to copy:', err);
        showToast('Failed to copy text', 'error');
    });
}

// Utilities: Show Toast Message
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '<i class="fa-solid fa-circle-check"></i>';
    if (type === 'error') {
        icon = '<i class="fa-solid fa-circle-xmark"></i>';
    }
    
    toast.innerHTML = `${icon} <span>${message}</span>`;
    toastContainer.appendChild(toast);
    
    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
