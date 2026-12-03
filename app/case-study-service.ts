import type { CaseStudy,CaseQuestion } from './course';
export const CASE_ANSWER_LIMIT = 8000;
export function validateCaseAnswers(exercise: CaseStudy, answers: unknown): Record<string,string> {
 if(!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new Error('INCOMPLETE_CASE');
 const input = answers as Record<string,unknown>;
 return Object.fromEntries(exercise.stages.flatMap(s=>s.questions).map(q=>{
  const answer = input[q.id];
  if(typeof answer !== 'string' || !answer.trim()) throw new Error('INCOMPLETE_CASE');
  if(answer.length > CASE_ANSWER_LIMIT) throw new Error('LONG_CASE_ANSWER');
  return [q.id,answer.trim()];
 }));
}
export function caseQuestionAnswered(q:CaseQuestion,answers:Record<string,string>,selections:Record<string,number>={}) {
 const answer=answers[q.id],selected=selections[q.id];
 return typeof answer==='string'&&!!answer.trim()&&answer.length<=CASE_ANSWER_LIMIT&&(!q.choices||(Number.isInteger(selected)&&selected>=0&&selected<q.choices.length));
}
export function validateCaseSelections(exercise:CaseStudy,selections:unknown):Record<string,number> {
 const questions=exercise.stages.flatMap(s=>s.questions).filter(q=>q.choices);
 if(!questions.length)return {};
 if(!selections||typeof selections!=='object'||Array.isArray(selections))throw new Error('INCOMPLETE_CASE');
 const input=selections as Record<string,unknown>;
 return Object.fromEntries(questions.map(q=>{
  const value=input[q.id];
  if(typeof value!=='number'||!Number.isInteger(value)||value<0||value>=q.choices!.length)throw new Error('INCOMPLETE_CASE');
  return [q.id,value];
 }));
}
export function canOpenCaseStage(exercise: CaseStudy, answers: Record<string,string>, index: number,selections:Record<string,number>={}) {
 return Number.isInteger(index) && index >= 0 && index < exercise.stages.length && exercise.stages.slice(0,index).every(s=>s.questions.every(q=>caseQuestionAnswered(q,answers,selections)));
}
