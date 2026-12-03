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
 return changed;
}
