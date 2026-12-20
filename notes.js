const papers = [
  { year: 2023, round: 2, source: "문어CBT 기출복원", url: "https://www.sqldpass.com/blog/past-exam/information-communication-2023-2" },
  { year: 2023, round: 1, source: "문어CBT 기출복원", url: "https://www.sqldpass.com/blog/past-exam/information-communication-2023-1" },
  { year: 2022, round: 3, source: "문어CBT 기출복원", url: "https://www.sqldpass.com/blog/past-exam/information-communication-2022-3" },
  { year: 2022, round: 2, source: "문어CBT 기출복원", url: "https://www.sqldpass.com/blog/past-exam/information-communication-2022-2" },
  { year: 2022, round: 1, source: "문어CBT 기출복원", url: "https://www.sqldpass.com/blog/past-exam/information-communication-2022-1" },
  { year: 2021, round: 4, source: "전자문제집 CBT", url: "https://www.comcbt.com/xe/webhaesul/9922914" },
  { year: 2021, round: 2, source: "전자문제집 CBT", url: "https://www.comcbt.com/xe/webhaesul/9922912" },
  { year: 2021, round: 1, source: "전자문제집 CBT", url: "https://www.comcbt.com/xe/webhaesul/9922910" },
  { year: 2020, round: 4, source: "전자문제집 CBT", url: "https://www.comcbt.com/xe/webhaesul/9922908" },
  { year: 2020, round: 2, source: "전자문제집 CBT", url: "https://www.comcbt.com/xe/webhaesul/9922904" },
  { year: 2020, round: 1, source: "전자문제집 CBT", url: "https://www.comcbt.com/xe/webhaesul/9922902" },
];

// Based on the existing Signal Note concept guides. Examples use new values.
const notes = [
  {
    id: "symbol-rate", paper: "2023-2", number: 1, subject: "디지털 전송",
    title: "보오율과 비트율",
    core: "초당 심볼 수에 심볼 하나가 담는 비트 수를 곱하면 비트율이 됩니다.",
    steps: [
      "심볼은 한 번에 전송하는 신호의 단위예요. 심볼이 2 ms 동안 이어지면 2 ms = 0.002초이므로 1초에 500번 보낼 수 있어요.",
      "서로 다른 신호 상태가 8가지라면 2³ = 8이어서 심볼 하나를 3비트로 구분할 수 있어요.",
      "500 심볼/s × 3 비트/심볼 = 1,500 bps예요. 이 값은 심볼에 실린 비트율이고, 별도의 오류 정정 비트가 있으면 실제 정보 비트율은 낮아질 수 있어요.",
    ],
    visual: "symbols",
  },
  {
    id: "sampling", paper: "2023-2", number: 2, subject: "디지털 전송",
    title: "표본화와 에일리어싱",
    core: "표본이 너무 드물면 서로 다른 주파수의 파형도 찍힌 점들이 같아 구별하기 어렵습니다.",
    steps: [
      "표본화는 연속 신호를 일정한 시간 간격으로 읽는 과정이에요. 1초에 6번 읽으면 점 사이 간격은 1/6초예요.",
      "0초에서 시작하는 코사인파로 비교해 보세요. 4 Hz와 2 Hz 코사인파를 6 Hz로 표본화하면 같은 표본값을 얻어요.",
      "최고 주파수가 4 Hz인 기저대역 신호는 일반적으로 8 Hz보다 높은 주파수로 표본화해 경계 문제를 피하고, 표본화 전에 저역 통과 필터로 불필요한 고주파를 줄여요.",
    ],
    visual: "sampling",
  },
  {
    id: "wavelength", paper: "2023-1", number: 9, subject: "전송 매체",
    title: "주파수에서 파장 구하기",
    core: "1초 동안 파동이 나아간 거리를 같은 1초 동안의 반복 횟수로 나누면 한 번 반복할 때의 거리인 파장이 됩니다.",
    steps: [
      "파장은 같은 상태가 공간에서 다시 나타날 때까지의 거리예요. 매질 속 전파 속도를 v, 주파수를 f라 하면 λ = v ÷ f예요.",
      "자유공간에서 전파 속도를 약 3×10⁸ m/s로 두고, 600 MHz를 6×10⁸ Hz로 바꿔요.",
      "λ ≈ (3×10⁸ m/s) ÷ (6×10⁸ 1/s) = 0.5 m예요. 같은 매질에서 주파수가 높을수록 파장은 짧아져요.",
    ],
  },
  {
    id: "handoff", paper: "2022-3", number: 22, subject: "이동 통신",
    title: "소프트 핸드오프의 연결 순서",
    core: "새 기지국과 연결한 뒤 기존 연결을 끊으면 두 연결이 잠시 겹칩니다.",
    steps: [
      "단말이 기지국 A를 통해 통신하다가 기지국 B의 신호를 충분히 받을 수 있는 구간에 들어가요.",
      "소프트 핸드오프가 가능한 시스템은 A의 연결을 유지하면서 B의 연결을 추가해요.",
      "B와 연결한 상태에서 A의 연결을 해제해요. 하드 핸드오프는 기존 연결을 끊고 새 연결로 넘기는 방식이에요.",
    ],
    visual: "handoff",
  },
  {
    id: "shannon", paper: "2022-2", number: 9, subject: "디지털 전송",
    title: "샤논 용량과 신호대잡음비",
    core: "샤논 용량식의 S/N은 신호 전력을 잡음 전력으로 나눈 값이에요. dB로 주어지면 배수로 환산해 대입합니다.",
    steps: [
      "대역폭 W를 Hz로 놓고 C = W × log₂(1 + S/N)을 사용해요. 잡음이 있는 채널의 이론적 용량을 bps로 구하는 식이에요.",
      "예를 들어 10 dB라면 10 = 10 log₁₀(S/N) → log₁₀(S/N) = 1 → S/N = 10이에요.",
      "W = 3 kHz라면 C = 3,000 × log₂(11) bps예요. 8 < 11 < 16이므로 용량은 9 kbps보다 크고 12 kbps보다 작아요.",
    ],
  },
  {
    id: "sample-period", paper: "2022-1", number: 8, subject: "디지털 전송",
    title: "표본화 주파수와 표본화 주기",
    core: "1초에 더 자주 읽으면 표본 사이 시간은 짧아집니다. 표본화 주기와 주파수는 서로 역수예요.",
    steps: [
      "fₛ는 1초에 읽는 횟수이고, Tₛ는 읽기 한 번과 다음 읽기 사이의 시간이에요. Tₛ = 1 ÷ fₛ예요.",
      "4 kHz로 읽으면 1초에 4,000번 읽어요. 한 번의 간격은 1 ÷ 4,000초 = 0.25 ms예요.",
      "읽는 횟수를 8 kHz로 두 배 올리면 간격은 0.125 ms로 절반이 돼요.",
    ],
  },
];
