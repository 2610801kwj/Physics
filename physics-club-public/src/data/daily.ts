/**
 * 로그인 화면의 "오늘의 공식 / 명언".
 * 항목을 추가하면 날짜에 따라 자동으로 순환합니다. 명언은 반드시 출처를 함께 적어 주세요.
 */
export const FORMULAS = [
  { name: "맥스웰 방정식 (패러데이 법칙)", formula: "∇ × E = − ∂B/∂t" },
  { name: "뉴턴 운동 제2법칙", formula: "F = dp/dt" },
  { name: "슈뢰딩거 방정식", formula: "iℏ ∂ψ/∂t = Ĥψ" },
  { name: "질량-에너지 등가", formula: "E² = (pc)² + (mc²)²" },
  { name: "볼츠만 엔트로피", formula: "S = k ln W" },
  { name: "아인슈타인 장 방정식", formula: "Gμν + Λgμν = (8πG/c⁴) Tμν" },
  { name: "불확정성 원리", formula: "Δx Δp ≥ ℏ/2" },
  { name: "만유인력 법칙", formula: "F = G m₁m₂ / r²" },
  { name: "플랑크 관계식", formula: "E = hν" },
  { name: "오일러-라그랑주 방정식", formula: "d/dt(∂L/∂q̇) − ∂L/∂q = 0" },
  { name: "이상 기체 상태 방정식", formula: "PV = nRT" },
];

export const QUOTES = [
  {
    text: "내가 더 멀리 보았다면, 그것은 거인들의 어깨 위에 서 있었기 때문이다.",
    original: "If I have seen further it is by standing on the shoulders of Giants.",
    source: "아이작 뉴턴, 로버트 훅에게 보낸 편지 (1675/76)",
  },
  {
    text: "자연법칙에 어긋나지 않는다면, 사실이기에 너무 놀라운 것은 없다.",
    original: "Nothing is too wonderful to be true, if it be consistent with the laws of nature.",
    source: "마이클 패러데이, 일기 (1849)",
  },
  {
    text: "집이 돌로 지어지듯 과학은 사실로 세워진다. 그러나 돌무더기가 집이 아니듯 사실의 모음이 곧 과학은 아니다.",
    original: "",
    source: "앙리 푸앵카레, 『과학과 가설』 (1902)",
  },
  {
    text: "우주라는 거대한 책은 수학의 언어로 쓰여 있다.",
    original: "",
    source: "갈릴레오 갈릴레이, 『분석자』 (1623) 중 요약",
  },
  {
    text: "말하는 대상을 측정하고 수로 나타낼 수 있을 때, 당신은 그것에 대해 무언가를 아는 것이다.",
    original: "",
    source: "켈빈 경, 전기 측정 단위에 관한 강연 (1883) 중 요약",
  },
];
