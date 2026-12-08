import type { Lesson } from './course';
import { lessonKey } from './course';
import { db } from './server';
import { contentVersion } from './content-version';
import { gradeTimedQuiz,quizAnswers,type TimedQuizResult,type TimedQuizState } from './timed-quiz';
export type QuizContext={userId:string;courseId:string;lesson:Lesson;version:string};
type Session={user_id:string;course_id:string;lesson_id:string;version:string;id:string;answers:string;started_at:number;deadline_at:number;submitted_at:number|null;correct_count:number|null;score:number|null;passed:number|null};
const where='user_id=? AND course_id=? AND lesson_id=? AND version=?';
const params=(c:QuizContext)=>[c.userId,c.courseId,c.lesson.id,c.version];
export async function quizContext(userId:string,courseId:string,lesson:Lesson):Promise<QuizContext>{return {userId,courseId,lesson,version:await contentVersion({questions:lesson.questions,assessment:lesson.assessment})};}
async function session(c:QuizContext){return db().prepare('SELECT * FROM quiz_sessions WHERE '+where).bind(...params(c)).first<Session>();}
async function finish(c:QuizContext,row:Session):Promise<Session>{
 for(let retry=0;retry<5;retry++){
  const result=gradeTimedQuiz(c.lesson,JSON.parse(row.answers)),now=Date.now(),key=lessonKey(c.courseId,c.lesson.id);
  // Freeze exactly the answers that were graded. A simultaneous autosave makes
  // this compare-and-swap retry; both the score and completion are idempotent.
  await db().batch([
   db().prepare('UPDATE quiz_sessions SET submitted_at=?,correct_count=?,score=?,passed=? WHERE '+where+' AND id=? AND submitted_at IS NULL AND answers=?').bind(now,result.correct,result.score,result.passed?1:0,...params(c),row.id,row.answers),
   db().prepare("INSERT OR IGNORE INTO attempts (id,user_id,lesson_id,score,passed,created_at) SELECT id,user_id,?,score,passed,strftime('%Y-%m-%dT%H:%M:%fZ',submitted_at/1000.0,'unixepoch') FROM quiz_sessions WHERE "+where+' AND id=? AND submitted_at IS NOT NULL').bind(key,...params(c),row.id),
   db().prepare("INSERT OR IGNORE INTO progress (user_id,lesson_id,completed_at) SELECT user_id,?,strftime('%Y-%m-%dT%H:%M:%fZ',submitted_at/1000.0,'unixepoch') FROM quiz_sessions WHERE "+where+' AND id=? AND submitted_at IS NOT NULL AND passed=1').bind(key,...params(c),row.id),
  ]);
  const saved=await session(c);if(!saved||saved.id!==row.id)throw new Error('QUIZ_SESSION_CHANGED');row=saved;
  if(row.submitted_at!==null)return row;
 }
 throw new Error('QUIZ_SESSION_CHANGED');
}
function result(c:QuizContext,row:Session):TimedQuizResult|null{return row.submitted_at===null?null:{id:row.id,createdAt:new Date(row.submitted_at).toISOString(),timedOut:row.submitted_at>=row.deadline_at,...gradeTimedQuiz(c.lesson,JSON.parse(row.answers))};}
export async function timedQuizState(c:QuizContext):Promise<TimedQuizState>{
 let row=await session(c);if(row&&row.submitted_at===null&&Date.now()>=row.deadline_at)row=await finish(c,row);
 const history=(await db().prepare('SELECT id,score,passed,created_at FROM attempts WHERE user_id=? AND lesson_id=? ORDER BY created_at DESC,id DESC LIMIT 100').bind(c.userId,lessonKey(c.courseId,c.lesson.id)).all()).results as TimedQuizState['history'];
 return {serverNow:Date.now(),session:row?{id:row.id,startedAt:row.started_at,deadlineAt:row.deadline_at,answers:JSON.parse(row.answers),result:result(c,row)}:null,history};
}
export async function startTimedQuiz(c:QuizContext,restart:boolean){
 const row=await session(c),now=Date.now(),values=[crypto.randomUUID(),now,now+c.lesson.assessment!.timeLimitSeconds*1000];
 if(!row)await db().prepare('INSERT OR IGNORE INTO quiz_sessions (user_id,course_id,lesson_id,version,id,started_at,deadline_at,answers) VALUES (?,?,?,?,?,?,?,?)').bind(...params(c),...values,'{}').run();
 else if(row.submitted_at!==null&&restart)await db().prepare("UPDATE quiz_sessions SET id=?,started_at=?,deadline_at=?,answers='{}',submitted_at=NULL,correct_count=NULL,score=NULL,passed=NULL WHERE "+where+' AND id=? AND submitted_at IS NOT NULL').bind(...values,...params(c),row.id).run();
 return timedQuizState(c);
}
export async function saveTimedAnswer(c:QuizContext,id:unknown,questionId:unknown,value:unknown){
 const q=c.lesson.questions.find(q=>q.id===questionId);if(!q)throw new Error('INVALID_QUIZ_ANSWERS');
 const answers=quizAnswers(c.lesson,{[q.id]:value});if(answers[q.id]===undefined)throw new Error('INVALID_QUIZ_ANSWERS');
 const row=await session(c);if(!row||row.id!==id)throw new Error('QUIZ_SESSION_CHANGED');
 await db().prepare('UPDATE quiz_sessions SET answers=json_set(answers,?,?) WHERE '+where+' AND id=? AND submitted_at IS NULL AND deadline_at>?').bind('$."'+q.id+'"',answers[q.id],...params(c),row.id,Date.now()).run();
 return timedQuizState(c);
}
export async function submitTimedQuiz(c:QuizContext,id:unknown,value:unknown){
 let row=await session(c);if(!row||row.id!==id)throw new Error('QUIZ_SESSION_CHANGED');
 if(row.submitted_at===null&&Date.now()<row.deadline_at){
  const answers=quizAnswers(c.lesson,value);
  await db().prepare('UPDATE quiz_sessions SET answers=? WHERE '+where+' AND id=? AND submitted_at IS NULL AND deadline_at>?').bind(JSON.stringify(answers),...params(c),row.id,Date.now()).run();
  row=(await session(c))!;if(row.id!==id)throw new Error('QUIZ_SESSION_CHANGED');
 }
 await finish(c,row);return timedQuizState(c);
}
