// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateSummary') {
    handleSummaryGeneration(request.content)
      .then(sendResponse)
      .catch(error => sendResponse({ error: error.message }));
    return true; // Will respond asynchronously
  }
});

async function handleSummaryGeneration(content) {
  // Get the API key and model from storage
  const result = await chrome.storage.local.get(['openaiApiKey', 'model']);
  const apiKey = result.openaiApiKey;
  const model = result.model || 'gpt-4o-mini'; // Default to gpt-4o-mini if not set

  if (!apiKey) {
    throw new Error('OpenAI API key not configured. Please add your API key in the extension settings.');
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that creates concise summaries of web content. Focus on the main points and key takeaways. Keep the summary clear and well-structured."
          },
          {
            role: "user",
            content: `Please provide a concise summary of the following web content. Focus on the key points and main ideas:\n\n${content}`
          }
        ],
        max_tokens: 500,
        temperature: 0.7,
        top_p: 1,
        frequency_penalty: 0,
        presence_penalty: 0
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenAI API Error:', errorData);
      throw new Error(errorData.error?.message || 'Failed to generate summary');
    }

    const data = await response.json();
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response from OpenAI API');
    }

    return {
      summary: data.choices[0].message.content.trim()
    };
  } catch (error) {
    console.error('Error generating summary:', error);
    if (error.message.includes('API key')) {
      throw new Error('Invalid API key. Please check your OpenAI API key in the settings.');
    } else if (error.message.includes('exceeded your current quota')) {
      throw new Error('API quota exceeded. Please check your OpenAI account.');
    } else {
      throw new Error('Failed to generate summary. Please try again later.');
    }
  }
}