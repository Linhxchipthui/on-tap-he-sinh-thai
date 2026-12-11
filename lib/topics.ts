import { TOPICS, type Question, type Topic } from "./types";

const ALIASES: Record<string, Topic> = {
  tcb: "TCB",
  techcombank: "TCB",
  om: "OM",
  "one mount": "OM",
  onemount: "OM",
  mag: "MAG",
  masterise: "MAG",
  hst: "HST",
  chung: "HST",
  "hệ sinh thái": "HST",
};

/** Đọc trường chủ đề trong file nhập: "TCB", ["TCB","OM"], "Techcombank, One Mount"… */
export function parseTopics(raw: unknown): Topic[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/[,;/|]/) : [];
  const out = new Set<Topic>();
  for (const x of list) {
    if (typeof x !== "string") continue;
    const k = x.trim().toLowerCase();
    const t = ALIASES[k] ?? (TOPICS as string[]).find((tp) => tp.toLowerCase() === k);
    if (t) out.add(t as Topic);
  }
  return TOPICS.filter((t) => out.has(t));
}

/** Từ khóa nhận diện công ty. Một câu có thể thuộc nhiều công ty. */
const RULES: [Exclude<Topic, "HST">, RegExp][] = [
  [
    "TCB",
    /techcom|\bTCB|\bTCBS\b|TCGI|T-Shop|T-Health|Smartie|TÀI Studio|Jens Lottner|Hồ Hùng Anh|Eco Card|wePRO|weOlympic|HIPER|Đồng Trao|Đông Trao|Quỹ Chạm Yêu Thương|U-Point|iProtek|Tori\b|Visa Business|AI Thực [Cc]hiến|TCDesign|TERA\b|Hyper P|Nexus Wiki|One AI Capability|Overseas Talent|\bRBG\b|RM Capability|People Management Circle|CEO Award|HealthMate|Infinite Care|STBH|Chuyển tiền quốc tế|AI Enable/i,
  ],
  [
    "OM",
    /one ?mount|\bOM\b|\bOM\d|OMAI|OMRE|OMD\b|OMC\b|OneU|OneHousing|OneHub|OneTrust|VinID|VinShop|\bIVI|ISOFH|iSofH|SAKURA|MDP\b|NexNow|MobiFone|FDP\b|Sao Mộc|UPay|DORA\b|IOTek|Iotek|One Nexus|MediPlus|HackAIthon|Digital TPA|Kara|OMer|Builder Thực Chiến|AI Co-Building|vi phạm tuân thủ nghiêm trọng|Tuân thủ & Rủi ro hoạt động|RRPL|SKRR|KA\/SA|VNeCare|Inspirers/i,
  ],
  [
    "MAG",
    /masterise|masteri|\bMAG\b|\bMAG\d|LUMI[EÈ]RE|Gia Bình|GBIA|Grand Marina|The Rivus|The Grand|Ocean Park|Global City|Ocean City|Grand Coast|One Central|ELIE SAAB|Marriott|Ritz-Carlton|\bMCM\b|\bACC\b|\bCLMS\b|\bMDM\b|\bNSP\b|Hanoi Seasons|Học viện Kỹ thuật và Công nghệ an ninh|Routes World|Hubexo|U&A|Branded/i,
  ],
];

function textOf(q: Question): string {
  const parts = [q.question, q.explanation];
  if (q.type === "single" || q.type === "multi") parts.push(...q.options);
  else if (q.type === "match") q.pairs.forEach((p) => parts.push(p.left, p.right));
  else q.groups.forEach((g) => parts.push(g.name, ...g.items));
  return parts.join(" \n ");
}

const cache = new WeakMap<Question, Topic[]>();

/** Chủ đề của câu hỏi: dùng `topics` nếu đã gán, nếu không thì tự nhận diện theo từ khóa. */
export function topicsOf(q: Question): Topic[] {
  if (q.topics && q.topics.length) return q.topics;
  const hit = cache.get(q);
  if (hit) return hit;
  const text = textOf(q);
  const found: Topic[] = RULES.filter(([, re]) => re.test(text)).map(([t]) => t);
  const res: Topic[] = found.length ? found : ["HST"];
  cache.set(q, res);
  return res;
}

/** Lọc ngân hàng theo danh sách chủ đề (rỗng = tất cả). */
export function filterByTopics(bank: Question[], topics?: Topic[]): Question[] {
  if (!topics || topics.length === 0) return bank;
  const want = new Set(topics);
  return bank.filter((q) => topicsOf(q).some((t) => want.has(t)));
}

export function countByTopic(bank: Question[]): Record<Topic, number> {
  const c: Record<Topic, number> = { TCB: 0, OM: 0, MAG: 0, HST: 0 };
  bank.forEach((q) => topicsOf(q).forEach((t) => c[t]++));
  return c;
}
