/* SILUNGWE INTELLIGENCE - Auth UI interactions */
(function(){
  const root = document.documentElement;
  const card = document.querySelector('.card');
  const toastsContainer = createToastsContainer();

  // Tabs / view switching
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  const formsWrapper = document.querySelector('.forms-wrapper');
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  // Prefer login as default
  setActiveTab('login');

  tabLogin?.addEventListener('click', () => setActiveTab('login'));
  tabSignup?.addEventListener('click', () => setActiveTab('signup'));

  function setActiveTab(view){
    const isSignup = view === 'signup';
    card?.classList.toggle('sign-up-active', isSignup);
    tabLogin?.setAttribute('aria-selected', String(!isSignup));
    tabSignup?.setAttribute('aria-selected', String(isSignup));
    // focus first input of active form
    const firstInput = (isSignup ? signupForm : loginForm)?.querySelector('input');
    setTimeout(()=> firstInput?.focus(), 60);
  }

  // Tilt effect (only on pointer devices)
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hoverCapable && !prefersReducedMotion && card) {
    const maxRotate = 6; // degrees
    const damp = 28;
    const onMove = (e) => {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / damp;
      const dy = (e.clientY - cy) / damp;
      card.style.transform = `rotateY(${dx}deg) rotateX(${-dy}deg)`;
    };
    const reset = () => { card.style.transform = 'rotateY(0) rotateX(0)'; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseleave', reset);
  }

  // Password visibility toggles
  document.querySelectorAll('[data-password-toggle]')?.forEach((btn) => {
    btn.addEventListener('click', () => togglePassword(btn));
  });

  function togglePassword(button){
    const inputId = button.getAttribute('data-password-toggle');
    const input = document.getElementById(inputId);
    if(!input) return;
    const isNowText = input.getAttribute('type') === 'password';
    input.setAttribute('type', isNowText ? 'text' : 'password');
    button.setAttribute('aria-pressed', String(isNowText));
    const icon = button.querySelector('svg');
    if(icon){ icon.innerHTML = isNowText ? eyeOffPath : eyePath; }
  }

  const eyePath = '<use href="#icon-eye" />';
  const eyeOffPath = '<use href="#icon-eye-off" />';

  // Password strength meter (signup only)
  const signupPassword = document.getElementById('signup_password');
  const strengthBars = document.querySelectorAll('#password-strength .bar');
  const strengthLabel = document.getElementById('strength-label');

  signupPassword?.addEventListener('input', (e) => {
    const value = e.target.value || '';
    const score = calculatePasswordStrength(value);
    updateStrengthUI(score);
  });

  function updateStrengthUI(score){
    strengthBars.forEach((bar, idx) => {
      const active = idx < score.score;
      bar.classList.toggle('active', active);
      bar.classList.remove('level-1','level-2','level-3','level-4');
      if(active) bar.classList.add(`level-${score.score}`);
    });
    if(strengthLabel){ strengthLabel.textContent = score.label; }
  }

  function calculatePasswordStrength(password){
    let score = 0;
    if(password.length >= 8) score++;
    if(/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if(/\d/.test(password)) score++;
    if(/[^A-Za-z0-9]/.test(password)) score++;
    if(password.length >= 14 && score >= 3) score = 4;
    const label = ['Too weak','Weak','Fair','Good','Strong'][score] || 'Too weak';
    return { score, label };
  }

  // Client-side validation helpers
  function setFieldError(input, message){
    const field = input.closest('.field');
    const error = field?.querySelector('.error-text');
    if(error){ error.textContent = message || ''; }
    if(message){
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error?.id || '');
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  function validateLogin(form){
    let ok = true;
    const email = form.querySelector('#login_email');
    const pwd = form.querySelector('#login_password');
    if(email){
      const valid = /.+@.+\..+/.test(email.value);
      setFieldError(email, valid ? '' : 'Enter a valid email');
      ok = ok && valid;
    }
    if(pwd){
      const valid = (pwd.value || '').length >= 1;
      setFieldError(pwd, valid ? '' : 'Password is required');
      ok = ok && valid;
    }
    return ok;
  }

  function validateSignup(form){
    let ok = true;
    const name = form.querySelector('#signup_fullname');
    const email = form.querySelector('#signup_email');
    const pwd = form.querySelector('#signup_password');
    const confirm = form.querySelector('#signup_confirm');

    if(name){
      const valid = (name.value || '').trim().length >= 2;
      setFieldError(name, valid ? '' : 'Enter your full name');
      ok = ok && valid;
    }
    if(email){
      const valid = /.+@.+\..+/.test(email.value);
      setFieldError(email, valid ? '' : 'Enter a valid email');
      ok = ok && valid;
    }
    if(pwd){
      const val = pwd.value || '';
      const score = calculatePasswordStrength(val).score;
      const valid = val.length >= 8 && score >= 2;
      setFieldError(pwd, valid ? '' : 'Use 8+ chars with variety');
      ok = ok && valid;
    }
    if(confirm){
      const valid = confirm.value === (pwd?.value || '');
      setFieldError(confirm, valid ? '' : "Passwords don't match");
      ok = ok && valid;
    }
    return ok;
  }

  // Submit flows
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!validateLogin(loginForm)) return;
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);
    try {
      const res = await postForm('login.php', new FormData(loginForm));
      if(res?.status === 'success'){
        showToast('Welcome back! Redirecting...', 'success');
        setTimeout(()=> { window.location.href = 'student_d.php'; }, 800);
      } else {
        throw new Error(res?.message || 'Login failed');
      }
    } catch(err){
      showToast(err.message || 'Error connecting to server', 'error');
    } finally { setLoading(submitBtn, false); }
  });

  signupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!validateSignup(signupForm)) return;
    const submitBtn = signupForm.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);
    try {
      const res = await postForm('signup.php', new FormData(signupForm));
      if(res?.status === 'success'){
        showToast('Account created! You can now log in.', 'success');
        setActiveTab('login');
      } else {
        throw new Error(res?.message || 'Signup failed');
      }
    } catch(err){
      showToast(err.message || 'Error connecting to server', 'error');
    } finally { setLoading(submitBtn, false); }
  });

  async function postForm(url, formData){
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { method: 'POST', body: formData, signal: controller.signal });
      const contentType = response.headers.get('content-type') || '';
      if(!contentType.includes('application/json')){
        // Try to parse text and wrap
        const text = await response.text();
        return { status: response.ok ? 'success' : 'error', message: text };
      }
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  // Loading state
  function setLoading(button, isLoading){
    if(!button) return;
    button.classList.toggle('loading', !!isLoading);
    button.disabled = !!isLoading;
  }

  // Toasts
  function createToastsContainer(){
    let el = document.querySelector('.toasts');
    if(!el){
      el = document.createElement('div');
      el.className = 'toasts';
      el.setAttribute('role', 'region');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type = 'info', timeoutMs = 3600){
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="dot" aria-hidden="true"></span>
      <div class="message">${escapeHtml(String(message))}</div>
      <button class="close" aria-label="Close notification">&times;</button>
    `;
    const closeBtn = toast.querySelector('.close');
    closeBtn.addEventListener('click', () => dismiss());
    toastsContainer.appendChild(toast);
    let dismissed = false;
    const dismiss = () => {
      if(dismissed) return; dismissed = true;
      toast.style.animation = 'toast-out 200ms ease forwards';
      setTimeout(() => toast.remove(), 200);
    };
    setTimeout(() => dismiss(), timeoutMs);
    return dismiss;
  }

  function escapeHtml(str){
    return str.replace(/[&<>"]+/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
})();
