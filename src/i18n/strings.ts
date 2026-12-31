import type { CatalogKind } from '@/domain/models/catalog';
import type { Category, Wall } from '@/domain/models/project';
import type { IssueCode } from '@/domain/validation/validate';

const en = {
  appName: 'Room Planner',
  projects: 'Projects', newProject: 'New room', sampleName: 'My bedroom', open: 'Open', rename: 'Rename', duplicate: 'Duplicate', delete: 'Delete',
  cancel: 'Cancel', create: 'Create room', done: 'Done', close: 'Close', undo: 'Undo', redo: 'Redo', back: 'Back to projects',
  projectName: 'Room name', copyOf: '{name} copy', deleteProjectAsk: 'Delete “{name}” and all its layouts?', deletedProject: 'Deleted “{name}”',
  unreadable: 'This project cannot be read. It was left untouched.', noProjects: 'No rooms yet. Start with your own measurements.', openSample: 'Open the example room',
  storageFailed: 'This browser is blocking local storage, so your work will be lost when you close the page.', piecesCount: '{n} pieces', language: 'العربية',
  saving: 'Saving', saved: 'Saved on this device', saveError: 'Not saved', retry: 'Try again',
  view2d: 'Plan', view3d: '3D', camTop: 'From above', camCorner: 'Corner', camInside: 'Inside',
  furniture: 'Furniture', room: 'Room', openings: 'Doors and windows', layouts: 'Layouts', checks: 'Checks', properties: 'Properties',
  layout: 'Layout {name}', addLayout: 'New layout from this one', deleteLayout: 'Delete layout {name}',
  width: 'Width', length: 'Length', depth: 'Depth', height: 'Height', ceiling: 'Ceiling height', wallThickness: 'Wall thickness', wallColor: 'Wall colour', floorColor: 'Floor colour',
  cm: 'cm', position: 'Position', fromLeft: 'Centre from left', fromTop: 'Centre from top', rotation: 'Rotation', rotate: 'Turn 90°', color: 'Colour', name: 'Name', category: 'Category', elevation: 'Height from floor',
  clearance: 'Free space it needs', clearanceFront: 'In front', clearanceSide: 'On one side', clearanceHint: 'Set to 0 to switch the check off.',
  addDoor: 'Add door', addWindow: 'Add window', door: 'Door', window: 'Window', wall: 'Wall', offset: 'From the wall’s start', sill: 'Sill height', hinge: 'Hinge', hingeStart: 'Start', hingeEnd: 'End', swing: 'Opens', swingIn: 'Into the room', swingOut: 'Outwards',
  custom: 'Your own piece', customAdd: 'Add to room', searchFurniture: 'Search furniture', noMatch: 'Nothing matches “{q}”. Add it as your own piece with its real size.',
  allClear: 'No conflicts found', allClearHint: 'Checked: walls, collisions, free space, doors and windows.', errors: '{n} to fix', warnings: '{n} to review', selectHint: 'Pick a piece to move, turn or measure it.',
  snap: 'Snap', grid: 'Grid', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit room', measured: 'Free space around it', emptyRoom: 'Your room is empty. Add the first piece.', addFurniture: 'Add furniture',
  loading3d: 'Building the room', no3d: 'This device cannot show 3D. The plan view has everything.', crashed: 'Something went wrong in this view.', editSize: 'Edit', limits: 'Between {min} and {max}',
};
export type StringKey = keyof typeof en;

const ar: Record<StringKey, string> = {
  appName: 'مخطط الأوضة',
  projects: 'الأوض', newProject: 'أوضة جديدة', sampleName: 'أوضتي', open: 'افتح', rename: 'غيّر الاسم', duplicate: 'نسخة', delete: 'امسح',
  cancel: 'إلغاء', create: 'اعمل الأوضة', done: 'تمام', close: 'اقفل', undo: 'رجوع', redo: 'إعادة', back: 'كل الأوض',
  projectName: 'اسم الأوضة', copyOf: 'نسخة من {name}', deleteProjectAsk: 'تمسح «{name}» بكل تخطيطاتها؟', deletedProject: 'اتمسحت «{name}»',
  unreadable: 'الملف ده مش بيتقري. سيبناه زي ما هو.', noProjects: 'مفيش أوض لسه. ابدأ بمقاسات أوضتك.', openSample: 'افتح الأوضة المثال',
  storageFailed: 'المتصفح قافل التخزين، فالشغل هيضيع لما تقفل الصفحة.', piecesCount: '{n} قطعة', language: 'English',
  saving: 'بيحفظ', saved: 'محفوظ على الجهاز', saveError: 'ماتحفظش', retry: 'جرّب تاني',
  view2d: 'رسم', view3d: 'مجسم', camTop: 'من فوق', camCorner: 'من الركن', camInside: 'من جوه',
  furniture: 'الأثاث', room: 'الأوضة', openings: 'أبواب وشبابيك', layouts: 'التخطيطات', checks: 'المراجعة', properties: 'الخصائص',
  layout: 'تخطيط {name}', addLayout: 'تخطيط جديد من ده', deleteLayout: 'امسح تخطيط {name}',
  width: 'العرض', length: 'الطول', depth: 'العمق', height: 'الارتفاع', ceiling: 'ارتفاع السقف', wallThickness: 'سُمك الحيطة', wallColor: 'لون الحيطة', floorColor: 'لون الأرض',
  cm: 'سم', position: 'المكان', fromLeft: 'المنتصف من اليسار', fromTop: 'المنتصف من فوق', rotation: 'الدوران', rotate: 'لف 90°', color: 'اللون', name: 'الاسم', category: 'النوع', elevation: 'الارتفاع عن الأرض',
  clearance: 'المساحة اللي محتاجها', clearanceFront: 'قدامه', clearanceSide: 'من جنب واحد', clearanceHint: 'اكتب 0 لو مش عايز المراجعة دي.',
  addDoor: 'باب', addWindow: 'شباك', door: 'باب', window: 'شباك', wall: 'الحيطة', offset: 'من أول الحيطة', sill: 'ارتفاع الجلسة', hinge: 'المفصلات', hingeStart: 'الأول', hingeEnd: 'الآخر', swing: 'بيفتح', swingIn: 'لجوه الأوضة', swingOut: 'لبره',
  custom: 'قطعة بمقاسك', customAdd: 'ضيفها للأوضة', searchFurniture: 'دوّر في الأثاث', noMatch: 'مفيش «{q}». ضيفها كقطعة بمقاسها الحقيقي.',
  allClear: 'مفيش تعارض', allClearHint: 'اتراجع: الحيطان، التصادم، المساحات، الأبواب والشبابيك.', errors: '{n} لازم تتصلح', warnings: '{n} محتاجة نظرة', selectHint: 'اختار قطعة عشان تحركها أو تلفها أو تقيسها.',
  snap: 'التصاق', grid: 'الشبكة', zoomIn: 'قرّب', zoomOut: 'بعّد', fit: 'الأوضة كلها', measured: 'المساحة الفاضية حواليها', emptyRoom: 'الأوضة فاضية. ضيف أول قطعة.', addFurniture: 'ضيف أثاث',
  loading3d: 'بنجهّز الأوضة', no3d: 'الجهاز ده مش بيعرض المجسم. الرسم فيه كل حاجة.', crashed: 'حصلت مشكلة في العرض ده.', editSize: 'عدّل', limits: 'من {min} لـ {max}',
};

export type Lang = 'ar' | 'en';
export const STRINGS: Record<Lang, Record<StringKey, string>> = { en, ar };

export const CATEGORY_NAMES: Record<Lang, Record<Category, string>> = {
  en: { bed: 'Beds', wardrobe: 'Wardrobes', nightstand: 'Nightstands', desk: 'Desks', chair: 'Chairs', dresser: 'Dressers', bookcase: 'Bookcases', sofa: 'Sofas', storage: 'Storage', mirror: 'Mirrors', rug: 'Rugs', decor: 'Decor' },
  ar: { bed: 'سراير', wardrobe: 'دواليب', nightstand: 'كومودينو', desk: 'مكاتب', chair: 'كراسي', dresser: 'تسريحات', bookcase: 'مكتبات', sofa: 'كنب', storage: 'تخزين', mirror: 'مرايات', rug: 'سجاد', decor: 'ديكور' },
};
export const WALL_NAMES: Record<Lang, Record<Wall, string>> = {
  en: { north: 'Top', east: 'Right', south: 'Bottom', west: 'Left' },
  ar: { north: 'فوق', east: 'يمين', south: 'تحت', west: 'يسار' },
};
export const KIND_NAMES: Record<Lang, Record<CatalogKind, string>> = {
  en: {
    'bed-single': 'Bed 120', 'bed-double': 'Bed 160', wardrobe: 'Wardrobe', 'wardrobe-sliding': 'Sliding wardrobe', nightstand: 'Nightstand', desk: 'Desk', chair: 'Desk chair', stool: 'Stool', vanity: 'Dressing table', dresser: 'Dresser',
    bookcase: 'Tall bookcase', 'bookcase-low': 'Low bookcase', sofa: 'Sofa', armchair: 'Armchair', cabinet: 'Cabinet', basket: 'Basket', 'mirror-standing': 'Standing mirror', 'mirror-round': 'Round mirror', rug: 'Rug', 'rug-cloud': 'Cloud rug',
    plant: 'Plant', 'floor-lamp': 'Floor lamp', 'table-lamp': 'Table lamp', 'plant-small': 'Small plant', monitor: 'Monitor', laptop: 'Laptop', books: 'Books', 'wall-shelf': 'Wall shelf', poster: 'Picture',
  },
  ar: {
    'bed-single': 'سرير 120', 'bed-double': 'سرير 160', wardrobe: 'دولاب ضلف', 'wardrobe-sliding': 'دولاب جرار', nightstand: 'كومودينو', desk: 'مكتب', chair: 'كرسي مكتب', stool: 'كرسي صغير', vanity: 'تسريحة', dresser: 'شوفونيرة',
    bookcase: 'مكتبة عالية', 'bookcase-low': 'مكتبة واطية', sofa: 'كنبة', armchair: 'فوتيه', cabinet: 'وحدة تخزين', basket: 'سبت', 'mirror-standing': 'مراية واقفة', 'mirror-round': 'مراية مدورة', rug: 'سجادة', 'rug-cloud': 'سجادة سحابة',
    plant: 'زرعة كبيرة', 'floor-lamp': 'أباجورة أرض', 'table-lamp': 'أباجورة', 'plant-small': 'زرعة صغيرة', monitor: 'شاشة', laptop: 'لابتوب', books: 'كتب', 'wall-shelf': 'رف حيطة', poster: 'برواز',
  },
};

/** {a} and {b} are piece names, {cm} and {needed} are centimetres. Each says what is wrong and what to do. */
export const ISSUE_TEXT: Record<Lang, Record<IssueCode, string>> = {
  en: {
    OUT_OF_ROOM: '{a} goes {cm} cm past the wall. Move it back inside.',
    TOO_TALL: '{a} is {cm} cm taller than the ceiling.',
    COLLISION: '{a} and {b} overlap by {cm} cm.',
    CLEARANCE_FRONT: '{a} has {cm} cm free in front. It needs {needed} cm.',
    CLEARANCE_SIDE: '{a} has {cm} cm free beside it. Keep {needed} cm on one side.',
    DOOR_SWING: '{a} is in the way of the door when it opens.',
    DOOR_BLOCKED: '{a} blocks the way in through the door.',
    WINDOW_BLOCKED: '{a} hides {cm} cm of the window.',
    OPENING_OUT_OF_WALL: '{a} goes {cm} cm past the end of its wall.',
    OPENING_TOO_TALL: '{a} is {cm} cm higher than the ceiling.',
    OPENING_OVERLAP: '{a} and {b} overlap by {cm} cm on the same wall.',
  },
  ar: {
    OUT_OF_ROOM: '{a} خارج الحيطة بـ {cm} سم. رجّعه لجوه.',
    TOO_TALL: '{a} أعلى من السقف بـ {cm} سم.',
    COLLISION: '{a} و{b} داخلين في بعض {cm} سم.',
    CLEARANCE_FRONT: 'قدام {a} فاضي {cm} سم، ومحتاج {needed}.',
    CLEARANCE_SIDE: 'جنب {a} فاضي {cm} سم. سيب {needed} من ناحية واحدة.',
    DOOR_SWING: '{a} في سكة الباب وهو بيفتح.',
    DOOR_BLOCKED: '{a} سادد مدخل الباب.',
    WINDOW_BLOCKED: '{a} مغطي {cm} سم من الشباك.',
    OPENING_OUT_OF_WALL: '{a} خارج عن الحيطة بـ {cm} سم.',
    OPENING_TOO_TALL: '{a} أعلى من السقف بـ {cm} سم.',
    OPENING_OVERLAP: '{a} و{b} فوق بعض {cm} سم على نفس الحيطة.',
  },
};

export function fill(text: string, params: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}
