import { lesson64SelfCheck,lesson64Id } from './self-check-lesson64-data';
import { lesson63SelfCheck,lesson63Id } from './self-check-lesson63-data';
import { lesson62SelfCheck,lesson62Id } from './self-check-lesson62-data';
import { lesson61SelfCheck,lesson61Id } from './self-check-lesson61-data';
import { lesson54SelfCheck,lesson54Id } from './self-check-lesson54-data';
import { lesson53SelfCheck,findLesson53 } from './self-check-lesson53-data';
import { lesson52SelfCheck,lesson52Id } from './self-check-lesson52-data';
import { lesson51SelfCheck,lesson51Id } from './self-check-lesson51-data';
import { lesson44SelfCheck,lesson44Id } from './self-check-lesson44-data';
import { lesson43SelfCheck,lesson43Id } from './self-check-lesson43-data';
import { lesson42SelfCheck,lesson42Id } from './self-check-lesson42-data';
import { lesson41SelfCheck,lesson41Id } from './self-check-lesson41-data';
import { lesson34SelfCheck,lesson34Id } from './self-check-lesson34-data';
import { lesson33SelfCheck,findLesson33 } from './self-check-lesson33-data';
import { lesson32SelfCheck,lesson32Id } from './self-check-lesson32-data';
import { lesson31SelfCheck,lesson31Id } from './self-check-lesson31-data';
import { lesson24SelfCheck,lesson24Id } from './self-check-lesson24-data';
import { lesson23SelfCheck,lesson23Id } from './self-check-lesson23-data';
import { lesson22SelfCheck,lesson22Id } from './self-check-lesson22-data';
import { lesson14SelfCheck,lesson14Id } from './self-check-lesson14-data';
import { lesson13SelfCheck } from './self-check-lesson13-data';
import { lesson12SelfCheck } from './self-check-lesson12-data';
import { allLessons,type Course,type SelfCheck } from './course';
// Authored teaching content transcribed from KAMLAB_1_1_Samoproverka(1).docx.
// Keep this module server-side; learner payloads must pass through hideAnswerKeys.
export const lesson11SelfCheck:SelfCheck={
 id:'pcr-lesson-1-1',title:'От кривой ПЦР к результату',
 subtitle:'Самопроверка к уроку 1.1 · 5 вопросов · около 10 минут',
 instructions:'В каждом вопросе выберите один ответ. Можно пользоваться конспектом урока.',
 closing:'Перед завершением проверьте, смогли ли вы объяснить, почему кривая образца и результат в бланке требуют разных проверок. При необходимости вернитесь к разделам конспекта «Как прочитать кривую» и «Проверка серии и образца».',
 stages:[
  {id:'curves',title:'От образца к графику',body:'Лаборатория получила учебный образец У-024. Цель качественного теста — выявить заданный фрагмент учебной РНК R с помощью ПЦР в реальном времени с обратной транскрипцией.',questions:[
   {id:'pcr11-q1',number:1,prompt:'Что здесь является мишенью исследования?',options:['Учебный образец У-024.','Фрагмент учебной РНК R.','Запись «обнаружена» в бланке.'],correct:1,explanation:'Мишень — фрагмент РНК R. У-024 — код образца. Запись «обнаружена» относится к результату, который появляется после проверки данных.'},
   {id:'pcr11-q2',number:2,prompt:'Как исходная РНК связана с графиком сигнала?',options:['Прибор переводит измеренный световой сигнал в копию ДНК.','ДНК-полимераза сразу копирует исходную РНК.','По РНК получают кДНК. Затем выбранный участок копируется, а прибор измеряет флуоресценцию в ходе циклов.'],correct:2,explanation:'Обратная транскрипция даёт кДНК. ДНК-полимераза копирует выбранный участок этой ДНК. Прибор считывает флуоресценцию по ходу циклов.'},
   {id:'pcr11-q3',number:3,prompt:'Программа показала кривые А и Б. Какой вывод можно сделать по рисунку?',image:{url:'/self-check/pcr-curves-lesson-1-1.png',alt:'Учебный график: флуоресценция по вертикали, циклы по горизонтали. Кривая А пересекает условный порог, кривая Б остаётся ниже. Числовой шкалы нет.',caption:'Условный график. Значения порога и циклов приведены без числовой шкалы.'},options:['Кривая А пересекла условный порог. Для вывода по образцу ещё нужны данные о контролях и принадлежности кривой.','По высоте кривой А уже можно назвать концентрацию мишени.','Низкой кривой Б достаточно, чтобы выдать результат «не обнаружено».'],correct:0,explanation:'По рисунку видно, что кривая А пересекла порог. Для результата нужно связать кривую с образцом и проверить контроли. Высота кривой сама по себе не даёт концентрацию. Кривая Б ещё не обосновывает отрицательный результат.'},
  ]},
  {id:'controls',title:'Проверка серии и запись в бланке',body:'Теперь известно, что кривая А относится к образцу У-024. Маркировка и канал проверены. В таблице приведены данные из этой же учебной серии.\n\nВ этой задаче серия, то есть один запуск прибора с образцами и контролями, считается недействительной, если в отрицательном контроле появился сигнал мишени.',table:{headers:['Контроль','Ожидали','Получили'],rows:[['Положительный','Сигнал мишени есть.','Сигнал мишени есть.'],['Отрицательный','Сигнала мишени нет.','Появился сигнал мишени.'],['Внутренний для У-024','Соответствует критериям.','Соответствует критериям.']]},questions:[
   {id:'pcr11-q4',number:4,prompt:'Как поступить с результатом У-024 в этой серии?',options:['Выдать «РНК R обнаружена», потому что кривая образца пересекла порог.','Приостановить выдачу и действовать по инструкции тест-системы.','Выдать «РНК R не обнаружена», потому что отрицательный контроль не прошёл.'],correct:1,explanation:'В отрицательном контроле ожидали отсутствие сигнала. По условию задачи его появление делает серию недействительной. По ней нельзя выдать «обнаружена» или «не обнаружена», даже если сигнал образца выглядит ожидаемо.'},
  ]},
  {id:'repeat',title:'Результаты повторного запуска',body:'После проверки выполнена новая серия. Все контроли соответствуют требованиям. Идентификация подтверждена, и сигнал У-024 отвечает критериям категории «обнаружено». Исследование качественное.',questions:[
   {id:'pcr11-q5',number:5,prompt:'Какую запись можно сделать по результатам повторной серии?',options:['В образце У-024 обнаружена высокая концентрация РНК R.','В исходном образце обнаружена кДНК, сведения об РНК R отсутствуют.','В учебном образце У-024 обнаружена РНК R.'],correct:2,explanation:'Повторная серия пригодна для интерпретации. Мишень качественного теста — РНК R. Полученная в ходе реакции кДНК нужна для копирования. Количественную оценку этот тест не даёт.'},
  ]},
 ],
};
export function attachDefaultSelfCheck(course:Course,courseId:string){
 if(courseId==='main')for(const [id,exercise] of [['l1',lesson11SelfCheck],['l2',lesson12SelfCheck],['l3',lesson13SelfCheck],[lesson14Id,lesson14SelfCheck],[lesson22Id,lesson22SelfCheck],[lesson23Id,lesson23SelfCheck],[lesson24Id,lesson24SelfCheck],[lesson31Id,lesson31SelfCheck],[lesson32Id,lesson32SelfCheck],[lesson34Id,lesson34SelfCheck],[lesson41Id,lesson41SelfCheck],[lesson42Id,lesson42SelfCheck],[lesson43Id,lesson43SelfCheck],[lesson44Id,lesson44SelfCheck],[lesson51Id,lesson51SelfCheck],[lesson52Id,lesson52SelfCheck],[lesson54Id,lesson54SelfCheck],[lesson61Id,lesson61SelfCheck],[lesson62Id,lesson62SelfCheck],[lesson63Id,lesson63SelfCheck],[lesson64Id,lesson64SelfCheck]] as const){const lesson=allLessons(course).find(l=>l.id===id);if(lesson&&lesson.selfCheck===undefined)lesson.selfCheck=structuredClone(exercise);}
 if(courseId==='main'){const lesson=findLesson33(course);if(lesson&&lesson.selfCheck===undefined)lesson.selfCheck=structuredClone(lesson33SelfCheck);}
 if(courseId==='main'){const lesson=findLesson53(course);if(lesson&&lesson.selfCheck===undefined)lesson.selfCheck=structuredClone(lesson53SelfCheck);}
 return course;
}
