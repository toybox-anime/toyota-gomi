-- 豊田市の市データを更新する（ユーザーの OK のあとで実行する）
--   npx wrangler d1 execute gomi-reuse --remote --file=tools/2026-12-toyota-update.sql
-- 1) 年末年始の収集日（出典：豊田市「ごみカレンダー」2026年度版 1ページ）
--    12/29〜1/3 プラスチック製容器包装なし／12/31 燃やす(月・木)なし／1/1 燃やす(火・金)・資源(第1金)なし／資源(第1金)は12/30に振替
-- 2) 粗大ごみの申し込み先（出典：豊田市「粗大ごみの出し方」ページ番号1003800、2026-03-30更新）
UPDATE cities SET
  config = json_set(config,
    '$.exceptions', json('[
      {"from":"2026-12-29","to":"2027-01-03","cats":["plastic"],"off":true},
      {"from":"2026-12-31","to":"2026-12-31","cats":["moyasu"],"off":true},
      {"from":"2027-01-01","to":"2027-01-01","cats":["moyasu","shigen"],"off":true},
      {"from":"2026-12-30","to":"2026-12-30","cats":["shigen"],"moveFrom":"2027-01-01"}
    ]'),
    '$.calendarUrl', 'https://www.city.toyota.aichi.jp/sumaikankyo/gomi/gomi/1073817/1024063.html',
    '$.sodaiUrl', 'https://www.city.toyota.aichi.jp/kurashi/gomi/gomi/1003800.html',
    '$.sodaiPhone', '0565-25-5353',
    '$.sodaiNote', 'LINE（豊田市公式アカウント「ごみ出し」）なら24時間申し込めます。電話は粗大ごみ受付センター（月〜金 9時〜17時、12/29〜1/3を除く）。収集希望日の1週間前までに。'),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE id = 'toyota';
INSERT INTO audit (id, city, staff_id, staff_name, action, target, detail, created_at)
VALUES (lower(hex(randomblob(16))), 'toyota', 'super', 'システム管理者', 'config.update', '',
  '{"exceptions":["","2026-27 年末年始（ごみカレンダー2026年度版）"],"sodaiUrl":["","粗大ごみの出し方 1003800"],"sodaiPhone":["","0565-25-5353"]}',
  CAST(strftime('%s','now') AS INTEGER) * 1000);
