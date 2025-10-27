document.addEventListener('DOMContentLoaded', function() {
  const summariesContainer = document.getElementById('summaries');
  const emptyState = document.getElementById('empty-state');
  const settingsButton = document.getElementById('settingsButton');
  const settingsPanel = document.getElementById('settingsPanel');
  const apiKeyInput = document.getElementById('apiKey');
  const modelSelect = document.getElementById('model');
  const saveSettingsButton = document.getElementById('saveSettings');
  const toggleApiKeyButton = document.getElementById('toggleApiKey');
  const settingsStatus = document.getElementById('settingsStatus');

  // Load saved settings
  chrome.storage.local.get(['openaiApiKey', 'model'], function(result) {
    if (result.openaiApiKey) {
      apiKeyInput.value = result.openaiApiKey;
      // Hide settings panel if API key is already configured
      settingsPanel.style.display = 'none';
    } else {
      // Show settings panel if no API key is configured
      settingsPanel.style.display = 'block';
    }
    
    if (result.model) {
      modelSelect.value = result.model;
    } else {
      // Set default model to gpt-4o-mini
      modelSelect.value = 'gpt-4o-mini';
    }
  });

  // Toggle API key visibility
  toggleApiKeyButton.addEventListener('click', () => {
    const type = apiKeyInput.type;
    apiKeyInput.type = type === 'password' ? 'text' : 'password';
    const svg = toggleApiKeyButton.querySelector('svg');
    if (type === 'password') {
      svg.innerHTML = `
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
      `;
    } else {
      svg.innerHTML = `
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      `;
    }
  });

  // Toggle settings panel
  settingsButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const isVisible = settingsPanel.style.display === 'block';
    settingsPanel.style.display = isVisible ? 'none' : 'block';
  });

  // Save settings
  saveSettingsButton.addEventListener('click', () => {
    const apiKey = apiKeyInput.value.trim();
    const model = modelSelect.value;

    if (!apiKey) {
      showStatus('API key is required', 'error');
      return;
    }

    chrome.storage.local.set({
      openaiApiKey: apiKey,
      model: model
    }, () => {
      showStatus('Settings saved successfully!', 'success');
      setTimeout(() => {
        settingsPanel.style.display = 'none';
        settingsStatus.style.display = 'none';
      }, 2000);
    });
  });

  function showStatus(message, type) {
    settingsStatus.textContent = message;
    settingsStatus.className = `settings-status ${type}`;
    settingsStatus.style.display = 'block';
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function createSummaryCard(data) {
    const card = document.createElement('div');
    card.className = 'summary-card';
    card.innerHTML = `
      <h3 class="summary-title">${data.title}</h3>
      <p class="summary-content">${data.summary}</p>
      <div class="summary-meta">
        <span>${formatDate(data.date)}</span>
        <div class="summary-actions">
          <button class="summary-button view">View</button>
          <button class="summary-button delete">Delete</button>
        </div>
      </div>
    `;

    // Add event listeners
    card.querySelector('.view').addEventListener('click', () => {
      chrome.tabs.create({ url: data.url });
    });

    card.querySelector('.delete').addEventListener('click', () => {
      chrome.storage.local.remove(data.url, () => {
        card.remove();
        checkEmpty();
      });
    });

    return card;
  }

  function checkEmpty() {
    chrome.storage.local.get(null, (items) => {
      const summaries = Object.entries(items).filter(([key, value]) => 
        key !== 'openaiApiKey' && key !== 'model' && value.summary
      );
      const hasItems = summaries.length > 0;
      emptyState.style.display = hasItems ? 'none' : 'flex';
    });
  }

  // Load saved summaries
  chrome.storage.local.get(null, (items) => {
    const summaries = Object.entries(items).filter(([key, value]) => 
      key !== 'openaiApiKey' && key !== 'model' && value.summary
    );
    
    if (summaries.length > 0) {
      emptyState.style.display = 'none';
      summaries.forEach(([_, item]) => {
        summariesContainer.appendChild(createSummaryCard(item));
      });
    }
  });
});