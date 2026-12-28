const titleEl = document.getElementById('brand-title');
const taglineEl = document.getElementById('brand-tagline');

if (titleEl) {
  titleEl.textContent = chrome.i18n.getMessage('extName') || 'SP Noctra';
}
if (taglineEl) {
  taglineEl.textContent =
    chrome.i18n.getMessage('extTagline') || 'Every website, beautifully dark.';
}
document.title = chrome.i18n.getMessage('popupTitle') || 'SP Noctra';

export {};
