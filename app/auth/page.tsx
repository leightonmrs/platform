'use client';
import { useEffect,useState } from 'react';
import { ArrowLeft,CheckCircle2,Eye,EyeOff,KeyRound,LoaderCircle,LogIn,LogOut,Mail,UserRound } from 'lucide-react';
import { safeAuthReturn } from '../auth-utils';
type Account={user:null|{name:string;email:string;method:'email'|'chatgpt'};isOwner:boolean;hasPassword:boolean};
type Mode='login'|'register'|'link'|'password'|'reset';
async function call(path:string,body?:unknown){const r=await fetch('/api/auth/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});const d=await r.json() as any;if(!r.ok)throw new Error(d.error??'Не удалось выполнить действие.');return d;}
export default function AuthPage(){
 const [account,setAccount]=useState<Account|null>(null),[mode,setMode]=useState<Mode>('login'),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(''),[show,setShow]=useState(false);
 const [email,setEmail]=useState(''),[name,setName]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[current,setCurrent]=useState(''),[returnTo,setReturnTo]=useState('/#catalog'),[resetToken,setResetToken]=useState(''),[recoveryEmail,setRecoveryEmail]=useState(''),[recoveryUrl,setRecoveryUrl]=useState('');
 useEffect(()=>{const params=new URLSearchParams(location.search);setReturnTo(safeAuthReturn(params.get('return_to')));const reset=new URLSearchParams(location.hash.slice(1)).get('reset');if(reset){setResetToken(reset);setMode('reset');}call('account').then(setAccount).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
 function switchMode(next:Mode){setMode(next);setError('');setSuccess('');setPassword('');setConfirm('');setCurrent('');setShow(false);}
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setSuccess('');try{
  if(mode!=='login'&&password!==confirm)throw new Error('Пароли не совпадают.');
  if(mode==='reset'){await call('reset',{action:'complete',token:resetToken,newPassword:password});setResetToken('');history.replaceState(null,'','/auth?return_to='+encodeURIComponent(returnTo));switchMode('login');setSuccess('Пароль изменён. Войдите с новым паролем.');return;}
  if(mode==='password'){await call('password',{currentPassword:current,newPassword:password});setAccount(await call('account'));switchMode('login');setSuccess('Пароль изменён. На остальных устройствах нужно войти заново.');return;}
  if(mode==='link')await call('account',{action:'link',password});
  else if(mode==='register')await call('account',{email,name,password});
  else await call('login',{email,password});
  location.assign(returnTo);
 }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function logout(){setBusy(true);setError('');try{const d=await call('logout',{});location.assign(d.returnTo);}catch(e){setError((e as Error).message);setBusy(false);}}
 async function issueRecovery(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setRecoveryUrl('');try{const d=await call('reset',{action:'issue',email:recoveryEmail});setRecoveryUrl(d.url);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const profile=!!account?.user&&mode!=='reset'&&mode!=='password'&&mode!=='link';
 const title=mode==='reset'?'Новый пароль':mode==='link'?'Вход по email для вашего аккаунта':mode==='password'?'Сменить пароль':profile?'Личный аккаунт':mode==='register'?'Создать аккаунт':'Войти в КАМЛАБ';
 return <main className="auth-shell"><a className="auth-brand" href="/"><img src="/kamlab-logo.png" alt="" width={52} height={52}/><span>КАМЛАБ<small>Институт Лабораторной Медицины</small></span></a>
  <section className="auth-card"><a className="auth-back" href={returnTo}><ArrowLeft size={16}/>На платформу</a><div className="auth-heading-icon"><KeyRound size={28}/></div><h1>{title}</h1>
   {loading?<p className="auth-loading"><LoaderCircle className="spin" size={20}/>Загружаем аккаунт…</p>:<>
    {error&&<div className="auth-message auth-error" role="alert">{error}</div>}{success&&<div className="auth-message auth-success" role="status"><CheckCircle2 size={19}/>{success}</div>}
    {profile?<>
     <p className="auth-welcome"><strong>{account!.user!.name}</strong><span>{account!.user!.email}</span></p><a className="button button-primary auth-full" href={returnTo}>Продолжить обучение</a>
     {account!.user!.method==='chatgpt'&&!account!.hasPassword&&<div className="auth-account-option"><h2>Вход без ChatGPT</h2><p>Создайте пароль для этого аккаунта. Ваши курсы, результаты и права доступа сохранятся.</p><button className="button button-secondary auth-full" onClick={()=>switchMode('link')}>Создать пароль</button></div>}
     {account!.user!.method==='email'&&<button className="button button-secondary auth-full auth-space" onClick={()=>switchMode('password')}>Сменить пароль</button>}
     <button className="text-button auth-signout" disabled={busy} onClick={logout}><LogOut size={17}/>Выйти из аккаунта</button>
    </>:<>
     {!['link','password','reset'].includes(mode)&&<div className="auth-tabs"><button className={mode==='login'?'active':''} disabled={busy} onClick={()=>switchMode('login')}>Вход</button><button className={mode==='register'?'active':''} disabled={busy} onClick={()=>switchMode('register')}>Регистрация</button></div>}
     {mode==='link'&&<p>Пароль будет добавлен к <strong>{account?.user?.email}</strong>. Прогресс и права автора сохранятся.</p>}
     <form onSubmit={submit} className="auth-form">
      {mode==='register'&&<label>Имя и фамилия<div className="auth-input"><UserRound size={18}/><input autoComplete="name" value={name} required minLength={2} maxLength={100} onChange={e=>setName(e.target.value)} placeholder="Как к вам обращаться"/></div></label>}
      {['login','register'].includes(mode)&&<label>Email<div className="auth-input"><Mail size={18}/><input type="email" inputMode="email" autoComplete="username" value={email} required maxLength={254} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></div></label>}
      {mode==='password'&&<label>Текущий пароль<div className="auth-input"><KeyRound size={18}/><input type="password" autoComplete="current-password" value={current} required onChange={e=>setCurrent(e.target.value)}/></div></label>}
      <label>{mode==='login'?'Пароль':'Новый пароль'}<div className="auth-input"><KeyRound size={18}/><input type={show?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} value={password} required minLength={mode==='login'?1:15} maxLength={256} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={show?'Скрыть пароль':'Показать пароль'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
      {mode!=='login'&&<><p className="auth-hint">От 15 до 128 символов. Можно использовать длинную фразу из нескольких слов.</p><label>Повторите пароль<div className="auth-input"><KeyRound size={18}/><input type={show?'text':'password'} autoComplete="new-password" value={confirm} required maxLength={256} onChange={e=>setConfirm(e.target.value)}/></div></label></>}
      <button className="button button-primary auth-full" type="submit" disabled={busy}>{busy?<LoaderCircle className="spin" size={18}/>:<LogIn size={18}/>} {mode==='register'?'Зарегистрироваться':mode==='link'?'Создать пароль и войти':mode==='password'||mode==='reset'?'Сохранить пароль':'Войти'}</button>
     </form>
     {mode==='login'&&<><details className="auth-recovery-help"><summary>Забыли пароль?</summary><p>Обратитесь к администратору курса: после проверки вашего обращения он выдаст одноразовую ссылку для нового пароля.</p></details><div className="auth-legacy"><span>Уже учились через ChatGPT?</span><a href={'/auth/chatgpt?return_to='+encodeURIComponent(returnTo)} target="_top">Войти в прежний аккаунт</a><small>Это позволит сохранить прежний прогресс и добавить к нему вход по паролю.</small></div></>}
     {['link','password'].includes(mode)&&<button className="text-button auth-space" onClick={()=>switchMode('login')}>Вернуться к аккаунту</button>}
    </>}
    {account?.isOwner&&mode!=='reset'&&<section className="auth-admin-recovery"><h2>Восстановить доступ слушателя</h2><p>После проверки обращения создайте ссылку и передайте её слушателю. Ссылка действует 30 минут и используется один раз.</p><form className="auth-form" onSubmit={issueRecovery}><label>Email слушателя<input type="email" required value={recoveryEmail} onChange={e=>setRecoveryEmail(e.target.value)}/></label><button className="button button-secondary auth-full" disabled={busy}>Создать ссылку восстановления</button></form>{recoveryUrl&&<label className="auth-reset-link">Одноразовая ссылка<input readOnly value={recoveryUrl} onFocus={e=>e.target.select()}/><button className="text-button" onClick={()=>navigator.clipboard.writeText(recoveryUrl).then(()=>setSuccess('Ссылка скопирована.')).catch(()=>setSuccess('Выделите и скопируйте ссылку.'))}>Скопировать ссылку</button></label>}</section>}
   </>}
  </section><p className="auth-footer">Личный прогресс, материалы и результаты обучения — в вашем аккаунте.</p>
 </main>;
}
