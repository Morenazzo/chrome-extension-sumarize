// Create and inject the floating button
function createFloatingButton() {
  const button = document.createElement('button');
  button.className = 'explainx-button';
  button.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  `;
  document.body.appendChild(button);
  return button;
}

// Create and inject the dialog
function createDialog() {
  const dialog = document.createElement('div');
  dialog.className = 'explainx-dialog';
  dialog.innerHTML = `
    <div class="explainx-dialog-header">
      <h2 class="explainx-dialog-title">Website Summary</h2>
      <button class="explainx-dialog-close">×</button>
    </div>
    <div class="explainx-dialog-content">
      <div class="explainx-loading" style="display: none;">
        <div class="explainx-spinner"></div>
        <p>Generating summary...</p>
      </div>
      <div class="explainx-summary"></div>
    </div>
  `;
  
  const overlay = document.createElement('div');
  overlay.className = 'explainx-overlay';
  
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  
  return { dialog, overlay };
}

// Get page content
function getPageContent() {
  // Get main content, prioritizing article content
  const article = document.querySelector('article');
  if (article) {
    return article.innerText;
  }

  // Fallback to main content
  const main = document.querySelector('main');
  if (main) {
    return main.innerText;
  }

  // Final fallback to body content, excluding scripts and styles
  const bodyText = Array.from(document.body.getElementsByTagName('*'))
    .filter(element => {
      const tag = element.tagName.toLowerCase();
      return !['script', 'style', 'nav', 'header', 'footer'].includes(tag);
    })
    .map(element => element.innerText)
    .join('\\n');

  return bodyText;
}

// Initialize the extension
function init() {
  const button = createFloatingButton();
  const { dialog, overlay } = createDialog();
  const dialogContent = dialog.querySelector('.explainx-dialog-content');
  const closeButton = dialog.querySelector('.explainx-dialog-close');
  const discardButton = dialog.querySelector('#explainx-discard');
  const regenerateButton = dialog.querySelector('#explainx-regenerate');
  const saveButton = dialog.querySelector('#explainx-save');

  async function generateSummary(content) {
    const loading = dialog.querySelector('.explainx-loading');
    const summary = dialog.querySelector('.explainx-summary');
    
    loading.style.display = 'flex';
    summary.style.display = 'none';
    summary.className = 'explainx-summary'; // Reset any error styling

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'generateSummary',
        content: content
      });

      if (response.error) {
        throw new Error(response.error);
      }

      loading.style.display = 'none';
      summary.style.display = 'block';
      summary.textContent = response.summary;
    } catch (error) {
      loading.style.display = 'none';
      summary.style.display = 'block';
      summary.className = 'explainx-summary error';
      summary.innerHTML = `
        <div class="error-message">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>${error.message || 'Error generating summary. Please try again.'}</span>
        </div>
        <button class="explainx-retry-button">Try Again</button>
      `;

      const retryButton = summary.querySelector('.explainx-retry-button');
      if (retryButton) {
        retryButton.addEventListener('click', () => {
          generateSummary(content);
        });
      }
      
      console.error('Error:', error);
    }
  }

  function showDialog() {
    dialog.classList.add('active');
    overlay.classList.add('active');
    const content = getPageContent();
    generateSummary(content);
  }

  function hideDialog() {
    dialog.classList.remove('active');
    overlay.classList.remove('active');
  }

  // Event listeners
  button.addEventListener('click', showDialog);
  closeButton.addEventListener('click', hideDialog);
  overlay.addEventListener('click', hideDialog);
  discardButton.addEventListener('click', hideDialog);
  
  regenerateButton.addEventListener('click', () => {
    // To be implemented with AI
    alert('Regenerate feature coming soon!');
  });
  
  saveButton.addEventListener('click', () => {
    // Save to storage
    const summary = dialogContent.textContent;
    chrome.storage.local.set({
      [window.location.href]: {
        url: window.location.href,
        title: document.title,
        summary: summary,
        date: new Date().toISOString()
      }
    }, () => {
      alert('Summary saved!');
      hideDialog();
    });
  });
}

// Start the extension
init();