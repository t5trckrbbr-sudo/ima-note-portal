// 2026-12-30. Dates identify the crisis month, not necessarily the final legal disposition.
// Classifications are this review’s interpretation. Survivors are outside the failure sample.
export const dealerCases = [
  {
    "id": "dre",
    "firm": "드렉셀 버넘 램버트",
    "alias": "Drexel Burnham Lambert",
    "market": "미국",
    "date": "1990.02",
    "kind": "cash",
    "trigger": "법률 문제와 투기등급 채권 손실이 누적됐다.",
    "path": "기업어음(CP) 투자자와 RP 대주가 동시에 자금 공급을 꺼리면서 영업에 필요한 차환이 막혔다.",
    "result": "지주사가 파산을 신청했다. 미국 증권거래위원회(SEC)가 그룹과 증권 자회사의 청산을 감독했다.",
    "sources": [
      [
        "FCIC 37쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=66"
      ],
      [
        "미 SEC 연보 vii쪽",
        "https://www.sec.gov/files/1990.pdf#page=8"
      ]
    ]
  },
  {
    "id": "bar",
    "firm": "베어링스",
    "alias": "Barings",
    "market": "영국",
    "date": "1995.02",
    "kind": "other",
    "trigger": "싱가포르 파생상품 거래에서 한 직원이 매매와 결제를 함께 맡고 무단 포지션과 손실을 숨겼다.",
    "path": "런던 본사는 요청의 타당성을 독립적으로 확인하지 않고 자금을 보냈다. 잔여 손실 상한을 확정하지 못해 민간 구제자본 조달도 실패했다. 사후 집계한 손실은 8억 2,700만 파운드였다.",
    "result": "영업 중단과 관리절차를 거쳐 ING가 인수했다.",
    "sources": [
      [
        "英 의회 2월",
        "https://api.parliament.uk/historic-hansard/commons/1995/feb/27/barings"
      ],
      [
        "英 의회 7월",
        "https://api.parliament.uk/historic-hansard/commons/1995/jul/18/barings"
      ]
    ]
  },
  {
    "id": "sanyo",
    "firm": "산요증권",
    "alias": "Sanyo Securities",
    "market": "일본",
    "date": "1997.11",
    "kind": "mixed",
    "trigger": "계열 비은행 금융사에 대한 대출과 보증에서 손실을 봤다.",
    "path": "부채가 자산을 초과한 상태에서 고객이 이탈하고 시장 조달이 어려워졌다. 긴급대출을 받아도 회생 전망은 나아지지 않았다.",
    "result": "회사갱생을 신청한 뒤 청산으로 전환했다. 콜자금 미상환은 절차 개시 과정의 자산 동결과 관련된다.",
    "sources": [
      [
        "일본은행",
        "https://www.boj.or.jp/en/about/press/danwa/dan9711a.htm"
      ],
      [
        "일본 금융청 위탁조사 63~64쪽",
        "https://www.fsa.go.jp/news/18/20070330-5/02.pdf#page=64"
      ]
    ]
  },
  {
    "id": "yama",
    "firm": "야마이치증권",
    "alias": "Yamaichi Securities",
    "market": "일본",
    "date": "1997.11",
    "kind": "other",
    "trigger": "약 2,600억 엔의 장부 밖 채무가 드러났다.",
    "path": "주거래은행의 지원을 받기 어려워지고 자본제휴와 매각도 무산됐다. 거래 상대방은 추가 담보를 요구했다.",
    "result": "자진폐업 방침을 발표했다. 일본은행은 고객자산 반환과 결제 정리를 지원했다. 1999년 법원이 파산을 선고했다.",
    "sources": [
      [
        "일본은행 1997",
        "https://www.boj.or.jp/en/about/press/danwa/dan9711c.htm"
      ],
      [
        "1999 파산",
        "https://www.boj.or.jp/en/about/press/danwa/dan9906a.htm"
      ],
      [
        "일본 금융청 위탁조사 67~68쪽",
        "https://www.fsa.go.jp/news/18/20070330-5/02.pdf#page=68"
      ]
    ]
  },
  {
    "id": "koryo",
    "firm": "고려증권",
    "alias": "Koryo Securities",
    "market": "한국",
    "date": "1997.12",
    "kind": "cash",
    "trigger": "외환위기 중 종금사 9곳이 영업을 정지하자 은행이 초단기 콜자금 공급을 꺼렸다.",
    "path": "은행이 담보를 요구하고 추가 차입 보증처를 구하기 어려워졌다. 3개 은행에 돌아온 어음 15장, 1,750억 원을 막지 못했다.",
    "result": "12월 5일 최종 부도. 1998년 6월 증권업 허가 취소.",
    "sources": [
      [
        "연합뉴스",
        "https://n.news.naver.com/mnews/article/001/0004209085?sid=101"
      ],
      [
        "당시 조달 경위",
        "https://n.news.naver.com/mnews/article/001/0004216970?sid=101"
      ],
      [
        "허가 취소",
        "https://n.news.naver.com/mnews/article/001/0004386023?sid=101"
      ]
    ]
  },
  {
    "id": "dong",
    "firm": "동서증권",
    "alias": "Dongsuh Securities 동서호라이즌증권",
    "market": "한국",
    "date": "1997.12",
    "kind": "cash",
    "trigger": "콜자금 시장이 경색된 가운데 고려증권 부도와 매각 추진 소식이 겹쳤다.",
    "path": "단기차입 연장이 어려워진 상황에서 매일 200억 원 이상의 고객 예탁자산이 빠져나갔다. 고객 이탈이 자금난을 키웠다.",
    "result": "12월 12일 부도와 영업정지를 거쳐 1998년 6월 허가 취소, 11월 25일 법원 파산선고로 이어졌다. 부도·파산일은 서울고법 2006.4.13. 선고 2005나75660 판결에서 확인했다.",
    "sources": [
      [
        "연합뉴스",
        "https://www.yna.co.kr/view/AKR19971212003300002"
      ],
      [
        "부도 경과",
        "https://n.news.naver.com/mnews/article/001/0004381475?sid=101"
      ],
      [
        "허가 취소",
        "https://n.news.naver.com/mnews/article/001/0004386023?sid=101"
      ]
    ]
  },
  {
    "id": "pere",
    "firm": "페레그린",
    "alias": "Peregrine",
    "market": "홍콩",
    "date": "1998.01",
    "kind": "cash",
    "trigger": "인도네시아 스테디세이프 관련 익스포저 2억 6,900만 달러가 묶였다.",
    "path": "채권 인수 재고를 팔지 못했다. 담보가치 하락으로 추가 담보가 필요해진 동시에 신용한도도 줄었다. 자산 처분 속도가 상환 일정을 따라가지 못했다.",
    "result": "1월 13일 지주, 15일 채권 계열사에 임시청산인이 선임됐다.",
    "sources": [
      [
        "홍콩 조사 37~38쪽",
        "https://www.fstb.gov.hk/fsb/en/publication/report/docs/report.pdf#page=38"
      ],
      [
        "홍콩 조사 41쪽",
        "https://www.fstb.gov.hk/fsb/en/publication/report/docs/report.pdf#page=42"
      ],
      [
        "홍콩 조사 17~18쪽",
        "https://www.fstb.gov.hk/fsb/en/publication/report/docs/report.pdf#page=18"
      ]
    ]
  },
  {
    "id": "ref",
    "firm": "레프코",
    "alias": "Refco",
    "market": "미국",
    "date": "2005.10",
    "kind": "mixed",
    "trigger": "경영자 관련 미수금 약 4억 3,000만 달러와 회계처리 문제가 공개됐다.",
    "path": "회사가 현금 상환을 발표했어도 이전 재무제표에 대한 신뢰는 회복되지 않았다. 비규제 계열사가 15일간 인출 동결을 발표했다.",
    "result": "지주 등 일부 법인이 파산보호를 신청했다. 규제 증권·선물법인 두 곳은 당시 신청에서 빠졌다.",
    "sources": [
      [
        "회사 공시",
        "https://www.sec.gov/Archives/edgar/data/1321746/000110465905048112/a05-17426_1ex99d1.htm"
      ],
      [
        "BBC",
        "https://news.bbc.co.uk/2/hi/business/4339724.stm"
      ],
      [
        "파산 공시",
        "https://www.sec.gov/Archives/edgar/data/1321746/000134100405000068/nyc1045800.txt"
      ]
    ]
  },
  {
    "id": "bear",
    "firm": "베어스턴스",
    "alias": "Bear Stearns",
    "market": "미국",
    "date": "2008.03",
    "kind": "cash",
    "trigger": "주택담보 관련 자산의 가치에 대한 불신이 커졌다.",
    "path": "헤지펀드 고객이 자산을 옮기고 일부 대주가 환매조건부채권(RP) 차환을 거절했다. 가용 유동성은 3월 12일 124억 달러에서 13일 20억 달러로 줄었다.",
    "result": "연준이 JP모건을 통해 129억 달러를 긴급 대출했다. JP모건이 인수했다.",
    "sources": [
      [
        "FCIC 288쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=317"
      ],
      [
        "연준 긴급대출",
        "https://www.federalreserve.gov/regreform/reform-bearstearns.htm"
      ],
      [
        "SEC 3월 20일 서한",
        "https://www.sec.gov/news/press/2008/2008-48.htm"
      ]
    ]
  },
  {
    "id": "leh",
    "firm": "리먼브러더스",
    "alias": "Lehman Brothers",
    "market": "미국",
    "date": "2008.09",
    "kind": "cash",
    "trigger": "부동산 자산에 대한 평가 불신이 깊어지고 투자 유치가 무산됐다.",
    "path": "담보 조달 한도가 상당 부분 남아 있었지만 청산은행이 추가 담보를 요구했다. 회사가 SEC에 보고한 가용 유동성은 9월 8일이 포함된 주에 415억 달러에서 14억 달러로 줄었다.",
    "result": "9월 15일 지주사가 파산보호를 신청했다. 미국 증권법인은 19일 별도 고객보호 청산절차에 들어갔다.",
    "sources": [
      [
        "美 SEC 의회증언",
        "https://www.sec.gov/news/testimony/2010/ts042010mls.htm"
      ],
      [
        "FCIC 337쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=366"
      ],
      [
        "美 SIPC",
        "https://www.sipc.org/media/annual-reports/2008-annual-report.pdf#page=5"
      ]
    ]
  },
  {
    "id": "mer",
    "firm": "메릴린치",
    "alias": "Merrill Lynch",
    "market": "미국",
    "date": "2008.09",
    "kind": "mixed",
    "trigger": "주택 관련 부실과 비유동 채권 부담이 컸다.",
    "path": "리먼의 매각 협상이 어려워지자 경영진은 다음 인출 대상이 자사가 될 것으로 보고 주말에 인수를 협의했다.",
    "result": "뱅크오브아메리카와 매각에 합의했다. 지급 실패 전 선제 매각이다.",
    "sources": [
      [
        "FCIC 298쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=327"
      ],
      [
        "FCIC 335쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=364"
      ]
    ]
  },
  {
    "id": "ms",
    "firm": "모건스탠리",
    "alias": "Morgan Stanley",
    "market": "미국",
    "date": "2008.09",
    "kind": "survived",
    "trigger": "리먼 파산으로 헤지펀드 고객이 예탁자산을 돌려받을 수 있을지 우려했다.",
    "path": "고객 이탈, RP 축소, 청산은행 담보 요구가 겹쳤다. 현금 유출은 한 달 전 실시한 가장 강한 시험 가정도 넘어섰다.",
    "result": "연준 창구를 이용하고 은행지주로 전환했다. 미쓰비시UFJ가 90억 달러를 투자했다.",
    "sources": [
      [
        "FCIC 362~363쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=391"
      ],
      [
        "연준 승인",
        "https://www.federalreserve.gov/newsevents/pressreleases/bcreg20080921a.htm"
      ]
    ]
  },
  {
    "id": "gs",
    "firm": "골드만삭스",
    "alias": "Goldman Sachs",
    "market": "미국",
    "date": "2008.09",
    "kind": "survived",
    "trigger": "리먼 사태 이후 독립 투자은행 전반의 신뢰가 약해졌다.",
    "path": "고객 자금 이탈과 시장 조달 압박이 겹쳤다. 연준의 딜러 대출 및 국채 대여 제도를 활용했다.",
    "result": "은행지주 전환 승인을 받고 버크셔해서웨이로부터 50억 달러를 유치했다.",
    "sources": [
      [
        "FCIC 362~363쪽",
        "https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page=391"
      ],
      [
        "연준 승인",
        "https://www.federalreserve.gov/newsevents/pressreleases/bcreg20080921a.htm"
      ]
    ]
  },
  {
    "id": "mad",
    "firm": "매도프 증권",
    "alias": "Bernard L. Madoff Investment Securities",
    "market": "미국",
    "date": "2008.12",
    "kind": "mixed",
    "trigger": "투자자문 부문에서 신규 고객 돈으로 기존 고객에게 지급해 왔다.",
    "path": "미 SEC 소장에 따르면 약 70억 달러의 환매 요청이 들어오자 지급 재원 마련에 어려움을 겪었다. 장부상 고객 자산 자체가 허위였다.",
    "result": "사기가 드러나 고객보호 청산에 들어갔다. 현금 대출로 실재하지 않는 자산을 복원할 수는 없었다.",
    "sources": [
      [
        "美 SEC 소장 18항",
        "https://www.sec.gov/litigation/complaints/2008/comp-madoff121108.pdf#page=5"
      ],
      [
        "SIPC 2008 연보",
        "https://www.sipc.org/media/annual-reports/2008-annual-report.pdf"
      ]
    ]
  },
  {
    "id": "mf",
    "firm": "MF글로벌",
    "alias": "MF Global",
    "market": "미국",
    "date": "2011.10",
    "kind": "cash",
    "trigger": "유럽 재정위기 당시 회사가 공표한 유럽 5개국 국채 보유액은 64억 달러였다.",
    "path": "국채 만기까지 이어지는 RP 거래에서도 가격과 신용 여건이 바뀌자 증거금 요구가 늘었다. 고객 인출과 포지션 정리가 사흘 안에 겹쳤다.",
    "result": "고객자금까지 부당하게 전용했다. 10월 31일 지주사 파산보호 신청과 미국 증권·선물법인 청산이 진행됐다.",
    "sources": [
      [
        "美 의회조사국 1쪽",
        "https://www.everycrsreport.com/files/20130801_R42091_0919a0daf5edb8a1bad67246ce3515f38c6f432c.pdf#page=4"
      ],
      [
        "美 의회조사국 15쪽",
        "https://www.everycrsreport.com/files/20130801_R42091_0919a0daf5edb8a1bad67246ce3515f38c6f432c.pdf#page=18"
      ],
      [
        "법인별 절차",
        "https://www.sec.gov/Archives/edgar/data/1401106/000119312511295417/d252941d8k.htm"
      ],
      [
        "美 CFTC",
        "https://www.cftc.gov/PressRoom/PressReleases/7508-17"
      ]
    ]
  },
  {
    "id": "knight",
    "firm": "나이트캐피털",
    "alias": "Knight Capital",
    "market": "미국",
    "date": "2012.08",
    "kind": "survived",
    "trigger": "주문 시스템 배포 오류가 대규모 오주문으로 이어졌다.",
    "path": "45분간 쌓인 오주문 포지션을 정리하면서 4억 6,000만 달러 넘게 잃어 순자본이 훼손됐다.",
    "result": "8월 6일 전환우선주로 4억 달러를 조달했다. 파산을 피했고 이듬해 GETCO와 결합했다.",
    "sources": [
      [
        "美 SEC 결정",
        "https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf"
      ],
      [
        "자본확충 공시",
        "https://www.sec.gov/Archives/edgar/data/1060749/000119312512338098/d392396d8k.htm"
      ],
      [
        "결합 공시",
        "https://www.sec.gov/Archives/edgar/data/1060749/000119312513284968/d565423d8k.htm"
      ]
    ]
  },
  {
    "id": "alp",
    "firm": "알파리 UK",
    "alias": "Alpari UK",
    "market": "영국",
    "date": "2015.01",
    "kind": "cash",
    "trigger": "스위스의 최저환율제 폐지로 환율이 급변해 레버리지를 쓴 고객들이 큰 손실을 봤다.",
    "path": "브로커는 유동성 공급자에게 즉시 증거금을 지급해야 했다. 손실을 본 고객들로부터 같은 시각에 돈을 걷을 수 없었다.",
    "result": "현금 부족으로 지급능력을 잃었다. 1월 19일 특별관리 절차에 들어갔다.",
    "sources": [
      [
        "英 FCA 3.20항",
        "https://www.fca.org.uk/publication/consultation/cp16-40.pdf#page=26"
      ],
      [
        "英 FCA",
        "https://www.fca.org.uk/news/statements/news-customers-alpari-uk-limited"
      ]
    ]
  },
  {
    "id": "bby",
    "firm": "BBY",
    "alias": "BBY Limited",
    "market": "호주",
    "date": "2015.05",
    "kind": "mixed",
    "trigger": "보고 오류를 바로잡자 규제자본 여력이 줄었다.",
    "path": "자본에 연동되는 포지션 한도를 위반했다. 5월 6일 추가 증거금을 시한까지 내지 못해 거래소가 시간을 더 줬다.",
    "result": "17일 자율관리 개시, 18일 거래소의 채무불이행 선언, 6월 청산으로 이어졌다.",
    "sources": [
      [
        "호주중앙은행",
        "https://www.rba.gov.au/payments-and-infrastructure/financial-market-infrastructure/clearing-and-settlement-facilities/assessments/2014-2015/the-default-of-bby-limited.html"
      ],
      [
        "호주 ASIC",
        "https://www.asic.gov.au/about-asic/news-centre/find-a-media-release/2023-releases/23-156mr-former-bby-head-of-operations-sentenced"
      ]
    ]
  },
  {
    "id": "svs",
    "firm": "SVS증권",
    "alias": "SVS Securities",
    "market": "영국",
    "date": "2019.08",
    "kind": "other",
    "trigger": "이해상충 속에 고객 돈을 위험하고 팔기 어려운 채권에 집중 투자했다.",
    "path": "영국 금융감독청이 영업 및 자산 처분을 제한했다. 이사회는 지급능력에 관한 자문을 구하고 사업을 계속할 수 있는지 검토했다.",
    "result": "8월 5일 법원이 특별관리인을 선임했다. 고객의 투자금과 회사의 현금 부족액은 구별해야 한다.",
    "sources": [
      [
        "英 FCA",
        "https://www.fca.org.uk/news/news-stories/svs-securities-plc-enters-administration"
      ],
      [
        "英 FCA 조사",
        "https://www.fca.org.uk/news/press-releases/fca-takes-action-against-three-individuals-svs-securities-mistreatment-pension-funds"
      ]
    ]
  },
  {
    "id": "rey",
    "firm": "레이커증권",
    "alias": "Reyker Securities",
    "market": "영국",
    "date": "2019.10",
    "kind": "cash",
    "trigger": "재무난을 겪던 중 사업 매각이 무산됐다.",
    "path": "이사회가 현금흐름을 근거로 제때 채무를 갚을 수 없다고 판단했다. 공개자료로는 대규모 고객 인출이나 차환 중단까지 확인되지 않는다.",
    "result": "10월 8일 영국 법원이 특별관리인을 선임했다.",
    "sources": [
      [
        "英 FCA",
        "https://www.fca.org.uk/news/statements/reyker-securities-plc-enters-special-administration"
      ]
    ]
  },
  {
    "id": "sber",
    "firm": "스베르방크 CIB UK",
    "alias": "Sberbank CIB UK",
    "market": "영국",
    "date": "2022.04",
    "kind": "other",
    "trigger": "러시아의 우크라이나 침공과 제재로 영국 증권법인의 핵심 서비스 이용이 어려워졌다.",
    "path": "영국 금융감독청(FCA)에 따르면 채무를 충당할 자산은 있었지만 외부 업체의 결제 지원이 어려워지면서 돈을 보낼 수 없었다.",
    "result": "영국 법인이 4월 1일 특별관리에 들어갔다. 러시아 본체의 파산을 뜻하지 않는다.",
    "sources": [
      [
        "英 FCA",
        "https://www.fca.org.uk/news/news-stories/sberbank-cib-uk-limited-goes-special-administration"
      ]
    ]
  },
  {
    "id": "cs",
    "firm": "크레디트스위스",
    "alias": "Credit Suisse",
    "market": "스위스",
    "date": "2023.03",
    "kind": "cash",
    "trigger": "전략 실행 실패와 잇단 사건으로 고객의 신뢰가 약해졌다. 2023년 3월 미국 은행 불안이 겹쳤다.",
    "path": "예금 이탈이 가속했고 거래상대방은 담보를 더 요구했다. 외환시장 접근까지 끊겨 중앙은행이 필요한 외화도 공급했다.",
    "result": "3월 19일 UBS 인수 발표, 6월 12일 그룹 합병 완료. 독립성을 잃었지만 법적 파산을 거치지 않았다.",
    "sources": [
      [
        "스위스 FINMA 36~37쪽",
        "https://www.finma.ch/en/~/media/finma/dokumente/dokumentencenter/myfinma/finma-publikationen/cs-bericht/20231219-finma-bericht-cs.pdf?sc_lang=en&hash=3F13A6D9398F2F55B90347A64E269F44#page=36"
      ],
      [
        "FINMA 64쪽",
        "https://www.finma.ch/en/~/media/finma/dokumente/dokumentencenter/myfinma/finma-publikationen/cs-bericht/20231219-finma-bericht-cs.pdf?sc_lang=en&hash=3F13A6D9398F2F55B90347A64E269F44#page=64"
      ],
      [
        "FINMA 발표",
        "https://www.finma.ch/en/news/2023/12/20231219-mm-cs-bericht/"
      ],
      [
        "FINMA 6쪽",
        "https://www.finma.ch/en/~/media/finma/dokumente/dokumentencenter/myfinma/finma-publikationen/cs-bericht/20231219-finma-bericht-cs.pdf?sc_lang=en&hash=3F13A6D9398F2F55B90347A64E269F44#page=6"
      ]
    ]
  }
];
