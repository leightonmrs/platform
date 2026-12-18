import type { Course, SelfCheck, SelfCheckStage } from './course';
import { test12 } from './hematology-test-12';
import { test13 } from './hematology-test-13';

type LessonTest = Pick<SelfCheck, 'instructions' | 'closing' | 'reading'> & { stage: SelfCheckStage };

// Source: KAMLAB_Samoproverka_40_s_otvetami(1).docx, lessons 1.1–1.3.
// The photograph is the annotated original embedded in the document.
export const hematologyModule1Id = 'b4d87c67-02e7-4a30-90f4-63f8a0c01b82';
const courseId = '60c41406-910e-4a65-ba45-25f11b561261';
const lesson11Id = '4f5aa79a-9d60-4677-ab27-37197a8190da';

const writtenInstructions = 'Напишите ответ своими словами и отправьте его.';

const practiceNotice = '\n\nДополнительное задание из видеолекции выполняется письменно. Ответ и разбор открываются после отправки; это задание не входит в автоматический балл.';

export const module1Practice: { number: string; title: string; reading?: SelfCheck['reading']; stage: SelfCheckStage; test?: LessonTest }[] = [
  {
    number: '1.1', title: 'Клетки периферической крови',
    reading: [
      { title: 'MedlinePlus · Общий анализ крови', url: 'https://medlineplus.gov/ency/article/003642.htm' },
      { title: 'Микрофотография · El*Falaf · Wikimedia Commons', url: 'https://commons.wikimedia.org/?curid=155510461' },
      { title: 'Лицензия микрофотографии · CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0' },
    ],
    stage: {
      id: 'hematology-m1-video-practice-11',
      title: 'Распознавание клеток на микрофотографии',
      body: 'На микрофотографии мазка крови три объекта отмечены цифрами. Используйте обозначения RBC, WBC и PLT.',
      image: {
        url: '/self-check/hematology-micrograph-lesson-1-1.png',
        alt: 'Микрофотография мазка крови: три объекта обозначены стрелками с цифрами 1, 2 и 3.',
        caption: 'Метки и стрелки нанесены на фотографию. Источник: El*Falaf, CC BY 4.0. Ссылки на оригинал и лицензию приведены ниже.',
      },
      questions: [{
        id: 'hematology-m1-video-answer-11', number: 1, kind: 'open',
        prompt: 'Запишите обозначения по порядку меток. Какой объект играет ключевую роль в первичной остановке кровотечения? Назовите его видимый признак.',
        explanation: '1 — WBC (лимфоцит), 2 — PLT (тромбоцит), 3 — RBC (эритроцит). В образовании тромбоцитарной пробки участвует объект 2.\n\nТромбоцит заметно меньше эритроцита. В нём видна зернистость. У лимфоцита крупное ядро, у эритроцита заметно центральное просветление.',
        rubric: [
          'Обозначения записаны по порядку: 1 — WBC (лимфоцит), 2 — PLT (тромбоцит), 3 — RBC (эритроцит).',
          'В первичной остановке кровотечения участвует объект 2 — тромбоцит.',
          'Назван видимый признак тромбоцита: он заметно меньше эритроцита, в нём видна зернистость.',
        ],
      }],
    },
  },
  {
    number: '1.2', title: 'Как читать бланк ОАК',
    test: test12,
    stage: {
      id: 'hematology-m1-video-practice-12',
      title: 'Перенос показателей в новую форму',
      body: 'В бланке О-15 указаны Hb 12,8 г/дл и Hct 0,41 л/л. В новой форме у поля HGB напечатано «г/л», у поля HCT — «%».',
      questions: [{
        id: 'hematology-m1-video-answer-12', number: 1, kind: 'open',
        prompt: 'Какие числа вы внесёте в поля HGB и HCT? Укажите единицы измерения и проверьте оба результата обратным переводом.',
        explanation: 'HGB — 128 г/л. HCT — 41 %. В поля с готовыми единицами внесите 128 и 41 соответственно.\n\nДля HGB умножьте 12,8 на 10. Для HCT умножьте 0,41 на 100. Обратная проверка даёт 128 ÷ 10 = 12,8 г/дл и 41 ÷ 100 = 0,41 л/л.',
        rubric: [
          'В поле HGB внесено 128; указана единица г/л.',
          'В поле HCT внесено 41; указана единица %.',
          'Проверены оба обратных перевода: 128 ÷ 10 = 12,8 г/дл и 41 ÷ 100 = 0,41 л/л.',
        ],
      }],
    },
  },
  {
    number: '1.3', title: 'Референсные интервалы',
    test: test13,
    reading: [{ title: 'Передача результатов высокого риска', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4745612/' }],
    stage: {
      id: 'hematology-m1-video-practice-13',
      title: 'Выбор референсной строки и проверка уведомлений',
      body: 'Карточка Р-22. Пациентке 15 лет, исследование выполнено методом М1. Стрелка вверх на бланке обозначает превышение референсного интервала. По данным раздела уведомлений критерии срочной передачи не выполнены.',
      tableCaption: 'Строки справочника для карточки Р-22',
      table: {
        headers: ['Строка', 'Группа в задаче', 'Метод'],
        rows: [['Р1', '6–11 лет, общая строка', 'М1'], ['Р2', '12–17 лет, девушки', 'М1'], ['Р3', '12–17 лет, юноши', 'М1'], ['Р4', 'Взрослые женщины', 'М1']],
      },
      questions: [{
        id: 'hematology-m1-video-answer-13', number: 1, kind: 'open',
        prompt: 'Какую строку справочника выберете? Требуется ли срочное сообщение? Обоснуйте каждое решение.',
        explanation: 'Подходит строка Р2. Отметку о превышении нужно сохранить. Срочное уведомление по условиям задачи не требуется.\n\nДля Р2 совпадают возраст (15 лет), пол (девушки 12–17 лет) и метод М1. Стрелка указывает на превышение референсного интервала. Критерии срочного уведомления проверяют отдельно, и в этой задаче они не выполнены.',
        rubric: [
          'Выбрана строка Р2: совпадают возраст 15 лет, пол и метод М1.',
          'Сохранена отметка о превышении референсного интервала.',
          'Указано, что срочное сообщение по условиям задачи не требуется: критерии уведомления проверяют отдельно, здесь они не выполнены.',
        ],
      }],
    },
  },
];

function normalizedTitle(title: string) {
  return title.toLocaleLowerCase('ru-RU').replace(/^\s*1[.,][123]\s*[.\-–—:]?\s*/, '').trim();
}

function addReading(exercise: SelfCheck, reading: SelfCheck['reading']) {
  for (const link of reading ?? []) {
    exercise.reading ??= [];
    if (!exercise.reading.some(r => r.url === link.url)) exercise.reading.push({ ...link });
  }
}

function addPractice(exercise: SelfCheck, item: typeof module1Practice[number]) {
  const stage = structuredClone(item.stage);
  const lastNumber = Math.max(0, ...exercise.stages.flatMap(s => s.questions.map(q => q.number)));
  stage.questions.forEach((q, i) => { q.number = lastNumber + i + 1; });
  const previous = exercise.stages.at(-1);
  if (previous && previous.nextLabel === undefined) previous.nextLabel = 'Перейти к заданию из видеолекции';
  exercise.stages.push(stage);
  const questions = exercise.stages.flatMap(s => s.questions);
  const written = questions.filter(q => q.kind === 'open').length;
  exercise.subtitle = `Самопроверка к уроку ${item.number} · Тестовых вопросов: ${questions.length - written} · Письменных заданий: ${written}`;
  exercise.instructions += practiceNotice;
  addReading(exercise, item.reading);
}

function addTest(exercise: SelfCheck, test: LessonTest, number: string) {
  const stages = exercise.stages;
  const existing = stages.flatMap(s => s.questions);
  if (stages.some(s => s.id === test.stage.id) ||
      existing.some(q => test.stage.questions.some(t => t.id === q.id))) return;

  // Keep authored prompts, rubrics and response IDs, including saved written-only exercises.
  stages.unshift(structuredClone(test.stage));
  let index = 0;
  for (const stage of stages) {
    for (const question of stage.questions) question.number = ++index;
  }
  const written = existing.filter(q => q.kind === 'open').length;
  exercise.subtitle = `Самопроверка к уроку ${number} · Тестовых вопросов: ${index - written} · Письменных заданий: ${written}`;
  const instructions = test.instructions + ' Затем выполните письменное задание. Оно не входит в балл за тест. После отправки откроются результат и разбор всех ответов.';
  exercise.instructions = exercise.instructions.startsWith(writtenInstructions)
    ? instructions : instructions + '\n\n' + exercise.instructions;
  exercise.closing += '\n\n' + test.closing;
  addReading(exercise, test.reading);
}

export function attachHematologyModule1Practice(course: Course, id: string) {
  if (id !== courseId) return course;
  const module = course.modules.find(m => m.id === hematologyModule1Id);
  if (!module) return course;
  for (const item of module1Practice) {
    // New lessons have author-generated IDs; use their unique title within this
    // specific live module, keeping every existing lesson ID and its position.
    const saved = module.lessons.filter(l => l.selfCheck?.stages.some(s => s.id === item.stage.id || s.id === item.test?.stage.id));
    let candidates = saved.length ? saved : module.lessons.filter(l => item.number === '1.1'
      ? l.id === lesson11Id
      : normalizedTitle(l.title).startsWith(item.title.toLocaleLowerCase('ru-RU')));
    if (item.test && !candidates.length) {
      candidates = module.lessons.filter(l => l.title.trim().match(/^1[.,]([23])(?!\d)/)?.[1] === item.number.at(-1));
    }
    if (candidates.length !== 1) continue;
    const lesson = candidates[0];
    if (lesson.selfCheck === null) continue;
    if (!lesson.selfCheck) lesson.selfCheck = {
      id: `hematology-lesson-${item.number.replace('.', '-')}`,
      title: item.title, subtitle: `Самопроверка к уроку ${item.number}`,
      instructions: 'Напишите ответ своими словами и отправьте его. После отправки откроются правильный ответ, пояснение и критерии для сравнения. Письменный ответ не получает автоматическую оценку.',
      durationLabel: 'Без ограничения времени',
      closing: 'Сравните свой ответ с разбором. При необходимости вернитесь к материалу урока и повторите попытку.',
      stages: [],
    };
    const exercise = lesson.selfCheck;
    const hasPractice = exercise.stages.some(s => s.id === item.stage.id ||
      s.questions.some(q => q.id === item.stage.questions[0].id));
    if (!hasPractice) addPractice(exercise, item);
    if (item.test) addTest(exercise, item.test, item.number);
  }
  return course;
}
