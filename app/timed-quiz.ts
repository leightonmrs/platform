import type { Lesson } from './course';
export type TimedQuizResult={id:string;createdAt:string;score:number;passed:boolean;correct:number;total:number;passCount:number;timedOut:boolean;answers:Record<string,number>;review:{id:string;correct:number;explanation:string;isCorrect:boolean}[]};
export type TimedQuizState={serverNow:number;session:null|{id:string;startedAt:number;deadlineAt:number;answers:Record<string,number>;result:TimedQuizResult|null};history:{id:string;score:number;passed:number;created_at:string}[]};
export function quizAnswers(lesson:Lesson,value:unknown):Record<string,number>{
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('INVALID_QUIZ_ANSWERS');
 const input=value as Record<string,unknown>,answers:Record<string,number>={};
 for(const q of lesson.questions){const v=input[q.id];if(v===undefined)continue;if(typeof v!=='number'||!Number.isInteger(v)||v<0||v>=q.options.length)throw new Error('INVALID_QUIZ_ANSWERS');answers[q.id]=v;}
 return answers;
}
export function gradeTimedQuiz(lesson:Lesson,value:unknown){
 const answers=quizAnswers(lesson,value),review=lesson.questions.map(q=>({id:q.id,correct:q.correct,explanation:q.explanation,isCorrect:answers[q.id]===q.correct}));
 const correct=review.filter(q=>q.isCorrect).length,total=review.length,passCount=lesson.assessment!.passCount;
 return {answers,review,correct,total,passCount,score:Math.round(correct/total*100),passed:correct>=passCount};
}
export function quizSecondsLeft(deadlineAt:number,now:number){return Math.max(0,Math.ceil((deadlineAt-now)/1000));}
export function quizTimeLabel(seconds:number){return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;}
