# 추가 역사 문항: 선사·고조선, 삼국·가야, 통일신라·발해

검토일: 2026-10-21. 대상은 `lib/additional-questions/ancient.mjs`의 새 문항 102개다. 운영 조회·변경·배포는 하지 않았다.

## 문항 구성과 중복 점검

- 시대 0·1·2에 각각 34개를 추가한다. 각 시대 앞 16개는 `recall`, 뒤 18개는 `reasoning`이다.
- 기존 관련 시대 문항 108개의 질문과 정답을 모두 읽고, 기존 세 문항 파일과 신규 질문의 정확히 일치하는 문구가 없는지 검사했다.
- 건국자·교육 기관·유물의 재료 같은 짧은 지식을 더하고, 기존과 비슷한 쓰임·생활·자료 읽기·비교·상황 판단도 함께 넣었다.
- 같은 개념을 다시 다룬 경우 질문의 학습 행동을 바꿨다. 예를 들어 기존 고인돌은 무덤의 쓰임과 노동력, 신규는 덮개돌·채석장·운반 방법을 묻는다. 기존 살수대첩 문항은 없으므로 장수 이름과 군량의 역할을 새로 다룬다.
- 각 질문은 120자 이하, 보기 70자 이하, 힌트 8~80자, 설명 50~110자이며 네 보기가 서로 다르다. 모든 질문과 설명은 새로 작성했다.

## 역사 해석에서 지킨 점

1. 단군·환웅·웅녀, 주몽·혁거세의 알 탄생, 만파식적은 전승 또는 이야기임을 표시했다. 신화의 특별한 장면을 실제 생물학적 사실이나 마법의 증거로 가르치지 않는다.
2. 고조선 왕검성의 정확한 위치를 확정하지 않았다. 나라의 경계도 유물 하나나 비석 하나만으로 확정하지 않는다.
3. 선사 시대 구분은 학습을 위한 흐름으로만 사용했다. 새 도구가 나타나자 옛 도구가 모두 사라졌다고 쓰지 않았고, 청동기 시작 연대나 민족·어족 기원처럼 옛 교과서의 논쟁적인 서술은 문제화하지 않았다.
4. 석굴암은 돌을 쌓아 만든 인공 석굴이라는 특징을 사용했다. 과학적으로 논쟁되는 환기 장치 복원이나 방향의 세부 수치는 정답으로 쓰지 않았다.
5. 천마도는 널리 알려진 이름을 기준으로 묻되, 동물 해석에 연구가 있음을 설명했다.
6. 발해가 문물을 받아들인 일을 종속의 증거로 단정하지 않았다. 독서삼품과를 현대의 보편적인 공개 채용이나 신분 제한 폐지로 설명하지 않았다.
7. 당시의 신분·관복 차이는 역사적 현상으로만 설명했다. 오늘날 이를 따라야 한다고 서술하지 않는다.
8. 홍익인간의 교실 사례, 유물이 함께 나온 가상 조사 장면은 개념 이해를 위한 창작 상황이다. 실제 특정 발굴의 보고문인 것처럼 쓰지 않는다. 가락바퀴와 그물추의 함께 발견 상황은 두 유물의 확인된 쓰임을 연결한 문항이다.

## 직접 확인한 출처와 연결한 사실

문항마다 `source.label`과 `source.url`을 저장했다. 아래 공식 기관의 직접 페이지를 웹 도구로 확인했다. 원문을 길게 옮기지 않고 사실을 짧게 재구성했다.

| 출처 | 확인해 사용한 사실 |
| --- | --- |
| [우리역사넷 · 선사 시대의 생활 정리](https://contents.history.go.kr/mobile/ta/view.do?levelId=ta_m71_0020_0010_0040) | 뗀석기·간석기, 시대의 큰 순서, 갈판과 갈돌. 시대별 민족 기원 관련 옛 설명은 사용하지 않음. |
| [우리역사넷 · 신석기 시대 석기](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_r000520) | 갈아 만든 석기, 정착 생활, 쓰임과 석재의 관계. |
| [우리역사넷 · 빗살무늬 토기](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0020_0010) | 흙을 구운 그릇, 빗살 같은 무늬, 음식 저장, 뾰족한 바닥의 사용. |
| [우리역사넷 · 송국리 유적](https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0012_0010) | 청동기 마을과 민무늬 토기. 빗살무늬의 목적에 관한 단정은 문항에 사용하지 않음. |
| [국립중앙박물관 · 뼈바늘과 가락바퀴](https://vcm.museum.go.kr/MUSEUM/contents/M0201030200.do?relicId=29855&schM=view&showHallId=760) | 가락바퀴 구멍에 막대를 끼워 돌리며 실을 만드는 방법. |
| [한국민족문화대백과 · 그물추](https://encykorea.aks.ac.kr/Article/E0007339) | 그물에 무게를 달아 물에 가라앉히는 쓰임, 여러 시대 유적의 출토. |
| [한국민족문화대백과 · 홍익인간](https://encykorea.aks.ac.kr/Article/E0064339) | 널리 사람을 이롭게 한다는 풀이와 공동체를 향한 이념. |
| [우리역사넷 · 청동기](https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_r0011_0010) | 거푸집을 이용한 주조, 정교한 청동 거울 제작. 세계 인류 기원 연대는 사용하지 않음. |
| [우리역사넷 · 청동기, 초기 철기 시대](https://contents.history.go.kr/mobile/ta/view.do?levelId=ta_h61_0030_0020_0010) | 분업, 저장 시설, 지역별 토기 차이. 오래된 청동기 개시 연대는 묻지 않음. |
| [우리역사넷 · 솽퉈즈 유적](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_r000515) | 돌도끼·돌끌 등의 목재 가공과 집짓기 기술. 유적 이름 암기 문제는 없음. |
| [우리역사넷 · 화순 고인돌 유적](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_r001500) | 덮개돌, 채석장, 통나무·밧줄을 이용한 운반, 고창·화순·강화. |
| [우리역사넷 · 고조선](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010) | 환웅·웅녀 전승, 가죽 교역, 이동한 사람을 통한 철기 문화 전파. |
| [한국민족문화대백과 · 우거왕](https://encykorea.aks.ac.kr/Article/E0039783) | 고조선 마지막 무렵 수도 왕검성. 정확한 현대 위치는 정답으로 삼지 않음. |
| [우리역사넷 · 주몽](https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_n0030_0010) | 고구려 건국자 주몽·동명성왕. |
| [한국민족문화대백과 · 온조왕](https://encykorea.aks.ac.kr/Article/E0038871) | 백제 첫 왕, 비류·온조 일행의 이동과 위례성 전승. |
| [우리역사넷 · 박혁거세](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101900) | 신라 시조와 알 탄생 전승의 특별함. |
| [우리역사넷 · 김수로 건국 신화](https://contents.history.go.kr/front/ht/view.do?levelId=ht_001_0060_0010_0010) | 김해 지역 금관가야의 시조. 모든 가야가 한 왕에게 통치되었다고 설명하지 않음. |
| [우리역사넷 · 장수왕](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n101700) | 고구려의 평양 천도, 수도 이전의 의미. |
| [우리역사넷 · 살수대첩](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_i101200) | 을지문덕과 수의 전쟁, 상대 군량 부족을 살핀 전략. 수공설을 정답으로 쓰지 않음. |
| [우리역사넷 · 천문학과 수학](https://contents.history.go.kr/mobile/ta/view.do?levelId=ta_h71_0070_0010_0020_0010) | 선덕 여왕 때 첨성대, 삼국의 천문 관측 기록. |
| [우리역사넷 · 백제 금동 대향로](https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0092_0010) | 향로의 공예와 인물·동물·산 장식. |
| [국립중앙박물관 모두 · 백제금동대향로](https://modu.museum.go.kr/explore/video/20065) | 연기가 나오는 구멍의 용도. 개수 암기는 묻지 않음. |
| [우리역사넷 · 무령왕릉](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_r100380) | 공주 위치, 묘지석, 장신구, 중국계 유물을 통한 교류. |
| [우리역사넷 · 백제 석탑](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0112_0010) | 익산 미륵사지, 부여 정림사지, 목조를 닮은 석조와 보존. |
| [우리역사넷 · 우륵](https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_10&levelId=eh_n0092_0010) | 가야금 음악, 신라 이동, 제자 양성과 연주곡의 발전. |
| [우리역사넷 · 신라의 무덤 유물](https://contents.history.go.kr/mobile/km/view.do?levelId=km_005_0060_0020_0050) | 금관의 재료, 천마도와 말다래, 글자 새긴 청동 그릇. |
| [우리역사넷 · 진흥왕 순수비](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_r101300) | 순수와 비석, 영토 확장의 단서, 관리 이름과 관직 기록. |
| [한국민족문화대백과 · 산성](https://encykorea.aks.ac.kr/Article/E0026250) | 높은 지형을 이용한 방어. 왕검성 위치에 관한 추정은 활용하지 않음. |
| [한국민족문화대백과 · 국학](https://encykorea.aks.ac.kr/Article/E0006550) | 신문왕 때 설치한 교육 기관, 관리 양성. |
| [우리역사넷 · 원효](https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0160_0010) | 쉬운 말과 무애가를 통한 불교 대중화. |
| [우리역사넷 · 의상의 전기](https://contents.history.go.kr/front/hm/view.do?levelId=hm_040_0030&treeId=010304) | 당 유학, 부석사, 제자 교육. |
| [우리역사넷 · 왕오천축국전](https://contents.history.go.kr/mobile/ts/view.do?levelId=ts_b07) | 혜초의 여행과 기록, 생활·풍습 내용, 여행 경로. |
| [우리역사넷 · 나당전쟁](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_i101220) | 문무왕 때 당의 지배 시도에 맞선 전쟁, 연합 관계의 변화. |
| [우리역사넷 · 통일신라의 발전](https://contents.history.go.kr/front/ta/view.do?levelId=ta_m51_0050_0010) | 경주 중심의 나라 운영, 당의 신라방. |
| [우리역사넷 · 불국사와 석굴암](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0070_0010) | 불국사 두 석탑과 서로 다른 조형. 불경의 전생·현세 해석은 문항에 사용하지 않음. |
| [우리역사넷 · 석굴암](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_r100460) | 돌을 쌓은 인공 석굴과 둥근 구조, 정교한 건축·조각. |
| [우리역사넷 · 발해 교육](https://contents.history.go.kr/front/km/view.do?levelId=km_002_0030_0010_0050) | 주자감과 인재 교육. |
| [우리역사넷 · 문왕](https://contents.history.go.kr/front/kc/printViewPopup.do?levelId=kc_n101100) | 당과의 우호, 문물 수용과 발해 내부 제도 정비. |
| [우리역사넷 · 발해 천도](https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_i101000) | 여러 수도와 대표적인 수도 상경. |
| [한국민족문화대백과 · 신문왕](https://encykorea.aks.ac.kr/Article/E0032950) | 지방 제도 정비, 만파식적에 담긴 안정과 평화의 바람. |
| [우리역사넷 · 독서삼품과](https://contents.history.go.kr/front/tg/print.do?levelId=tg_001_0670&treeId=&whereStr=) | 독서 실력을 통한 관리 선발과 신분 제한의 존속. |
| [우리역사넷 · 신라촌락문서](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_r100485) | 인구·토지·가축·나무, 출생·사망·이동의 기록. |
| [우리역사넷 · 구서당](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_o100010) | 여러 출신 주민을 포함한 중앙군 구성. |
| [우리역사넷 · 정효공주묘](https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_r101200) | 발해 공주 무덤의 묘비와 인물 벽화. |
| [우리역사넷 · 발해 복식](https://contents.history.go.kr/front/km/print.do?levelId=km_009_0030_0020_0020_0050&whereStr=) | 관리 등급별 관복과 장식. 세부 색깔 암기는 묻지 않음. |
| [우리역사넷 · 발해의 모피 교류](https://contents.history.go.kr/mobile/km/view.do?levelId=km_012_0080_0020_0010) | 발해 사절과 일본에서 관심받은 모피. |

국학의 문장 작성·외교 실무 설명은 [우리역사넷 국학 용어 해설](https://contents.history.go.kr/front/tg/view.do?ganada=%EC%A0%84%EC%B2%B4&levelId=tg_001_0600&pageUnit=10&treeId=0102)도 대조했다. 가락바퀴의 방적 용도는 국립중앙박물관 전시 설명을, 그물추의 어로 용도는 한국학중앙연구원 정의를 각각 확인했다.
