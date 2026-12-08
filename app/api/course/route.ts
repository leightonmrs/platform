import { courseSchema } from '../../validation';
import { allLessons, lessonKey, type Course } from '../../course';
import { db,json,fail,requireOwner,sameOrigin,requestedCourseId } from '../../server';
import { contentVersion } from '../../content-version';
export async function PUT(req: Request) {
 try {
  sameOrigin(req); const courseId=requestedCourseId(req); const {row} = await requireOwner(courseId);
  if (Number(req.headers.get('content-length'))>2000000) return json({error:'Курс слишком большой.'},413);
  const body = await req.json() as any;
  const parsed = courseSchema.safeParse(body.course);
  if (!parsed.success) return json({error:'Проверьте заполнение полей курса, ссылки и варианты ответов.',details:parsed.error.issues.map(i=>`${i.path.join('.')}: ${i.message}`).slice(0,3)},400);
  const course = parsed.data as Course;
  const ids = [ ...course.modules.map(m=>m.id), ...allLessons(course).map(l=>l.id) ];
  if (new Set(ids).size!==ids.length) return json({error:'Идентификаторы модулей и уроков должны быть уникальны.'},400);
  if (body.revision!==row.revision) return json({error:'Курс изменён в другой вкладке. Обновите страницу перед сохранением.'},409);
  const old: Course = JSON.parse(row.data);
  const changed=[];
  for(const lesson of allLessons(old).filter(l=>l.type==='quiz')){
   const next=allLessons(course).find(l=>l.id===lesson.id&&l.type==='quiz');
   const assessmentVersion=(l:typeof lesson,passScore:number)=>contentVersion({questions:l.questions,assessment:l.assessment,passScore:l.assessment?undefined:passScore});
   if(!next||await assessmentVersion(lesson,old.passScore)!==await assessmentVersion(next,course.passScore))changed.push(lesson);
  }
  const result = await db().prepare('UPDATE courses SET data=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(course),new Date().toISOString(),courseId,row.revision).run();
  if (!result.meta.changes) return json({error:'Версия курса изменилась. Обновите страницу.'},409);
  if(changed.length) await db().batch(changed.flatMap(l=>[db().prepare('DELETE FROM progress WHERE lesson_id=?').bind(lessonKey(courseId,l.id)),db().prepare('DELETE FROM attempts WHERE lesson_id=?').bind(lessonKey(courseId,l.id)),db().prepare('DELETE FROM quiz_sessions WHERE course_id=? AND lesson_id=?').bind(courseId,l.id)]));
  return json({revision:row.revision+1,resetQuizResults:changed.length>0});
 } catch(e) { return fail(e); }
}
