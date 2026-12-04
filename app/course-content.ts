import { findLesson33,lesson33Id,lesson33Title } from './self-check-lesson33-data';
import type { Course } from './course';
import { movePCRVariantsToModuleOne } from './course-layout';
import { findLesson21,lesson21Id,lesson21Title } from './practicum-lesson21-data';

// Apply bounded curriculum updates once, preserving subsequent author edits.
export function applyMainCourseContent(course:Course) {
 let changed=movePCRVariantsToModuleOne(course);
 if((course.layoutVersion??0)<2) {
  const module=course.modules[1]??course.modules[0];
  if(!module)return changed;
  if(!findLesson21(course))module.lessons.unshift({id:lesson21Id,title:lesson21Title,type:'reading',minutes:10,body:'## Практикум по учебным записям\nПроследите связь результата с направлением и взятием материала, проверьте происхождение аликвоты и различите записи об отправке и получении пробы.\n\n## Как пройти практикум\nОткройте вкладку «Практикум», выполните три задания и отправьте ответы. После отправки сравните своё решение с разбором и критериями.',videoUrl:'',resources:[],questions:[]});
  course.layoutVersion=2;changed=true;
 }
 if((course.layoutVersion??0)<3) {
  const module=course.modules.find(m=>m.lessons.some(l=>l.id==='l6'))??course.modules[2]??course.modules[0];
  if(!module)return changed;
  if(!findLesson33(course)){const after=module.lessons.findIndex(l=>l.id==='l6');module.lessons.splice(after<0?module.lessons.length:after+1,0,{id:lesson33Id,title:lesson33Title,type:'reading',minutes:10,body:'## Самопроверка к уроку 3.3\nОткройте вкладку «Самопроверка» и ответьте на семь вопросов о положительном и отрицательном контролях. В шестом вопросе используйте учебный график.\n\nПосле отправки откроются результат, пояснения и таймкоды для повторения соответствующих эпизодов лекции.',videoUrl:'',resources:[],questions:[]});}
  course.layoutVersion=3;changed=true;
 }
 return changed;
}
