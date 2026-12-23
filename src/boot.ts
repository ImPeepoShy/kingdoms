import { sessionInfo, signIn, signUp, setInitialAccount, AccountError, type GameSnapshot } from './account.ts';
import { saveKey } from './saves.ts';
import '../style.css';
import './auth.css';

if (location.protocol !== 'file:') void launch();

async function launch() {
  const shell = document.querySelector<HTMLElement>('#auth-shell')!;
  const form = document.querySelector<HTMLFormElement>('#auth-form')!;
  const username = document.querySelector<HTMLInputElement>('#auth-username')!;
  const password = document.querySelector<HTMLInputElement>('#auth-password')!;
  const confirmation = document.querySelector<HTMLInputElement>('#auth-confirm')!;
  const confirmField = document.querySelector<HTMLElement>('#auth-confirm-field')!;
  const legacyField = document.querySelector<HTMLElement>('#auth-legacy-field')!;
  const legacyCheckbox = document.querySelector<HTMLInputElement>('#auth-legacy')!;
  const submit = document.querySelector<HTMLButtonElement>('#auth-submit')!;
  const message = document.querySelector<HTMLElement>('#auth-message')!;
  const modeButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-auth-mode]')];
  let mode: 'login' | 'register' = 'login';
  let allowLegacy = false;
  let legacySave: string | null = null;
  let busy = false;
  try { legacySave = localStorage.getItem(saveKey); } catch {}
  shell.hidden = false;
  function setMode(next: 'login'|'register') {
    mode = next;
    confirmField.hidden = mode !== 'register';
    confirmation.required = mode === 'register';
    password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    password.minLength = mode === 'register' ? 12 : 1;
    legacyField.hidden = !(allowLegacy && legacySave && mode === 'register');
    if (legacyField.hidden) legacyCheckbox.checked = false;
    submit.textContent = mode === 'register' ? 'Основать владение' : 'Войти в Эльдхольм';
    modeButtons.forEach(btn=>{btn.classList.toggle('active',btn.dataset.authMode===mode);btn.setAttribute('aria-pressed',String(btn.dataset.authMode===mode));});
    message.textContent = mode==='register' ? 'Пароль от 12 символов. Старый прогресс можно перенести при регистрации.' : '';
    message.classList.remove('auth-error');
  }
  function setBusy(value: boolean) {
    busy = value;
    [username,password,confirmation,legacyCheckbox,submit,...modeButtons].forEach(el=>el.disabled=value);
    if(value) submit.textContent='Подождите…';
    else submit.textContent=mode==='register'?'Основать владение':'Войти в Эльдхольм';
  }
  function error(text: string) { message.textContent=text; message.classList.add('auth-error'); }
  async function enter(snapshot: GameSnapshot) {
    setInitialAccount(snapshot);
    password.value=''; confirmation.value='';
    message.textContent='Загружаем владения…';
    message.classList.remove('auth-error');
    form.hidden=true;
    document.querySelector<HTMLElement>('.auth-modes')!.hidden=true;
    try {
      await import('./main.ts');
      shell.hidden=true;
    } catch (e) {
      console.error('Game initialization failed');
      error('Не удалось загрузить игру. Обновите страницу для повторной попытки.');
      throw e;
    }
  }
  modeButtons.forEach(button=>button.addEventListener('click',()=>{
    if(!busy) setMode(button.dataset.authMode==='register'?'register':'login');
  }));
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(busy) return;
    if(mode==='register' && password.value!==confirmation.value) {
      error('Пароли не совпадают.');
      return;
    }
    const name=username.value, secret=password.value;
    const migrate=mode==='register' && allowLegacy && legacyCheckbox.checked && legacySave!==null ? legacySave : undefined;
    setBusy(true);
    message.textContent='Проверяем данные…';message.classList.remove('auth-error');
    try {
      const session=mode==='register'?await signUp(name,secret,migrate):await signIn(name,secret);
      await enter(session);
    } catch (e) {
      if(!form.hidden) {
        error(e instanceof AccountError?e.message:'Не удалось войти. Попробуйте ещё раз.');
        setBusy(false);
      }
    }
  });
  setBusy(true);
  message.textContent='Проверяем сессию…';
  try {
    const session=await sessionInfo();
    if (session.user!==null) { await enter(session); return; }
    allowLegacy=session.allowLegacyImport;
    setMode(allowLegacy && legacySave?'register':'login');
    setBusy(false);
  } catch (e) {
    if(!form.hidden) {
      setMode('login');
      setBusy(false);
      error(e instanceof AccountError?e.message:'Сервер игры недоступен. Запустите play.cmd и обновите страницу.');
    }
  }
}
