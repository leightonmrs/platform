import Academy from './ui';
import { attachDefaultSelfCheck } from './self-check-data';
import { attachDefaultCaseStudy } from './case-study-data';
import { applyMainCourseContent } from './course-content';
import { initialCourse, hideAnswerKeys } from './course';
export const dynamic = 'force-dynamic';
export default function Home() {
  const preview = structuredClone(initialCourse);
  applyMainCourseContent(preview);
  attachDefaultSelfCheck(preview,'main');
  attachDefaultCaseStudy(preview,'main');
  hideAnswerKeys(preview);
  return <Academy initial={preview} />;
}
