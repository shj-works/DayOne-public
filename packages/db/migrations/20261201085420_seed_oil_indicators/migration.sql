-- 유가 지표 2개 시드. 출처 키는 EIA API v2 petroleum/pri/spt 의 series 값이고, 단위는 배럴당 미국 달러다.
-- RBRTE 는 Europe Brent Spot Price FOB, RWTC 는 Cushing, OK WTI Spot Price FOB 이다.
INSERT INTO tb_indicators (code, category, source, source_key, currency) VALUES
('brent', 'oil', 'eia', 'RBRTE', 'USD'),
('wti', 'oil', 'eia', 'RWTC', 'USD');
