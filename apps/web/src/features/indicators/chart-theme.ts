// 차트 색. 캔버스에 그리므로 CSS 변수를 읽지 못해 globals.css 의 어두운 테마(.dark) 값에 맞춘 색을 직접 적는다.
// 선은 오르내림 색(빨강.초록.파랑)과 헷갈리지 않게 밝은 회색으로 둔다.
// 지표 화면의 큰 차트(indicator-chart)와 첫 화면의 작은 차트(indicator-sparkline)가 함께 쓴다.
// 밝은 테마 전환을 붙일 때는 테마에 따라 이 값을 골라 쓰도록 바꾼다.
export const CHART_COLOR = {
  text: "#9ba5b8",
  grid: "rgba(155, 165, 184, 0.12)",
  line: "#cbd5e1",
  areaTop: "rgba(203, 213, 225, 0.16)",
  areaBottom: "rgba(203, 213, 225, 0)",
};
