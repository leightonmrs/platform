import type { Course } from './course';

// One-time curriculum edit requested for the main PCR course. Persist the version
// so later author edits can choose a different arrangement without being undone.
export function movePCRVariantsToModuleOne(course: Course): boolean {
 if((course.layoutVersion ?? 0) >= 1) return false;
 const target=course.modules[0];
 const source=course.modules.find(m=>m.lessons.some(l=>l.id==='l3'));
 if(!target || !source || (source!==target && source.lessons.length===1)) return false;
 if(source!==target) {
  const index=source.lessons.findIndex(l=>l.id==='l3');
  const [lesson]=source.lessons.splice(index,1);
  target.lessons.push(lesson);
 }
 course.layoutVersion=1;
 return true;
}
