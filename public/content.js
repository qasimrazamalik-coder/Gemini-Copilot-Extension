// This script runs on the webpage to extract content
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getPageContent") {
    // Basic text extraction
    const content = document.body.innerText;
    // Potentially truncate if it's too long for a basic context window
    const truncatedContent = content.substring(0, 10000); 
    sendResponse({ content: truncatedContent, title: document.title, url: window.location.href });
  }
  return true;
});
