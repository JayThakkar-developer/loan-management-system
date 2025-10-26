/* Unified client script.
   Auth: localStorage.userEmail (string)
   Works with server endpoints:
   - POST /api/register {name,email,password}
   - POST /api/login {email,password} -> returns {message,user}
   - POST /api/apply-loan {email,amount,type,tenure}
   - GET  /api/status/:email
*/

/* --- helper utilities --- */
const api = path => path;
const qs = s => document.querySelector(s);
const qsa = s => document.querySelectorAll(s);
const setUserUI = (name, email) => {
  const elName = qs('#userName');
  const elEmail = qs('#userEmail');
  if (elName) elName.innerText = name || 'User';
  if (elEmail) elEmail.innerText = email || '';
  // show logout in nav when on protected pages
  qsa('#logoutBtn').forEach(b => b.classList.remove('hidden'));
};

/* --- protect pages: apply.html and status.html --- */
(function protect() {
  const path = window.location.pathname;
  if (path.endsWith('/apply.html') || path.endsWith('/status.html')) {
    const email = localStorage.getItem('userEmail');
    const name = localStorage.getItem('userName');
    if (!email) {
      window.location.href = 'register.html';
      return;
    }
    // set UI
    setUserUI(name, email);
  } else {
    // not protected page: if user logged in, reveal logout where appropriate
    const email = localStorage.getItem('userEmail');
    if (email) setUserUI(localStorage.getItem('userName'), email);
  }
})();

/* --- Logout (visible only when logged in) --- */
qsa('#logoutBtn').forEach(btn => {
  if (!btn) return;
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    window.location.href = 'register.html';
  });
});

/* --- Register --- */
const regForm = qs('#registerForm');
if (regForm) {
  regForm.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(regForm));
    try {
      const res = await fetch(api('/api/register'), {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(data)
      });
      const json = await res.json();
      qs('#responseMsg').innerText = json.message || 'Registered';
      qs('#responseMsg').style.color = res.ok ? 'green' : 'crimson';
      if (res.ok) {
        // optional: auto-fill login fields
        setTimeout(() => window.scrollTo({top: document.body.scrollHeight, behavior:'smooth'}), 250);
      }
    } catch (err) {
      qs('#responseMsg').innerText = 'Network error';
      qs('#responseMsg').style.color = 'crimson';
    }
  });
}

/* --- Login --- */
const loginForm = qs('#loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(loginForm));
    try {
      const res = await fetch(api('/api/login'), {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(data)
      });
      const json = await res.json();
      qs('#responseMsg').innerText = json.message || '';
      qs('#responseMsg').style.color = res.ok ? 'green' : 'crimson';
      if (res.ok && json.user) {
        localStorage.setItem('userEmail', data.email);
        localStorage.setItem('userName', json.user.name || '');
        window.location.href = 'apply.html';
      }
    } catch (err) {
      qs('#responseMsg').innerText = 'Network error';
      qs('#responseMsg').style.color = 'crimson';
    }
  });
}

/* --- Apply Loan --- */
const loanForm = qs('#loanForm');
if (loanForm) {
  loanForm.addEventListener('submit', async e => {
    e.preventDefault();
    const email = localStorage.getItem('userEmail');
    if (!email) { window.location.href = 'register.html'; return; }
    const data = Object.fromEntries(new FormData(loanForm));
    data.email = email;
    try {
      const res = await fetch(api('/api/apply-loan'), {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(data)
      });
      const json = await res.json();
      const msgEl = qs('#loanMsg');
      msgEl.innerText = json.message || 'Submitted';
      msgEl.style.color = res.ok ? 'green' : 'crimson';
    } catch (err) {
      qs('#loanMsg').innerText = 'Network error';
      qs('#loanMsg').style.color = 'crimson';
    }
  });
}

/* --- Status --- */
if (window.location.pathname.endsWith('/status.html')) {
  const refresh = async () => {
    const email = localStorage.getItem('userEmail');
    const pill = qs('#statusPill');
    const text = qs('#statusText');
    if (!email) { window.location.href = 'register.html'; return; }
    pill.innerText = 'Checking...';
    text.innerText = 'Fetching latest status from server.';
    try {
      const res = await fetch(api(`/api/status/${encodeURIComponent(email)}`));
      const json = await res.json();
      if (res.ok && json.status) {
        pill.innerText = json.status;
        text.innerText = json.message ? json.message : `Your application is currently "${json.status}".`;
        // style pill by status
        pill.style.background = json.status.toLowerCase().includes('approved') ? 'linear-gradient(90deg,#a7df6c,#7cc24f)' :
                               json.status.toLowerCase().includes('deny') || json.status.toLowerCase().includes('rejected') ? 'linear-gradient(90deg,#f6a6a6,#ef5757)' :
                               'linear-gradient(90deg,var(--gold), #f0c97a)';
      } else {
        pill.innerText = 'No application';
        text.innerText = json.message || 'You have not applied for a loan yet.';
        pill.style.background = 'linear-gradient(90deg,var(--gold), #f0c97a)';
      }
    } catch (err) {
      pill.innerText = 'Error';
      text.innerText = 'Unable to fetch status.';
      pill.style.background = 'linear-gradient(90deg,#f6a6a6,#ef5757)';
    }
  };

  qs('#refreshBtn')?.addEventListener('click', (e) => { e.preventDefault(); refresh(); });
  // initial fetch
  refresh();
}
