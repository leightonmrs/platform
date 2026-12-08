import { quizContext,timedQuizState,startTimedQuiz,saveTimedAnswer,submitTimedQuiz } from '../../quiz-session-service';
import { allLessons, lessonKey } from '../../course';
import { db,json,fail,identity,sameOrigin,accessibleCourse,idValid } from '../../server';
export async function POST(req:Request) { try {
 sameOrigin(req);if(Number(req.headers.get('content-length'))>50000)return json({error:'Слишком большой запрос.'},413); const user=await identity(); const body=await req.json() as any; const {lessonId,answers}=body;
 const {id,course}=await accessibleCourse(req,user);const key=lessonKey(id,lessonId); const lesson=allLessons(course).find(l=>l.id===lessonId&&l.type==='quiz');
 if(!lesson||!lesson.questions.length) return json({error:'Тест не найден.'},404);
 if(lesson.assessment){const c=await quizContext(user.userId,id,lesson);return json(body.action==='start'?await startTimedQuiz(c,body.restart===true):await submitTimedQuiz(c,body.sessionId,answers));}
 if(!answers||lesson.questions.some(q=>!Number.isInteger(answers[q.id])||answers[q.id]<0||answers[q.id]>=q.options.length)) return json({error:'Ответьте на все вопросы.'},400);
 const review=lesson.questions.map(q=>({id:q.id,correct:q.correct,explanation:q.explanation,isCorrect:answers[q.id]===q.correct}));
 const score=Math.round(100*review.filter(r=>r.isCorrect).length/review.length),passed=score>=course.passScore,now=new Date().toISOString();
 const statements=[db().prepare('INSERT INTO attempts (id,user_id,lesson_id,score,passed,created_at) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(),user.userId,key,score,passed?1:0,now)];
 if(passed) statements.push(db().prepare('INSERT OR IGNORE INTO progress (user_id,lesson_id,completed_at) VALUES (?,?,?)').bind(user.userId,key,now));
 await db().batch(statements);
 return json({score,passed,review,createdAt:now});
 }catch(e){return handle(e);} }

function handle(e:unknown){if(e instanceof Error){if(e.message==='INVALID_QUIZ_ANSWERS')return json({error:'Проверьте выбранные варианты ответов.'},400);if(e.message==='QUIZ_SESSION_CHANGED')return json({error:'Попытка не начата или изменилась в другой вкладке. Обновите тест.'},409);}return fail(e);}
export async function GET(req:Request){try{
 const user=await identity(),{id,course}=await accessibleCourse(req,user),lessonId=new URL(req.url).searchParams.get('lessonId');
 if(!idValid(lessonId))return json({error:'Тест не найден.'},404);
 const lesson=allLessons(course).find(l=>l.id===lessonId&&l.type==='quiz'&&l.assessment);
 if(!lesson)return json({error:'Тест не найден.'},404);
 return json(await timedQuizState(await quizContext(user.userId,id,lesson)));
 }catch(e){return handle(e);}}
export async function PATCH(req:Request){try{
 sameOrigin(req);if(Number(req.headers.get('content-length'))>50000)return json({error:'Слишком большой запрос.'},413);
 const user=await identity(),body=await req.json() as any,{id,course}=await accessibleCourse(req,user);
 const lesson=allLessons(course).find(l=>l.id===body.lessonId&&l.type==='quiz'&&l.assessment);
 if(!lesson)return json({error:'Тест не найден.'},404);
 return json(await saveTimedAnswer(await quizContext(user.userId,id,lesson),body.sessionId,body.questionId,body.value));
 }catch(e){return handle(e);}}
