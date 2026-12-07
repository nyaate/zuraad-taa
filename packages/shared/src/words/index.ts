import type { WordEntry } from '../types/index.js';

export const DEFAULT_WORD_BANK: WordEntry[] = [
  // Animals
  { id: 'word_001', category: 'animals', difficulty: 'easy', mn: { display: 'Муур', aliases: ['муур', 'миур', 'muur'] }, en: { display: 'Cat', aliases: ['cat', 'kitty'] } },
  { id: 'word_002', category: 'animals', difficulty: 'easy', mn: { display: 'Нохой', aliases: ['нохой', 'nohoi', 'nokhoi'] }, en: { display: 'Dog', aliases: ['dog', 'puppy'] } },
  { id: 'word_003', category: 'animals', difficulty: 'easy', mn: { display: 'Морь', aliases: ['морь', 'mori', 'mor'] }, en: { display: 'Horse', aliases: ['horse', 'pony'] } },
  { id: 'word_004', category: 'animals', difficulty: 'easy', mn: { display: 'Загас', aliases: ['загас', 'zagas'] }, en: { display: 'Fish', aliases: ['fish'] } },
  { id: 'word_005', category: 'animals', difficulty: 'medium', mn: { display: 'Заан', aliases: ['заан', 'zaan'] }, en: { display: 'Elephant', aliases: ['elephant'] } },
  { id: 'word_006', category: 'animals', difficulty: 'medium', mn: { display: 'Тэмээ', aliases: ['тэмээ', 'temee'] }, en: { display: 'Camel', aliases: ['camel'] } },
  { id: 'word_007', category: 'animals', difficulty: 'medium', mn: { display: 'Оцон шувуу', aliases: ['оцон шувуу', 'пингвин', 'otson shuvuu'] }, en: { display: 'Penguin', aliases: ['penguin'] } },
  { id: 'word_008', category: 'animals', difficulty: 'hard', mn: { display: 'Хамелеон', aliases: ['хамелеон', 'гүрвэл'] }, en: { display: 'Chameleon', aliases: ['chameleon'] } },

  // Food
  { id: 'word_009', category: 'food', difficulty: 'easy', mn: { display: 'Бууз', aliases: ['бууз', 'buuz'] }, en: { display: 'Dumpling', aliases: ['dumpling', 'buuz', 'steamed dumpling'] } },
  { id: 'word_010', category: 'food', difficulty: 'easy', mn: { display: 'Хуушуур', aliases: ['хуушуур', 'huushuur', 'khuushuur'] }, en: { display: 'Fried Pie', aliases: ['fried pie', 'khuushuur', 'huushuur'] } },
  { id: 'word_011', category: 'food', difficulty: 'easy', mn: { display: 'Пицца', aliases: ['пицца', 'pizza'] }, en: { display: 'Pizza', aliases: ['pizza'] } },
  { id: 'word_012', category: 'food', difficulty: 'easy', mn: { display: 'Алим', aliases: ['алим', 'alim'] }, en: { display: 'Apple', aliases: ['apple'] } },
  { id: 'word_013', category: 'food', difficulty: 'easy', mn: { display: 'Зайрмаг', aliases: ['зайрмаг', 'zairmag'] }, en: { display: 'Ice Cream', aliases: ['ice cream', 'icecream'] } },
  { id: 'word_014', category: 'food', difficulty: 'medium', mn: { display: 'Сүүтэй цай', aliases: ['сүүтэй цай', 'цай', 'suutei tsai'] }, en: { display: 'Milk Tea', aliases: ['milk tea', 'tea'] } },
  { id: 'word_015', category: 'food', difficulty: 'medium', mn: { display: 'Бургер', aliases: ['бургер', 'гамбургер'] }, en: { display: 'Burger', aliases: ['burger', 'hamburger'] } },
  { id: 'word_016', category: 'food', difficulty: 'hard', mn: { display: 'Хорхог', aliases: ['хорхог', 'khorkhog', 'horhog'] }, en: { display: 'Khorkhog', aliases: ['khorkhog', 'bbq'] } },

  // Objects
  { id: 'word_017', category: 'objects', difficulty: 'easy', mn: { display: 'Нар', aliases: ['нар', 'nar'] }, en: { display: 'Sun', aliases: ['sun'] } },
  { id: 'word_018', category: 'objects', difficulty: 'easy', mn: { display: 'Машин', aliases: ['машин', 'mashin'] }, en: { display: 'Car', aliases: ['car', 'auto'] } },
  { id: 'word_019', category: 'objects', difficulty: 'easy', mn: { display: 'Утас', aliases: ['утас', 'гар утас', 'utas'] }, en: { display: 'Phone', aliases: ['phone', 'smartphone'] } },
  { id: 'word_020', category: 'objects', difficulty: 'easy', mn: { display: 'Ном', aliases: ['ном', 'nom'] }, en: { display: 'Book', aliases: ['book'] } },
  { id: 'word_021', category: 'objects', difficulty: 'medium', mn: { display: 'Гитаар', aliases: ['гитаар', 'гитар', 'guitar'] }, en: { display: 'Guitar', aliases: ['guitar'] } },
  { id: 'word_022', category: 'objects', difficulty: 'medium', mn: { display: 'Шүхэр', aliases: ['шүхэр', 'shukher', 'shuher'] }, en: { display: 'Umbrella', aliases: ['umbrella'] } },
  { id: 'word_023', category: 'objects', difficulty: 'medium', mn: { display: 'Робот', aliases: ['робот', 'robot'] }, en: { display: 'Robot', aliases: ['robot'] } },
  { id: 'word_024', category: 'objects', difficulty: 'hard', mn: { display: 'Цаг хугацааны машин', aliases: ['цаг хугацааны машин', 'цагийн машин'] }, en: { display: 'Time Machine', aliases: ['time machine'] } },

  // People
  { id: 'word_025', category: 'people', difficulty: 'easy', mn: { display: 'Эмч', aliases: ['эмч', 'emch'] }, en: { display: 'Doctor', aliases: ['doctor', 'medic'] } },
  { id: 'word_026', category: 'people', difficulty: 'easy', mn: { display: 'Багш', aliases: ['багш', 'bagsh'] }, en: { display: 'Teacher', aliases: ['teacher'] } },
  { id: 'word_027', category: 'people', difficulty: 'medium', mn: { display: 'Сансрын нисгэгч', aliases: ['сансрын нисгэгч', 'нисгэгч'] }, en: { display: 'Astronaut', aliases: ['astronaut', 'spaceman'] } },
  { id: 'word_028', category: 'people', difficulty: 'medium', mn: { display: 'Гал унтраагч', aliases: ['гал унтраагч'] }, en: { display: 'Firefighter', aliases: ['firefighter', 'fireman'] } },
  { id: 'word_029', category: 'people', difficulty: 'medium', mn: { display: 'Далайн дээрэмчин', aliases: ['далайн дээрэмчин', 'дээрэмчин'] }, en: { display: 'Pirate', aliases: ['pirate'] } },
  { id: 'word_030', category: 'people', difficulty: 'medium', mn: { display: 'Илбэчин', aliases: ['илбэчин'] }, en: { display: 'Magician', aliases: ['magician', 'wizard'] } },
  { id: 'word_031', category: 'people', difficulty: 'hard', mn: { display: 'Үл үзэгдэгч хүн', aliases: ['үл үзэгдэгч хүн', 'үл үзэгдэгч'] }, en: { display: 'Invisible Man', aliases: ['invisible man', 'invisible'] } },
  { id: 'word_032', category: 'people', difficulty: 'hard', mn: { display: 'Мөрдөгч', aliases: ['мөрдөгч', 'цагдаа'] }, en: { display: 'Detective', aliases: ['detective'] } },

  // Places
  { id: 'word_033', category: 'places', difficulty: 'easy', mn: { display: 'Сургууль', aliases: ['сургууль', 'surguuli'] }, en: { display: 'School', aliases: ['school'] } },
  { id: 'word_034', category: 'places', difficulty: 'easy', mn: { display: 'Далай', aliases: ['далай', 'dalai'] }, en: { display: 'Ocean', aliases: ['ocean', 'sea'] } },
  { id: 'word_035', category: 'places', difficulty: 'medium', mn: { display: 'Кино театр', aliases: ['кино театр', 'театр'] }, en: { display: 'Cinema', aliases: ['cinema', 'movie theater'] } },
  { id: 'word_036', category: 'places', difficulty: 'medium', mn: { display: 'Говь', aliases: ['говь', 'цөл', 'gobi'] }, en: { display: 'Desert', aliases: ['desert', 'gobi'] } },
  { id: 'word_037', category: 'places', difficulty: 'medium', mn: { display: 'Нисэх буудал', aliases: ['нисэх буудал', 'онгоцны буудал'] }, en: { display: 'Airport', aliases: ['airport'] } },
  { id: 'word_038', category: 'places', difficulty: 'hard', mn: { display: 'Сансрын станц', aliases: ['сансрын станц', 'сансар'] }, en: { display: 'Space Station', aliases: ['space station'] } },

  // Actions
  { id: 'word_039', category: 'actions', difficulty: 'easy', mn: { display: 'Унтах', aliases: ['унтах', 'untah'] }, en: { display: 'Sleeping', aliases: ['sleep', 'sleeping'] } },
  { id: 'word_040', category: 'actions', difficulty: 'easy', mn: { display: 'Бүжиглэх', aliases: ['бүжиглэх', 'бүжиг', 'bujigleh'] }, en: { display: 'Dancing', aliases: ['dance', 'dancing'] } },
  { id: 'word_041', category: 'actions', difficulty: 'medium', mn: { display: 'Загасчлах', aliases: ['загасчлах', 'загас барих'] }, en: { display: 'Fishing', aliases: ['fish', 'fishing'] } },
  { id: 'word_042', category: 'actions', difficulty: 'medium', mn: { display: 'Сэлэх', aliases: ['сэлэх', 'seleh'] }, en: { display: 'Swimming', aliases: ['swim', 'swimming'] } },
  { id: 'word_043', category: 'actions', difficulty: 'medium', mn: { display: 'Зураг дарах', aliases: ['зураг дарах', 'селфи', 'зураг авах'] }, en: { display: 'Taking a Selfie', aliases: ['selfie', 'taking a selfie', 'photo'] } },
  { id: 'word_044', category: 'actions', difficulty: 'hard', mn: { display: 'Цанаар гулгах', aliases: ['цанаар гулгах', 'цана'] }, en: { display: 'Skiing', aliases: ['ski', 'skiing'] } },

  // Funny
  { id: 'word_045', category: 'funny', difficulty: 'medium', mn: { display: 'Сансарт буй муур', aliases: ['сансарт буй муур', 'сансрын муур'] }, en: { display: 'Space Cat', aliases: ['space cat', 'astronaut cat'] } },
  { id: 'word_046', category: 'funny', difficulty: 'medium', mn: { display: 'Дугуйтай динозавр', aliases: ['дугуйтай динозавр', 'динозавр'] }, en: { display: 'Dinosaur on a Bike', aliases: ['dinosaur on a bike', 'dino bike'] } },
  { id: 'word_047', category: 'funny', difficulty: 'medium', mn: { display: 'Харь гарагийн хүн', aliases: ['харь гарагийн хүн', 'нло', 'алиен'] }, en: { display: 'Alien', aliases: ['alien', 'ufo'] } },
  { id: 'word_048', category: 'funny', difficulty: 'hard', mn: { display: 'Түгжрэлд орсон тэмээ', aliases: ['түгжрэлд орсон тэмээ', 'түгжрэл'] }, en: { display: 'Camel in Traffic', aliases: ['camel in traffic', 'traffic jam'] } },
  { id: 'word_049', category: 'funny', difficulty: 'hard', mn: { display: 'Кофе ууж буй нохой', aliases: ['кофе ууж буй нохой', 'кофе нохой'] }, en: { display: 'Dog Drinking Coffee', aliases: ['dog drinking coffee', 'coffee dog'] } },
  { id: 'word_050', category: 'funny', difficulty: 'medium', mn: { display: 'Банан дээр хальтрах', aliases: ['банан дээр хальтрах', 'хальтрах', 'банан'] }, en: { display: 'Slipping on a Banana', aliases: ['banana peel', 'slipping on a banana'] } },

  // Culture (Mongolian + Global)
  { id: 'word_051', category: 'culture', difficulty: 'easy', mn: { display: 'Монгол гэр', aliases: ['гэр', 'монгол гэр', 'ger'] }, en: { display: 'Yurt', aliases: ['yurt', 'ger'] } },
  { id: 'word_052', category: 'culture', difficulty: 'medium', mn: { display: 'Морин хуур', aliases: ['морин хуур', 'хуур', 'morin khuur'] }, en: { display: 'Horsehead Fiddle', aliases: ['horsehead fiddle', 'morin khuur', 'fiddle'] } },
  { id: 'word_053', category: 'culture', difficulty: 'medium', mn: { display: 'Бөх', aliases: ['бөх', 'монгол бөх', 'buh', 'bukh'] }, en: { display: 'Wrestler', aliases: ['wrestler', 'wrestling', 'bokh'] } },
  { id: 'word_054', category: 'culture', difficulty: 'medium', mn: { display: 'Сур харваа', aliases: ['сур харваа', 'нум сум', 'харваа'] }, en: { display: 'Archery', aliases: ['archery', 'bow and arrow'] } },
  { id: 'word_055', category: 'culture', difficulty: 'medium', mn: { display: 'Шагай', aliases: ['шагай', 'shagai'] }, en: { display: 'Ankle Bone', aliases: ['shagai', 'ankle bone'] } },
  { id: 'word_056', category: 'culture', difficulty: 'hard', mn: { display: 'Хурдан морь', aliases: ['хурдан морь', 'морины уралдаан'] }, en: { display: 'Horse Racing', aliases: ['horse racing', 'racehorse'] } },
];
