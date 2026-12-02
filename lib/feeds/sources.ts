export type FeedSource = {
  // 카드의 출처와 articles.source에 그대로 쓰인다.
  name: string;
  url: string;
  // 이 시간 안에 발행된 기사만 가져온다. 없으면 FETCH_WINDOW_MS.
  windowMs?: number;
};

// Little White Lies는 피드 주소(https://www.lwlies.com/feed.rss)가 자기 자신으로
// 리다이렉트되는 루프 상태라 대상에서 뺐다.
// Cahiers du Cinéma는 RSS가 없고(뉴스 사이트맵에는 제목만 있음) robots.txt의
// Content-Signal이 use=reference라 대상에서 뺐다.
export const FEED_SOURCES: FeedSource[] = [
  { name: "IndieWire", url: "https://www.indiewire.com/feed/" },
  { name: "Letterboxd Journal", url: "https://letterboxd.com/journal/rss/" },
  // BFI(Sight and Sound 포함) 피드는 발행 시각 없이 날짜만 준다(00:00 GMT).
  // 24시간 기준이면 전날 기사가 금방 빠지므로 48시간으로 본다.
  {
    name: "BFI",
    url: "https://www.bfi.org.uk/rss-feed",
    windowMs: 48 * 60 * 60 * 1000,
  },
];

// 기본 수집 기간: 이 시간 안에 발행된 기사만 가져온다.
export const FETCH_WINDOW_MS = 24 * 60 * 60 * 1000;

// API 비용과 처리 시간을 관리하기 위한 사이트별 최대 기사 수 (PRD §3.2)
export const MAX_ITEMS_PER_SOURCE = 10;
