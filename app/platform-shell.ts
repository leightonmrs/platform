import { PLATFORM_NAME,type Course } from './course';
// Public bootstrap contains no teaching content. Authorized course data comes
// exclusively from /api/state after the server checks the visitor's identity.
export const platformShell:Course={title:'Каталог курсов КАМЛАБ',subtitle:'Выберите курс и войдите в личный кабинет.',organization:PLATFORM_NAME,author:'КАМЛАБ',level:'Обучение после регистрации',passScore:80,modules:[]};
