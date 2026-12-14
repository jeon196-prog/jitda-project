# 조선 전기·조선 후기·근현대 추가 문항 검토

검토일: 2026-10-21 (한국 시간)

대상: `lib/additional-questions/later.mjs`의 신규 102문항. 시대 5·6·7에 각각 34문항을 작성했다. 각 시대의 앞 16문항은 인물·나라·기관·책·기구 이름 등을 확인하는 기본 지식형(`recall`), 뒤 18문항은 쓰임·생활 변화·상황·자료 비교를 생각하는 사고형(`reasoning`)이다. 넌센스 문항은 이 파일에 포함하지 않는다.

기존 `e0q1`~`e7q36` 288문항 중 담당 시대의 108문항을 모두 읽고, 한글·물시계·의궤·3·1운동에 집중된 기존 구성을 보완했다. 새 문항의 질문·보기·힌트·해설은 직접 작성했다. 출처 문장을 장문으로 옮기지 않았다.

| 시대 | 지식형 | 사고형 | 보완한 주제 |
| --- | ---: | ---: | --- |
| 조선 전기 | 16 | 18 | 한양 계획과 지형, 학교, 법전, 봉수, 예술가의 활동, 지역 의병 |
| 조선 후기 | 16 | 18 | 지도 제작, 실학과 관측, 탕평, 생활 속 노동과 공연, 소설, 의학 지식 정리, 화폐 |
| 근현대 | 16 | 18 | 독립운동의 인물과 협력, 신문, 어린이 문화, 한글·역사 연구, 교통과 통신, 문화 기록의 보존 |

## 사실·표현 점검

- 세종의 훈민정음 창제를 직접 묻되, 집현전의 역할은 학문 연구와 책·제도 정리로 표현했다. 장영실을 측우기의 단독 발명자로 쓰지 않았다.
- 한양의 위치와 한강·산의 활용을 구분했다. 실제 국경이나 도시 배치가 단일 원인으로 결정되었다고 단정하지 않았다.
- 향교는 교육과 성현에 대한 제향을 함께 맡은 기관으로 설명했다. 조선의 교육 기회가 오늘날과 같았다는 주장을 넣지 않았다.
- 경국대전은 여러 차례 편찬·교정을 거쳐 성종 때 완성된 법전으로 표현했다. ‘우리나라 최초의 성문법전’이라는 부정확한 확장 표현은 사용하지 않았다.
- 의병의 자발적 참여를 다루되, 특정 장수 혼자 전쟁을 해결했다고 설명하지 않았다. 전쟁의 피해도 쉬운 말로 다루고 잔혹한 묘사는 넣지 않았다.
- 신사임당은 본인의 예술 활동도 살피게 했다. 현존하는 특정 작품을 확인 없이 진품으로 단정하지 않았다.
- 김정호가 모든 고장을 혼자 답사했다는 이야기는 넣지 않았다. 앞선 지도·지리지와 협력, 휴대성, 기호를 다뤘다.
- 홍대용의 지구 자전 주장을 세계 최초라고 하지 않았다. 관측·수학과 신분보다 재능을 중시한 생각을 구분했다.
- 탕평책을 보통선거나 모든 신분 차별의 폐지와 혼동하지 않도록 했다. 정책의 목표와 실제 정치 모습을 구분하는 문항을 포함했다.
- 홍길동전의 사회 문제와 허구를 구분했다. 저자·최초 작품 여부에 관한 논쟁을 단정하는 문항은 만들지 않았다.
- 옛 의학책은 지식을 정리한 역사적 자료로 다뤘다. 지금 질병을 스스로 진단하거나 옛 처방을 따라 하라는 내용은 없다.
- 어린이날의 복잡한 초기 날짜 문제를 피하고 방정환의 어린이 존중·문화 활동을 다뤘다. ‘어린이’라는 낱말의 최초 사용자를 확정하는 문항은 넣지 않았다.
- 경인선은 첫 개통 구간인 인천~노량진과 서울까지의 연결을 구분해 해설했다. 철도와 전신의 편리함뿐 아니라 사용 목적도 살피게 했다.
- 대한민국 임시정부의 상하이 수립, 여러 임시정부의 통합, 이후 이동 활동을 구분했다. 광복과 즉시 통일·모든 문제 해결을 같은 것으로 쓰지 않았다.
- 안중근의 평화 구상은 이웃 나라의 대등함과 상호 이해를 중심으로 쉽게 설명했다. 사료에 나타나는 당시의 인종 구분을 학생에게 정답으로 요구하지 않았다.
- 윤동주의 작품 창작과 친구들의 원고 보존을 함께 다뤘다. 광복 뒤에야 시를 쓰기 시작했다고 오해하지 않게 했다.

## 자동 구조 검사 결과

- 총 102개: 각 시대 34개, 각 시대 지식형 16개·사고형 18개.
- 모든 문항에 정답 1개와 오답 3개, 서로 다른 보기 4개, 힌트·해설·공식 기관 직접 출처가 있다.
- 질문 최대 55자, 보기 최대 29자, 힌트 19~34자, 해설 58~78자.
- 기존 원본 288문항과 공백·문장부호를 제거한 질문의 완전 일치 0개. 신규 102문항 내부 완전 일치 0개.
- 담당 신규 문항에서 참조한 직접 문서 51곳. 한 문서에 최대 4문항을 연결했다. 질문·정답·힌트·해설을 합한 단일 출처 최대 분량은 공백 기준 154어절이다.
- 기존 문항 ID·보기 순서·정답·학생 기록·보상 계산을 이 파일에서 변경하지 않는다. ID 부여와 실제 출제 통합 검증은 전체 추가 문항 모듈에서 수행한다.

## 확인한 기관 자료

아래 자료는 검색 결과의 본문 발췌 또는 실제 문서 본문으로 관련 사실을 확인했다. 공통 기관 홈페이지가 아닌 해당 주제의 직접 문서를 문항에 연결했다. 검토 중 독립기념관의 옛 잡지 페이지는 문서 열기에서 403을 반환했으므로 최종 문항의 출처로 사용하지 않고, 열람되는 국사편찬위원회의 임시정부 자료로 대체했다.

| 공식 기관 문서 | 문항 수 |
| --- | ---: |
| [우리역사넷 · 정도전, 백성이 근본인 나라를 꿈꾸다](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_30&levelId=eh_n0380_0010) | 4 |
| [우리역사넷 · 조선의 궁궐](https://contents.history.go.kr/play/view.do?levelId=tt_b50) | 3 |
| [한국학중앙연구원 · 옛 교육기관 이야기](https://www.aks.ac.kr/webzine/2303/sub08.jsp) | 2 |
| [한국민족문화대백과 · 향교](https://encykorea.aks.ac.kr/Article/E0062880) | 2 |
| [한국민족문화대백과 · 세종](https://encykorea.aks.ac.kr/Article/E0029857) | 3 |
| [국립한글박물관 · 훈민정음, 천년의 문자 계획](https://www.hangeul.go.kr/exhi/dailyExhibition.do?curr_menu_cd=0102010000) | 1 |
| [우리역사넷 · 장영실](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n310300) | 1 |
| [한국민족문화대백과 · 측우기](https://encykorea.aks.ac.kr/Article/E0058337) | 2 |
| [한국민족문화대백과 · 앙부일구](https://encykorea.aks.ac.kr/Article/E0035191) | 2 |
| [우리역사넷 · 경국대전](https://contents.history.go.kr/play/view.do?levelId=ts_b02) | 4 |
| [한국민족문화대백과 · 신사임당](https://encykorea.aks.ac.kr/Article/E0033037) | 3 |
| [우리역사넷 · 의병](https://contents.history.go.kr/mobile/tg/view.do?ganada=&levelId=tg_003_1400&pageUnit=10&subjectCode=all&tabId=01) | 2 |
| [우리역사넷 · 곽재우, 붉은 옷을 입고 적과 맞서다](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_30&levelId=eh_n0490_0010) | 2 |
| [우리역사넷 · 봉수](https://contents.history.go.kr/play/view.do?levelId=tt_b39) | 3 |
| [한국민족문화대백과 · 정조](https://encykorea.aks.ac.kr/Article/E0050867) | 1 |
| [우리역사넷 · 목민심서](https://contents.history.go.kr/play/view.do?levelId=ts_b20) | 2 |
| [우리역사넷 · 김정호, 대동여지도를 펼쳐내다](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_30&levelId=eh_n0620_0010) | 2 |
| [우리역사넷 · 대동여지도](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_r300275) | 3 |
| [한국민족문화대백과 · 박지원](https://encykorea.aks.ac.kr/Article/E0021216) | 3 |
| [우리역사넷 · 탕평책](https://contents.history.go.kr/front/tg/print.do?levelId=tg_003_2910&treeId=&whereStr=) | 3 |
| [우리역사넷 · 영조와 정조](https://contents.history.go.kr/front/ta/view.do?levelId=ta_m42_0030_0010) | 1 |
| [한국민족문화대백과 · 홍대용](https://encykorea.aks.ac.kr/Article/E0064019) | 3 |
| [국립중앙박물관 · 김홍도의 풍속도첩](https://modu.museum.go.kr/explore/video/630) | 2 |
| [국립중앙박물관 · 왁자지껄한 조선의 삶, 단원풍속도첩](https://www.museum.go.kr/MUSEUM/contents/M0701040000.do?arcId=16842&catCustomType=post&catId=93&cp=127&schM=view&sv=) | 3 |
| [한국민족문화대백과 · 만화본 춘향가](https://encykorea.aks.ac.kr/Article/E0017777) | 1 |
| [한국민족문화대백과 · 홍길동전](https://encykorea.aks.ac.kr/Article/E0063994) | 3 |
| [한국민족문화대백과 · 허준](https://encykorea.aks.ac.kr/Article/E0063152) | 1 |
| [우리역사넷 · 상평통보 주조](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_i303400) | 1 |
| [우리역사넷 · 조선 후기 산업의 발달](https://contents.history.go.kr/mobile/ta/view.do?levelId=ta_m62_0020_0020) | 1 |
| [국립중앙박물관 · 풍속화](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=940&schM=view&searchId=search) | 1 |
| [한국민족문화대백과 · 동의보감](https://encykorea.aks.ac.kr/Article/E0016731) | 1 |
| [우리역사넷 · 주전소 약칭이 있는 상평통보](https://contents.history.go.kr/mobile/km/view.do?levelId=km_008_0040_0020_0020) | 1 |
| [우리역사넷 · 화폐의 기능과 사용](https://contents.history.go.kr/front/km/view.do?levelId=km_008_0040_0020_0030) | 1 |
| [우리역사넷 · 김구](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n400245) | 1 |
| [우리역사넷 · 안중근, 동양 평화를 외치다](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0770_0010) | 2 |
| [우리역사넷 · 안창호, 실력 양성에 힘쓰다](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_40&levelId=eh_n0760_0010) | 3 |
| [우리역사넷 · 조국의 근대적인 개혁과 독립을 꿈꾼 서재필](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_40&levelId=eh_n0685_0010) | 2 |
| [한국민족문화대백과 · 방정환](https://encykorea.aks.ac.kr/Article/E0021783) | 2 |
| [우리역사넷 · 주시경](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n404800) | 2 |
| [우리역사넷 · 신채호, 우리의 역사로 일깨우다](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_40&levelId=eh_n0790_0010) | 2 |
| [국가기록원 · 광복절](https://theme.archives.go.kr/next/daily/viewMain.do?selectDay=20130815) | 2 |
| [우리역사넷 · 고종과 대한제국의 시기 개관](https://contents.history.go.kr/mobile/ht/view.do?levelId=ht_003_0010) | 2 |
| [한국민족문화대백과 · 경인선](https://encykorea.aks.ac.kr/Article/E0002748) | 3 |
| [한국민족문화대백과 · 전신](https://encykorea.aks.ac.kr/Article/E0049512) | 3 |
| [우리역사넷 · 대한민국 임시정부](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_40&levelId=kc_o400800) | 2 |
| [우리역사넷 · 윤동주](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0910_0010) | 2 |
| [우리역사넷 · 독립신문과 대중 신문](https://contents.history.go.kr/mobile/km/view.do?levelId=km_020_0030_0020_0010) | 1 |
| [한국민족문화대백과 · 어린이](https://encykorea.aks.ac.kr/Article/E0035937) | 2 |
| [우리역사넷 · 안중근의 동양평화론](https://contents.history.go.kr/front/hm/print.do?levelId=hm_121_0130) | 1 |
| [우리역사넷 · 대한민국 임시정부 사진 모음](https://contents.history.go.kr/photo/imsi.do) | 1 |
| [우리역사넷 · 대한제국, 부강한 나라를 꿈꾸다](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0317_0010) | 1 |

