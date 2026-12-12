// Resilient Antigravity 2.x + Web/Workbench Chat Composer Selector Registry
// Verified directly against live Antigravity 2.38+ DOM hierarchy.

export const COMPOSER_SELECTORS = Object.freeze({
  // Preferred dedicated visual card inside Antigravity composer
  primaryCard: [
    '.surface-composer-card',
  ],

  // Fallback outer composer containers (Workbench / Web / legacy Antigravity)
  container: [
    '.surface-composer-card',
    '#antigravity\\.agentSidePanelInputBox',
    '[data-testid="agent-input-box"]',
    '.agy-composer',
    '[data-testid="chat-composer"]',
    '[data-testid="composer-container"]',
    '[data-lgc-demo-composer]',
  ],

  // Outer wrapper shells around .surface-composer-card that carry borders/backgrounds to neutralize
  shellWrappers: [
    '#antigravity\\.agentSidePanelInputBox',
    '.surface-composer',
    '[data-testid="agent-input-box"]',
  ],

  // Editable text input inside composer (Antigravity uses role="combobox" contenteditable div)
  editor: [
    '[data-testid="composer-editor"]',
    '[role="combobox"][contenteditable="true"]',
    '.ProseMirror[contenteditable="true"]',
    'div[role="textbox"][contenteditable="true"]',
    '[contenteditable="true"]',
    'textarea',
  ],

  // Footer / toolbar inside composer holding attach, model picker, send/cancel button
  footer: [
    '.agy-composer-footer',
    '[data-testid="composer-footer"]',
    '[data-testid="agent-input-footer"]',
    '[data-testid="input-box-bottom-toolbar"]',
    'footer',
  ],

  // Send / Submit / Cancel primary action button inside composer
  sendButton: [
    '[data-testid="send-button"]',
    '[data-testid="submit-button"]',
    '[data-testid="composer-send-button"]',
    '[data-testid="input-cancel-button"]',
    'button[type="submit"]',
    'button[aria-label*="send" i]',
    'button[aria-label*="submit" i]',
    'button[aria-label*="发送"]',
    'button[aria-label*="取消"]',
    'button[title*="send" i]',
    'button[title*="发送"]',
  ],

  // Secondary capsule/icon controls inside composer footer (attach, context, model, permissions)
  attachButton: [
    '[data-testid="attach-button"]',
    '[data-testid="composer-attach-button"]',
    'button[aria-label*="上下文"]',
    'button[aria-label*="context" i]',
    'button[aria-label*="attach" i]',
    'button[aria-label*="upload" i]',
    'button[aria-label*="附件"]',
    'button[aria-label*="上传"]',
    '.agy-composer-footer > div:nth-child(1) > button[aria-haspopup="menu"]',
    '[data-testid="model-selector-trigger"]',
    '[data-testid="permissions-selector-trigger"]',
  ],

  // Scrollable conversation viewport behind the composer
  scrollViewport: [
    '[data-testid="autoscroll-viewport"]',
    '[data-ag-autoscroll="true"]',
    '.agy-scroll-viewport',
    '[data-testid="conversation-view"] [data-radix-scroll-area-viewport]',
    '[data-testid="conversation-view"] .overflow-y-auto',
    '[data-lgc-scroll-viewport]',
  ],

  // Parent chat column container
  chatColumn: [
    '[data-testid="conversation-view"]',
    '[data-cascade-id]',
    '[data-testid="main-content-body"]',
    '.agy-conversation',
    '[data-lgc-chat-column]',
    'main',
  ],

  // Excluded ancestor regions
  excludeAncestors: [
    '#agy-lgc-fcc-host',
    '[data-agy-lgc-studio-root]',
    '.monaco-editor',
    '[role="dialog"][data-agy-lgc-ignore]',
  ],
});

export const SIDEBAR_SELECTORS = Object.freeze({
  split: ['[data-testid="sidebar-split"]'],
  panel: [
    '[data-testid="sidebar-split"] .bg-sidebar',
    '[data-testid="sidebar-split"] > div:first-child',
    '[data-lgc-sidebar-panel]',
  ],
  navContainer: ['[data-testid="sidebar-navigation-items"]'],
  convList: ['[data-testid="conversation-list-sidebar"]'],
  rows: ['[data-testid="conversation-row-sidebar"]', '.agy-sidebar-row'],
  stickyHeaders: ['[data-sidebar-section-drop-id]'],
  iconButtons: [
    '[data-testid="sidebar-toggle"]',
    '[data-testid="sidebar-search-button"]',
    '[data-testid="sidebar-add-project-button"]',
    '[data-testid="customize-sidebar-button"]',
  ],
});

export function joinSelectors(list) {
  return Array.isArray(list) ? list.join(', ') : '';
}
