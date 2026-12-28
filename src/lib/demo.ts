import "server-only";
import { getDb, type Tx } from "./db";
import { seedApprovalDemo, seedTeams } from "./db/seed";
import { DEMO_PLAYER_ID } from "./demo-ids";
import { awardBadges } from "./player-badges";
import { getPlayerStats } from "./players";
import { syncLevels } from "./progress";
import { praisesFor } from "./praise";
import { backfillXp } from "./xp";

/*
 * Rehberli demo turu için örnek veri.
 *
 * "Demoyu Başlat" her basıldığında yalnızca kimliği "demo-" ile başlayan maçlar silinip şimdiki zamana göre
 * yeniden oluşturulur (katılımlar, oylar, MVP oyları ve S.O.S çağrıları maçla birlikte silinir).
 * Gerçek kullanıcıların maçlarına ve verilerine dokunulmaz.
 *
 * Kurulan senaryo (demo oyuncusu: Atahan):
 * - Son 3 haftanın maçları: katılımı oylarla onaylı → haftalık seri ve sezon XP'si dolu görünür.
 * - "demo-son-mac": 4 saat önce oynanmış (ana sayfa akışında görünmez), Atahan henüz değerlendirmemiş → Takımı Değerlendir + MVP.
 * - "demo-sos-mac": 3 saat sonra başlayacak, 1 kişi eksik, açık S.O.S çağrısı → Bildirimler'den kabul edilir.
 * - "atahan-pazar-maci": Atahan'ın organizatörü olduğu onaylı katılımlı maç ve 3 bekleyen istek → İstekleri Yönet.
 */

export { DEMO_PLAYER_ID } from "./demo-ids";
const HOUR = 3_600_000;

type Lineup = [player: string, position?: string, x?: number, y?: number][];

const SEVEN: Lineup = [
  ["atahan", "Snt", 50, 15],
  ["ahmet", "SolO", 22, 33],
  ["can", "SağO", 78, 33],
  ["emre", "OS", 50, 50],
  ["burak", "Stp", 28, 67],
  ["mert", "Stp", 72, 67],
  ["oguz", "Klc", 50, 88],
];

/** Aynı anda iki sıfırlama birbirinin maçlarını ezmesin diye kullanılan kilidin numarası (yalnızca bu iş için) */
const RESET_LOCK = 20261228;

export async function resetDemo(now = new Date()) {
  const db = await getDb();
  await seedTeams(db); // silinmişse örnek takımlar ve davet geri gelir

  /*
   * Silme ve yeniden kurma tek işlemdedir: turu izleyen kimse yarım kalmış demo görmez.
   * Kilit alınamazsa başka biri şu anda aynı sıfırlamayı yapıyordur; beklemek ya da hata vermek yerine onun kurduğu demo kullanılır.
   */
  const done = await db.transaction(async (tx) => {
    const [{ locked }] = await tx.query<{ locked: boolean }>("SELECT pg_try_advisory_xact_lock($1) AS locked", [RESET_LOCK]);
    if (locked) await rebuildDemo(tx, now);
    return locked;
  });
  if (!done) return;
  await syncLevels();

  // Demo oyuncusunun rozetleri baştan hesaplanır: turda S.O.S'u kabul edince "İlk Yardım" yeniden kazanılabilsin
  await db.query("DELETE FROM user_badges WHERE player_id = $1", [DEMO_PLAYER_ID]);
  await awardBadges(DEMO_PLAYER_ID, await getPlayerStats(DEMO_PLAYER_ID));
}

/** Satırları tek INSERT ile ekler (satır başına ayrı sorgu yerine): işlem kısa sürer, kilit az tutulur */
async function insertRows(tx: Tx, sql: string, rows: unknown[][]) {
  const width = rows[0].length;
  const values = rows.map((_, r) => `(${Array.from({ length: width }, (_, c) => `$${r * width + c + 1}`).join(", ")})`).join(", ");
  await tx.query(`${sql} VALUES ${values} ON CONFLICT DO NOTHING`, rows.flat());
}

async function rebuildDemo(tx: Tx, now: Date) {
  // Maç silinince puan geçmişi satırı kalır (ON DELETE SET NULL); silinmezse yeni kurulan maçın XP'si eski tarihle kalırdı
  await tx.query("DELETE FROM xp_transactions WHERE ref_key LIKE 'match:demo-%' OR ref_key = 'match:atahan-pazar-maci'");
  await tx.query("DELETE FROM matches WHERE id LIKE 'demo-%' OR id = 'atahan-pazar-maci'");
  await seedApprovalDemo(tx);

  // Satırlar önce listelerde toplanır, en sonda dört sorguyla eklenir
  const matches: unknown[][] = [];
  const participants: unknown[][] = [];
  const reviews: unknown[][] = [];
  const mvpVotes: unknown[][] = [];

  const addMatch = (m: {
    id: string;
    venue: string;
    title: string;
    format: string;
    sport?: string;
    startsAt: Date;
    capacity: number;
    organizer: string;
    note: string;
    lineup: Lineup;
  }) => {
    matches.push([m.id, m.venue, m.title, m.sport ?? "futbol", m.format, m.startsAt.toISOString(), 100, m.capacity, 5, m.organizer, m.note]);
    for (const [i, [player, position, x, y]] of m.lineup.entries()) {
      participants.push([m.id, player, position ?? null, x ?? null, y ?? null, new Date(m.startsAt.getTime() - (48 - i) * HOUR).toISOString()]);
    }
  };
  const review = (matchId: string, reviewer: string, target: string, attended: boolean, praise: string | null = null) =>
    reviews.push([matchId, reviewer, target, attended, praise]);
  const mvpVote = (matchId: string, voter: string, target: string) => mvpVotes.push([matchId, voter, target]);

  // 1) Son üç haftanın maçları: herkesin katılımı 3 takım arkadaşının "Geldi" oyuyla onaylı
  const historyMvp = ["oguz", "can", "ahmet"];
  const praises = praisesFor("futbol").map((p) => p.id); // 6 beceri + Centilmen: radarın bütün eksenleri dolsun
  for (let week = 1; week <= 3; week++) {
    const id = `demo-gecmis-${week}`;
    addMatch({
      id,
      venue: week === 2 ? "kmaras-merkez" : "elbistan-sentetik",
      title: `${week} Hafta Önceki Maç`,
      format: "7v7",
      startsAt: new Date(now.getTime() - week * 7 * 24 * HOUR - HOUR),
      capacity: 14,
      organizer: "ahmet",
      note: "Demo turu için örnek geçmiş maç.",
      lineup: SEVEN,
    });
    const ids = SEVEN.map(([p]) => p);
    for (const [i, target] of ids.entries()) {
      for (let k = 1; k <= 3; k++) {
        const reviewer = ids[(i + k) % ids.length];
        review(id, reviewer, target, true, k < 3 ? praises[(i + week + k * 2) % praises.length] : null);
      }
    }
    const mvp = historyMvp[week - 1];
    const voters = ids.filter((p) => p !== mvp).slice(0, 2);
    for (const voter of voters) mvpVote(id, voter, mvp);
  }

  // 1b) Basketbol ve tenis geçmişi: profildeki branş sekmelerinde de radar ve Maç Geçmişi dolu görünsün
  const others: { id: string; sport: "basketbol" | "tenis"; venue: string; title: string; format: string; days: number; lineup: Lineup }[] = [
    {
      id: "demo-gecmis-basket",
      sport: "basketbol",
      venue: "kmaras-kapali",
      title: "Salı Akşamı Basket",
      format: "3v3",
      days: 10,
      lineup: [["atahan", "Şut", 17, 60], ["ahmet", "OK", 50, 82], ["can", "Pvt", 35, 30], ["emre"], ["burak"], ["mert"]],
    },
    {
      id: "demo-gecmis-tenis",
      sport: "tenis",
      venue: "elbistan-tenis",
      title: "Hafta Sonu Çiftler",
      format: "Çiftler",
      days: 5,
      lineup: [["atahan", "Kort", 72, 80], ["emre", "Kort", 28, 80], ["can", "Kort", 28, 20], ["mert", "Kort", 72, 20]],
    },
  ];
  for (const o of others) {
    addMatch({
      id: o.id,
      venue: o.venue,
      title: o.title,
      format: o.format,
      sport: o.sport,
      startsAt: new Date(now.getTime() - o.days * 24 * HOUR),
      capacity: o.lineup.length,
      organizer: o.lineup[1][0],
      note: "Demo turu için örnek geçmiş maç.",
      lineup: o.lineup,
    });
    const ids = o.lineup.map(([p]) => p);
    const skills = praisesFor(o.sport).filter((p) => p.axis).map((p) => p.id);
    for (const [i, target] of ids.entries()) {
      for (let k = 1; k <= 3; k++) {
        review(o.id, ids[(i + k) % ids.length], target, true, skills[(i + k * 2) % skills.length]);
      }
    }
  }

  // 2) Dört saat önce oynanmış, Atahan'ın değerlendireceği maç (akış, başlamasının üzerinden 3 saat geçen maçları göstermez)
  const last = "demo-son-mac";
  addMatch({
    id: last,
    venue: "elbistan-sentetik",
    title: "Bugünkü Halı Saha",
    format: "7v7",
    startsAt: new Date(now.getTime() - 4 * HOUR),
    capacity: 14,
    organizer: "ahmet",
    note: "Maç oynandı. Takım arkadaşlarını değerlendir, maçın oyuncusunu seç!",
    lineup: [...SEVEN, ["yusuf"]],
  });
  review(last, "ahmet", "atahan", true, "taktiksel");
  review(last, "can", "atahan", true, "dinamik");
  review(last, "burak", "atahan", true, "kaya-gibi");
  // Yusuf için 3 "Gelmedi" oyu: çoğunluk kuralının işlediğini göstermek için
  review(last, "ahmet", "yusuf", false);
  review(last, "can", "yusuf", false);
  review(last, "oguz", "yusuf", false);
  // MVP oyları: Oğuz 1, Can 1. Atahan'ın oyu kimi MVP yapacağını belirler (en az 2 oy ve tek başına önde olma kuralı)
  mvpVote(last, "ahmet", "oguz");
  mvpVote(last, "burak", "can");

  // 3) Kalecisi eksik yaklaşan maç ve açık S.O.S çağrısı
  const sos = "demo-sos-mac";
  const startsAt = new Date(now.getTime() + 3 * HOUR);
  addMatch({
    id: sos,
    venue: "kmaras-merkez",
    title: "Kalecisi Eksik 5'li Maç",
    format: "5v5",
    startsAt,
    capacity: 10,
    organizer: "mert",
    note: "Kalecimiz son dakika iptal etti. Kaleye geçecek biri lazım!",
    lineup: [["mert"], ["ahmet"], ["can"], ["burak"], ["emre"], ["yusuf"], ["kerem"], ["baris"], ["serkan"]],
  });

  await insertRows(
    tx,
    "INSERT INTO matches (id, venue_id, title, sport, format, starts_at, price, capacity, min_level, organizer_id, note)",
    matches,
  );
  await insertRows(tx, "INSERT INTO match_participants (match_id, player_id, position, x, y, joined_at)", participants);
  await insertRows(tx, "INSERT INTO match_reviews (match_id, reviewer_id, target_id, attended, praise_id)", reviews);
  await insertRows(tx, "INSERT INTO match_mvp_votes (match_id, voter_id, target_id)", mvpVotes);
  await tx.query(
    "INSERT INTO sos_calls (match_id, position, created_by, created_at, expires_at) VALUES ($1, 'Kaleci', 'mert', $2, $3)",
    [sos, new Date(now.getTime() - 4 * 60_000).toISOString(), startsAt.toISOString()],
  );
  await backfillXp(tx);
}
