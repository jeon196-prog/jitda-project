// Historical knowledge data. Rewards, rarity and skills are game balance values, not historical evaluations.
import {EXPLORATION_QUESTIONS} from './exploration-questions.mjs';
const BASIC_DATA = {
  "eras": [
    {
      "id": 0,
      "name": "고조선",
      "period": "기원전 2333년 건국 전승부터 기원전 108년까지",
      "currency": "wood",
      "requiredCorrect": 6,
      "description": "건국 전승과 유물, 법을 통해 옛사람들의 공동체를 살펴봅니다.",
      "story": "사람들은 함께 농사를 짓고 마을을 이루며 살았어요. 여러 집단이 모여 성장한 고조선에는 사람과 재산을 보호하는 법이 있었지요. 단군 이야기는 건국 전승이며, 기원전 2333년을 동시대 기록으로 확인한 연대로 보지는 않아요.",
      "keywords": [
        "단군 전승",
        "고인돌",
        "8조법",
        "고조선"
      ],
      "mission": "옛이야기와 유물, 법은 고조선의 모습을 어떻게 알려 줄까요?",
      "source": {
        "label": "우리역사넷 · 우리 역사 속 최초의 국가, 고조선",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010"
      }
    },
    {
      "id": 1,
      "name": "삼국",
      "period": "삼국이 성장한 기원전 1세기부터 7세기까지",
      "currency": "stone",
      "requiredCorrect": 6,
      "description": "고구려·백제·신라가 성장하며 경쟁하고 교류한 모습을 알아봅니다.",
      "story": "고구려·백제·신라는 각자의 왕과 문화를 가진 나라였어요. 세 나라는 땅을 놓고 경쟁하면서도 때로는 동맹을 맺었지요. 한강의 길과 경주의 첨성대에는 당시 사람들이 중요하게 생각한 것들이 남아 있어요.",
      "keywords": [
        "고구려",
        "백제",
        "신라",
        "한강"
      ],
      "mission": "삼국은 왜 한강을 차지하려 했고, 어떤 문화를 남겼을까요?",
      "source": {
        "label": "국사편찬위원회 · 삼국사기 거칠부전, 551년",
        "url": "https://db.history.go.kr/item/compareViewer.do?levelId=sg_044_0030_0060"
      }
    },
    {
      "id": 2,
      "name": "통일신라와 발해",
      "period": "7세기 후반부터 10세기까지",
      "currency": "metal",
      "requiredCorrect": 6,
      "description": "남쪽의 신라와 북쪽의 발해, 바닷길을 통한 교류를 살펴봅니다.",
      "story": "신라가 당과의 전쟁을 마무리한 뒤 북쪽에서는 발해가 세워졌어요. 대조영은 고구려 유민과 말갈인을 이끌고 새 나라를 세웠지요. 바다에서는 장보고의 청해진을 중심으로 사람과 물건이 오갔어요.",
      "keywords": [
        "대조영",
        "고구려 계승",
        "청해진",
        "불국사"
      ],
      "mission": "서로 다른 사람들이 함께 세운 나라와 바닷길은 무엇을 바꾸었을까요?",
      "source": {
        "label": "우리역사넷 · 대조영, 동모산에서 발해를 세우다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0180_0010"
      }
    },
    {
      "id": 3,
      "name": "고려 전기",
      "period": "918년부터 12세기 후반 무신 집권 이전까지",
      "currency": "celadon",
      "requiredCorrect": 6,
      "description": "나라의 통합, 외교, 인재 선발과 청자 문화를 알아봅니다.",
      "story": "왕건은 고려를 세우고 여러 지역의 세력을 하나로 모으려 했어요. 고려 사람들은 외교와 방어로 나라를 지키고 바닷길로 외국과 교류했지요. 아름다운 청자와 새로운 인재 선발 제도도 발전했어요.",
      "keywords": [
        "왕건",
        "외교",
        "과거제",
        "청자"
      ],
      "mission": "고려는 어떻게 사람들을 모으고 다른 나라와 관계를 맺었을까요?",
      "source": {
        "label": "우리역사넷 · 왕건, 고려를 건국하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0220_0010"
      }
    },
    {
      "id": 4,
      "name": "고려 후기",
      "period": "12세기 후반부터 1392년까지",
      "currency": "coin",
      "requiredCorrect": 6,
      "description": "위기를 겪는 가운데 발전한 기록 문화와 생활 기술을 살펴봅니다.",
      "story": "고려는 몽골의 침입과 여러 어려움을 겪었어요. 사람들은 대장경을 새기고 책을 인쇄하며 지식과 믿음을 이어 갔지요. 목화 재배와 화약 제조 같은 기술도 사람들의 생활과 나라 지키기에 영향을 주었어요.",
      "keywords": [
        "팔만대장경",
        "금속활자",
        "목화",
        "최무선"
      ],
      "mission": "어려운 시기에도 사람들은 어떤 지식과 기술을 발전시켰을까요?",
      "source": {
        "label": "우리역사넷 · 합천 해인사 팔만대장경판",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_20&levelId=eh_r0150_0010"
      }
    },
    {
      "id": 5,
      "name": "조선 전기",
      "period": "1392년부터 16세기까지",
      "currency": "paper",
      "requiredCorrect": 6,
      "description": "한글과 관측 기구, 전쟁 속 수군의 역할을 알아봅니다.",
      "story": "이성계가 세운 조선은 새로운 나라의 제도를 갖추어 갔어요. 세종 때에는 백성의 생활을 돕는 문자와 과학 기구가 만들어졌지요. 16세기 말 임진왜란 때에는 이순신을 비롯한 많은 사람이 나라를 지키기 위해 힘썼어요.",
      "keywords": [
        "훈민정음",
        "장영실",
        "관측 기구",
        "이순신"
      ],
      "mission": "문자와 과학 기술은 사람들의 생활에 어떤 도움을 주었을까요?",
      "source": {
        "label": "우리역사넷 · 세계가 인정하는 문자, 훈민정음",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0230_0010"
      }
    },
    {
      "id": 6,
      "name": "조선 후기",
      "period": "17세기부터 19세기까지",
      "currency": "paper",
      "requiredCorrect": 6,
      "description": "생활을 바꾸려는 학문과 기술, 예술과 시장의 변화를 알아봅니다.",
      "story": "조선 후기에는 실제 생활에 도움을 주는 학문을 고민하는 사람들이 있었어요. 정약용은 도구와 제도를 연구했고, 화가들은 사람들의 일상을 그림으로 남겼지요. 지도와 의학책, 시장의 돈도 생활을 더 자세히 보여 줘요.",
      "keywords": [
        "실학",
        "수원 화성",
        "풍속화",
        "상평통보"
      ],
      "mission": "당시 사람들은 생활을 더 낫게 만들기 위해 무엇을 고민했을까요?",
      "source": {
        "label": "우리역사넷 · 정약용, 백성을 위한 세상을 꿈꾸다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0610_0010"
      }
    },
    {
      "id": 7,
      "name": "근현대",
      "period": "19세기 후반부터 현대까지",
      "currency": "energy",
      "requiredCorrect": 6,
      "description": "독립과 평화, 민주주의를 위해 노력한 사람들을 만납니다.",
      "story": "일제 강점기에는 많은 사람이 나라의 독립을 위해 힘을 모았어요. 광복 뒤에는 정부 수립과 전쟁을 겪으며 삶의 터전을 다시 일구어야 했지요. 시민들은 민주주의를 넓히고 자신의 뜻을 정치에 반영하기 위해 노력했어요.",
      "keywords": [
        "독립운동",
        "광복",
        "평화",
        "민주주의"
      ],
      "mission": "독립과 평화, 민주주의를 위한 노력은 오늘 우리의 삶과 어떻게 이어질까요?",
      "source": {
        "label": "우리역사넷 · 광복 이후의 분단과 대한민국 정부 수립",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0404_0010"
      }
    }
  ],
  "questions": [
    {
      "id": "e0q1",
      "era": 0,
      "prompt": "우리 역사에서 처음 세워진 나라로 배우는 나라는 어디일까요?",
      "choices": [
        "고조선",
        "고구려",
        "고려",
        "조선"
      ],
      "answer": 0,
      "explanation": "고조선은 우리 역사에서 처음 등장한 국가로 배워요. 뒤에 세워진 조선과 구분하기 위해 이름 앞에 ‘옛 고’를 붙였어요.",
      "source": {
        "label": "우리역사넷 · 우리 역사 속 최초의 국가, 고조선",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010"
      },
      "hint": "뒤에 세워진 조선과 구분해 부르는 첫 나라예요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e0q2",
      "era": 0,
      "prompt": "고조선을 세웠다는 건국 이야기에 나오는 인물은 누구일까요?",
      "choices": [
        "대조영",
        "왕건",
        "단군왕검",
        "이성계"
      ],
      "answer": 2,
      "explanation": "단군왕검은 『삼국유사』 등에 전해지는 고조선 건국 이야기의 중심 인물이에요. 전승 속 인물이라는 점을 실제 활동이 기록된 뒤 시대 인물과 구분해요.",
      "source": {
        "label": "우리역사넷 · 우리 역사 속 최초의 국가, 고조선",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010"
      },
      "hint": "하늘과 곰 이야기가 전해지는 건국 전승을 떠올려 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e0q3",
      "era": 0,
      "prompt": "단군의 건국 이야기에는 기원전 2333년이 나와요. 이 연대를 어떻게 이해하면 좋을까요?",
      "choices": [
        "고조선이 한나라와 싸운 해이다.",
        "고조선 건국 전승에 바탕을 둔 전통적인 연대이다.",
        "당시의 건국 문서로 정확히 확인된 날짜이다.",
        "삼국이 통일된 해이다."
      ],
      "answer": 1,
      "explanation": "기원전 2333년은 단군기원에서 사용하는 전통적인 건국 연대예요. 그해의 상황을 동시대 문서로 확인할 수 있다는 뜻은 아니에요.",
      "source": {
        "label": "한국민족문화대백과 · 단군기원",
        "url": "https://encykorea.aks.ac.kr/Article/E0013543"
      },
      "hint": "전승에서 전해진 연대와 당시 문서로 확인한 연대는 달라요.",
      "difficulty": "advanced",
      "learningTrack": "basic"
    },
    {
      "id": "e0q4",
      "era": 0,
      "prompt": "옛 나라 ‘조선’을 오늘날 ‘고조선’이라고 부르는 까닭은 무엇일까요?",
      "choices": [
        "고구려가 나라 이름을 바꾼 것이기 때문이다.",
        "도읍을 옮긴 뒤 새로 붙인 이름이기 때문이다.",
        "위만이 왕위에 오른 뒤 처음 생긴 나라이기 때문이다.",
        "이성계가 세운 조선과 구분하기 위해서이다."
      ],
      "answer": 3,
      "explanation": "고조선의 원래 이름은 조선이었어요. 훨씬 뒤 이성계가 세운 조선과 헷갈리지 않도록 ‘옛 고’ 자를 붙여 구분해요.",
      "source": {
        "label": "우리역사넷 · 우리 역사 속 최초의 국가, 고조선",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010"
      },
      "hint": "이름이 같은 두 나라를 구분할 말이 필요했어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e0q5",
      "era": 0,
      "prompt": "고조선의 법에는 도둑질을 벌한다는 내용이 있어요. 무엇을 지키려 했을까요?",
      "choices": [
        "곡식으로 세금을 거두었다.",
        "철제 농기구를 널리 사용했다.",
        "개인이 가진 재산을 보호하려 했다.",
        "자연에 제사를 지내는 의식이 있었다."
      ],
      "answer": 2,
      "explanation": "도둑질에 벌을 정했다는 것은 다른 사람의 재산을 함부로 가져가면 안 된다는 뜻이에요. 이런 법을 통해 고조선 사회가 재산을 인정하고 질서를 지키려 했음을 짐작할 수 있어요.",
      "source": {
        "label": "우리역사넷 · 고조선의 범금 8조",
        "url": "https://contents.history.go.kr/mobile/hm/view.do?levelId=hm_001_0060"
      },
      "hint": "도둑질을 벌한 법이 무엇을 지키려 했는지 생각해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e0q6",
      "era": 0,
      "prompt": "남을 다치게 하면 곡식으로 갚게 했어요. 곡식은 당시 어떤 물건이었을까요?",
      "choices": [
        "곡식이 중요한 재산으로 쓰였다.",
        "토지를 사람들에게 고르게 나누어 주었다.",
        "해마다 같은 양의 곡식을 세금으로 거두었다.",
        "왕이 시장의 곡식 가격을 정했다."
      ],
      "answer": 0,
      "explanation": "상처를 입힌 대가를 곡식으로 갚았다는 기록이 있어요. 이를 통해 곡식이 생활을 유지하고 손해를 갚는 데 쓰이는 중요한 재산이었음을 짐작해요.",
      "source": {
        "label": "우리역사넷 · 고조선의 범금 8조",
        "url": "https://contents.history.go.kr/mobile/hm/view.do?levelId=hm_001_0060"
      },
      "hint": "상처에 대한 보상으로 어떤 물건을 주었는지 살펴봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e0q7",
      "era": 0,
      "prompt": "고조선 문화를 보여 주는 청동검 중 악기 비파처럼 가운데가 넓은 것은 무엇일까요?",
      "choices": [
        "간돌검",
        "반달돌칼",
        "민무늬토기",
        "비파형동검"
      ],
      "answer": 3,
      "explanation": "비파형동검은 청동으로 만든 검으로, 가운데가 넓은 모양이 비파를 닮았어요. 출토 장소와 모양을 살펴 당시의 문화와 교류를 연구해요.",
      "source": {
        "label": "우리역사넷 · 비파형동검",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_r000300"
      },
      "hint": "검의 가운데가 악기 비파처럼 넓은 모습을 떠올려 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e0q8",
      "era": 0,
      "prompt": "큰 돌로 만든 고인돌은 옛사람의 어떤 문화를 알려 줄까요?",
      "choices": [
        "곡식을 저장하는 창고 문화",
        "죽은 사람을 묻는 무덤 문화",
        "그릇을 굽는 가마 기술",
        "일상생활에 필요한 살림집 문화"
      ],
      "answer": 1,
      "explanation": "고인돌은 큰 돌을 이용해 만든 무덤이에요. 무덤의 크기와 함께 묻힌 물건을 살펴 당시 사회와 사람들의 생활을 연구할 수 있어요.",
      "source": {
        "label": "우리역사넷 · 화순 고인돌 유적",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_r001500"
      },
      "hint": "고인돌은 죽은 사람을 묻고 기리던 시설이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q1",
      "era": 1,
      "prompt": "삼국 시대의 세 나라를 바르게 묶은 것은 무엇일까요?",
      "choices": [
        "고려·백제·조선",
        "고구려·백제·신라",
        "고조선·발해·조선",
        "고려·발해·신라"
      ],
      "answer": 1,
      "explanation": "삼국 시대의 대표적인 세 나라는 고구려·백제·신라예요. 각 나라는 성장하면서 경쟁하기도 하고 서로 힘을 합치기도 했어요.",
      "source": {
        "label": "국사편찬위원회 · 삼국사기 거칠부전, 551년",
        "url": "https://db.history.go.kr/item/compareViewer.do?levelId=sg_044_0030_0060"
      },
      "hint": "고구려와 백제, 신라가 함께 있던 시대예요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q2",
      "era": 1,
      "prompt": "삼국이 한강 주변의 땅을 차지하려 한 까닭은 무엇일까요?",
      "choices": [
        "가야의 철 생산지를 바로 차지할 수 있었기 때문이다.",
        "세 나라의 수도가 모두 한곳에 모여 있었기 때문이다.",
        "고구려의 국내성을 새 수도로 삼을 수 있었기 때문이다.",
        "강과 바다를 통해 다른 지역과 교류할 길을 얻기 위해서이다."
      ],
      "answer": 3,
      "explanation": "한강 유역은 강과 바다를 이용하는 교통과 교류의 길로 이어져 있었어요. 신라는 이곳을 차지하면서 중국과 직접 교류할 통로를 확보했어요.",
      "source": {
        "label": "우리역사넷 · 진흥왕의 영토 확장",
        "url": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_011_0070"
      },
      "hint": "한강은 내륙과 바다를 잇는 길이기도 했어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q3",
      "era": 1,
      "prompt": "백제와 신라가 힘을 합쳐 고구려를 공격하기도 했어요. 무엇을 보여 줄까요?",
      "choices": [
        "신라와 백제가 한 나라로 합쳐졌다.",
        "고구려가 백제와 신라를 모두 지배했다.",
        "나라들은 상황에 따라 동맹을 맺을 수 있었다.",
        "한강 유역에서 물건을 거래하는 일을 금지했다."
      ],
      "answer": 2,
      "explanation": "백제와 신라는 한강 유역을 확보하려고 힘을 합쳤어요. 이후 한강을 둘러싸고 다시 충돌했으므로 동맹도 각 나라의 상황에 따라 달라질 수 있었어요.",
      "source": {
        "label": "우리역사넷 · 성왕",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101190"
      },
      "hint": "두 나라가 같은 상대에 맞서 힘을 모은 장면이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q4",
      "era": 1,
      "prompt": "광개토 대왕릉비에 새긴 전쟁과 영토 확장 이야기는 어느 왕의 업적일까요?",
      "choices": [
        "고구려 광개토 대왕",
        "백제 성왕",
        "신라 진흥왕",
        "백제 무령왕"
      ],
      "answer": 0,
      "explanation": "광개토 대왕릉비에는 고구려 광개토 대왕의 활동이 기록되어 있어요. 비문은 당시의 일을 연구하는 중요한 자료이지만 기록한 사람의 관점도 함께 살펴야 해요.",
      "source": {
        "label": "우리역사넷 · 광개토 대왕과 광개토 대왕릉비",
        "url": "https://contents.history.go.kr/eh_kk/teach/notebook/data/07_d05.htm"
      },
      "hint": "비석의 이름과 새겨진 업적의 주인공을 연결해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q5",
      "era": 1,
      "prompt": "백제 성왕이 수도를 옮긴 사비는 오늘날 어느 지역일까요?",
      "choices": [
        "공주",
        "서울",
        "경주",
        "부여"
      ],
      "answer": 3,
      "explanation": "성왕이 옮긴 백제의 수도 사비는 오늘날 부여 지역이에요. 공주는 그 이전 수도인 웅진이었으므로 두 곳을 구분해 기억해요.",
      "source": {
        "label": "우리역사넷 · 성왕",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101190"
      },
      "hint": "백제의 사비는 지금의 부여 일대예요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q6",
      "era": 1,
      "prompt": "경주에 있는 첨성대는 어느 나라의 문화와 과학을 보여 주는 유산일까요?",
      "choices": [
        "고구려",
        "신라",
        "백제",
        "발해"
      ],
      "answer": 1,
      "explanation": "첨성대는 신라 선덕여왕 때 만들어진 것으로 전해요. 오늘날 경주에 남아 신라의 건축과 천문 관측 문화를 살피게 해 줘요.",
      "source": {
        "label": "우리역사넷 · 신라 문화와 과학 기술의 결정체, 경주 첨성대",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0082_0010"
      },
      "hint": "경주는 신라의 수도였어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q7",
      "era": 1,
      "prompt": "농사를 지을 때 하늘의 움직임과 계절을 살핀 까닭은 무엇일까요?",
      "choices": [
        "씨를 뿌리고 거둘 때를 알아야 했기 때문이다.",
        "토지의 넓이를 재어 세금을 정하기 위해서이다.",
        "철이 많이 묻힌 산을 찾기 위해서이다.",
        "군사의 수를 헤아려 군대를 편성하기 위해서이다."
      ],
      "answer": 0,
      "explanation": "계절을 아는 일은 씨를 뿌리고 수확할 시기를 정하는 데 중요했어요. 천문 관측은 백성의 농사와 국가 운영에 도움을 주었어요.",
      "source": {
        "label": "우리역사넷 · 신라 문화와 과학 기술의 결정체, 경주 첨성대",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0082_0010"
      },
      "hint": "해와 별, 계절의 변화가 농사 때와 연결돼요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e1q8",
      "era": 1,
      "prompt": "김유신은 어느 나라의 군대를 이끌고 삼국 통일 과정에 참여했을까요?",
      "choices": [
        "백제",
        "고구려",
        "신라",
        "발해"
      ],
      "answer": 2,
      "explanation": "김유신은 신라의 장군으로 백제와 고구려를 상대로 한 전쟁에 참여했어요. 인물의 활동을 볼 때 그가 어느 나라에서 어떤 역할을 했는지 연결해 기억해요.",
      "source": {
        "label": "우리역사넷 · 의자왕과 백제의 멸망",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n101560"
      },
      "hint": "김유신은 신라의 장군으로 활동했어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q1",
      "era": 2,
      "prompt": "고구려 유민과 말갈인을 이끌고 발해를 세운 인물은 누구일까요?",
      "choices": [
        "왕건",
        "문무왕",
        "대조영",
        "장보고"
      ],
      "answer": 2,
      "explanation": "대조영은 고구려 유민과 말갈인 등을 이끌고 발해를 세웠어요. 발해는 고구려를 계승한 나라로 성장했어요.",
      "source": {
        "label": "우리역사넷 · 대조영, 동모산에서 발해를 세우다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0180_0010"
      },
      "hint": "고구려 유민과 말갈인이 함께 세운 나라의 왕이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q2",
      "era": 2,
      "prompt": "발해가 고구려의 전통을 이었다는 설명과 가장 관련 있는 것은 무엇일까요?",
      "choices": [
        "고구려의 유민이 건국에 참여했다.",
        "당과 교역하며 책을 들여왔다.",
        "일본과 바닷길로 연락했다.",
        "여러 지역에 수도를 두었다."
      ],
      "answer": 0,
      "explanation": "고구려가 멸망한 뒤 그 유민들이 대조영과 함께 새 나라를 세웠어요. 이런 건국 과정은 발해가 고구려와 이어지는 나라임을 보여 줘요.",
      "source": {
        "label": "우리역사넷 · 대조영, 동모산에서 발해를 세우다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0180_0010"
      },
      "hint": "나라를 세운 사람들의 뿌리를 살펴봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q3",
      "era": 2,
      "prompt": "통일신라와 발해의 역사를 함께 살펴보는 까닭은 무엇일까요?",
      "choices": [
        "같은 시기에 남쪽에는 발해, 북쪽에는 신라가 있었기 때문이다.",
        "신라가 멸망한 뒤에 발해가 처음 세워졌기 때문이다.",
        "신라가 나라 이름을 발해로 바꾸었기 때문이다.",
        "같은 시기에 남쪽에는 신라, 북쪽에는 발해가 있었기 때문이다."
      ],
      "answer": 3,
      "explanation": "통일신라와 발해는 같은 시기에 남쪽과 북쪽에서 각각 발전했어요. 그래서 두 나라를 함께 살펴보는 이 시기를 남북국 시대라고도 불러요.",
      "source": {
        "label": "우리역사넷 · 유득공의 발해사 연구와 남북국 인식",
        "url": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_111_0040"
      },
      "hint": "같은 시기에 남쪽과 북쪽에 두 나라가 있었어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q4",
      "era": 2,
      "prompt": "고구려와 발해의 사건을 시간 관계에 맞게 설명한 것은 무엇일까요?",
      "choices": [
        "발해가 세워진 뒤에 고구려가 멸망했다.",
        "고구려가 멸망한 뒤에 발해가 세워졌다.",
        "고구려 멸망과 발해 건국이 같은 해에 일어났다.",
        "발해가 멸망한 뒤에 고구려가 세워졌다."
      ],
      "answer": 1,
      "explanation": "고구려가 668년에 멸망한 뒤 대조영은 698년에 발해를 세웠어요. 두 사건을 연결하면 고구려 유민들이 새 나라를 세운 배경을 이해할 수 있어요.",
      "source": {
        "label": "우리역사넷 · 대조영, 동모산에서 발해를 세우다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0180_0010"
      },
      "hint": "고구려를 이어 세운 나라가 발해예요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q5",
      "era": 2,
      "prompt": "장보고가 완도에 설치하여 해적을 막고 교역을 이끈 곳은 어디일까요?",
      "choices": [
        "청해진",
        "당항성",
        "벽란도",
        "금성"
      ],
      "answer": 0,
      "explanation": "장보고는 오늘날 완도에 청해진을 설치했어요. 청해진은 바다를 지키는 기지이면서 무역 활동의 중요한 거점이 되었어요.",
      "source": {
        "label": "우리역사넷 · 동북아시아 국제무역항, 청해진",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_r0121_0010"
      },
      "hint": "장보고가 바닷길을 지키려 완도에 마련한 기지예요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q6",
      "era": 2,
      "prompt": "청해진에서 해적을 막은 일은 상인들에게 어떤 도움을 주었을까요?",
      "choices": [
        "상인들이 바닷길 대신 육지길만 이용하게 되었다.",
        "신라 상인들이 외국과의 무역 이익을 모두 독점했다.",
        "사람과 물건이 바닷길을 더 안전하게 오갈 수 있었다.",
        "나라에서 보낸 사신만 물건을 거래하게 되었다."
      ],
      "answer": 2,
      "explanation": "해적은 바닷길을 오가는 사람과 물건을 위협했어요. 청해진이 해상 안전을 지키면서 신라·당·일본 사이의 교류에도 도움이 되었어요.",
      "source": {
        "label": "우리역사넷 · 동북아시아 국제무역항, 청해진",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_r0121_0010"
      },
      "hint": "해적이 줄면 사람과 물건의 이동은 어떻게 될까요?",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q7",
      "era": 2,
      "prompt": "불국사와 석굴암은 통일신라의 어떤 문화와 깊이 관련되어 있을까요?",
      "choices": [
        "유교 교육 문화",
        "불교 문화",
        "고분 벽화 문화",
        "해상 교역 문화"
      ],
      "answer": 1,
      "explanation": "불국사와 석굴암은 불교의 가르침과 이상을 건축과 조각으로 표현한 유산이에요. 이를 통해 통일신라의 종교와 예술을 함께 살펴볼 수 있어요.",
      "source": {
        "label": "우리역사넷 · 불국사",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_r100440"
      },
      "hint": "절과 부처의 모습을 만든 유적이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e2q8",
      "era": 2,
      "prompt": "최치원은 신라를 고치려는 개혁안을 냈어요. 어떤 노력이었을까요?",
      "choices": [
        "옛 나라의 역사를 연대순으로 기록했다.",
        "다른 나라를 정복할 군대를 직접 지휘했다.",
        "왕위를 물려받을 후계자를 결정했다.",
        "나라의 문제를 고칠 방법을 제안했다."
      ],
      "answer": 3,
      "explanation": "최치원은 당에서 배운 뒤 신라로 돌아와 나라를 바꾸기 위한 의견을 냈어요. 그의 활동에는 혼란한 사회를 학문과 정책으로 고치려는 노력이 담겨 있어요.",
      "source": {
        "label": "우리역사넷 · 최치원, 신라 개혁을 꿈꾸다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_10&levelId=eh_n0210_0010"
      },
      "hint": "‘개혁’은 사회의 잘못된 점을 고치려는 일이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q1",
      "era": 3,
      "prompt": "고려를 세우고 후삼국을 통일한 인물은 누구일까요?",
      "choices": [
        "이성계",
        "대조영",
        "문무왕",
        "왕건"
      ],
      "answer": 3,
      "explanation": "왕건은 고려를 세운 뒤 후삼국을 통일했어요. 새 나라를 안정시키기 위해 여러 지역 세력과 관계를 맺고 힘을 모으려 했어요.",
      "source": {
        "label": "우리역사넷 · 왕건, 고려를 건국하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0220_0010"
      },
      "hint": "고려의 첫 임금인 태조를 떠올려 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q2",
      "era": 3,
      "prompt": "왕건이 지방의 호족들과 관계를 맺으려 한 중요한 까닭은 무엇일까요?",
      "choices": [
        "과거 시험을 전국에서 실시하기 위해서이다.",
        "지역 세력의 협력을 얻어 나라를 안정시키기 위해서이다.",
        "거란과의 국경을 정하는 담판을 벌이기 위해서이다.",
        "송나라 상인을 위한 무역항을 만들기 위해서이다."
      ],
      "answer": 1,
      "explanation": "호족은 지방에서 큰 힘을 가진 세력이었어요. 왕건은 이들과 협력하여 서로 다른 지역을 하나의 나라로 묶으려 했어요.",
      "source": {
        "label": "우리역사넷 · 왕건, 고려를 건국하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0220_0010"
      },
      "hint": "지방에서 힘이 큰 집단과 어떻게 나라를 안정시킬지 생각해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q3",
      "era": 3,
      "prompt": "서희가 거란의 장수와 대화로 문제를 풀었어요. 어떤 나라 지키기 방법일까요?",
      "choices": [
        "대화와 협상으로 해결책을 찾는 외교",
        "성을 쌓아 적의 침입을 막는 방어",
        "무기를 개량해 전투력을 높이는 기술 개발",
        "군사를 훈련시켜 전투에 대비하는 군사 활동"
      ],
      "answer": 0,
      "explanation": "서희는 거란과의 협상에서 고려의 입장을 설명하고 군사적 위기를 해결할 길을 찾았어요. 외교는 전쟁과 함께 나라의 안전을 지키는 중요한 방법이에요.",
      "source": {
        "label": "우리역사넷 · 서희",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_20&levelId=kc_n202300"
      },
      "hint": "군사와 싸우는 것 말고 말로도 나라를 지킬 수 있어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q4",
      "era": 3,
      "prompt": "강감찬의 대표적인 활동과 바르게 연결한 것은 무엇일까요?",
      "choices": [
        "거란 장수와 담판을 벌여 강동 6주 확보에 기여한 일",
        "고려를 세우고 후삼국을 통일한 일",
        "거란군을 물리친 귀주대첩",
        "고려에서 과거제를 처음 실시한 일"
      ],
      "answer": 2,
      "explanation": "강감찬은 고려군을 이끌고 거란군을 귀주에서 크게 물리쳤어요. 전투 이름과 상대, 인물을 함께 연결하면 비슷한 사건을 구분하기 쉬워요.",
      "source": {
        "label": "한국민족문화대백과 · 강감찬",
        "url": "https://encykorea.aks.ac.kr/Article/E0000954"
      },
      "hint": "강감찬은 거란의 침입에 맞선 인물이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q5",
      "era": 3,
      "prompt": "광종은 과거제로 관리를 뽑았어요. 무엇을 살피는 제도였을까요?",
      "choices": [
        "가문의 높은 지위를 자손에게 물려주는 방법",
        "시험으로 학문과 능력을 살피는 방법",
        "공을 세운 관리의 가족에게 관직을 주는 방법",
        "다른 관리의 추천을 받아 임명하는 방법"
      ],
      "answer": 1,
      "explanation": "과거제는 집안의 지위나 추천만으로 정하는 대신 시험을 통해 관리가 될 사람을 뽑는 제도예요. 광종은 이를 통해 학문을 갖춘 인재를 등용하고 왕권을 뒷받침하려 했어요.",
      "source": {
        "label": "우리역사넷 · 광종, 최초로 과거제를 실시하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0230_0010"
      },
      "hint": "집안만 보는 대신 시험으로 관리의 능력을 살폈어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q6",
      "era": 3,
      "prompt": "고려청자의 아름다운 푸른빛을 가리키는 말은 무엇일까요?",
      "choices": [
        "단청",
        "먹색",
        "금박",
        "비색"
      ],
      "answer": 3,
      "explanation": "고려청자는 은은한 푸른빛으로 높은 평가를 받았어요. 이 빛을 비색이라고 하며, 고려 도자기 기술의 특징 가운데 하나예요.",
      "source": {
        "label": "우리역사넷 · 고려청자",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0140_0010"
      },
      "hint": "청자의 아름다운 푸른빛을 ‘비색’이라고 해요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q7",
      "era": 3,
      "prompt": "상감청자의 무늬는 어떤 방법으로 만들었을까요?",
      "choices": [
        "붓으로 무늬를 그린 뒤 그릇을 구웠다.",
        "틀로 표면을 눌러 무늬를 찍었다.",
        "표면에 무늬를 파고 다른 색 흙으로 메웠다.",
        "그릇 전체를 동물이나 식물의 모양으로 빚었다."
      ],
      "answer": 2,
      "explanation": "상감 기법은 무늬를 파낸 자리에 다른 색의 흙을 채우는 방법이에요. 그 뒤 유약을 바르고 구워 무늬와 그릇이 어우러지게 했어요.",
      "source": {
        "label": "우리역사넷 · 고려청자",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0140_0010"
      },
      "hint": "파낸 무늬 안에 다른 색 흙을 넣는 방법이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e3q8",
      "era": 3,
      "prompt": "벽란도에 여러 나라 상인들이 왔어요. 무엇을 알 수 있을까요?",
      "choices": [
        "바닷길을 이용한 국제 교역이 이루어졌다.",
        "도자기를 굽는 공방이 모여 있었다.",
        "불교 경전을 인쇄하는 기관이 있었다.",
        "관리를 뽑는 과거 시험이 열렸다."
      ],
      "answer": 0,
      "explanation": "벽란도는 개경과 가까운 예성강 하구의 무역항이었어요. 외국 상인들의 왕래는 고려가 바닷길로 다른 지역과 연결되어 있었음을 보여 줘요.",
      "source": {
        "label": "우리역사넷 · 벽란도",
        "url": "https://contents.history.go.kr/front/tg/view.do?ganada=%EB%B0%94&levelId=tg_002_1090&pageUnit=100&treeId=0200"
      },
      "hint": "여러 나라 사람이 항구에서 물건을 거래했어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q1",
      "era": 4,
      "prompt": "고려 정부가 몽골의 침입에 맞서 수도를 옮긴 섬은 어디일까요?",
      "choices": [
        "강화도",
        "제주도",
        "울릉도",
        "거제도"
      ],
      "answer": 0,
      "explanation": "고려 정부는 몽골의 침입에 맞서 1232년 수도를 강화도로 옮겼어요. 섬의 지형을 이용해 항전하려 했지만 육지의 백성들은 계속 어려움을 겪었어요.",
      "source": {
        "label": "우리역사넷 · 강화천도와 몽골과의 전쟁",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_i200800"
      },
      "hint": "바다로 둘러싸인 강화도로 수도를 옮겼어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q2",
      "era": 4,
      "prompt": "팔만대장경판은 글자를 무엇에 새겨 만든 것일까요?",
      "choices": [
        "돌판",
        "금속판",
        "나무판",
        "대나무 조각"
      ],
      "answer": 2,
      "explanation": "팔만대장경판은 불교 경전의 글자를 새긴 나무판이에요. 목판에 먹을 바르고 종이를 대어 같은 내용을 여러 장 찍을 수 있었어요.",
      "source": {
        "label": "우리역사넷 · 합천 해인사 팔만대장경판",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_20&levelId=eh_r0150_0010"
      },
      "hint": "잉크를 묻혀 글을 찍을 판을 나무로 만들었어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q3",
      "era": 4,
      "prompt": "고려 사람들이 전쟁 중에도 팔만대장경을 만든 까닭과 가장 가까운 것은 무엇일까요?",
      "choices": [
        "관리 시험에서 읽을 유교 경전을 정하려 했다.",
        "불교의 힘을 빌리고 사람들의 마음을 모으려 했다.",
        "외국 사신과 지킬 무역 규칙을 정리하려 했다.",
        "토지를 조사하여 세금 액수를 정하려 했다."
      ],
      "answer": 1,
      "explanation": "당시 고려 사람들은 부처님의 가르침과 힘으로 외침을 이겨 내기를 바랐어요. 대장경 제작에는 어려움 속에서 마음을 모으려는 뜻도 담겨 있었어요.",
      "source": {
        "label": "우리역사넷 · 합천 해인사 팔만대장경판",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_20&levelId=eh_r0150_0010"
      },
      "hint": "전쟁을 이겨 내기 위해 사람들이 의지한 믿음을 생각해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q4",
      "era": 4,
      "prompt": "고려의 금속활자 인쇄본 『직지』를 바르게 소개한 것은 무엇일까요?",
      "choices": [
        "목판으로 인쇄한 신라의 불교 경전이다.",
        "고려 후기에 옛이야기를 모아 엮은 역사책이다.",
        "조선에서 몸과 병에 관한 지식을 모은 의학책이다.",
        "오늘날 남아 있는 가장 오래된 금속활자 인쇄본이다."
      ],
      "answer": 3,
      "explanation": "『직지』는 1377년 청주 흥덕사에서 금속활자로 인쇄되었어요. 더 이른 금속활자 사용 기록도 있으므로 ‘금속활자를 처음 발명한 책’이라고 단정하지 않아요.",
      "source": {
        "label": "우리역사넷 · 세계에서 가장 오래된 금속 활자 인쇄본, 직지",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0160_0010"
      },
      "hint": "‘처음 발명’과 ‘현재 남은 가장 오래된 책’은 달라요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q5",
      "era": 4,
      "prompt": "문익점 등이 목화를 재배하고 퍼뜨린 일은 생활에 어떤 도움을 주었을까요?",
      "choices": [
        "누에고치에서 실을 뽑아 비단을 짜는 데 도움을 주었다.",
        "삼 줄기에서 섬유를 얻어 삼베를 짜는 데 도움을 주었다.",
        "솜과 무명으로 옷과 이불을 만드는 데 도움을 주었다.",
        "닥나무 껍질로 한지를 만드는 데 도움을 주었다."
      ],
      "answer": 2,
      "explanation": "목화에서 얻은 솜과 실은 따뜻한 옷과 이불, 무명을 만드는 데 쓰였어요. 문익점과 정천익 등의 노력으로 목화 재배가 정착하는 데 도움이 되었어요.",
      "source": {
        "label": "우리역사넷 · 목화의 전래와 재배",
        "url": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_056_0030"
      },
      "hint": "하얀 목화솜으로 실과 따뜻한 옷을 만들 수 있어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q6",
      "era": 4,
      "prompt": "최무선이 화약과 화포를 연구한 중요한 까닭은 무엇일까요?",
      "choices": [
        "왜구의 침입에 대응해 나라를 지키기 위해서이다.",
        "거란과 강동 6주를 둘러싼 협상을 준비하기 위해서이다.",
        "원의 정치 제도를 고려에 소개하기 위해서이다.",
        "농민의 토지를 재어 세금 액수를 정하기 위해서이다."
      ],
      "answer": 0,
      "explanation": "고려 후기에는 왜구의 침입으로 피해가 컸어요. 최무선은 화약 제조 기술을 익히고 화통도감에서 화약 무기를 만들도록 힘썼어요.",
      "source": {
        "label": "우리역사넷 · 최무선, 화포로 왜구를 무찌르다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0360_0010"
      },
      "hint": "최무선은 나라를 지킬 무기 기술을 연구했어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q7",
      "era": 4,
      "prompt": "공민왕이 원나라의 간섭에서 벗어나려 했어요. 어떤 목표였을까요?",
      "choices": [
        "고려의 왕위 계승을 원이 결정하게 하는 것",
        "원의 제도를 고려에 더 널리 받아들이는 것",
        "원의 관리가 고려의 외교를 대신 맡게 하는 것",
        "고려의 자주성을 회복하는 것"
      ],
      "answer": 3,
      "explanation": "공민왕은 원과 가까운 세력을 정리하고 간섭 기구를 없애려 했어요. 이는 고려가 스스로 나라의 일을 결정할 힘을 되찾으려는 노력이었어요.",
      "source": {
        "label": "우리역사넷 · 명과 고려·조선의 관계",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_20&levelId=kc_n204730"
      },
      "hint": "다른 나라의 간섭을 줄이고 스스로 결정하려는 뜻이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e4q8",
      "era": 4,
      "prompt": "일연이 여러 옛이야기와 불교 관련 기록을 모아 엮은 역사책은 무엇일까요?",
      "choices": [
        "삼국사기",
        "삼국유사",
        "고려사",
        "동의보감"
      ],
      "answer": 1,
      "explanation": "일연은 고려 후기에 『삼국유사』를 엮었어요. 이 책에는 건국 전승과 불교 이야기 등 다른 역사책에 자세히 남지 않은 내용이 담겨 있어요.",
      "source": {
        "label": "우리역사넷 · 삼국유사",
        "url": "https://contents.history.go.kr/mobile/tg/view.do?levelId=tg_002_0090&pageUnit=10&subjectCode=all"
      },
      "hint": "여러 옛이야기를 담은 책의 제목을 찾아봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q1",
      "era": 5,
      "prompt": "고려를 이은 조선을 세운 인물은 누구일까요?",
      "choices": [
        "왕건",
        "이성계",
        "대조영",
        "진흥왕"
      ],
      "answer": 1,
      "explanation": "이성계는 1392년 조선을 세웠어요. 왕건의 고려 건국, 이성계의 조선 건국처럼 인물과 나라를 연결해 두면 시대의 흐름을 구분하기 좋아요.",
      "source": {
        "label": "우리역사넷 · 고려의 멸망과 조선의 건국",
        "url": "https://contents.history.go.kr/front/ta/print.do?levelId=ta_m71_0060_0010_0010_0010&whereStr="
      },
      "hint": "조선의 첫 임금인 태조를 떠올려 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q2",
      "era": 5,
      "prompt": "세종이 훈민정음을 만든 가장 중요한 목적은 무엇일까요?",
      "choices": [
        "한자의 모양을 그대로 옮겨 쓰는 문자를 만들기 위해서이다.",
        "왕실의 계보를 적는 데에만 쓸 문자가 필요했기 때문이다.",
        "외국 사신이 쓰는 말을 한 가지로 통일하기 위해서이다.",
        "백성이 자기 생각을 글로 쉽게 나타내도록 돕기 위해서이다."
      ],
      "answer": 3,
      "explanation": "세종은 글을 몰라 자신의 뜻을 제대로 전하지 못하는 백성의 어려움에 관심을 가졌어요. 훈민정음에는 쉽게 배우고 사용할 문자를 마련하려는 뜻이 담겨 있어요.",
      "source": {
        "label": "우리역사넷 · 세계가 인정하는 문자, 훈민정음",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0230_0010"
      },
      "hint": "글을 몰라 뜻을 전하기 어려웠던 백성을 생각해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q3",
      "era": 5,
      "prompt": "훈민정음의 뜻으로 알맞은 것은 무엇일까요?",
      "choices": [
        "백성의 일상을 그린 그림",
        "역대 왕의 일을 정리한 기록",
        "백성을 가르치는 바른 소리",
        "농사에 필요한 방법을 적은 책"
      ],
      "answer": 2,
      "explanation": "훈민정음은 ‘백성을 가르치는 바른 소리’라는 뜻이에요. 문자 이름에 누구를 위해 만들었는지가 담겨 있어요.",
      "source": {
        "label": "우리역사넷 · 세계가 인정하는 문자, 훈민정음",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0230_0010"
      },
      "hint": "이름에는 백성과 소리, 바르다는 뜻이 담겨 있어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q4",
      "era": 5,
      "prompt": "밤에도 시간을 알릴 수 있었던 자격루는 무엇을 이용한 시계일까요?",
      "choices": [
        "물의 흐름",
        "해의 그림자",
        "향이 타는 시간",
        "추의 규칙적인 움직임"
      ],
      "answer": 0,
      "explanation": "자격루는 물의 흐름과 기계장치를 이용해 시간을 알렸어요. 해의 그림자를 보는 해시계와 달리 밤에도 사용할 수 있었어요.",
      "source": {
        "label": "우리역사넷 · 조선의 시계와 자격루",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_r0260_0010"
      },
      "hint": "해가 없는 밤에도 일정하게 흐를 수 있는 것을 찾아봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q5",
      "era": 5,
      "prompt": "앙부일구를 사용할 때 시간을 알려 주는 것은 무엇일까요?",
      "choices": [
        "일정하게 흘러드는 물의 높이",
        "타들어 가는 향의 길이",
        "움직이는 시곗바늘의 위치",
        "해가 만든 그림자"
      ],
      "answer": 3,
      "explanation": "앙부일구는 해시계로 막대의 그림자를 보고 시각을 읽어요. 해가 보이지 않는 밤이나 흐린 날에는 사용이 어려웠어요.",
      "source": {
        "label": "우리역사넷 · 장영실, 조선의 시간을 찾다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0400_0010"
      },
      "hint": "해시계에는 햇빛이 비쳐 그림자가 생겨야 해요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q6",
      "era": 5,
      "prompt": "측우기로 비의 양을 재어 기록하면 어떤 일에 도움이 되었을까요?",
      "choices": [
        "하루의 길이를 재어 시각을 알리는 일",
        "지역의 강우량을 비교하고 농사 상황을 파악하는 일",
        "토지의 넓이를 재어 경계를 정하는 일",
        "별의 위치를 재어 하늘 지도를 그리는 일"
      ],
      "answer": 1,
      "explanation": "측우기는 일정한 그릇에 빗물을 받아 강우량을 재는 기구예요. 같은 방법으로 기록하면 지역의 비 온 양을 비교하고 농사에 필요한 정보를 얻을 수 있어요.",
      "source": {
        "label": "우리역사넷 · 측우기 제작",
        "url": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_092_0030"
      },
      "hint": "비의 양은 가뭄이나 농사의 형편을 살필 자료가 돼요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q7",
      "era": 5,
      "prompt": "낮은 신분이었던 장영실이 과학 기구를 만들게 되었어요. 무엇을 인정받았을까요?",
      "choices": [
        "뛰어난 기술과 재주가 인정되었다.",
        "과거 시험에서 뛰어난 한문 실력을 보였다.",
        "왕실의 친척이어서 관직을 물려받았다.",
        "다른 나라의 사신으로 와서 왕에게 조언했다."
      ],
      "answer": 0,
      "explanation": "장영실은 뛰어난 손재주와 기술을 인정받아 과학 기구 제작에 참여했어요. 당시 신분의 제약이 컸다는 점을 함께 보면 그의 활동이 지닌 의미를 생각할 수 있어요.",
      "source": {
        "label": "우리역사넷 · 장영실, 조선의 시간을 찾다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0400_0010"
      },
      "hint": "태어난 신분보다 실제로 보여 준 솜씨를 살펴봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e5q8",
      "era": 5,
      "prompt": "임진왜란 때 이순신의 수군이 바닷길을 지킨 일은 어떤 도움이 되었을까요?",
      "choices": [
        "한양의 성벽을 지키는 육군의 역할을 맡았다.",
        "명나라에 사신으로 가서 군사 지원을 요청했다.",
        "일본 수군의 활동을 막고 조선의 저항을 이어 가는 데 도움이 되었다.",
        "산속에서 의병을 이끌고 육상 전투를 벌였다."
      ],
      "answer": 2,
      "explanation": "이순신은 조선 수군을 이끌고 남해에서 여러 차례 승리했어요. 수군의 활동은 일본군을 견제하고 조선이 전쟁을 버티는 데 중요한 힘이 되었어요.",
      "source": {
        "label": "우리역사넷 · 임진왜란과 수군의 승리",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_r300020"
      },
      "hint": "바닷길을 지키면 적의 이동과 보급에 어떤 영향을 줄까요?",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q1",
      "era": 6,
      "prompt": "정약용 같은 실학자는 어떤 공부를 중요하게 여겼을까요?",
      "choices": [
        "불교 경전의 가르침을 수행으로 익히는 학문",
        "왕실의 제례 순서를 익히는 데 집중한 학문",
        "실제 생활의 문제를 해결하는 데 도움이 되는 학문",
        "한시의 운율과 표현만을 살피는 학문"
      ],
      "answer": 2,
      "explanation": "실학자들은 실제 사회와 생활에 도움이 되는 방법을 찾으려 했어요. 정약용은 제도와 기술을 연구하며 백성의 수고를 줄일 길을 고민했어요.",
      "source": {
        "label": "우리역사넷 · 정약용, 백성을 위한 세상을 꿈꾸다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0610_0010"
      },
      "hint": "사람들의 생활에 실제로 도움이 되는 공부를 중시했어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q2",
      "era": 6,
      "prompt": "정약용이 고안한 거중기는 수원 화성 공사에서 어떤 일을 도왔을까요?",
      "choices": [
        "무거운 돌을 들어 올리는 수고를 줄여 주었다.",
        "성벽에 쓸 벽돌을 가마에서 구웠다.",
        "성을 쌓을 땅의 넓이를 측량했다.",
        "공사에 필요한 나무를 베었다."
      ],
      "answer": 0,
      "explanation": "거중기는 도르래를 이용해 무거운 물건을 들어 올리는 기구예요. 사람들은 이를 활용해 큰 돌을 옮기는 데 드는 힘을 줄일 수 있었어요.",
      "source": {
        "label": "우리역사넷 · 정약용, 백성을 위한 세상을 꿈꾸다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0610_0010"
      },
      "hint": "무거운 돌을 손으로 드는 대신 도구의 힘을 빌렸어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q3",
      "era": 6,
      "prompt": "정조 때 계획적으로 건설된 성곽 도시이며 거중기가 활용된 곳은 어디일까요?",
      "choices": [
        "한양도성",
        "남한산성",
        "강화산성",
        "수원 화성"
      ],
      "answer": 3,
      "explanation": "정조는 수원에 새로운 도시를 조성하고 화성을 쌓도록 했어요. 화성에는 당시의 건축 기술과 도시 계획에 관한 생각이 담겨 있어요.",
      "source": {
        "label": "우리역사넷 · 정조, 조선의 부흥을 이끌다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_n0600_0010"
      },
      "hint": "도시 이름과 화성이라는 성곽 이름을 함께 떠올려 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q4",
      "era": 6,
      "prompt": "정조가 규장각에 학자를 모은 목적은 무엇일까요?",
      "choices": [
        "군인을 훈련시켜 성벽을 지키게 하는 것",
        "학문과 정책 연구를 통해 나라를 다스릴 인재를 기르는 것",
        "세금으로 거둔 곡식을 보관하고 나누는 것",
        "외국 상인이 항구에서 물건을 파는 일을 관리하는 것"
      ],
      "answer": 1,
      "explanation": "규장각은 책을 보관하고 학문과 정책을 연구하던 기관이에요. 정조는 규장각의 학자들과 함께 개혁 정치를 추진하려 했어요.",
      "source": {
        "label": "우리역사넷 · 규장각",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_o300100"
      },
      "hint": "책을 모으고 학문과 정책을 연구하는 기관이었어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q5",
      "era": 6,
      "prompt": "김홍도의 풍속화 속 씨름이나 서당 장면을 통해 주로 무엇을 알 수 있을까요?",
      "choices": [
        "당시 사람들의 놀이와 일상생활",
        "전국 고을 사이의 위치와 거리",
        "왕과 관리가 나눈 공식 회의의 내용",
        "날마다 비가 온 양과 기온의 기록"
      ],
      "answer": 0,
      "explanation": "풍속화는 사람들이 일하고 배우고 즐기는 모습을 담은 그림이에요. 그림 속 인물과 물건을 살피면 당시 생활의 여러 장면을 생각해 볼 수 있어요.",
      "source": {
        "label": "우리역사넷 · 조선 시대 사람들의 삶을 보여 주는 풍속화",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0311_0010"
      },
      "hint": "씨름하는 사람과 서당에서 배우는 아이들의 생활을 살펴봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q6",
      "era": 6,
      "prompt": "허준이 편찬한 『동의보감』은 어떤 분야의 지식을 담은 책일까요?",
      "choices": [
        "농사 기술",
        "지도 제작",
        "의학",
        "천문 관측"
      ],
      "answer": 2,
      "explanation": "『동의보감』은 몸과 질병, 치료에 관한 의학 지식을 모은 책이에요. 허준은 여러 의학 성과를 정리해 1610년에 책을 완성했어요.",
      "source": {
        "label": "우리역사넷 · 허준",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_n313200"
      },
      "hint": "아픈 사람을 살피고 병을 다루는 지식이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q7",
      "era": 6,
      "prompt": "대동여지도에 지역과 길을 자세히 표시했어요. 어떤 도움이 되었을까요?",
      "choices": [
        "해마다 거둔 세금의 액수를 파악하기 쉬웠다.",
        "지역의 위치와 이동 경로를 파악하기 쉬웠다.",
        "왕마다 정책을 바꾼 과정을 이해하기 쉬웠다.",
        "여러 병에 알맞은 치료법을 고르기 쉬웠다."
      ],
      "answer": 1,
      "explanation": "『대동여지도』에는 전국의 지역과 길 등 지리 정보가 담겨 있어요. 김정호는 앞서 축적된 지도와 지리 지식을 바탕으로 지도를 발전시켰어요.",
      "source": {
        "label": "우리역사넷 · 대동여지도",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_r300275"
      },
      "hint": "지도에서 위치와 길을 찾는 장면을 떠올려 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e6q8",
      "era": 6,
      "prompt": "조선 후기 상평통보가 널리 쓰였다는 사실은 어떤 변화와 관련이 있을까요?",
      "choices": [
        "물건을 곡식과 베로만 바꾸는 방식이 확대되었다.",
        "물건의 거래가 관청에서만 이루어지게 되었다.",
        "필요한 물건을 집에서 마련하여 시장의 쓰임이 줄었다.",
        "시장에서 물건을 사고파는 상업 활동이 활발해졌다."
      ],
      "answer": 3,
      "explanation": "조선 후기에는 시장과 상업이 발달하면서 돈의 쓰임도 늘어났어요. 상평통보는 이러한 거래에 널리 사용된 동전이에요.",
      "source": {
        "label": "우리역사넷 · 조선 후기 널리 사용된 화폐, 상평통보",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0271_0010"
      },
      "hint": "돈을 주고 물건을 사는 거래가 많아졌어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q1",
      "era": 7,
      "prompt": "3·1운동 때 사람들이 ‘대한 독립 만세’를 외친 까닭은 무엇일까요?",
      "choices": [
        "대한제국을 선포하고 황제 중심의 나라를 세우기 위해서이다.",
        "갑오개혁을 추진하여 신분제를 폐지하기 위해서이다.",
        "강화도 조약을 맺고 항구를 열기 위해서이다.",
        "일제의 지배에서 벗어나 독립하려는 뜻을 알리기 위해서이다."
      ],
      "answer": 3,
      "explanation": "1919년 사람들은 독립을 요구하며 여러 지역에서 만세 운동을 벌였어요. 3·1 운동에는 학생을 비롯한 다양한 사람들이 참여했어요.",
      "source": {
        "label": "우리역사넷 · 유관순, 감옥에서도 독립 만세를 외치다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_n0860_0010"
      },
      "hint": "만세를 외친 사람들이 벗어나고 싶었던 지배를 생각해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q2",
      "era": 7,
      "prompt": "임시정부가 ‘민주 공화제’를 내세웠어요. 어떤 원칙일까요?",
      "choices": [
        "왕위가 한 집안에서 대대로 이어진다는 원칙이다.",
        "나라의 주인이 국민이라는 원칙을 세운 것이다.",
        "황제가 나라의 최종 결정권을 갖는다는 원칙이다.",
        "일본의 통감이 우리나라 외교를 맡는다는 원칙이다."
      ],
      "answer": 1,
      "explanation": "대한민국 임시 헌장은 민주 공화제를 선언했어요. 왕이 주인이 되는 나라를 넘어 국민의 뜻을 바탕으로 나라를 운영하려는 방향을 담았어요.",
      "source": {
        "label": "우리역사넷 · 대한민국 임시 정부 청사",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_40&levelId=eh_r0340_0010"
      },
      "hint": "왕이 아닌 국민에게 나라의 주권이 있다는 원칙이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q3",
      "era": 7,
      "prompt": "일어난 순서대로 바르게 놓은 것은 무엇일까요?",
      "choices": [
        "3·1 운동 → 대한민국 임시 정부 수립 → 광복",
        "광복 → 3·1 운동 → 대한민국 임시 정부 수립",
        "대한민국 임시 정부 수립 → 광복 → 3·1 운동",
        "광복 → 대한민국 임시 정부 수립 → 3·1 운동"
      ],
      "answer": 0,
      "explanation": "1919년 3·1 운동 뒤 대한민국 임시 정부가 세워져 독립운동을 이어 갔어요. 그 뒤 1945년에 광복을 맞았으므로 독립을 위한 노력이 광복보다 앞선다는 흐름을 기억해요.",
      "source": {
        "label": "우리역사넷 · 대한민국 임시 정부 청사",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_40&levelId=eh_r0340_0010"
      },
      "hint": "독립을 요구한 운동 뒤 정부를 세우고, 그 뒤 광복을 맞았어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q4",
      "era": 7,
      "prompt": "조선이 항구를 연 ‘개항’은 무엇을 뜻할까요?",
      "choices": [
        "왕을 황제로 높이고 나라의 이름을 새로 정하는 일",
        "다른 나라에 외교를 맡기는 조약을 맺는 일",
        "외국의 배와 상인이 드나들며 물건을 거래하도록 항구를 여는 일",
        "신분제를 없애고 과거 시험을 폐지하는 일"
      ],
      "answer": 2,
      "explanation": "1876년 강화도 조약 뒤 조선의 여러 항구가 차례로 열리며 외국과의 교역이 늘어났어요. 이 조약은 일본의 군사적 위협 속에서 맺어졌고 일본에 유리한 권리를 담은 불평등 조약이었어요.",
      "source": {
        "label": "우리역사넷 · 강화도 조약과 개항",
        "url": "https://contents.history.go.kr/mobile/ta/view.do?levelId=ta_h52_0040_0010_0020"
      },
      "hint": "항구로 다른 나라 배와 상인이 들어오게 되었어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q5",
      "era": 7,
      "prompt": "을사늑약으로 빼앗긴 ‘외교권’은 어떤 권리일까요?",
      "choices": [
        "나라의 법으로 신분제를 폐지했다는 뜻이다.",
        "다른 나라와의 관계를 스스로 결정할 권리를 빼앗겼다는 뜻이다.",
        "황제 중심의 나라를 새로 세웠다는 뜻이다.",
        "국민이 대표를 뽑아 나라를 운영하게 되었다는 뜻이다."
      ],
      "answer": 1,
      "explanation": "일본은 1905년 을사늑약을 강요해 대한제국이 다른 나라와 조약을 맺고 외교를 하는 권리를 빼앗았어요. 이는 대한제국이 나라의 일을 스스로 결정할 힘을 잃어 가는 과정에서 벌어진 중요한 사건이에요.",
      "source": {
        "label": "우리역사넷 · 을사늑약과 외교권 박탈",
        "url": "https://contents.history.go.kr/front/hm/print.do?levelId=hm_121_0030&tabId=01&treeId=010701&whereStr="
      },
      "hint": "외교는 다른 나라와 관계를 맺고 협의하는 일이에요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q6",
      "era": 7,
      "prompt": "6·25전쟁 때 많은 사람이 고향을 떠나고 가족과 헤어졌어요. 무엇을 보여 줄까요?",
      "choices": [
        "교육의 기회를 찾아 가족들이 다른 지역으로 옮겼다.",
        "장사할 큰 시장을 찾아 고향을 떠났다.",
        "교통이 발달하여 여러 지역을 여행하게 되었다.",
        "전쟁이 평범한 사람들의 생활에도 큰 피해를 주었다."
      ],
      "answer": 3,
      "explanation": "6·25전쟁으로 많은 사람이 삶의 터전을 잃고 큰 인명·재산 피해를 입었어요. 전쟁의 역사를 배울 때에는 전투뿐 아니라 사람들의 삶과 평화의 의미도 살펴야 해요.",
      "source": {
        "label": "우리역사넷 · 6·25전쟁",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_i501100"
      },
      "hint": "전투를 하지 않은 사람도 삶의 터전과 가족을 잃었어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q7",
      "era": 7,
      "prompt": "윤동주는 어떤 방법으로 자신의 고민과 시대의 아픔을 표현했을까요?",
      "choices": [
        "독립군의 전투를 지휘했다.",
        "학교를 세워 인재를 길렀다.",
        "시를 썼다.",
        "임시 정부의 주석으로 활동했다."
      ],
      "answer": 2,
      "explanation": "윤동주는 일제 강점기에 우리말로 시를 쓰며 자신과 시대를 돌아보았어요. 그의 작품은 그 시대를 살았던 사람의 마음을 이해하는 자료가 되어요.",
      "source": {
        "label": "우리역사넷 · 윤동주, 시로써 민족의 아픔을 위로하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0910_0010"
      },
      "hint": "윤동주는 문학 작품으로 마음과 시대의 고민을 남겼어요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    },
    {
      "id": "e7q8",
      "era": 7,
      "prompt": "6월 민주 항쟁 뒤 대통령을 뽑는 방법은 어떻게 바뀌었을까요?",
      "choices": [
        "국민이 대통령을 직접 뽑도록 헌법을 바꾸었다.",
        "국민 대신 선거인단이 대통령을 뽑도록 했다.",
        "대통령이 세 번 연속 선출될 수 있도록 했다.",
        "군인이 정치를 맡는 군사 정부가 들어섰다."
      ],
      "answer": 0,
      "explanation": "6월 민주 항쟁은 국민이 대통령을 직접 뽑는 직선제 개헌으로 이어졌어요. 선거인단이 대신 뽑는 간선제와 구분하며, 시민 참여가 제도를 바꾼 사례로 살펴보아요.",
      "source": {
        "label": "우리역사넷 · 1987년 6월 항쟁",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_50&levelId=kc_i500500"
      },
      "hint": "국민이 후보에게 직접 표를 주는 선거를 생각해 봐요.",
      "difficulty": "basic",
      "learningTrack": "basic"
    }
  ],
  "characters": [
    {
      "id": "jun",
      "name": "준왕",
      "era": 0,
      "rarity": "common",
      "skills": {
        "build": 3,
        "farm": 4,
        "trade": 3,
        "culture": 3,
        "research": 3
      },
      "bio": "위만이 왕위에 오르기 전 고조선을 다스린 왕이에요. 위만에게 국경 방어를 맡겼다가 왕위를 잃은 것으로 전해요.",
      "source": {
        "label": "우리역사넷 · 우리 역사 속 최초의 국가, 고조선",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010"
      },
      "status": "recorded",
      "title": "위만 이전 고조선의 왕"
    },
    {
      "id": "wiman",
      "name": "위만",
      "era": 0,
      "rarity": "rare",
      "skills": {
        "build": 4,
        "farm": 4,
        "trade": 6,
        "culture": 5,
        "research": 5
      },
      "bio": "고조선으로 들어와 세력을 키운 뒤 왕위에 올랐어요. 한과 주변 지역을 잇는 중계 무역을 통해 고조선의 힘을 키웠어요.",
      "source": {
        "label": "우리역사넷 · 우리 역사 속 최초의 국가, 고조선",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010"
      },
      "status": "recorded",
      "title": "교역을 넓힌 고조선의 왕"
    },
    {
      "id": "ugeo",
      "name": "우거왕",
      "era": 0,
      "rarity": "epic",
      "skills": {
        "build": 8,
        "farm": 6,
        "trade": 6,
        "culture": 6,
        "research": 6
      },
      "bio": "위만의 손자로, 한의 침공에 맞서 왕검성을 지켰어요. 기원전 109~108년의 전쟁과 내부 분열 끝에 고조선이 멸망했어요.",
      "source": {
        "label": "우리역사넷 · 고조선의 마지막 전쟁",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_i100600"
      },
      "status": "recorded",
      "title": "고조선의 마지막 전쟁을 맞은 왕"
    },
    {
      "id": "dangun",
      "name": "단군왕검",
      "era": 0,
      "rarity": "legendary",
      "skills": {
        "build": 8,
        "farm": 9,
        "trade": 8,
        "culture": 10,
        "research": 7
      },
      "bio": "『삼국유사』 등에 전해지는 고조선 건국 이야기의 중심 인물이에요. 기원전 2333년은 전통적인 단군기원이며 개인의 생몰년을 확인한 기록은 아니에요.",
      "source": {
        "label": "한국민족문화대백과 · 단군기원",
        "url": "https://encykorea.aks.ac.kr/Article/E0013543"
      },
      "status": "legend",
      "title": "고조선 건국 전승의 인물"
    },
    {
      "id": "seong",
      "name": "성왕",
      "era": 1,
      "rarity": "common",
      "skills": {
        "build": 4,
        "farm": 3,
        "trade": 2,
        "culture": 3,
        "research": 4
      },
      "bio": "백제의 수도를 사비, 오늘날의 부여로 옮기고 나라의 제도를 정비했어요. 다른 나라와 문화를 교류하며 백제의 힘을 키우려 했어요.",
      "source": {
        "label": "우리역사넷 · 성왕",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101190"
      },
      "status": "recorded",
      "title": "사비로 수도를 옮긴 백제의 왕"
    },
    {
      "id": "seondeok",
      "name": "선덕여왕",
      "era": 1,
      "rarity": "rare",
      "skills": {
        "build": 4,
        "farm": 4,
        "trade": 4,
        "culture": 6,
        "research": 6
      },
      "bio": "신라의 첫 여왕으로 나라를 다스렸어요. 선덕여왕 때의 유산인 첨성대는 신라의 건축과 천문 문화를 살피는 중요한 자료예요.",
      "source": {
        "label": "우리역사넷 · 신라 문화와 과학 기술의 결정체, 경주 첨성대",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0082_0010"
      },
      "status": "recorded",
      "title": "신라의 첫 여왕"
    },
    {
      "id": "jinheung",
      "name": "진흥왕",
      "era": 1,
      "rarity": "epic",
      "skills": {
        "build": 7,
        "farm": 6,
        "trade": 6,
        "culture": 6,
        "research": 7
      },
      "bio": "신라의 한강 진출과 영토 확장을 추진했어요. 영토의 변화를 알리는 비석도 남아 당시의 통치와 활동을 살펴보게 해 줘요.",
      "source": {
        "label": "한국민족문화대백과 · 진흥왕",
        "url": "https://encykorea.aks.ac.kr/Article/E0055013"
      },
      "status": "recorded",
      "title": "신라의 영역을 넓힌 왕"
    },
    {
      "id": "gwanggaeto",
      "name": "광개토 대왕",
      "era": 1,
      "rarity": "legendary",
      "skills": {
        "build": 10,
        "farm": 8,
        "trade": 8,
        "culture": 8,
        "research": 8
      },
      "bio": "고구려의 영토와 영향력을 넓혔어요. 아들 장수왕이 세운 광개토 대왕릉비에 여러 활동이 기록되어 있어요.",
      "source": {
        "label": "우리역사넷 · 광개토 대왕과 광개토 대왕릉비",
        "url": "https://contents.history.go.kr/eh_kk/teach/notebook/data/07_d05.htm"
      },
      "status": "recorded",
      "title": "고구려의 힘을 넓힌 왕"
    },
    {
      "id": "choichiwon",
      "name": "최치원",
      "era": 2,
      "rarity": "common",
      "skills": {
        "build": 2,
        "farm": 3,
        "trade": 3,
        "culture": 4,
        "research": 4
      },
      "bio": "당에서 공부하고 활동한 뒤 신라로 돌아온 학자이자 문장가예요. 신라의 어려움을 고치기 위한 개혁안을 올렸어요.",
      "source": {
        "label": "우리역사넷 · 최치원, 신라 개혁을 꿈꾸다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=eh_age_10&levelId=eh_n0210_0010"
      },
      "status": "recorded",
      "title": "신라의 개혁을 고민한 학자"
    },
    {
      "id": "jangbogo",
      "name": "장보고",
      "era": 2,
      "rarity": "rare",
      "skills": {
        "build": 5,
        "farm": 3,
        "trade": 6,
        "culture": 5,
        "research": 5
      },
      "bio": "완도에 청해진을 설치해 해적을 막고 사람들을 보호했어요. 신라·당·일본을 잇는 해상 교역에서도 활약했어요.",
      "source": {
        "label": "우리역사넷 · 장보고, 청해진을 세우다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0200_0010"
      },
      "status": "recorded",
      "title": "바닷길을 연결한 청해진의 인물"
    },
    {
      "id": "daejoyeong",
      "name": "대조영",
      "era": 2,
      "rarity": "epic",
      "skills": {
        "build": 8,
        "farm": 6,
        "trade": 6,
        "culture": 7,
        "research": 5
      },
      "bio": "고구려 유민과 말갈인 등을 이끌고 698년 발해를 세웠어요. 발해는 고구려를 계승하는 나라로 성장했어요.",
      "source": {
        "label": "우리역사넷 · 대조영, 동모산에서 발해를 세우다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0180_0010"
      },
      "status": "recorded",
      "title": "발해를 세운 지도자"
    },
    {
      "id": "munmu",
      "name": "문무왕",
      "era": 2,
      "rarity": "legendary",
      "skills": {
        "build": 9,
        "farm": 8,
        "trade": 8,
        "culture": 9,
        "research": 8
      },
      "bio": "고구려 멸망과 나당 전쟁 시기의 신라를 이끌었어요. 당의 지배 시도에 맞서 싸우며 신라의 통일을 마무리했어요.",
      "source": {
        "label": "우리역사넷 · 문무왕, 삼국 통일을 완성하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0170_0010"
      },
      "status": "recorded",
      "title": "통일 과정에 참여한 신라의 왕"
    },
    {
      "id": "seohee",
      "name": "서희",
      "era": 3,
      "rarity": "common",
      "skills": {
        "build": 2,
        "farm": 3,
        "trade": 4,
        "culture": 3,
        "research": 4
      },
      "bio": "거란의 침입 때 담판에 나서 고려의 입장을 설명했어요. 협상 뒤 강동 6주를 확보해 가는 데 중요한 역할을 했어요.",
      "source": {
        "label": "우리역사넷 · 서희",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_20&levelId=kc_n202300"
      },
      "status": "recorded",
      "title": "담판으로 위기를 풀어낸 외교가"
    },
    {
      "id": "gwangjong",
      "name": "광종",
      "era": 3,
      "rarity": "rare",
      "skills": {
        "build": 5,
        "farm": 4,
        "trade": 3,
        "culture": 6,
        "research": 6
      },
      "bio": "노비안검법과 과거제를 시행해 나라의 제도를 정비했어요. 왕권을 강화하는 과정에서는 정치적 충돌과 희생도 있었어요.",
      "source": {
        "label": "우리역사넷 · 광종, 최초로 과거제를 실시하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0230_0010"
      },
      "status": "recorded",
      "title": "고려의 제도를 정비한 왕"
    },
    {
      "id": "ganggamchan",
      "name": "강감찬",
      "era": 3,
      "rarity": "epic",
      "skills": {
        "build": 8,
        "farm": 6,
        "trade": 5,
        "culture": 6,
        "research": 7
      },
      "bio": "문신으로 국정에 참여했고 거란의 침입에 맞서 군대를 지휘했어요. 1019년 귀주대첩의 승리로 잘 알려져 있어요.",
      "source": {
        "label": "한국민족문화대백과 · 강감찬",
        "url": "https://encykorea.aks.ac.kr/Article/E0000954"
      },
      "status": "recorded",
      "title": "귀주대첩을 이끈 고려의 인물"
    },
    {
      "id": "wanggeon",
      "name": "왕건",
      "era": 3,
      "rarity": "legendary",
      "skills": {
        "build": 9,
        "farm": 8,
        "trade": 9,
        "culture": 8,
        "research": 8
      },
      "bio": "918년 고려를 세우고 후삼국을 통일했어요. 지방 호족과 관계를 맺고 여러 세력을 포용하여 나라를 안정시키려 했어요.",
      "source": {
        "label": "우리역사넷 · 왕건, 고려를 건국하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0220_0010"
      },
      "status": "recorded",
      "title": "고려를 세우고 후삼국을 통일한 왕"
    },
    {
      "id": "ilyeon",
      "name": "일연",
      "era": 4,
      "rarity": "common",
      "skills": {
        "build": 2,
        "farm": 3,
        "trade": 3,
        "culture": 4,
        "research": 4
      },
      "bio": "고려 후기에 활동한 승려이자 『삼국유사』의 편찬자예요. 건국 전승과 불교 이야기 등 여러 기록을 모아 후대에 전했어요.",
      "source": {
        "label": "우리역사넷 · 삼국유사",
        "url": "https://contents.history.go.kr/mobile/tg/view.do?levelId=tg_002_0090&pageUnit=10&subjectCode=all"
      },
      "status": "recorded",
      "title": "옛이야기를 기록한 승려"
    },
    {
      "id": "munikjeom",
      "name": "문익점",
      "era": 4,
      "rarity": "rare",
      "skills": {
        "build": 4,
        "farm": 6,
        "trade": 4,
        "culture": 4,
        "research": 6
      },
      "bio": "목화씨를 가져와 정천익 등과 함께 재배를 정착시키는 데 힘썼어요. 목화는 솜과 무명을 마련하여 옷과 이불을 만드는 데 도움을 주었어요.",
      "source": {
        "label": "우리역사넷 · 목화의 전래와 재배",
        "url": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_056_0030"
      },
      "status": "recorded",
      "title": "목화 재배에 힘쓴 인물"
    },
    {
      "id": "choimuseon",
      "name": "최무선",
      "era": 4,
      "rarity": "epic",
      "skills": {
        "build": 8,
        "farm": 5,
        "trade": 5,
        "culture": 6,
        "research": 8
      },
      "bio": "화약 제조법을 익히고 화통도감 설치에 힘썼어요. 고려의 화포 개발과 왜구에 대응하는 방어에 기여했어요.",
      "source": {
        "label": "우리역사넷 · 최무선, 화포로 왜구를 무찌르다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0360_0010"
      },
      "status": "recorded",
      "title": "화약 제조를 발전시킨 기술자"
    },
    {
      "id": "gongmin",
      "name": "공민왕",
      "era": 4,
      "rarity": "legendary",
      "skills": {
        "build": 9,
        "farm": 8,
        "trade": 7,
        "culture": 9,
        "research": 9
      },
      "bio": "원의 간섭에서 벗어나기 위한 개혁을 추진했어요. 간섭 기구를 없애고 빼앗긴 지역을 되찾으려 노력했어요.",
      "source": {
        "label": "우리역사넷 · 명과 고려·조선의 관계",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_20&levelId=kc_n204730"
      },
      "status": "recorded",
      "title": "고려의 자주성을 되찾으려 한 왕"
    },
    {
      "id": "saimdang",
      "name": "신사임당",
      "era": 5,
      "rarity": "common",
      "skills": {
        "build": 2,
        "farm": 3,
        "trade": 3,
        "culture": 4,
        "research": 4
      },
      "bio": "16세기에 활동한 화가이자 문사예요. 포도와 풀벌레를 잘 그렸다는 기록이 있으며, 예술가로서의 활동을 함께 살펴보아야 해요.",
      "source": {
        "label": "우리역사넷 · 신사임당",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_n306500"
      },
      "status": "recorded",
      "title": "그림과 글을 남긴 예술가"
    },
    {
      "id": "jangyeongsil",
      "name": "장영실",
      "era": 5,
      "rarity": "rare",
      "skills": {
        "build": 6,
        "farm": 4,
        "trade": 3,
        "culture": 5,
        "research": 6
      },
      "bio": "세종 때 자격루 등 과학 기구 제작에 참여했어요. 사람들에게 시간을 알리고 국가의 관측 기술을 발전시키는 데 기여했어요.",
      "source": {
        "label": "우리역사넷 · 장영실, 조선의 시간을 찾다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_n0400_0010"
      },
      "status": "recorded",
      "title": "시간을 알려 준 과학 기술자"
    },
    {
      "id": "yisunshin",
      "name": "이순신",
      "era": 5,
      "rarity": "epic",
      "skills": {
        "build": 8,
        "farm": 5,
        "trade": 7,
        "culture": 5,
        "research": 7
      },
      "bio": "임진왜란에서 조선 수군을 이끌며 여러 해전에서 승리했어요. 『난중일기』는 전쟁 속 활동과 고민을 살펴보는 중요한 기록이에요.",
      "source": {
        "label": "우리역사넷 · 이순신",
        "url": "https://contents.history.go.kr/front/kc/printViewPopup.do?levelId=kc_n309000"
      },
      "status": "recorded",
      "title": "바다에서 나라를 지킨 수군 지휘관"
    },
    {
      "id": "sejong",
      "name": "세종",
      "era": 5,
      "rarity": "legendary",
      "skills": {
        "build": 8,
        "farm": 8,
        "trade": 7,
        "culture": 9,
        "research": 10
      },
      "bio": "백성의 문자 생활을 돕기 위해 훈민정음을 창제했어요. 『훈민정음 해례본』에는 문자를 만든 뜻과 사용하는 방법이 설명되어 있어요.",
      "source": {
        "label": "우리역사넷 · 세계가 인정하는 문자, 훈민정음",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0230_0010"
      },
      "status": "recorded",
      "title": "백성을 위한 문자를 만든 왕"
    },
    {
      "id": "kimhongdo",
      "name": "김홍도",
      "era": 6,
      "rarity": "common",
      "skills": {
        "build": 3,
        "farm": 3,
        "trade": 3,
        "culture": 4,
        "research": 3
      },
      "bio": "조선 후기 사람들의 일과 놀이를 풍속화로 남겼어요. 씨름과 서당 같은 장면은 당시의 일상을 이해하는 데 도움을 줘요.",
      "source": {
        "label": "우리역사넷 · 조선 시대 사람들의 삶을 보여 주는 풍속화",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0311_0010"
      },
      "status": "recorded",
      "title": "생활을 그린 풍속화가"
    },
    {
      "id": "jeongyakyong",
      "name": "정약용",
      "era": 6,
      "rarity": "rare",
      "skills": {
        "build": 6,
        "farm": 4,
        "trade": 3,
        "culture": 5,
        "research": 6
      },
      "bio": "사회의 제도와 생활에 도움을 주는 기술을 연구했어요. 수원 화성 건설과 관련하여 거중기 같은 기구를 고안했어요.",
      "source": {
        "label": "우리역사넷 · 정약용, 백성을 위한 세상을 꿈꾸다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0610_0010"
      },
      "status": "recorded",
      "title": "백성의 생활을 고민한 실학자"
    },
    {
      "id": "heojun",
      "name": "허준",
      "era": 6,
      "rarity": "epic",
      "skills": {
        "build": 5,
        "farm": 6,
        "trade": 5,
        "culture": 8,
        "research": 8
      },
      "bio": "16세기부터 1615년까지 활동한 의관으로, 조선 전후기에 걸쳐 살았어요. 1610년 『동의보감』을 완성해 여러 의학 지식을 정리했어요.",
      "source": {
        "label": "우리역사넷 · 허준",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_30&levelId=kc_n313200"
      },
      "status": "recorded",
      "title": "의학 지식을 정리한 의관"
    },
    {
      "id": "jeongjo",
      "name": "정조",
      "era": 6,
      "rarity": "legendary",
      "skills": {
        "build": 9,
        "farm": 8,
        "trade": 7,
        "culture": 9,
        "research": 9
      },
      "bio": "규장각을 중심으로 인재를 기르고 개혁 정치를 추진했어요. 수원 화성을 건설하고 도시를 발전시키려 했어요.",
      "source": {
        "label": "우리역사넷 · 정조, 조선의 부흥을 이끌다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_n0600_0010"
      },
      "status": "recorded",
      "title": "학문과 도시를 발전시킨 왕"
    },
    {
      "id": "ahnchangho",
      "name": "안창호",
      "era": 7,
      "rarity": "common",
      "skills": {
        "build": 3,
        "farm": 3,
        "trade": 3,
        "culture": 3,
        "research": 4
      },
      "bio": "흥사단을 조직하고 인재 양성과 독립운동에 힘썼어요. 대한민국 임시 정부에서도 활동하며 사람들의 협력을 이끌려 했어요.",
      "source": {
        "label": "우리역사넷 · 안창호",
        "url": "https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n402200"
      },
      "status": "recorded",
      "title": "배움과 실천을 강조한 독립운동가"
    },
    {
      "id": "yundongju",
      "name": "윤동주",
      "era": 7,
      "rarity": "rare",
      "skills": {
        "build": 3,
        "farm": 4,
        "trade": 5,
        "culture": 6,
        "research": 6
      },
      "bio": "일제 강점기에 시를 쓰며 자신과 시대를 깊이 돌아보았어요. 『하늘과 바람과 별과 시』를 통해 그의 고민과 언어를 만나 볼 수 있어요.",
      "source": {
        "label": "우리역사넷 · 윤동주, 시로써 민족의 아픔을 위로하다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_n0910_0010"
      },
      "status": "recorded",
      "title": "우리말로 마음을 기록한 시인"
    },
    {
      "id": "yugwansun",
      "name": "유관순",
      "era": 7,
      "rarity": "epic",
      "skills": {
        "build": 5,
        "farm": 6,
        "trade": 6,
        "culture": 8,
        "research": 7
      },
      "bio": "3·1 운동에 참여하고 고향에서도 독립 만세 운동에 힘을 보탰어요. 나라의 독립을 바란 학생과 시민의 노력을 보여 주는 인물이에요.",
      "source": {
        "label": "우리역사넷 · 유관순, 감옥에서도 독립 만세를 외치다",
        "url": "https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_n0860_0010"
      },
      "status": "recorded",
      "title": "독립 만세를 외친 학생"
    },
    {
      "id": "kimgu",
      "name": "김구",
      "era": 7,
      "rarity": "legendary",
      "skills": {
        "build": 8,
        "farm": 8,
        "trade": 9,
        "culture": 10,
        "research": 7
      },
      "bio": "대한민국 임시 정부를 이끌며 독립을 위해 활동했어요. 광복 뒤 돌아와 통일된 자주 국가를 세우려는 뜻을 밝혔어요.",
      "source": {
        "label": "우리역사넷 · 대한민국 임시 정부 요인의 환국",
        "url": "https://contents.history.go.kr/front/hm/view.do?levelId=hm_144_0090&whereStr=%40where+%7B+IDX_TITLE%28HASALL%7C%27%EA%B9%80%EA%B5%AC%27%7C1000%7C0%29+or+IDX_CONTENT%28HASALL%7C%27%EA%B9%80%EA%B5%AC%27%7C100%7C0%29+or+IDX_ALL%28HASALL%7C%27%EA%B9%80%EA%B5%AC%27%7C1%7C0%29+%7D"
      },
      "status": "recorded",
      "title": "임시 정부에서 활동한 독립운동가"
    }
  ]
};
export const DATA={...BASIC_DATA,questions:[...BASIC_DATA.questions,...EXPLORATION_QUESTIONS]};
export default DATA;
