# Qadro ER Diyagramı

> Bu dosya `npm run er` ile prisma/schema.prisma'dan otomatik üretilir; elle düzenlemeyin.
> PK: birincil anahtar, FK: yabancı anahtar, UK: tekil. `||--o{` = bire-çok ilişki, `o|--o{` = isteğe bağlı bire-çok.
> Maçlardaki `venue_id` bir tabloya değil kodda tutulan saha kataloğuna (src/lib/venues.ts) bağlıdır.

20 tablo.

```mermaid
erDiagram
  players {
    String id PK
    String name
    String initials
    String color
    Int level
    Float rating
    Int overall
    String email UK "boş olabilir"
    String password_hash "boş olabilir"
    enum role
    DateTime notifications_seen_at "boş olabilir"
    DateTime terms_accepted_at "boş olabilir"
    DateTime created_at
  }
  matches {
    String id PK
    String venue_id
    String title
    String sport
    String format
    DateTime starts_at
    Int price
    Int capacity
    Int min_level
    Boolean is_public
    Boolean requires_approval
    String note
    String organizer_id FK
    DateTime created_at
  }
  match_participants {
    String match_id PK, FK
    String player_id PK, FK
    String position "boş olabilir"
    Float x "boş olabilir"
    Float y "boş olabilir"
    DateTime joined_at
  }
  join_requests {
    String match_id PK, FK
    String player_id PK, FK
    String status
    String position "boş olabilir"
    Float x "boş olabilir"
    Float y "boş olabilir"
    DateTime created_at
    DateTime decided_at "boş olabilir"
  }
  match_reviews {
    String match_id PK, FK
    String reviewer_id PK, FK
    String target_id PK, FK
    Boolean attended
    Boolean late
    String praise_id "boş olabilir"
    DateTime created_at
  }
  match_mvp_votes {
    String match_id PK, FK
    String voter_id PK, FK
    String target_id FK
    DateTime created_at
  }
  sos_calls {
    BigInt id PK
    String match_id FK
    String position
    String created_by FK
    DateTime created_at
    DateTime expires_at
    String answered_by FK "boş olabilir"
    DateTime answered_at "boş olabilir"
  }
  messages {
    BigInt id PK
    String match_id FK
    String sender_id FK
    String body
    DateTime created_at
  }
  chat_reads {
    String match_id PK, FK
    String player_id PK, FK
    BigInt last_read_id
  }
  teams {
    String id PK
    String owner_id FK
    String name
    String sport
    DateTime created_at
  }
  team_members {
    String team_id PK, FK
    String player_id PK, FK
  }
  match_invites {
    String match_id PK, FK
    String player_id PK, FK
    String invited_by FK
    String team_id FK "boş olabilir"
    DateTime created_at
  }
  reports {
    BigInt id PK
    String reporter_id FK
    String target_id FK
    BigInt message_id FK "boş olabilir"
    String reason
    String note
    DateTime created_at
  }
  blocks {
    String blocker_id PK, FK
    String blocked_id PK, FK
    DateTime created_at
  }
  sessions {
    String token_hash PK
    String player_id FK
    DateTime created_at
    DateTime expires_at
  }
  login_attempts {
    BigInt id PK
    String email
    String ip
    DateTime created_at
  }
  user_events {
    BigInt id PK
    String player_id FK "boş olabilir"
    String type
    String match_id "boş olabilir"
    Json payload
    DateTime created_at
  }
  xp_transactions {
    BigInt id PK
    String player_id FK
    String action
    Int amount
    String match_id FK "boş olabilir"
    String ref_key
    DateTime created_at
  }
  badges {
    String id PK
    String name
    String description
    String icon
    String hexad
    String stat
    Int target
    Boolean active
    Int sort_order
    DateTime created_at
    DateTime updated_at
  }
  user_badges {
    String player_id PK, FK
    String badge_id PK, FK
    DateTime earned_at
  }
  players ||--o{ matches : "organizer_id"
  matches ||--o{ match_participants : "match_id"
  players ||--o{ match_participants : "player_id"
  matches ||--o{ join_requests : "match_id"
  players ||--o{ join_requests : "player_id"
  matches ||--o{ match_reviews : "match_id"
  players ||--o{ match_reviews : "reviewer_id"
  players ||--o{ match_reviews : "target_id"
  matches ||--o{ match_mvp_votes : "match_id"
  players ||--o{ match_mvp_votes : "voter_id"
  players ||--o{ match_mvp_votes : "target_id"
  matches ||--o{ sos_calls : "match_id"
  players ||--o{ sos_calls : "created_by"
  players o|--o{ sos_calls : "answered_by"
  matches ||--o{ messages : "match_id"
  players ||--o{ messages : "sender_id"
  matches ||--o{ chat_reads : "match_id"
  players ||--o{ chat_reads : "player_id"
  players ||--o{ teams : "owner_id"
  teams ||--o{ team_members : "team_id"
  players ||--o{ team_members : "player_id"
  matches ||--o{ match_invites : "match_id"
  players ||--o{ match_invites : "player_id"
  players ||--o{ match_invites : "invited_by"
  teams o|--o{ match_invites : "team_id"
  players ||--o{ reports : "reporter_id"
  players ||--o{ reports : "target_id"
  messages o|--o{ reports : "message_id"
  players ||--o{ blocks : "blocker_id"
  players ||--o{ blocks : "blocked_id"
  players ||--o{ sessions : "player_id"
  players o|--o{ user_events : "player_id"
  players ||--o{ xp_transactions : "player_id"
  matches o|--o{ xp_transactions : "match_id"
  players ||--o{ user_badges : "player_id"
  badges ||--o{ user_badges : "badge_id"
```
