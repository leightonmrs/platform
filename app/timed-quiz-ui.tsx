'use client';
import { useEffect,useRef,useState } from 'react';
import { Award,Check,CircleCheck,Clock3,LoaderCircle,ListChecks,LogIn,RotateCcw } from 'lucide-react';
import type { Lesson } from './course';
import { quizSecondsLeft,quizTimeLabel,type TimedQuizResult,type TimedQuizState } from './timed-quiz';
export default function TimedQuiz({lesson,courseId,signedIn,onResult}:{lesson:Lesson;courseId:string;signedIn:boolean;onResult:(result:TimedQuizResult)=>void}){
 const [state,setState]=useState<TimedQuizState|null>(null),[answers,setAnswers]=useState<Record<string,number>>({}),[loading,setLoading]=useState(signedIn),[busy,setBusy]=useState(false),[error,setError]=useState(''),[remaining,setRemaining]=useState(lesson.assessment!.timeLimitSeconds),[saving,setSaving]=useState('');
 const alive=useRef(true),current=useRef<TimedQuizState|null>(null),draft=useRef<Record<string,number>>({}),queue=useRef(Promise.resolve()),pending=useRef(0),locked=useRef(false),retryAt=useRef(0),clock=useRef({server:0,local:0}),reported=useRef(''),resultCallback=useRef(onResult),top=useRef<HTMLDivElement>(null);
 resultCallback.current=onResult;
 const session=state?.session,result=session?.result,settings=lesson.assessment!,answered=lesson.questions.filter(q=>answers[q.id]!==undefined).length;
 async function request(method='GET',body?:unknown):Promise<TimedQuizState>{
  const response=await fetch(`/api/quiz?courseId=${encodeURIComponent(courseId)}&lessonId=${encodeURIComponent(lesson.id)}`,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify({lessonId:lesson.id,...body as object}):undefined});
  const data=await response.json() as TimedQuizState&{error?:string};if(!response.ok)throw new Error(data.error??'Не удалось сохранить тест. Проверьте соединение.');return data;
 }
 function accept(data:TimedQuizState,replaceAnswers=true){
  if(!alive.current)return;current.current=data;clock.current={server:data.serverNow,local:performance.now()};setState(data);
  if(replaceAnswers){draft.current=data.session?.answers??{};setAnswers(draft.current);}
  setRemaining(data.session?quizSecondsLeft(data.session.deadlineAt,data.serverNow):settings.timeLimitSeconds);
  const result=data.session?.result;
  if(result&&reported.current!==result.id){reported.current=result.id;resultCallback.current(result);}
 }
 async function load(){setLoading(true);setError('');try{accept(await request());}catch(e){if(alive.current)setError((e as Error).message);}finally{if(alive.current)setLoading(false);}}
 useEffect(()=>{alive.current=true;if(signedIn)load();return()=>{alive.current=false;};},[lesson.id,courseId,signedIn]);
 async function start(restart=false){if(locked.current)return;locked.current=true;setBusy(true);setError('');try{accept(await request('POST',{action:'start',restart}));setSaving('');}catch(e){setError((e as Error).message);}finally{locked.current=false;if(alive.current)setBusy(false);}}
 function choose(questionId:string,value:number){
  if(!session||result||remaining===0||locked.current)return;
  const id=session.id;draft.current={...draft.current,[questionId]:value};setAnswers(draft.current);pending.current++;setSaving('Сохраняем ответ…');setError('');
  queue.current=queue.current.then(async()=>{
   try{const saved=await request('PATCH',{sessionId:id,questionId,value});if(saved.session?.id===id)accept(saved,!!saved.session.result);}
   catch(e){if(alive.current){setError((e as Error).message);setSaving('Ответ ещё не сохранён. Проверьте соединение и повторите выбор.');}}
   finally{pending.current--;if(alive.current&&pending.current===0)setSaving(s=>s.startsWith('Ответ ещё')?s:'Ответы сохранены');}
  });
 }
 async function submit(){
  const active=current.current?.session;if(!active||active.result||locked.current)return;locked.current=true;setBusy(true);setError('');
  try{await queue.current;const saved=await request('POST',{sessionId:active.id,answers:draft.current});accept(saved);setSaving('');top.current?.scrollIntoView({behavior:'smooth',block:'start'});}
  catch(e){retryAt.current=performance.now()+5000;if(alive.current)setError((e as Error).message);}
  finally{locked.current=false;if(alive.current)setBusy(false);}
 }
 useEffect(()=>{
  if(!session||result)return;
  const tick=()=>{const now=clock.current.server+performance.now()-clock.current.local,left=quizSecondsLeft(session.deadlineAt,now);setRemaining(left);if(left===0&&performance.now()>=retryAt.current)void submit();};
  tick();const interval=setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('online',tick);
  return()=>{clearInterval(interval);document.removeEventListener('visibilitychange',tick);window.removeEventListener('online',tick);};
 },[session?.id,result]);
 return <div className="quiz timed-quiz" ref={top}>
  {error&&<div className="self-check-error" role="alert">{error}{!session&&<button className="text-button" onClick={load}>Повторить загрузку</button>}</div>}
  {loading?<p className="timed-quiz-loading"><LoaderCircle className="spin" size={20}/>Загружаем попытку…</p>:!session?<section className="timed-quiz-start">
   <span className="timed-quiz-start-icon"><ListChecks size={30}/></span><h2>Итоговая проверка знаний</h2><p>Вопросы охватывают все шесть модулей курса.</p>
   <div className="timed-quiz-facts"><span><strong>{lesson.questions.length}</strong>вопросов</span><span><strong>{Math.round(settings.timeLimitSeconds/60)} минут</strong>на попытку</span><span><strong>{settings.passCount} из {lesson.questions.length}</strong>для зачёта</span></div>
   <p>Таймер запустится после нажатия кнопки. Ответы сохраняются автоматически. Обновление страницы не останавливает отсчёт. По истечении времени проверяются сохранённые ответы; пропуски — 0 баллов.</p>
   {signedIn?<button className="button button-primary" disabled={busy||!!error} onClick={()=>start()}>{busy?<LoaderCircle className="spin" size={18}/>:<Clock3 size={18}/>}Начать тест</button>:<a className="button button-primary" target="_top" href={'/signin-with-chatgpt?return_to='+encodeURIComponent(`/?course=${courseId}#lesson/${lesson.id}`)}><LogIn size={18}/>Войти и начать тест</a>}
  </section>:<>
   {result?<section className={`quiz-result timed-quiz-result ${result.passed?'passed':''}`} aria-live="polite"><Award size={30}/><div><h2>{result.passed?'Тест пройден':'Тест не пройден'}</h2><strong>{result.correct} из {result.total} баллов · {result.score}%</strong><p>Для зачёта требуется {result.passCount} из {result.total}. {result.timedOut?'Время истекло. Проверены ответы, сохранённые до завершения таймера.':'Результат сохранён.'}</p><button className="button button-secondary" disabled={busy} onClick={()=>start(true)}><RotateCcw size={16}/>Пройти ещё раз</button></div></section>:<div className={`timed-quiz-bar ${remaining<=300?'is-urgent':''}`}>
    <div><Clock3 size={21}/><span>Осталось времени<strong role="timer" aria-label="Оставшееся время" aria-live="off">{quizTimeLabel(remaining)}</strong></span></div><span>Отвечено <strong>{answered} из {lesson.questions.length}</strong></span><small role="status">{saving||'По 1 баллу за верный ответ'}</small>
   </div>}
   {lesson.questions.map((q,i)=>{const feedback=result?.review.find(r=>r.id===q.id);return <section key={q.id}>
    {q.section&&q.section!==lesson.questions[i-1]?.section&&<h3 className="timed-quiz-module">{q.section}</h3>}
    <fieldset className={`question ${feedback?(feedback.isCorrect?'correct':'incorrect'):''}`} disabled={!!result||remaining===0||busy}>
     <legend><span>{i+1}.</span>{q.prompt}</legend>
     {q.image&&<figure className="self-check-figure"><img src={q.image.url} alt={q.image.alt}/><figcaption>{q.image.caption}</figcaption><details><summary>Увеличить изображение</summary><div className="self-check-expanded-image"><img src={q.image.url} alt={q.image.alt}/></div></details></figure>}
     {q.options.map((option,j)=><label key={j} className={`${answers[q.id]===j?'chosen':''} ${feedback?.correct===j?'correct-option':''}`}><input type="radio" name={`timed-${lesson.id}-${q.id}`} checked={answers[q.id]===j} onChange={()=>choose(q.id,j)}/><span><strong>{'АБВГДЕЖЗ'[j]}.</strong> {option}</span>{feedback?.correct===j&&<CircleCheck size={18}/>}</label>)}
     {feedback&&<p className="explanation">{feedback.isCorrect?'Верно · 1 балл.':`0 баллов. Правильный ответ: ${'АБВГДЕЖЗ'[feedback.correct]}.`}{answers[q.id]===undefined?' Вы не ответили на этот вопрос.':''}{feedback.explanation?' '+feedback.explanation:''}</p>}
    </fieldset>
   </section>;})}
   {!result&&<div className="timed-quiz-finish"><p>Для зачёта — {settings.passCount} из {lesson.questions.length} баллов. Неотвеченные вопросы дадут 0 баллов.</p><button className="button button-primary" disabled={busy} onClick={submit}>{busy?<LoaderCircle className="spin" size={18}/>:<Check size={18}/>} {remaining===0?'Сохранить итог':'Завершить и проверить'}</button></div>}
  </>}
  {!!state?.history.length&&<section className="self-check-history"><h3>Мои попытки</h3><p>Лучший результат: {Math.max(...state.history.map(h=>h.score))}%.</p><div className="table-wrap"><table><thead><tr><th>Дата</th><th>Результат</th><th>Решение</th></tr></thead><tbody>{state.history.map(h=><tr key={h.id}><td>{new Date(h.created_at).toLocaleString('ru-RU')}</td><td>{h.score}%</td><td>{h.passed?'Зачёт':'Не зачтено'}</td></tr>)}</tbody></table></div></section>}
 </div>;
}
