/**
 * Kloak Browser Extension — Side Panel Logic
 * Full unlock/login support, search, quick copy, and autofill.
 */

import { renderFavicon } from './favicon-service';
import { authenticateHardwareSecurityKey } from './webauthn-hardware-key';

let cachedSideItems: any[] = [];

const SIDE_NATIVE_HOST = 'app.kloak.native';
let cachedSideDaemonToken: string | null = null;

/**
 * The daemon requires a per-install shared-secret token on every direct RPC
 * call. The side panel can't read the token file itself, so it asks the
 * native messaging host (a trusted channel Chrome only launches for this
 * extension's own ID) for it once and caches it in chrome.storage.local.
 */
async function getSideDaemonToken(): Promise<string | null> {
  if (cachedSideDaemonToken) return cachedSideDaemonToken;
  try {
    const stored = await chrome.storage.local.get('kloakDaemonToken');
    if (stored && stored.kloakDaemonToken) {
      cachedSideDaemonToken = stored.kloakDaemonToken;
      return cachedSideDaemonToken;
    }
  } catch {}

  const token = await new Promise<string | null>((resolve) => {
    try {
      chrome.runtime.sendNativeMessage(
        SIDE_NATIVE_HOST,
        { jsonrpc: '2.0', id: Date.now(), method: 'daemon.getToken', params: {} },
        (response) => {
          if (chrome.runtime.lastError || !response || !response.result || !response.result.token) {
            resolve(null);
          } else {
            resolve(response.result.token);
          }
        }
      );
    } catch {
      resolve(null);
    }
  });

  if (token) {
    cachedSideDaemonToken = token;
    try {
      chrome.storage.local.set({ kloakDaemonToken: token });
    } catch {}
  }
  return token;
}

async function checkDirectStatus(): Promise<{ isUnlocked: boolean; items?: any[] } | null> {
  try {
    const token = await getSideDaemonToken();
    const res = await fetch('http://127.0.0.1:53152/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'vault.getItems',
        params: token ? { token } : {}
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.error) {
      if (data.error.message && data.error.message.includes('locked')) {
        return { isUnlocked: false };
      }
      return null;
    }
    if (Array.isArray(data.result)) {
      return { isUnlocked: true, items: data.result };
    }
    return null;
  } catch {
    return null;
  }
}

async function unlockVaultDirect(password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const token = await getSideDaemonToken();
    const res = await fetch('http://127.0.0.1:53152/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'vault.unlock',
        params: { masterPassword: password, ...(token ? { token } : {}) }
      })
    });
    if (!res.ok) {
      return { success: false, error: 'Could not connect to Kloak daemon' };
    }
    const data = await res.json();
    if (data.error) {
      return { success: false, error: data.error.message || 'Incorrect master password' };
    }
    if (data.result && (data.result.success || data.result.status?.isUnlocked)) {
      return { success: true };
    }
    return { success: false, error: 'Unlock failed' };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

async function lockVaultDirect(): Promise<boolean> {
  try {
    const token = await getSideDaemonToken();
    const res = await fetch('http://127.0.0.1:53152/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'vault.lock',
        params: token ? { token } : {}
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const unlockView = document.getElementById('side-unlock-view');
  const unlockedView = document.getElementById('side-unlocked-view');
  const unlockForm = document.getElementById('side-unlock-form') as HTMLFormElement;
  const pwdInput = document.getElementById('side-unlock-password') as HTMLInputElement;
  const togglePwdBtn = document.getElementById('btn-side-toggle-pwd');
  const eyeIcon = document.getElementById('side-eye-icon');
  const unlockError = document.getElementById('side-unlock-error');
  const submitBtn = document.getElementById('btn-side-submit-unlock') as HTMLButtonElement;
  const submitBtnText = document.getElementById('side-unlock-btn-text');
  const spinner = document.getElementById('side-unlock-spinner');
  const lockBtn = document.getElementById('btn-side-lock');
  const searchInput = document.getElementById('side-search') as HTMLInputElement;
  const container = document.getElementById('side-items');

  // Toggle password visibility
  togglePwdBtn?.addEventListener('click', () => {
    const isPassword = pwdInput.type === 'password';
    pwdInput.type = isPassword ? 'text' : 'password';
    if (eyeIcon) {
      eyeIcon.innerHTML = isPassword
        ? '<path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.44-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>'
        : '<path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>';
    }
  });

  const updateSideHwVisibility = () => {
    const sideHwDivider = document.getElementById('side-unlock-hw-divider');
    const sideHwBtn = document.getElementById('btn-side-unlock-hw');
    if (!sideHwDivider || !sideHwBtn) return;
    chrome.runtime.sendMessage({ type: 'GET_HARDWARE_KEY_CONFIG' }, (res) => {
      const isConfigured = !!(res && res.hardwareKey && res.hardwareKey.enabled);
      sideHwDivider.style.display = isConfigured ? 'flex' : 'none';
      sideHwBtn.style.display = isConfigured ? 'flex' : 'none';
    });
  };

  const showLocked = () => {
    if (unlockView) unlockView.style.display = 'flex';
    if (unlockedView) unlockedView.style.display = 'none';
    if (lockBtn) lockBtn.style.display = 'none';
    if (unlockError) unlockError.style.display = 'none';
    if (pwdInput) {
      pwdInput.value = '';
      setTimeout(() => pwdInput.focus(), 60);
    }
    updateSideHwVisibility();
  };

  const showUnlocked = (items: any[]) => {
    if (unlockView) unlockView.style.display = 'none';
    if (unlockedView) unlockedView.style.display = 'flex';
    if (lockBtn) lockBtn.style.display = 'flex';
    cachedSideItems = items;
    renderItems(items);
  };

  let sidepanelTransitionTimeout: any = null;

  const renderItems = (items: any[]) => {
    if (!container) return;

    if (sidepanelTransitionTimeout) {
      clearTimeout(sidepanelTransitionTimeout);
      sidepanelTransitionTimeout = null;
    }

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
          <span>No passwords found</span>
        </div>
      `;
      return;
    }

    // Phase 1: Pre-collapse departing items vertically (smooth accordion shrink & fade out) before final FLIP
    const existingCards = Array.from(container.querySelectorAll<HTMLElement>('.item-card[data-id]'));
    const newItemIds = new Set(items.map(i => i.id));
    const leavingCards = existingCards.filter(c => c.dataset.id && !newItemIds.has(c.dataset.id));

    if (leavingCards.length > 0 && existingCards.length > 0) {
      leavingCards.forEach(c => c.classList.add('animating-out'));
      sidepanelTransitionTimeout = setTimeout(() => {
        sidepanelTransitionTimeout = null;
        executeRenderItems(items);
      }, 190);
      return;
    }

    executeRenderItems(items);
  };

  const executeRenderItems = (items: any[]) => {
    if (!container) return;

    // 1. Record first positions for FLIP animation
    const firstPositions = new Map<string, DOMRect>();
    container.querySelectorAll<HTMLElement>('.item-card[data-id]').forEach(c => {
      const id = c.dataset.id;
      if (id) firstPositions.set(id, c.getBoundingClientRect());
    });

    container.innerHTML = '';

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
          <span>No passwords found</span>
        </div>
      `;
      return;
    }

    const newCards: HTMLElement[] = [];

    items.forEach((item: any) => {
      const card = document.createElement('div');
      card.className = 'item-card';
      card.dataset.id = item.id;

      card.innerHTML = `
        <div class="item-top">
          <div class="item-title-group">
            <div class="item-favicon-box"></div>
            <div style="overflow: hidden;">
              <div class="item-title">${item.title || 'Untitled'}</div>
              <div class="item-username">${item.username || 'No username'}</div>
            </div>
          </div>
        </div>
        <div class="item-actions">
          <button class="btn-card-action btn-fill" data-id="${item.id}" title="Autofill credentials">
            <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
            <span>Fill</span>
          </button>
          <button class="btn-card-action btn-copy-user" title="Copy username">
            <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            <span>User</span>
          </button>
          <button class="btn-card-action btn-copy-pwd" title="Copy password">
            <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            <span>Pass</span>
          </button>
        </div>
      `;

      const favBox = card.querySelector('.item-favicon-box') as HTMLElement;
      if (favBox) {
        renderFavicon(favBox, { item, size: 28 });
      }

      // Fill button action
      card.querySelector('.btn-fill')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
          chrome.tabs.sendMessage(tab.id, {
            type: 'INJECT_CREDENTIALS',
            username: item.username || '',
            password: item.password || ''
          });
        }
        const btn = card.querySelector('.btn-fill') as HTMLElement;
        if (btn) {
          const orig = btn.innerHTML;
          btn.innerHTML = '<span>Filled!</span>';
          setTimeout(() => { btn.innerHTML = orig; }, 1200);
        }
      });

      // Copy username action
      card.querySelector('.btn-copy-user')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (item.username) {
          await navigator.clipboard.writeText(item.username);
          const btn = card.querySelector('.btn-copy-user') as HTMLElement;
          if (btn) {
            const orig = btn.innerHTML;
            btn.innerHTML = '<span>Copied!</span>';
            setTimeout(() => { btn.innerHTML = orig; }, 1200);
          }
        }
      });

      // Copy password action
      card.querySelector('.btn-copy-pwd')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (item.password) {
          await navigator.clipboard.writeText(item.password);
          const btn = card.querySelector('.btn-copy-pwd') as HTMLElement;
          if (btn) {
            const orig = btn.innerHTML;
            btn.innerHTML = '<span>Copied!</span>';
            setTimeout(() => { btn.innerHTML = orig; }, 1200);
          }
        }
      });

      container.appendChild(card);
      newCards.push(card);
    });

    // 2. FLIP: Invert & Play
    if (firstPositions.size > 0) {
      newCards.forEach(c => {
        const id = c.dataset.id;
        if (!id) return;
        const first = firstPositions.get(id);
        if (first) {
          const last = c.getBoundingClientRect();
          const dy = first.top - last.top;
          if (dy !== 0) {
            c.style.transform = `translateY(${dy}px)`;
            c.style.transition = 'none';
          }
        } else {
          c.style.opacity = '0';
          c.style.transform = 'translateY(10px) scale(0.97)';
          c.style.transition = 'none';
        }
      });

      void container.offsetHeight;

      requestAnimationFrame(() => {
        newCards.forEach(c => {
          c.style.transition = 'transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease, background 0.15s, border-color 0.15s';
          c.style.transform = '';
          c.style.opacity = '';
        });
      });
    }
  };

  const loadVault = async () => {
    // 1. Direct connection
    const direct = await checkDirectStatus();
    if (direct) {
      if (direct.isUnlocked) {
        showUnlocked(direct.items || []);
        return;
      } else {
        showLocked();
        return;
      }
    }

    // 2. Background worker fallback
    chrome.runtime.sendMessage({ type: 'SEARCH_VAULT', query: '' }, (res) => {
      if (res && res.isUnlocked) {
        showUnlocked(res.items || []);
      } else {
        showLocked();
      }
    });
  };

  // Submit unlock
  unlockForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = pwdInput?.value || '';
    if (!password) {
      if (unlockError) {
        unlockError.textContent = 'Please enter your master password.';
        unlockError.style.display = 'block';
      }
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (submitBtnText) submitBtnText.textContent = 'Unlocking...';
    if (spinner) spinner.style.display = 'inline-block';
    if (unlockError) unlockError.style.display = 'none';

    try {
      let success = false;
      let errMsg = '';

      // Direct HTTP RPC first
      const directRes = await unlockVaultDirect(password);
      if (directRes.success) {
        success = true;
      } else {
        errMsg = directRes.error || '';
        // Background fallback
        const bgRes: any = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: 'UNLOCK_VAULT', password }, (response) => {
            resolve(response);
          });
        });
        if (bgRes && bgRes.success) {
          success = true;
        } else if (bgRes && bgRes.error) {
          errMsg = bgRes.error;
        }
      }

      if (success) {
        if (pwdInput) pwdInput.value = '';
        await loadVault();
      } else {
        if (unlockError) {
          unlockError.textContent = errMsg || 'Incorrect master password. Please try again.';
          unlockError.style.display = 'block';
        }
        if (pwdInput) {
          pwdInput.select();
          pwdInput.focus();
        }
      }
    } catch (err: any) {
      if (unlockError) {
        unlockError.textContent = err.message || 'Unlock failed. Ensure Kloak is running.';
        unlockError.style.display = 'block';
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitBtnText) submitBtnText.textContent = 'Unlock Vault';
      if (spinner) spinner.style.display = 'none';
    }
  });

  // Touch ID Unlock
  const sideTouchIdBtn = document.getElementById('btn-side-unlock-touch-id');
  const sideTouchIdText = document.getElementById('side-touch-id-text');
  sideTouchIdBtn?.addEventListener('click', async () => {
    if (unlockError) unlockError.style.display = 'none';
    if (sideTouchIdText) sideTouchIdText.textContent = 'Touch ID Sensor...';

    try {
      const unlockRes: any = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'UNLOCK_WITH_TOUCH_ID' }, resolve);
      });

      if (unlockRes && unlockRes.success) {
        if (pwdInput) pwdInput.value = '';
        await loadVault();
      } else {
        if (unlockError) {
          unlockError.textContent = unlockRes?.error || 'Touch ID verification failed or was cancelled.';
          unlockError.style.display = 'block';
        }
      }
    } catch (err: any) {
      if (unlockError) {
        unlockError.textContent = err.message || 'Touch ID authentication cancelled.';
        unlockError.style.display = 'block';
      }
    } finally {
      if (sideTouchIdText) sideTouchIdText.textContent = 'Unlock with Touch ID';
    }
  });

  // Hardware Key Unlock
  const sideHwBtn = document.getElementById('btn-side-unlock-hw');
  const sideHwText = document.getElementById('side-hw-text');
  sideHwBtn?.addEventListener('click', async () => {
    if (unlockError) unlockError.style.display = 'none';
    if (sideHwText) sideHwText.textContent = 'Touch Security Key...';

    try {
      const configRes: any = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'GET_HARDWARE_KEY_CONFIG' }, resolve);
      });

      const hwConfig = configRes?.hardwareKey;
      const credIds = hwConfig?.credentials?.map((c: any) => c.id);
      const saltHex = hwConfig?.salt || 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';

      const { hardwareSecret } = await authenticateHardwareSecurityKey({
        credentialIds: credIds,
        saltHex
      });

      const unlockRes: any = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          type: 'UNLOCK_VAULT_WITH_HARDWARE_KEY',
          hardwareSecret
        }, resolve);
      });

      if (unlockRes && unlockRes.success) {
        if (pwdInput) pwdInput.value = '';
        await loadVault();
      } else {
        if (unlockError) {
          unlockError.textContent = unlockRes?.error || 'Hardware key verification failed.';
          unlockError.style.display = 'block';
        }
      }
    } catch (err: any) {
      if (unlockError) {
        unlockError.textContent = err.message || 'Hardware key authentication cancelled.';
        unlockError.style.display = 'block';
      }
    } finally {
      if (sideHwText) sideHwText.textContent = 'Unlock with Hardware Key';
    }
  });

  // Lock button
  lockBtn?.addEventListener('click', async () => {
    await lockVaultDirect();
    chrome.runtime.sendMessage({ type: 'LOCK_VAULT' }).catch(() => null);
    cachedSideItems = [];
    showLocked();
  });

  // Real-time synchronization: listen for vault lock/unlock events broadcast by background worker
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'VAULT_STATE_CHANGED') {
      if (!message.isUnlocked) {
        cachedSideItems = [];
        showLocked();
      } else {
        loadVault();
      }
    }
  });

  // Search filter
  searchInput?.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    if (!q) {
      renderItems(cachedSideItems);
      return;
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const filtered = cachedSideItems.filter(item => {
      const title = (item.title || '').toLowerCase();
      const username = (item.username || '').toLowerCase();
      const urls = (item.urls || []).map((u: string) => u.toLowerCase());
      return terms.every(term =>
        title.includes(term) ||
        username.includes(term) ||
        urls.some(u => u.includes(term))
      );
    });
    renderItems(filtered);
  });

  // Initial load
  loadVault();
});
