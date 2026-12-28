const titleEl = document.getElementById('options-title');
const taglineEl = document.getElementById('options-tagline');

if (titleEl) {
  titleEl.textContent = chrome.i18n.getMessage('extName') || 'SP Noctra';
}
if (taglineEl) {
  taglineEl.textContent =
    chrome.i18n.getMessage('extTagline') || 'Every website, beautifully dark.';
}
document.title = chrome.i18n.getMessage('optionsTitle') || 'SP Noctra — Settings';

export {};
