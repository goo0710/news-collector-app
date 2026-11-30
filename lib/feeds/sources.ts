export type FeedSource = {
  // 카드의 출처와 articles.source에 그대로 쓰인다.
  name: string;
  url: string;
};

// Little White Lies는 피드 주소(https://www.lwlies.com/feed.rss)가 자기 자신으로
// 리다이렉트되는 루프 상태라 대상에서 뺐다.
export const FEED_SOURCES: FeedSource[] = [
  { name: "IndieWire", url: "https://www.indiewire.com/feed/" },
  { name: "Letterboxd Journal", url: "https://letterboxd.com/journal/rss/" },
];

// 이 시간 안에 발행된 기사만 가져온다.
export const FETCH_WINDOW_MS = 24 * 60 * 60 * 1000;

// API 비용과 처리 시간을 관리하기 위한 사이트별 최대 기사 수 (PRD §3.2)
export const MAX_ITEMS_PER_SOURCE = 10;
